"""Diagnostic only: English-trained speaker embeddings on fictional Japanese game voices."""
import hashlib,json,os,statistics,sys
from pathlib import Path
import soundfile as sf
import torch
from torchaudio.functional import resample
from speechbrain.inference.speaker import EncoderClassifier
repo, source, ckpt, out=map(Path,sys.argv[1:])
torch.set_num_threads(2)
enc=EncoderClassifier.from_hparams(source=str(ckpt),savedir=str(ckpt),overrides={"pretrained_path":str(ckpt)},run_opts={"device":"cpu"})
def read(path):
 x,sr=sf.read(path,dtype="float32",always_2d=True)
 y=torch.from_numpy(x.mean(axis=1))
 if sr!=16000:y=resample(y,sr,16000)
 # Remove external low level silence but retain natural internal pauses.
 active=torch.where(torch.abs(y)>.007)[0]
 if len(active): y=y[max(0,int(active[0])-500):int(active[-1])+501]
 if len(y)<16000*.7:return None
 return y
def embed(path):
 y=read(path)
 if y is None:return None
 with torch.inference_mode(): val=enc.encode_batch(y.unsqueeze(0)).flatten().float()
 return torch.nn.functional.normalize(val,dim=0)
def center(items):
 x=[x for x in items if x is not None]
 return torch.nn.functional.normalize(torch.stack(x).mean(0),dim=0) if x else None
def sim(a,b): return float(torch.dot(a,b)) if a is not None and b is not None else None
def stat(rows):
 return {"count":len(rows),"median":round(statistics.median(rows),4),"min":round(min(rows),4),"max":round(max(rows),4)} if rows else {"count":0}
manifest=json.loads((repo/"docs/irodori-enemy-rf-manifest.json").read_text())
ledger=json.loads((repo/"docs/irodori-enemy-rf-progress.json").read_text())
groups={}
for r in manifest["rows"]:groups.setdefault(r["speaker"],[]).append(r)
pairs=json.loads((source/"comparison.json").read_text())
def verify(path,sha):assert hashlib.sha256(path.read_bytes()).hexdigest()==sha,path
legacy={}
for pair in pairs:
 sid=pair["speakerId"];old=source/pair["legacyListenFile"];verify(old,pair["legacySha256"])
 extra=[r for r in groups[sid] if r["id"]!=pair["canonicalId"] and r["action"] in ("spawn","defense","skill")]
 extra_embed=[embed(repo/r["path"]) for r in extra]
 legacy[sid]=(embed(old),center(extra_embed),sum(e is not None for e in extra_embed))
# Calibrate with successful RF generations of *another phrase* for known refs.
# The positives demonstrate expected same-reference conditioning, not perceptual identity.
cal=sorted((sid for sid in ledger["references"] if any(r["id"] in ledger["accepted"] for r in groups[sid])))
cal=cal[::max(1,len(cal)//16)][:18]
references={}
for sid in cal:
 f=repo/"docs/irodori-enemy-rf-references"/(sid+".flac")
 verify(f,ledger["references"][sid]["sha256"])
 references[sid]=embed(f)
accepted_scores=[]; negative_scores=[]
for sid in cal:
 for row in groups[sid]:
  rid=row["id"]; entry=ledger["accepted"].get(rid)
  if not entry or row["text"]==ledger["references"][sid]["text"]:continue
  wav=repo/row["path"];verify(wav,entry["sha256"])
  v=embed(wav);same=sim(v,references[sid])
  if same is None:continue
  accepted_scores.append(same)
  negatives=[sim(v,q) for other,q in references.items() if other!=sid and groups[other][0]["gender"]==groups[sid][0]["gender"] and q is not None]
  if negatives:negative_scores.append(max(negatives))
  break
results=[]
for pair in pairs:
 sid=pair["speakerId"];new=source/pair["provisionalListenFile"];verify(new,pair["referenceSha256"])
 v=embed(new);same,own_multi,n=legacy[sid];same_score=sim(v,same);own=sim(v,own_multi)
 negatives=[(sim(v,ms[1]),other) for other,ms in legacy.items() if other!=sid and ms[1] is not None and groups[other][0]["gender"]==groups[sid][0]["gender"] and v is not None]
 negatives.sort(reverse=True)
 best=negatives[0] if negatives else (None,None)
 same_rank=1+sum(score>own for score,_ in negatives) if own is not None and negatives else None
 results.append(dict(speakerId=sid,olderSameLineScore=same_score,olderDifferentLinesScore=own,differentLineAnchors=n,nearestOtherSameGenderScore=best[0],nearestOtherSpeaker=best[1],rankAmongOwnAndOtherSameGender=same_rank,verdict="pending"))
summary=dict(candidates=len(results),scorableDifferentLines=sum(r["rankAmongOwnAndOtherSameGender"] is not None for r in results),
  topOwn=sum(r["rankAmongOwnAndOtherSameGender"]==1 for r in results),calibrationWithinApprovedReference=stat(accepted_scores),calibrationNearestWrongSameGender=stat(negative_scores),
  judgment="Triage only. No scores can approve voice identity or naturalness. ECAPA training language and same-voice synthesis bias affect comparisons.")
out.write_text(json.dumps(dict(summary=summary,speakers=results),indent=2,ensure_ascii=False))
print(json.dumps(summary,ensure_ascii=False))
