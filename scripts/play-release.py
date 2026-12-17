"""Reserve Android version codes and save verified bundles as internal drafts."""
import hashlib
import json
import os
from pathlib import Path
import re
import sys
import time

PACKAGE = "jp.yusukeishige.learningrogue"
GRADLE = Path("android/app/build.gradle")
CODE = re.compile(r"(?m)^(\s*versionCode\s+)(\d+)$")
LEDGER = Path(".github/play-builds.json")


def reserve(run, remote):
    history = json.loads(LEDGER.read_text()) if LEDGER.exists() else {}
    if run in history:
        return history[run]
    source = GRADLE.read_text()
    (_, current), = CODE.findall(source)
    code = max(int(current), remote, *history.values()) + 1
    if code > 2100000000:
        raise ValueError("Play versionCode limit exceeded")
    GRADLE.write_text(CODE.sub(lambda m: m[1] + str(code), source))
    history[run] = code
    LEDGER.write_text(json.dumps(history, indent=2) + "\n")
    return code


def latest(edits, args):
    codes = [0]
    for kind in ("bundles", "apks"):
        items = getattr(edits, kind)().list(**args).execute().get(kind, [])
        codes.extend(int(item["versionCode"]) for item in items)
    for track in edits.tracks().list(**args).execute().get("tracks", []):
        for release in track.get("releases", []):
            codes.extend(map(int, release.get("versionCodes", [])))
    return max(codes)


def retained(releases, code):
    keep = []
    for release in releases:
        if release["status"] == "completed":
            keep.append(release)
        elif (release["status"] == "draft" and len(release.get("versionCodes", [])) == 1
              and release.get("name") == "Actions AAB " + str(release["versionCodes"][0])
              and not release.get("releaseNotes")
              and int(release["versionCodes"][0]) < code):
            continue
        else:
            raise RuntimeError("Resolve existing internal draft or rollout first")
    return keep


def execute(edits, args, mode):
    run = os.environ["GITHUB_RUN_ID"]
    remote = latest(edits, args)
    releases = edits.tracks().get(**args, track="internal").execute().get("releases", [])
    if mode == "reserve":
        code = reserve(run, remote)
        if code > remote:
            retained(releases, code)
        with open(os.environ["GITHUB_OUTPUT"], "a") as out:
            print(f"code={code}", file=out)
        print(f"Play maximum {remote}, reserved {code}")
        return False
    if mode != "upload":
        raise ValueError(mode)
    code = int(os.environ["EXPECTED_CODE"])
    name = f"Actions AAB {code}"
    if any(r.get("name") == name and r.get("versionCodes") == [str(code)] for r in releases):
        print(f"Already submitted {code}")
        return False
    if code <= remote:
        raise RuntimeError("Version already used. Start a new release run.")
    keep = retained(releases, code)
    from googleapiclient.http import MediaFileUpload
    media = MediaFileUpload("bundle/app-release.aab", mimetype="application/octet-stream",
                            chunksize=32 * 1024 * 1024, resumable=True)
    request = edits.bundles().upload(**args, media_body=media)
    result = None
    interruptions = 0
    while result is None:
        try:
            progress, result = request.next_chunk(num_retries=5)
        except (TimeoutError, ConnectionError):
            interruptions += 1
            if interruptions > 6 or not request.resumable_uri:
                raise
            # Drop stale sockets. next_chunk queries the same session after a failed PUT.
            request.http.http.close()
            print(f"Checking Play edit after interrupted PUT ({interruptions})", flush=True)
            bundles = edits.bundles().list(**args).execute(num_retries=3).get("bundles", [])
            for item in bundles:
                if int(item["versionCode"]) == code:
                    with open("bundle/app-release.aab", "rb") as f:
                        digest = hashlib.file_digest(f, "sha256").hexdigest()
                    if digest != item.get("sha256", "").lower():
                        raise RuntimeError("Play bundle digest mismatch")
                    result = item
                    print("Matched Play bundle SHA-256", flush=True)
                    break
            continue
        if progress:
            print(f"Uploaded {progress.progress():.2%}", flush=True)
    print("Google Play acknowledged the bundle", flush=True)
    if int(result["versionCode"]) != code:
        raise RuntimeError("Unexpected bundle versionCode")
    keep.append(dict(name=name, status="draft", versionCodes=[str(code)]))
    edits.tracks().update(**args, track="internal",
                          body=dict(track="internal", releases=keep)).execute()
    commit_draft(edits, args)
    print(f"Saved internal draft {code}")
    return True


def commit_draft(edits, args):
    # A bundle can be visible with the correct hash while Play still processes it.
    options = {"changesNotSentForReview": True}
    deadline = time.monotonic() + 35 * 60
    while True:
        try:
            edits.commit(**args, **options).execute()
            return
        except Exception as exc:
            if getattr(getattr(exc, "resp", None), "status", None) != 400:
                raise
            if options and "Changes are sent for review automatically" in str(exc):
                if os.environ.get("ALLOW_AUTO_REVIEW") != "true":
                    raise RuntimeError("Automatic review requires explicit allow_auto_review input") from exc
                options = {}
                print("Play requires automatic review. Retaining internal draft status.", flush=True)
                continue
            if ("Android App Bundle uploads are not completed yet" not in str(exc)
                    or time.monotonic() >= deadline):
                raise
            print("Play is processing this bundle. Retrying draft commit in 45s.", flush=True)
            time.sleep(45)


def upload_transport():
    from googleapiclient.http import build_http
    # Google uses HTTP 308 without Location to acknowledge intermediate chunks.
    transport = build_http()
    # Reconcile the edit before an idle connection can stall the entire job.
    transport.timeout = 180
    return transport


def main():
    import google_auth_httplib2
    from google.oauth2.service_account import Credentials
    from googleapiclient.discovery import build
    creds = Credentials.from_service_account_info(
        json.loads(os.environ.pop("PLAY_JSON")),
        scopes=["https://www.googleapis.com/auth/androidpublisher"])
    http = google_auth_httplib2.AuthorizedHttp(creds, http=upload_transport())
    edits = build("androidpublisher", "v3", http=http).edits()
    args = dict(packageName=PACKAGE)
    args["editId"] = edits.insert(**args, body={}).execute()["id"]
    committed = False
    try:
        committed = execute(edits, args, sys.argv[1])
    finally:
        if not committed:
            edits.delete(**args).execute()


if __name__ == "__main__":
    main()
