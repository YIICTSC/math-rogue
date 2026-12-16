"""Secondary diagnostics on six previously nonstaged approved-reference RF takes only.
Use a different Whisper checkpoint from the primary run, plus Silero VAD
and independent PCM sound windows. Never modify release audio.
"""
import argparse
import hashlib
import json
import re
import runpy
import shutil
import subprocess
from collections import Counter
from pathlib import Path

from faster_whisper import WhisperModel
from faster_whisper.vad import VadOptions, get_speech_timestamps
import numpy as np
from pykakasi import kakasi

bulk=runpy.run_path(str(Path(__file__).with_name("irodori-enemy-rf-bulk-qa.py")))
RATE=16000

def read(path):
    return json.loads(path.read_text(encoding="utf-8"))

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def command(*args):
    return subprocess.run(args,check=True,capture_output=True).stdout

def pcm(path):
    return np.frombuffer(command("ffmpeg","-v","error","-i",str(path),"-vn","-ac","1","-ar",str(RATE),"-f","f32le","-"),dtype="<f4").copy()

def sound_intervals(audio):
    chunk=320
    chunks=audio[:len(audio)//chunk*chunk].reshape(-1,chunk)
    if not len(chunks):
        return []
    rms=np.sqrt(np.mean(chunks*chunks,axis=1))
    peak=max(rms)
    mask=rms>=max(10**(-42/20),peak*10**(-29/20))
    hits=np.flatnonzero(mask)
    groups=[]
    for pos in hits:
        if not groups or pos-groups[-1][-1]>4:
            groups.append([pos])
        else:
            groups[-1].append(pos)
    return [[round(g[0]*.02,3),round((g[-1]+1)*.02,3)] for g in groups if len(g)>=3]

def analyze(model,audio):
    if not audio.size or not np.isfinite(audio).all():
        raise ValueError("Invalid audio")
    segments,_=model.transcribe(audio,language="ja",beam_size=5,temperature=0,word_timestamps=True,condition_on_previous_text=False,vad_filter=False)
    segments=list(segments)
    words=[dict(text=w.word,start=w.start,end=w.end,p=w.probability) for seg in segments for w in seg.words or []]
    vad=[{k:round(v/RATE,3) for k,v in item.items()} for item in get_speech_timestamps(audio,VadOptions(threshold=.50,min_speech_duration_ms=100,min_silence_duration_ms=220,speech_pad_ms=40))]
    sounds=sound_intervals(audio)
    last_word=max((w["end"] for w in words),default=0)
    last_vad=max((w["end"] for w in vad),default=0)
    last_sound=max((w[1] for w in sounds),default=0)
    detached=[list(block) for block in sounds if block[0]>=last_word+.16]
    return dict(transcript="".join(seg.text for seg in segments),words=words,vad=vad,sound_intervals=sounds,last_word=last_word,last_vad=last_vad,last_sound=last_sound,
                after_word=round(max(0,last_sound-last_word),3),isolated_after_word=detached,seconds=len(audio)/RATE)

def safe_media(root,path):
    path=root/path
    if path.is_symlink() or not path.resolve().is_relative_to(root.resolve()) or not path.is_file():
        raise ValueError(f"Missing/unsafe media {path}")
    return path

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--raw",type=Path,required=True)
    ap.add_argument("--primary",type=Path,required=True)
    ap.add_argument("--out",type=Path,required=True)
    ap.add_argument("--triage",type=Path,required=True)
    ap.add_argument("--shard",type=int,required=True)
    args=ap.parse_args()
    overview=read(args.primary/"summary.json")
    primary=read(args.primary/"quality-report.json")
    manifest={r["id"]:r for r in read(args.raw/"irodori-enemy-rf-manifest.json")["rows"]}
    triage=read(args.triage)
    assert digest(args.primary/"quality-report.json")==triage["source_report_sha256"]=="7dd089e3d80479400206c792d659a1a7e0969b1ef94d99881a981b3026743515"
    chosen=[x for x in triage["rows"] if x["group"]=="P3_recognition_differs_listen_or_rerender" and "tail_review" not in x["flags"]]
    chosen.sort(key=lambda x:x["id"])
    hashes={x["id"]:x for x in chosen}
    assert len(hashes)==len(chosen) and 90<=len(chosen)<=110
    assert not set(hashes)&set(overview["staged_pass_ids"]) and overview["release_approved"] is False
    assert 0<=args.shard<5
    selected=[x["id"] for x in chosen[args.shard::5]]
    print("COVERAGE",len(chosen),args.shard,len(selected),",".join(selected),flush=True)
    paths={}
    for index in sorted((args.raw/"approved").glob("*/raw-index.json")):
        for item in read(index)["outputs"]:
            if item["id"] in selected:
                assert item["reference_status"]=="approved"
                paths[item["id"]]=(index.parent,item)
    assert set(paths)==set(selected)
    args.out.mkdir(parents=True,exist_ok=True)
    media=args.out/"listen"
    media.mkdir(exist_ok=True)
    model=WhisperModel("small",device="cpu",compute_type="int8",cpu_threads=4,num_workers=1)
    kk=kakasi()
    results=[]
    for rid in selected:
        raw_parent,row=paths[rid]
        assert re.fullmatch(r"(?:standard|vacation)-(?:hs|mg)_[0-9]{2}-(?:spawn|attack|defense|skill|damage|defeat)",rid)
        p=primary["candidates"][rid+":"+row["raw_sha256"]]
        assert p["classification"]!="candidate_pass" and p["reference_status"]=="approved"
        raw=safe_media(raw_parent,Path(row["file"]))
        encoded=safe_media(args.primary,Path("encoded")/(rid+"-"+row["raw_sha256"]+".ogg"))
        assert digest(raw)==row["raw_sha256"]==hashes[rid]["raw_sha256"] and digest(encoded)==p["encoded_sha256"]==hashes[rid]["ogg_sha256"]
        canonical=manifest[rid]["text"]
        expected=bulk["canon"](p["expected_reading"],kk)
        assert canonical==p["line"]
        cap=7.5 if rid.startswith("vacation") else 2.6
        shutil.copy2(raw,media/(rid+"-raw.wav"));shutil.copy2(encoded,media/(rid+"-full.ogg"))
        capfile=media/(rid+"-runtime.wav")
        command("ffmpeg","-v","error","-y","-i",str(encoded),"-t",str(cap),"-c:a","pcm_s16le",str(capfile))
        views={kind:analyze(model,pcm(path)) for kind,path in [('raw',raw),('encoded',encoded),('runtime',capfile)]}
        for kind,v in views.items():
            reading=bulk["canon"](v["transcript"],kk)
            v["meaningful_match"]=bool(reading) and reading==expected
            v["min_word_confidence"]=min((w["p"] or 0 for w in v["words"]),default=0)
        reasons=[]
        if not all(v["meaningful_match"] for v in views.values()):
            reasons.append("second_asr_reading_disagrees")
        if any(v["min_word_confidence"]<.35 for v in views.values()):
            reasons.append("second_asr_low_confidence")
        if any(v["after_word"]>.25 or any(w[1]-w[0]>=.10 for w in v["isolated_after_word"]) for v in views.values()):
            reasons.append("post_transcript_sound_review")
        if any(v["last_vad"]>v["last_word"]+.24 for v in views.values()):
            reasons.append("vad_speech_after_transcript")
        if max(views["encoded"]["last_word"],views["encoded"]["last_sound"],views["encoded"]["last_vad"])>=cap-.06:
            reasons.append("runtime_margin_review")
        result=dict(primary_classification=p["classification"],id=rid,path=manifest[rid]["path"],line=canonical,expected_reading=p["expected_reading"],reference_sha256=row["reference_sha256"],
                    raw_sha256=row["raw_sha256"],encoded_sha256=p["encoded_sha256"],runtime_sha256=digest(capfile),cap_seconds=cap,
                    primary_transcripts={x:p[x]["transcript"] for x in ["raw","encoded"]},secondary=views,reasons=reasons,
                    decision="review" if reasons else "independent_machine_go_pending_listening")
        results.append(result)
        print("QC",rid,result["decision"],",".join(reasons),views["encoded"]["transcript"],flush=True)
    report=dict(candidates=len(selected),total_selected=len(chosen),shard=args.shard,ids=selected,source_run=49828263218,triage_run=49858529763,primary_sha256=digest(args.primary/"quality-report.json"),primary_checkpoint="medium",secondary_checkpoint="small",secondary_asr_family_shared=True,
                acoustic="Silero VAD + independent PCM active spans",audition_completed=False,release_approved=False,
                decisions=dict(Counter(r["decision"] for r in results)),rows=results)
    (args.out/"secondary-qc.json").write_text(json.dumps(report,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
    print("QC_SUMMARY",json.dumps(report["decisions"]),flush=True)

if __name__=="__main__":
    main()
