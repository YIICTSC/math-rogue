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
CODE = re.compile(r"(?m)^([ \t]*versionCode[ \t]+)([0-9]+)([ \t]*)$")
NAME = re.compile(r"""(?m)^([ \t]*versionName[ \t]+)(["'])([^"'\r\n]+)\2([ \t]*)$""")
VERSION = re.compile(r"(?:0|[1-9][0-9]*)(?:\.(?:0|[1-9][0-9]*)){2}")
RUN_ID = re.compile(r"[1-9][0-9]*")
LEDGER = Path(".github/play-builds.json")
MAX_CODE = 2_100_000_000


def validate_name(name):
    if not isinstance(name, str) or len(name) > 50 or not VERSION.fullmatch(name):
        raise ValueError("version_name must be three decimal numbers such as 1.1.1 (max 50 characters)")
    return name


def resolve_name(source, requested=""):
    if requested != "":
        return validate_name(requested)
    (_, _, current, _), = NAME.findall(source)
    return validate_name(current)


def gradle_source(source, version_name, code=None):
    name = validate_name(version_name)
    quote_name = lambda m: m[1] + m[2] + name + m[2] + m[4]
    source, count = NAME.subn(quote_name, source)
    if count != 1:
        raise ValueError("Expected exactly one versionName in android/app/build.gradle")
    if code is not None:
        if type(code) is not int or not 1 <= code <= MAX_CODE:
            raise ValueError("Invalid Android versionCode")
        source, count = CODE.subn(lambda m: m[1] + str(code) + m[3], source)
        if count != 1:
            raise ValueError("Expected exactly one versionCode in android/app/build.gradle")
    return source


def read_ledger():
    return json.loads(LEDGER.read_text()) if LEDGER.exists() else {}


def reservation_parts(record):
    if type(record) is int:  # Older signed artifacts only recorded a code.
        code, name = record, None
    else:
        code, name = record["code"], validate_name(record["version_name"])
    if type(code) is not int or not 1 <= code <= MAX_CODE:
        raise ValueError("Invalid Android release reservation")
    return code, name


def retry_code(run, requested=""):
    if requested != "":
        raise ValueError("version_name cannot be used with retry_run; retry uploads the original signed AAB unchanged")
    if not RUN_ID.fullmatch(run):
        raise ValueError("retry_run must be the original GitHub Actions run ID")
    history = read_ledger()
    if run not in history:
        raise ValueError("No Play reservation exists for retry_run")
    return reservation_parts(history[run])[0]


def reserve(run, remote, version_name=None):
    history = read_ledger()
    source = GRADLE.read_text()
    name = resolve_name(source, "" if version_name is None else version_name)
    if run in history:
        code, original = reservation_parts(history[run])
        if original is not None and original != name:
            raise ValueError("This run already reserved a different version_name; start a new release run")
        return code, original or name
    (_, current, _), = CODE.findall(source)
    code = max([int(current), remote, *(reservation_parts(record)[0] for record in history.values())]) + 1
    if code > MAX_CODE:
        raise ValueError("Play versionCode limit exceeded")
    next_gradle = gradle_source(source, name, code)
    history[run] = {"code": code, "version_name": name}
    GRADLE.write_text(next_gradle)
    LEDGER.write_text(json.dumps(history, indent=2) + "\n")
    return code, name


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
        code, version_name = reserve(run, remote, os.environ.get("RESOLVED_VERSION_NAME"))
        if code > remote:
            retained(releases, code)
        with open(os.environ["GITHUB_OUTPUT"], "a") as out:
            print(f"code={code}", file=out)
            print(f"version_name={version_name}", file=out)
        print(f"Play maximum {remote}, reserved {code} ({version_name})")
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
    command = sys.argv[1]
    if command == "resolve-name":
        print(resolve_name(sys.stdin.read(), os.environ.get("REQUESTED_VERSION_NAME", "")))
    elif command == "apply-version":
        source = GRADLE.read_text()
        if os.environ.get("APPLY_RESERVATION") == "true":
            name = os.environ["RESOLVED_VERSION_NAME"]
            code = int(os.environ["RESERVED_CODE"])
        else:
            name = resolve_name(source, os.environ.get("REQUESTED_VERSION_NAME", ""))
            code = None
        GRADLE.write_text(gradle_source(source, name, code))
    elif command == "retry-code":
        print(retry_code(os.environ["ORIGINAL_RUN"], os.environ.get("REQUESTED_VERSION_NAME", "")))
    else:
        main()
