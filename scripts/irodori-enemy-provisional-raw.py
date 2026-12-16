"""Read-only provisional synthesis for missing fictional-character references."""
import argparse, hashlib, json, os, runpy, sys, wave
from pathlib import Path
rf=runpy.run_path(str(Path(__file__).with_name("irodori-enemy-rf.py")))
arg=argparse.ArgumentParser()
arg.add_argument("--cohort",required=True,choices=["smoke","bulk"])
arg.add_argument("--shard",type=int,default=0)
arg.add_argument("--plan",action="store_true")
arg.add_argument("--upstream",type=Path)
arg.add_argument("--out",type=Path,default=Path("provisional-raw"))
a=arg.parse_args()
manifest,groups,_=rf["validate"]()
ledger=json.loads(rf["LEDGER"].read_text(encoding="utf-8"))
missing=sorted(s for s,g in groups.items() if s not in ledger["references"] and not any(r["id"] in ledger["accepted"] for r in g))
assert len(missing)==18,(len(missing),missing)
assert all(len(groups[s])==6 for s in missing)
speakers=missing[:2] if a.cohort=="smoke" else missing[2:][a.shard::3]
assert speakers and 0<=a.shard<3
print(f"Provisional only: {len(speakers)} references, {sum(len(groups[s]) for s in speakers)} raw lines, {speakers}",flush=True)
if a.plan: sys.exit(0)
out=a.out.resolve()
out.mkdir(parents=True,exist_ok=True)
assert a.upstream and rf["run"](["git","rev-parse","HEAD"],cwd=a.upstream,capture_output=True,text=True).stdout.strip()==rf["UPSTREAM"]
sys.path.insert(0,str(a.upstream.resolve()))
from huggingface_hub import snapshot_download
from irodori_tts.inference_runtime import InferenceRuntime, RuntimeKey, SamplingRequest, save_wav
checkpoint=Path(rf["pinned_model_snapshot"](snapshot_download))/"model.safetensors"
rr=InferenceRuntime.from_key(RuntimeKey(checkpoint=str(checkpoint),model_device="cpu",codec_device="cpu",model_precision="fp32",codec_precision="fp32"))
prefix="台詞のみを自然に発声。語尾を明瞭に言い切る。BGMや残響のないスタジオ録音。"
round_id=9
def jsonl(path,row):
    with (out/path).open("a",encoding="utf-8") as f: f.write(json.dumps(row,ensure_ascii=False)+"\n")
def speak(row,seed,outpath,ref=None):
    text=rf["READING_OVERRIDES"].get(row["id"],row["text"])
    gender="男性" if row["gender"]=="male" else "女性"
    cap=rf["SPECIAL"].get(row["speaker"]) or f'{gender}の架空のアニメRPGキャラクター。役柄は{row["role"]}。外見は{row["appearance"]}。役柄に合う年齢感と声の高さ、明瞭な日本語。'
    caption=cap+prefix
    if ref: caption+=rf["DIRECTION"][row["action"]]+rf["DELIVERY_CUES"].get(row["id"],"")
    n=len(rf["normalized"](text));kanji=sum(1 for c in text if "\u4e00"<=c<="\u9fff")
    sec=round(max(1.25,min(8.5,(.55+(n+kanji)*.14)*1.13)),2)
    request=SamplingRequest(text=text,caption=caption,no_ref=ref is None,ref_wav=str(out/ref) if ref else None,
        seconds=sec,num_steps=40,cfg_scale_text=3.0,cfg_scale_caption=3.0,cfg_scale_speaker=5.0 if ref else 0.0,
        cfg_guidance_mode="independent",seed=seed,trim_tail=True,context_kv_cache=True)
    result=rr.synthesize(request,log_fn=None)
    path=out/outpath; path.parent.mkdir(parents=True,exist_ok=True)
    save_wav(path,result.audio,result.sample_rate)
    with wave.open(str(path),"rb") as wav: ms=round(wav.getnframes()/wav.getframerate()*1000)
    assert ms>0 and path.stat().st_size>44
    return {"path":outpath,"sha256":hashlib.sha256(path.read_bytes()).hexdigest(),"bytes":path.stat().st_size,"durationMs":ms}
repo={"sourceCommit":os.environ.get("GITHUB_SHA",""),"runId":os.environ.get("GITHUB_RUN_ID",""),"version":1}
for speaker in speakers:
    items=groups[speaker]
    # Alternate canonical anchor rather than repeating the prior spawn source.
    anchor=min((r for r in items if r["action"] in ("defense","skill","attack")),key=lambda r:abs(len(rf["normalized"](r["text"]))-15))
    aid=rf["seed"](f"provisional-v1-anchor-{speaker}-{round_id}")
    ref=f"references/{speaker}/{round_id}-{aid}.wav"
    raw=speak(anchor,aid,ref)
    jsonl("references.jsonl",dict(repo,utteranceId=anchor["id"],speakerId=speaker,round=round_id,seed=aid,text=anchor["text"],rawWav=raw,verdict="pending",reasonCodes=["PROVISIONAL_REFERENCE"]))
    for row in items:
        rid=row["id"];seed=rf["seed"](f"provisional-v1-{rid}-{round_id}")
        raw=speak(row,seed,f"raw/{rid}/{round_id}-{seed}.wav",ref)
        jsonl("index.jsonl",dict(repo,utteranceId=rid,speakerId=speaker,round=round_id,seed=seed,text=row["text"],rawWav=raw,
          gameplayOgg=None,asr=None,verdict="pending",reasonCodes=["PROVISIONAL_REFERENCE"],referenceWav=ref))
    print(f"RAW_READY {speaker} 6",flush=True)
