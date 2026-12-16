"""Paired mechanical QA; scores and transcripts do not grant approval."""
import hashlib,json,math,os,runpy,subprocess,sys
from pathlib import Path
import soundfile as sf
import torch
from torchaudio.functional import resample
from speechbrain.inference.speaker import EncoderClassifier
root,pilot,older,ckpt,output=map(Path,sys.argv[1:]);output.mkdir(parents=True,exist_ok=True)
script=root/"scripts/irodori-enemy-rf.py"
rf=runpy.run_path(str(script))
manifest=json.loads((root/"docs/irodori-enemy-rf-manifest.json").read_text())
rows={r["id"]:r for r in manifest["rows"]}
torch.set_num_threads(2)
model=EncoderClassifier.from_hparams(source=str(ckpt),savedir=str(ckpt),overrides={"pretrained_path":str(ckpt)},run_opts={"device":"cpu"})
def hash_file(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def emb(path):
 x,sr=sf.read(path,dtype="float32",always_2d=True); y=torch.from_numpy(x.mean(axis=1))
 if sr!=16000:y=resample(y,sr,16000)
 active=torch.where(torch.abs(y)>.007)[0]
 if len(active):y=y[max(0,int(active[0])-500):int(active[-1])+501]
 if len(y)<11200:return None
 with torch.inference_mode():v=model.encode_batch(y.unsqueeze(0)).flatten().float()
 return torch.nn.functional.normalize(v,dim=0)
def sim(x,y):return round(float(torch.dot(x,y)),4) if x is not None and y is not None else None
qa=subprocess.Popen([sys.executable,str(script),"--qa-worker"],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True,bufsize=1)
def inspect(path,text,cap,reading):
 qa.stdin.write(json.dumps(dict(path=str(path),text=text,max_seconds=cap,expected_reading=reading),ensure_ascii=False)+"\n");qa.stdin.flush()
 line=qa.stdout.readline();assert line,"ASR worker exited"
 q=json.loads(line);assert "error" not in q,q
 return q
def compare(path,text,reading,cap,old,same_center,prefix):
 q=inspect(path,text,cap,reading)
 encoded=output/(prefix+".ogg")
 subprocess.run(["ffmpeg","-v","error","-y","-i",str(path),"-af","loudnorm=I=-18:TP=-1.5:LRA=7","-ac","1","-ar","48000","-c:a","libvorbis","-q:a","5",str(encoded)],check=True)
 codec=inspect(encoded,text,cap,reading)
 v=emb(path);e=emb(encoded)
 return dict(raw=q,encoded=codec,rawFitsCap=q["duration"]<=cap,encodedFitsCap=codec["duration"]<=cap,
  cosineDirectLegacy=sim(v,old),cosineOtherLegacyPhrases=sim(v,same_center),encodedCosineDirectLegacy=sim(e,old),encodedCosineOtherLegacyPhrases=sim(e,same_center),
  pairedGate=bool(q["passed"] and codec["passed"]))
records=[]
try:
 for line in (pilot/"index.jsonl").read_text().splitlines():
  it=json.loads(line);rid=it["utteranceId"];r=rows[rid];sid=r["speaker"]
  old_path=pilot/rid/"1-current-game.ogg"; first=older/rid/"3-legacy-anchored-candidate.wav"; new=pilot/it["rawWav"]["path"]
  assert sid==it["speakerId"] and hash_file(new)==it["rawWav"]["sha256"] and hash_file(old_path)==hash_file(root/r["path"])
  aid=it["reference"]["canonicalId"]
  assert rows[aid]["speaker"]==sid and hash_file(root/rows[aid]["path"])==it["reference"]["sourceSha256"]
  anchors=[emb(root/q["path"]) for q in rows.values() if q["speaker"]==sid and q["id"] not in (rid,aid) and q["action"] in ("spawn","defense","skill","attack")]
  valid=[x for x in anchors if x is not None]
  centroid=torch.nn.functional.normalize(torch.stack(valid).mean(0),dim=0) if valid else None
  old=emb(old_path)
  spoken=rf["READING_OVERRIDES"].get(rid,r["text"])
  text=r["text"];reading=it["expectedReading"]
  n=len(rf["normalized"](spoken))+sum("\u4e00"<=c<="\u9fff" for c in spoken)
  cap=round(max(1.25,min(8.5,(.55+n*.14)*1.13)),2)+.35
  a=compare(first,text,reading,cap,old,centroid,rid+"-initial")
  b=compare(new,text,reading,it["capSeconds"],old,centroid,rid+"-legacy-anchored")
  rec=dict(utteranceId=rid,speakerId=sid,oldCapSeconds=cap,newCapSeconds=it["capSeconds"],legacyReferenceRound10=a,legacyReferenceRound11=b,
    alternateLegacyPhrases=len(valid),verdict="pending")
  records.append(rec)
  print(json.dumps(dict(id=rid,oldGate=a["pairedGate"],newGate=b["pairedGate"],oldDirect=a["cosineDirectLegacy"],newDirect=b["cosineDirectLegacy"],
    oldOther=a["cosineOtherLegacyPhrases"],newOther=b["cosineOtherLegacyPhrases"],oldHear=a["raw"]["transcript"],newHear=b["raw"]["transcript"],
    oldTail=round(a["encoded"]["tail_after_asr"],2),newTail=round(b["encoded"]["tail_after_asr"],2)),ensure_ascii=False),flush=True)
finally:
 qa.terminate();qa.wait()
assert len(records)==2
(output/"comparison-report.json").write_text(json.dumps(records,ensure_ascii=False,indent=2),encoding="utf-8")
print(json.dumps(dict(pairs=len(records),oldPass=sum(x["legacyReferenceRound10"]["pairedGate"] for x in records),newPass=sum(x["legacyReferenceRound11"]["pairedGate"] for x in records),approved=0)))
