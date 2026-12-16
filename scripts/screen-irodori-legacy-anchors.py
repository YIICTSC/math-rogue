"""Rank existing in-game anchor candidates; never approve or overwrite source."""
import hashlib,json,sys,unicodedata
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
from pykakasi import kakasi
root,pair_path,out=map(Path,sys.argv[1:])
m=json.loads((root/"docs/irodori-enemy-rf-manifest.json").read_text())
pairs=json.loads((pair_path/"comparison.json").read_text())
out.mkdir(parents=True,exist_ok=True)
model=WhisperModel("medium",device="cpu",compute_type="int8",cpu_threads=4,num_workers=1)
kk=kakasi()
def normal(text):
 return "".join(c for c in unicodedata.normalize("NFKC",text) if unicodedata.category(c)[0] not in "PZSC")
def hira(s):return normal("".join(x["hira"] for x in kk.convert(s)))
def metric(r):
 p=root/r["path"]; x,sr=sf.read(p,dtype="float32",always_2d=True); x=x.mean(axis=1)
 if sr!=16000:
  from math import gcd
  g=gcd(sr,16000);x=resample_poly(x,16000//g,sr//g)
 rms=np.sqrt(np.mean(x[:len(x)//320*320].reshape(-1,320)**2,axis=1))
 peak=float(np.max(np.abs(x))); clip=float(np.mean(np.abs(x)>=.999))
 peak_rms=float(np.max(rms)); active=np.where(rms>=max(.0056,peak_rms*.1))[0]
 if not len(active):return x,{"reason":"no-speech-level-audio","durationMs":round(len(x)/16)}
 left,right=int(active[0]),int(active[-1])+1
 speech_sec=(right-left)*.02
 core=rms[active]
 margins=np.concatenate((rms[:left],rms[right:]))
 snr=float(20*np.log10(max(1e-8,np.median(core))/max(1e-6,np.percentile(margins,75)))) if len(margins)>=4 else None
 lead=left*.02; tail=(len(rms)-right)*.02
 flags=[]
 if not 1.05<=speech_sec<=6:flags.append("speech-span")
 if snr is None or snr<18:flags.append("noise-floor-unavailable-or-low-contrast")
 if clip>=.001 or peak>.999:flags.append("clipping")
 if tail>.55 or lead>.48:flags.append("outer-gap")
 if len(core)/(right-left)<.57:flags.append("too-sporadic")
 return x,dict(durationMs=round(len(x)/16),activeMs=round(speech_sec*1000),snrProxyDb=round(snr,2) if snr is not None else None,
  leadMs=round(lead*1000),tailMs=round(tail*1000),peak=peak,clipFraction=clip,activeFraction=len(core)/(right-left),
  flags=flags,trimStart=left*320,trimEnd=right*320)
report=[]
for known in pairs:
 sid=known["speakerId"]; scored=[]
 for r in [r for r in m["rows"] if r["speaker"]==sid]:
  x,d=metric(r)
  scored.append((r,x,d))
 qualified=[]
 for r,x,d in sorted(scored,key=lambda z:-(z[2].get("snrProxyDb") or 0)):
  if d.get("reason") or d["flags"]:continue
  segs,_=model.transcribe(x,language="ja",beam_size=4,temperature=0,condition_on_previous_text=False,word_timestamps=True,vad_filter=True)
  segs=list(segs);txt="".join(z.text for z in segs);words=[w for z in segs for w in (z.words or [])]
  exact=bool(words) and (normal(txt)==normal(r["text"]) or hira(txt)==hira(r["text"]))
  after=max(0,d["trimEnd"]/16000-max((w.end for w in words),default=0))
  before=max(0,min((w.start for w in words),default=0)-d["trimStart"]/16000)
  d.update(dict(asr=txt,transcriptExact=exact,postWordMs=round(after*1000),preWordMs=round(before*1000)))
  if exact and after<=.30 and before<=.28:
   qualified.append((r,x,d))
  if len(qualified)>=2:break
 for i,(r,x,d) in enumerate(qualified):
  audio=x[max(0,d["trimStart"]-960):min(len(x),d["trimEnd"]+960)]
  f=out/f"{sid}-{i+1}.wav";sf.write(f,audio,16000,subtype="PCM_16")
  d.update(dict(wav=f.name,wavSha256=hashlib.sha256(f.read_bytes()).hexdigest(),
   sourceSha256=hashlib.sha256((root/r["path"]).read_bytes()).hexdigest()))
 report.append(dict(speakerId=sid,acceptedReference=False,qualified=[r["id"] for r,_,_ in qualified],
  candidates=[dict(id=r["id"],path=r["path"],canonicalText=r["text"],**d) for r,_,d in scored]))
 print(json.dumps({"speaker":sid,"eligible":len(qualified),"qualified":[r["id"] for r,_,_ in qualified]},ensure_ascii=False),flush=True)
(out/"legacy-screen.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
print(json.dumps(dict(speakers=len(report),qualifyingSpeakers=sum(bool(x["qualified"]) for x in report),anchorCandidates=sum(len(x["qualified"]) for x in report),humanEffectsReview="not performed; acoustic checks alone cannot prove no background processing")))
