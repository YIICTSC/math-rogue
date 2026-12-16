"""Report possible game-runtime truncation, separately from RF content QA."""
import argparse
from collections import Counter
import json
from pathlib import Path


def summarize(report):
    items=[]
    narrow=[]
    for row in report["candidates"].values():
        id=row["id"]
        info=row.get("encoded",{})
        if "duration" not in info:
            continue
        # Defaults only; use the actual per-path game caller and playback
        # observed in a browser for the subsequent release QA.
        cap=7.5 if id.startswith("vacation-") else 2.6
        word_end=max((w["end"] for w in info.get("words",[]) if isinstance(w.get("end"),(int,float))), default=0)
        audible_end=info.get("last_sound",0)
        duration=info["duration"]
        found=[]
        if word_end>cap:
            found.append("asr_word_ends_after_default_window")
        if audible_end>cap:
            found.append("audible_activity_after_default_window")
        if not found and duration>cap:
            found.append("container_long_but_no_measured_audible_overrun")
        if row["classification"]=="candidate_pass" and row.get("reference_status")=="approved" and max(word_end,audible_end,0)<=cap-.10:
            signals=[row.get("raw",{}),info]
            if all(m.get("exact") and m.get("tail_after_asr",99)<=.12 and m.get("words")
                   and min((w.get("probability") or 0) for w in m["words"])>=.6 for m in signals):
                narrow.append({"id":id,"encoded_sha256":row["encoded_sha256"],"line":row["line"],"raw_transcript":row["raw"]["transcript"],
                               "encoded_transcript":info["transcript"],"last_word":word_end,"last_sound":audible_end,"cap":cap})
        if found:
            items.append({"id":id,"duration_seconds":duration,"last_measured_audible_seconds":audible_end,
                          "last_asr_word_end_seconds":word_end,"default_window_seconds":cap,"flags":found,
                          "reference_status":row.get("reference_status"),"classification":row["classification"]})
    return {"policy":"Diagnostic only. Use a verified caller override/actual playback before considering clearance.",
            "flag_counts":dict(Counter(t for row in items for t in row["flags"])),
            "flagged_unique_ids":len({row["id"] for row in items}),
            "flagged":sorted(items,key=lambda row:row["id"]),
            "conservative_listening_shortlist":sorted(narrow,key=lambda row:row["id"])}


if __name__=="__main__":
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("report",type=Path)
    ap.add_argument("--out",type=Path,required=True)
    args=ap.parse_args()
    report=json.loads(args.report.read_text(encoding="utf-8"))
    result=summarize(report)
    args.out.write_text(json.dumps(result,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
    print(json.dumps({k:v for k,v in result.items() if k!="flagged"},ensure_ascii=False))
