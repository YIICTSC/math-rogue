"""Read-only triage over already evaluated Irodori RF WAV/OGG measurements."""
import hashlib
import json
import re
import sys
import unicodedata
from collections import Counter
from pathlib import Path

from pykakasi import kakasi

PATTERNS = (
    (re.compile(r"(?<![0-9一二三四五六七八九十百千])(?:100|百)\s*本"), "ひゃっぽん"),
    (re.compile(r"(?<![0-9一二三四五六七八九十百千])(?:10|十)\s*(?:メートル|m)(?![A-Za-z])"), "じゅうめーとる"),
)
INITIAL_CRY = re.compile(r"^\s*(てや|とりゃ|せい|く|ぐ|は|や|う|お|あ|ひゃ|きゃ|ぎゃ)[っッ]?(?=[、，。！？!?…\s])")
KK = kakasi()

def norma(s, numeric=False, cry=False):
    s = unicodedata.normalize("NFKC", s).lower()
    if numeric:
        for pattern, replacement in PATTERNS:
            s = pattern.sub(replacement, s)
    if cry:
        s = INITIAL_CRY.sub(r"\1", s)
    s = "".join(piece["hira"] for piece in KK.convert(s))
    return "".join(c for c in s if unicodedata.category(c)[0] not in "PZSC")

def canonical_features(metrics, expected, budget):
    transcript = metrics.get("transcript", "")
    flags = []
    if "error" in metrics or not metrics.get("words"):
        flags.append("unreadable_or_no_speech")
    if metrics.get("duration", 0) < .25:
        flags.append("too_short")
    if metrics.get("duration", 0) > budget:
        flags.append("over_budget")
    if metrics.get("rms", 0) <= .001:
        flags.append("too_quiet")
    if metrics.get("clip_fraction", 0) >= .001:
        flags.append("clipping")
    if metrics.get("gaps"):
        flags.append("internal_gap")
    tail = metrics.get("tail_after_asr", 0)
    if tail > .55:
        flags.append("long_tail")
    elif tail > .25:
        flags.append("tail_review")
    if any((w.get("probability") or 0) < .28 for w in metrics.get("words", [])):
        flags.append("low_word_confidence")
    ref, actual = norma(expected), norma(transcript)
    equal = bool(ref) and ref == actual
    numeric = bool(ref) and not equal and norma(expected, numeric=True) == norma(transcript, numeric=True)
    cry = bool(ref) and not equal and bool(INITIAL_CRY.match(expected)) and bool(INITIAL_CRY.match(transcript)) and norma(expected, numeric=True, cry=True) == norma(transcript, numeric=True, cry=True)
    if actual and not (equal or numeric or cry):
        if ref and (actual.startswith(ref) or actual.endswith(ref)) and len(actual) > len(ref):
            flags.append("possible_extra_recognized_words")
        flags.append("other_reading_difference")
    if not actual:
        flags.append("empty_transcript")
    return {"flags": flags, "equal":equal, "numeric_only":numeric, "initial_cry_only":cry, "transcript":transcript,
            "reading":actual, "normalized_numeric":norma(transcript,numeric=True),
            "duration":metrics.get("duration"), "tail":tail,
            "min_word_confidence":min((w.get("probability") or 0 for w in metrics.get("words", [])),default=None)}

HARD={"unreadable_or_no_speech","too_short","over_budget","too_quiet","clipping","internal_gap","long_tail","empty_transcript","possible_extra_recognized_words"}
READABLE_FOR_RECHECK={"equal","numeric_only","initial_cry_only"}
p=Path(sys.argv[1])
source=json.loads(p.read_text())
assert len(source["candidates"])==320, "Not the complete 320-file batch"
items=[]; groups=Counter(); flags=Counter(); buckets={}
for item in source["candidates"].values():
    if item["reference_status"]!="approved" or item["classification"]=="candidate_pass":
        continue
    eid=item["id"]
    expected=item.get("expected_reading") or item["line"]
    pair={name:canonical_features(item.get(name,{}),expected,item["max_seconds"]) for name in ("raw","encoded")}
    reasons={f for q in pair.values() for f in q["flags"]}
    both_readable=all(any(q[k] for k in READABLE_FOR_RECHECK) for q in pair.values())
    if "possible_extra_recognized_words" in reasons:
        status="P5_possible_extra_words_not_safe"
    elif reasons & HARD:
        status="P4_physical_or_timing_failure"
    elif not both_readable:
        status="P3_recognition_differs_listen_or_rerender"
    elif "tail_review" in reasons:
        status="P2_check_audible_tail"
    elif any(x["initial_cry_only"] for x in pair.values()):
        status="P1_initial_cry_sokuon_listen"
    elif any(x["numeric_only"] for x in pair.values()):
        status="P0_exact_numeric_spelling_only_recheck"
    else:
        status="P0_raw_ogg_reading_agree_recheck"
    groups[status]+=1
    buckets.setdefault(status,[]).append(eid)
    flags.update(reasons)
    items.append({"id":eid,"group":status,"flags":sorted(reasons),"line":item["line"],"expected":expected,
                  "raw_sha256":item["raw_sha256"],"ogg_sha256":item["encoded_sha256"],"analysis":pair})
assert len(items)==198 and len({i["id"] for i in items})==198
out={"source_report_sha256":hashlib.sha256(p.read_bytes()).hexdigest(),"qa_source":source.get("source"),
     "total_analyzed_nonstaged_approved":len(items),"newly_accepted":0,"staged_before":14,
     "provisional_included":0,"group_counts":dict(sorted(groups.items())),
     "independent_flag_counts":dict(flags),"groups":{k:sorted(v) for k,v in sorted(buckets.items())},
     "rows":sorted(items,key=lambda i:(i["group"],i["id"]))}
Path(sys.argv[2]).write_text(json.dumps(out,ensure_ascii=False,indent=2)+"\n")
print(json.dumps({k:v for k,v in out.items() if k not in ("rows","qa_source")},ensure_ascii=False))
