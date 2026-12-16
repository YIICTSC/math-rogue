import hashlib,json,sys
from pathlib import Path
from collections import Counter
p=Path(sys.argv[1]); source=json.loads(p.read_text())
rows=[]; flags=Counter()
for c in source["candidates"].values():
 if c["reference_status"]!="approved" or c["classification"]=="candidate_pass":continue
 raw,ogg=c.get("raw",{}),c.get("encoded",{})
 reasons={}
 matches=[]
 for a in raw.get("gaps",[]):
  for b in ogg.get("gaps",[]):
   span=min(a["end"],b["end"])-max(a["start"],b["start"])
   if span>=.75:
    matches.append({"raw":a,"encoded":b,"shared_seconds":round(span,3)})
 if matches:reasons["same_internal_pause_075s_or_more"]=matches
 if raw.get("clip_fraction",0)>=.001 and ogg.get("clip_fraction",0)>=.001:
  reasons["same_clipping_at_least_01pct"]=[raw["clip_fraction"],ogg["clip_fraction"]]
 if raw.get("tail_after_asr",0)>.55 and ogg.get("tail_after_asr",0)>.55 and abs(raw["last_sound"]-ogg["last_sound"])<=.13:
  reasons["same_audible_tail_over_055_needs_listening"]={side:{k:c[side][k] for k in ("last_sound","tail_after_asr","transcript")} for side in ("raw","encoded")}
 if reasons:
  flags.update(reasons.keys());rows.append({"id":c["id"],"line":c["line"],"raw_sha256":c["raw_sha256"],"encoded_sha256":c["encoded_sha256"],"reasons":reasons})
assert sum(c["reference_status"]=="approved" and c["classification"]!="candidate_pass" for c in source["candidates"].values())==198
rows.sort(key=lambda r:r["id"])
out={"parent":hashlib.sha256(p.read_bytes()).hexdigest(),"source":source["source"],"approved_nonstaged_examined":198,"release_approved":False,"flag_counts":dict(flags),"flagged":rows}
Path(sys.argv[2]).write_text(json.dumps(out,ensure_ascii=False,indent=2)+"\n")
print("ACOUSTIC",json.dumps({"parent":out["parent"],"counts":out["flag_counts"],"groups":{reason:[r["id"] for r in rows if reason in r["reasons"]] for reason in flags}},ensure_ascii=False))
