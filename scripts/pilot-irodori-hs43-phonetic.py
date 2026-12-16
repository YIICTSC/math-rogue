"""Only local legacy anchors passing the independent signal/transcript screen are eligible."""
import hashlib,json,os,runpy,shutil,sys,wave
from pathlib import Path
repo,screen,first,upstream,out=map(Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True)
rf=runpy.run_path(str(repo/"scripts/irodori-enemy-rf.py"))
m=json.loads((repo/"docs/irodori-enemy-rf-manifest.json").read_text());rows={r["id"]:r for r in m["rows"]}
index={}
for f in first.rglob("index.jsonl"):
 for l in f.read_text().splitlines():
  a=json.loads(l);index[a["utteranceId"]]=f.parent/a["rawWav"]["path"],a["rawWav"]["sha256"]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
candidates=[]
for speaker in json.loads((screen/"legacy-screen.json").read_text()):
 selected=[r for r in speaker["candidates"] if r["id"] in speaker["qualified"]
   and r.get("transcriptExact") is True and r.get("activeMs",0)>=1250
   and r.get("snrProxyDb",0)>=22 and r.get("postWordMs",999)<=250 and r.get("preWordMs",999)<=250 and not r.get("flags")]
 if selected and speaker["speakerId"]=="ENEMY_VACATION_HS_43":candidates.append((speaker["speakerId"],max(selected,key=lambda d:d["snrProxyDb"])))
candidates=sorted(candidates,key=lambda p:(-p[1]["snrProxyDb"],p[0]))[:2]
if not candidates:
 (out/"no-eligible-anchors.json").write_text(json.dumps({"status":"no strong enough existing anchors; not synthesized"}))
 sys.exit(0)
lines={"vacation-hs_43-skill":"れんぞくフラッシュ、けっていてきしゅんかんをおさえる！","vacation-hs_43-spawn":"そのかおいいね、ごうがいのいちめん、きまりだ。"}
assert rf["run"](["git","rev-parse","HEAD"],cwd=upstream,capture_output=True,text=True).stdout.strip()==rf["UPSTREAM"]
sys.path.insert(0,str(upstream))
from huggingface_hub import snapshot_download
from irodori_tts.inference_runtime import InferenceRuntime,RuntimeKey,SamplingRequest,save_wav
ckpt=Path(rf["pinned_model_snapshot"](snapshot_download))/"model.safetensors"
runtime=InferenceRuntime.from_key(RuntimeKey(checkpoint=str(ckpt),model_device="cpu",codec_device="cpu",model_precision="fp32",codec_precision="fp32"))
items=[]
for sid,anchor in candidates:
 ref=screen/anchor["wav"];original=repo/anchor["path"]
 assert sha(ref)==anchor["wavSha256"] and sha(original)==anchor["sourceSha256"]
 pool=[r for r in rows.values() if r["speaker"]==sid and r["id"]!=anchor["id"]]
 selected=[r for r in pool if r["id"] in lines]
 assert len(selected)==2
 for row in selected:
  rid=row["id"];t=lines.get(rid)
  if t is None:continue
  gender="男性" if row["gender"]=="male" else "女性"
  c=f'{gender}の架空のアニメRPGキャラクター。役柄は{row["role"]}。{rf["DIRECTION"][row["action"]]}日本語の台詞のみ。自然にはきはきと、一息で言い切って、途中に長い間を作らない。BGMや残響なし。'
  secs={"vacation-hs_43-skill":3.88,"vacation-hs_43-spawn":3.33}[rid]
  seed=rf["seed"](f"legacy-provisional-pilot-r11-{rid}")
  req=SamplingRequest(text=t,caption=c,no_ref=False,ref_wav=str(ref),seconds=secs,num_steps=40,cfg_scale_text=3.0,
    cfg_scale_caption=3.0,cfg_scale_speaker=5.0,cfg_guidance_mode="independent",seed=seed,trim_tail=True,context_kv_cache=True)
  res=runtime.synthesize(req,log_fn=None);p=out/rid;p.mkdir();raw=p/"3-legacy-anchored-candidate.wav";save_wav(raw,res.audio,res.sample_rate)
  old=repo/row["path"]; first_file,first_sha=index[rid]; assert sha(first_file)==first_sha
  shutil.copyfile(old,p/"1-current-game.ogg");shutil.copyfile(first_file,p/"2-synthetic-anchor-candidate.wav")
  with wave.open(str(raw),"rb") as w:duration=round(w.getnframes()/w.getframerate()*1000)
  items.append(dict(version=1,utteranceId=rid,speakerId=sid,round=11,seed=seed,sourceCommit=os.getenv("GITHUB_SHA"),runId=os.getenv("GITHUB_RUN_ID"),text=row["text"],expectedReading=t,capSeconds=secs+.35,
    rawWav={"path":str(raw.relative_to(out)),"sha256":sha(raw),"bytes":raw.stat().st_size,"durationMs":duration},gameplayOgg=None,asr=None,verdict="pending",
    reasonCodes=["LEGACY_PROVISIONAL_REFERENCE","LISTENING_REQUIRED"],reference={"canonicalId":anchor["id"],"sourceSha256":sha(original),"wavSha256":sha(ref),"snrProxyDb":anchor["snrProxyDb"]}))
  (out/"index.jsonl").write_text("".join(json.dumps(x,ensure_ascii=False)+"\n" for x in items))
print(json.dumps(dict(legacyAnchoredCandidates=len(items),speakers=len(candidates),approved=0)))
