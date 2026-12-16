"""Shorten only the measured quiet center of one unapproved HS43 skill clip."""
import hashlib,json,math,os,runpy,subprocess,sys,wave
from pathlib import Path
import numpy as np
root,initial,latest,qa_report,out=map(Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True)
rid="vacation-hs_43-skill"
raw=latest/rid/"3-legacy-anchored-candidate.wav"
old=initial/rid/"3-legacy-anchored-candidate.wav"
report=next(x for x in json.loads((qa_report/"comparison-report.json").read_text()) if x["utteranceId"]==rid)
ids={x["utteranceId"]:x for x in (json.loads(l) for l in (latest/"index.jsonl").read_text().splitlines())}
it=ids[rid]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(raw)==it["rawWav"]["sha256"]
with wave.open(str(raw),"rb") as f:
 params=f.getparams()
 assert params.nchannels==1 and params.sampwidth==2 and params.framerate>=16000
 pcm=f.readframes(params.nframes)
sr=params.framerate
x=np.frombuffer(pcm,dtype="<i2").astype(np.float64)/32768
gap=max(report["legacyReferenceRound11"]["raw"]["gaps"],key=lambda a:a["end"]-a["start"])
gap_start,gap_end=gap["start"],gap["end"]
qa_words=report["legacyReferenceRound11"]["raw"]["words"]
gate={"oldRawSha256":sha(raw),"qaGapSeconds":gap,"outcome":"held","reasonCodes":[],"noApproval":True}
guard=.135
# Use only the center of the exact detected gap and never touch any ASR word,
# with the independent very-quiet window checked in 10 ms peak/RMS blocks.
outside=[w for w in qa_words if w["end"]<=gap_start+.055]
after=[w for w in qa_words if w["start"]>=gap_end-.055]
if not outside or not after:gate["reasonCodes"].append("adjacent-vocal-timing-unavailable")
left=max(gap_start+guard,max((w["end"] for w in outside),default=gap_start)+.115)
right=min(gap_end-guard,min((w["start"] for w in after),default=gap_end)-.115)
a,b=int(math.ceil(left*sr)),int(math.floor(right*sr))
margin=int(.030*sr)
if b-a<int(.090*sr):gate["reasonCodes"].append("less-than-90ms-safe-center")
if a-margin<0 or b+margin>len(x):gate["reasonCodes"].append("clip-edge")
if not gate["reasonCodes"]:
 frame=max(1,int(.010*sr))
 levels=[(float(np.max(np.abs(x[i:min(b+margin,i+frame)]))),float(np.sqrt(np.mean(x[i:min(b+margin,i+frame)]**2)))) for i in range(a-margin,b+margin,frame)]
 max_peak=max(v[0] for v in levels);max_rms=max(v[1] for v in levels)
 gate.update(dict(maxPeak=max_peak,maxRms=max_rms,quietPeakLimit=.01259,quietRmsLimit=.00562))
 if max_peak>.01259 or max_rms>.00562:gate["reasonCodes"].append("safe-span-not-quiet-enough")
if gate["reasonCodes"]:
 (out/"hold.json").write_text(json.dumps(gate,ensure_ascii=False,indent=2))
 print("GUARD",json.dumps(gate,ensure_ascii=False));sys.exit(0)
# Choose sample boundaries close to zero within ±5 ms inside the proven quiet span.
r=max(1,int(.005*sr))
a+=int(np.argmin(np.abs(x[a:a+r])))
b-=int(np.argmin(np.abs(x[b-r:b][::-1])))
before=pcm[:a*2];after_bytes=pcm[b*2:]
raw_out=out/"hs43-skill-derived.wav"
with wave.open(str(raw_out),"wb") as f:
 f.setparams(params);f.writeframes(before+after_bytes)
with wave.open(str(raw_out),"rb") as f:check=f.readframes(f.getnframes())
assert check[:len(before)]==before and check[len(before):]==after_bytes
gate.update(dict(outcome="derived-unapproved",cutFrom=a/sr,cutTo=b/sr,removedMs=round(1000*(b-a)/sr),
 originalLeftGuardMs=round(1000*(a/sr-gap_start)),originalRightGuardMs=round(1000*(gap_end-b/sr)),
 unchangedPrefixSha256=hashlib.sha256(before).hexdigest(),unchangedSuffixSha256=hashlib.sha256(after_bytes).hexdigest(),
 previousRawSha256=sha(old),derivedRawSha256=sha(raw_out)))
print("GUARD",json.dumps(gate,ensure_ascii=False),flush=True)
script=root/"scripts/irodori-enemy-rf.py"
p=subprocess.Popen([sys.executable,str(script),"--qa-worker"],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True,bufsize=1)
def inspect(f,cap):
 p.stdin.write(json.dumps(dict(path=str(f),text=it["text"],expected_reading=it["expectedReading"],max_seconds=cap),ensure_ascii=False)+"\n");p.stdin.flush()
 line=p.stdout.readline();assert line
 z=json.loads(line);assert "error" not in z,z
 return z
try:
 checks={}
 for name,path,cap in (("r10",old,report["oldCapSeconds"]),("r11",raw,report["newCapSeconds"]),("derived",raw_out,report["newCapSeconds"])):
  ogg=out/(name+".ogg")
  subprocess.run(["ffmpeg","-v","error","-y","-i",str(path),"-af","loudnorm=I=-18:TP=-1.5:LRA=7","-ac","1","-ar","48000","-c:a","libvorbis","-q:a","5",str(ogg)],check=True)
  q=inspect(path,cap);e=inspect(ogg,cap)
  checks[name]=dict(cap=cap,raw=q,encoded=e,rawSHA256=sha(path),encodedSHA256=sha(ogg),rawPass=q["passed"],encodedPass=e["passed"])
  print("CHECK",json.dumps(dict(take=name,cap=cap,rawPass=q["passed"],encodedPass=e["passed"],rawSeconds=q["duration"],encodedSeconds=e["duration"],
    rawExact=q["exact"],encodedExact=e["exact"],rawGaps=q["gaps"],encodedGaps=e["gaps"],rawTail=q["tail_after_asr"],encodedTail=e["tail_after_asr"]),ensure_ascii=False),flush=True)
finally:p.terminate();p.wait()
(out/"comparison.json").write_text(json.dumps(dict(utteranceId=rid,guard=gate,checks=checks,verdict="pending"),ensure_ascii=False,indent=2))
