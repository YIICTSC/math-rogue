"""Offline second-pass QA for an already generated, complete RF voice batch.
No in-game audio, accepted manifest, or production ledger is written.
"""
import argparse
import hashlib
import json
import re
import runpy
import subprocess
import sys
import unicodedata
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
QA_VERSION = "bulk-qa-1"
PIPELINE = Path(__file__).with_name("irodori-enemy-rf.py")
DEFAULT_MANIFEST = ROOT / "docs/irodori-enemy-rf-manifest.json"
DEFAULT_ACCEPTED = ROOT / "docs/irodori-enemy-release-580.json"

# Whole local phrases only. We never remove digits or swallow a missing unit.
COUNTERS = (
    (r"(?<![0-9一二三四五六七八九十百千])(?:100|百)\s*本", "ひゃっぽん"),
    (r"(?<![0-9一二三四五六七八九十百千])(?:10|十)\s*(?:メートル|m)(?![A-Za-z])", "じゅうめーとる"),
)
FINAL_INTERJECTION = re.compile(r"(^|[、，。！？!?…\s])((?:せい|とりゃ|は|く|ぐ|う|や|え|ふ|あ|お|な|ち|きゃ|ひゃ|ぎゃ))(?:っ|ッ)(?=[、，。！？!?…\s]|$)")


def canon(text, kk, interjections=False):
    text = unicodedata.normalize("NFKC", text).lower()
    for pattern, reading in COUNTERS:
        text = re.sub(pattern, reading, text)
    if interjections:
        text = FINAL_INTERJECTION.sub(r"\1\2", text)
    hira = "".join(piece["hira"] for piece in kk.convert(text))
    return "".join(c for c in hira if unicodedata.category(c)[0] not in "PZSC")


def classify(metrics, expected, kk):
    if "error" in metrics or not metrics.get("words"):
        return "unreadable_or_no_speech"
    if not 0.25 <= metrics["duration"] <= metrics["max_seconds"] or metrics["rms"] <= .001 or metrics["clip_fraction"] >= .001:
        return "bad_audio_level_or_duration"
    if metrics.get("gaps"):
        return "internal_silence"
    if metrics["tail_after_asr"] > .55:
        return "extra_sound_tail"
    actual = metrics.get("transcript", "")
    expected_norm = canon(expected, kk)
    actual_norm = canon(actual, kk)
    if metrics["tail_after_asr"] > .25:
        return "listen_tail"
    if any((w.get("probability") or 0) < .28 for w in metrics["words"]):
        return "listen_low_asr_confidence"
    if metrics.get("exact") or expected_norm and expected_norm == actual_norm:
        return "pass_reading"
    if actual_norm and canon(actual, kk, True) == canon(expected, kk, True):
        return "listen_terminal_interjection"
    if expected_norm and actual_norm.startswith(expected_norm) and len(actual_norm) > len(expected_norm):
        return "extra_recognized_speech"
    return "listen_reading_mismatch"


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def atomic_json(path, body):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(body, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    tmp.replace(path)


def prepared_candidates(index_files, needed, rows, revision, upstream):
    sets = {}
    for path in index_files:
        payload = load(path)
        if payload.get("version") != 1 or payload.get("unverified") is not True or payload.get("revision") != revision or payload.get("upstream") != upstream:
            raise ValueError(f"Unexpected raw index provenance: {path}")
        for item in payload["outputs"]:
            rid = item["id"]
            if rid not in needed:
                continue
            row = rows[rid]
            name = item["file"]
            wav = path.parent / name
            if Path(name).name != name or not re.fullmatch(re.escape(rid) + r"(?:-r[0-9]+-[0-9]+)?\.wav", name):
                raise ValueError(f"Unsafe/noncanonical filename: {name}")
            if item["text"] != row["text"] or item["speaker"] != row["speaker"]:
                raise ValueError(f"Voice identity or expected line differs for {rid}: {path}")
            budget = item["max_seconds"]
            if not isinstance(budget, (int, float)) or not .25 <= budget <= 10:
                raise ValueError(f"Invalid duration budget: {rid}")
            if not wav.is_file() or wav.is_symlink() or sha(wav) != item["raw_sha256"]:
                raise ValueError(f"Missing or altered raw WAV: {wav}")
            key = (rid, item["raw_sha256"])
            previous = sets.get(key)
            if previous and previous[1]["max_seconds"] != budget:
                raise ValueError(f"Conflicting duration metadata: {rid}")
            sets[key] = (wav, item)
    return sets


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--index", type=Path, nargs="+", required=True, help="raw-index.json from all downloaded shards")
    ap.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST)
    ap.add_argument("--accepted", type=Path, default=DEFAULT_ACCEPTED, help="Read-only accepted list; the 580 audio files remain untouched")
    ap.add_argument("--out", type=Path, required=True, help="Dedicated staging folder outside public/")
    ap.add_argument("--asr-python", type=Path, default=Path(sys.executable), help="Python containing numpy, faster-whisper, pykakasi")
    ap.add_argument("--plan", action="store_true", help="Check counts/provenance without loading ASR")
    args = ap.parse_args()
    args.out = args.out.resolve()
    if args.out == ROOT or args.out.is_relative_to(ROOT / "public") or args.out.is_relative_to(ROOT / "docs") or args.out.is_relative_to(ROOT / "src"):
        ap.error("choose a dedicated temporary staging directory, not a source or release directory")
    constants = runpy.run_path(str(PIPELINE))
    manifest = load(args.manifest)
    rows = {row["id"]: row for row in manifest["rows"]}
    accepted = load(args.accepted)["accepted"]
    old = {row["id"] for row in accepted} if isinstance(accepted, list) else set(accepted)
    if len(rows) != 900 or len(old) != 580 or not old <= set(rows):
        raise ValueError("Expected exact 900 line manifest and 580 accepted baseline")
    needed = set(rows) - old
    candidates = prepared_candidates(args.index, needed, rows, constants["REVISION"], constants["UPSTREAM"])
    present = {rid for rid, _ in candidates}
    missing = sorted(needed - present)
    print(f"Raw candidates: {len(candidates)} files, {len(present)}/{len(needed)} distinct remaining lines.", flush=True)
    if missing:
        atomic_json(args.out / "coverage.json", {"complete": False, "missing": missing})
        raise SystemExit("Generate everything first. Missing IDs in coverage.json.")
    atomic_json(args.out / "coverage.json", {"complete": True, "missing": []})
    if args.plan:
        return
    # One resident worker, including for raw and encoded passes. Can resume on
    # process interruption, without reopening old accepted release audio.
    from pykakasi import kakasi
    kk = kakasi()
    expected_for = {**constants["READING_OVERRIDES"], **constants["QA_ONLY_READINGS"]}
    report_path = args.out / "quality-report.json"
    source = {"qa": QA_VERSION, "manifest": sha(args.manifest), "accepted": sha(args.accepted), "model": constants["REVISION"],
              "rules": sha(Path(__file__)), "worker": sha(PIPELINE)}
    data = load(report_path) if report_path.exists() else {"source": source, "candidates": {}}
    if data["source"] != source:
        raise ValueError("Report provenance changed; choose a new output directory")
    stages = args.out / "encoded"
    stages.mkdir(parents=True, exist_ok=True)
    with subprocess.Popen([str(args.asr_python), str(PIPELINE), "--qa-worker"], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, bufsize=1) as worker:
        def inspect(path, canonical, expected, limit):
            worker.stdin.write(json.dumps({"path": str(path), "text": canonical, "expected_reading": expected, "max_seconds": limit}, ensure_ascii=False) + "\n")
            worker.stdin.flush()
            response = worker.stdout.readline()
            if not response:
                raise RuntimeError("QA worker stopped")
            info = json.loads(response)
            info["max_seconds"] = limit
            return info
        try:
            for (rid, digest), (wav, item) in sorted(candidates.items()):
                key = rid + ":" + digest
                row = rows[rid]
                expected = expected_for.get(rid, row["text"])
                limit = item["max_seconds"]
                encoded = stages / (rid + "-" + digest + ".ogg")
                last = data["candidates"].get(key)
                if last and last["max_seconds"] == limit and encoded.is_file() and sha(encoded) == last["encoded_sha256"]:
                    continue
                try:
                    subprocess.run(["ffmpeg","-v","error","-y","-i",str(wav),"-af","loudnorm=I=-18:TP=-1.5:LRA=7","-ac","1","-ar","48000","-c:a","libvorbis","-q:a","5",str(encoded)], check=True, capture_output=True, text=True)
                except subprocess.CalledProcessError as exc:
                    encoded.unlink(missing_ok=True)
                    data["candidates"][key] = {"id":rid,"line":row["text"],"raw_sha256":digest,"encoded_sha256":None,
                        "max_seconds":limit,"classification":"raw_decode_error","error":exc.stderr[-2000:]}
                    atomic_json(report_path,data)
                    continue
                raw = inspect(wav,row["text"],expected,limit)
                final = inspect(encoded,row["text"],expected,limit)
                raw_kind, final_kind = classify(raw,expected,kk), classify(final,expected,kk)
                classification = "candidate_pass" if raw_kind == final_kind == "pass_reading" else ("raw_" + raw_kind if raw_kind != "pass_reading" else "encoded_" + final_kind)
                data["candidates"][key] = {"id":rid,"line":row["text"],"expected_reading":expected,"reference_sha256":item["reference_sha256"],
                    "attempt_key":item["attempt_key"],"raw_sha256":digest,"encoded_sha256":sha(encoded),
                    "max_seconds":limit,"raw_classification":raw_kind,"encoded_classification":final_kind,
                    "classification":classification,"raw":raw,"encoded":final}
                atomic_json(report_path,data)
        finally:
            worker.stdin.close()
    current = [data["candidates"][rid + ":" + digest] for rid, digest in candidates]
    stage_pass = sorted({x["id"] for x in current if x["classification"] == "candidate_pass"})
    atomic_json(args.out / "summary.json", {"provenance":source,"pending_total":len(needed),"candidate_count":len(current),
        "staged_pass_ids":stage_pass,"review_or_regenerate_ids": sorted(needed-set(stage_pass)),
        "classification_counts":Counter(x["classification"] for x in current),
        "release_approved":False})
    print(f"QA ended: {len(stage_pass)}/{len(needed)} staged, not adopted.",flush=True)


if __name__ == "__main__":
    main()
