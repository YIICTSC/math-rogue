"""Audition only: bounded duration, unprompted Japanese ASR, reject surplus sound.
Never write or replace runtime game assets. Human listening remains mandatory.
"""
import argparse
import html
import json
import math
import re
import shutil
import subprocess
import unicodedata
from pathlib import Path
from faster_whisper import WhisperModel
from pykakasi import kakasi

MODELS = {"mf": "Aratako/Irodori-TTS-v4.1-Small-MF", "rf": "Aratako/Irodori-TTS-v4.1-Small"}
CASES = {
    "vacation-hs_02-attack": {
        "text": "サンプル採取。抵抗は無意味よ。", "reading": "さんぷるさいしゅていこうはむいみよ",
        "speaker": "ENEMY_VACATION_HS_02", "gender": "female", "seconds": [3.3, 3.7, 3.1],
        "caption": "成人女性。知的で冷静な中音。アニメの研究者役。前半は端的に、後半は冷たく抑揚をつけ、最後の『よ』で言い切る。明瞭な発音、乾いたスタジオ録音。"},
    "standard-mg_17-skill": {
        "text": "死霊、出席。", "reading": "しりょうしゅっせき",
        "speaker": "ENEMY_MG_17", "gender": "male", "seconds": [2.0, 2.3, 1.8],
        "caption": "若い男性。静かで暗い中低音。アニメの死霊術師役。前半は神秘的に、後半は鋭く明瞭に言い切る。乾いたスタジオ録音。"},
}

def run(cmd, **kw):
    return subprocess.run(cmd, check=True, **kw)

def normalized(s):
    s = unicodedata.normalize("NFKC", s)
    return "".join(c for c in s if unicodedata.category(c)[0] not in ("P", "Z", "S", "C"))

def reading(s):
    return normalized("".join(x["hira"] for x in kakasi().convert(s)))

def duration(path):
    return float(run(["ffprobe","-v","error","-show_entries","format=duration",
        "-of","default=noprint_wrappers=1:nokey=1",str(path)],capture_output=True,text=True).stdout)

def tail_regions(path):
    # Long internal pause followed by renewed audible signal: not just padding.
    log = run(["ffmpeg","-hide_banner","-i",str(path),"-af",
        "silencedetect=noise=-35dB:d=0.55","-f","null","-"],capture_output=True,text=True).stderr
    starts = re.findall(r"silence_start:\s*([0-9.]+)", log)
    ends = re.findall(r"silence_end:\s*([0-9.]+)", log)
    total = duration(path)
    return [{"start":float(a),"end":float(b),"after":round(total-float(b),3)}
            for a,b in zip(starts,ends) if float(a) > 0.3 and total-float(b)>0.18]

def transcribe(asr,path,case):
    # No expected dialogue, initial prompt or vocabulary bias is passed to ASR.
    # Decode with FFmpeg to a 16 kHz mono float32 array, bypassing incompatible PyAV APIs.
    import numpy as np
    pcm = run(["ffmpeg","-v","error","-i",str(path),"-vn","-ac","1","-ar","16000","-f","f32le","-"],capture_output=True).stdout
    audio = np.frombuffer(pcm,dtype="<f4").copy()
    if audio.size == 0 or not np.isfinite(audio).all() or float(np.sqrt(np.mean(audio ** 2))) < 0.001:
        raise ValueError(f"Invalid or silent decoded audio: {path}")
    segs,_ = asr.transcribe(audio,language="ja",beam_size=5,temperature=0,
        condition_on_previous_text=False,word_timestamps=True,vad_filter=False)
    segments=list(segs)
    txt="".join(s.text for s in segments)
    words=[{"text":w.word,"start":w.start,"end":w.end,"probability":w.probability}
           for s in segments for w in (s.words or [])]
    actual=reading(txt)
    expected=reading(case["text"])
    exact=normalized(txt)==normalized(case["text"]) or actual in (expected,case["reading"])
    return {"transcript":txt,"reading":actual,"expected_reading":expected,
            "exact":exact,"words":words,"long_pause_then_sound":tail_regions(path),"duration":duration(path)}

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--model",choices=MODELS,required=True)
    for arg in ("upstream","previous","output"):
        p.add_argument("--"+arg,type=Path,required=True)
    a=p.parse_args()
    out=a.output.resolve();out.mkdir(parents=True,exist_ok=True)
    src=(Path(__file__).resolve().parents[1]/"src/data/humanoidEnemyVoiceLines.ts").read_text(encoding="utf-8")
    asr=WhisperModel("small",device="cpu",compute_type="int8",cpu_threads=4,num_workers=1)
    result={"model":MODELS[a.model],"asr":"faster-whisper small int8, ja, unprompted","cases":{}}
    def save():
        (out/"report.json").write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding="utf-8")
    rows=[]
    for key,case in CASES.items():
        row=next(s for s in src.splitlines() if "speakerId: '"+case["speaker"]+"'" in s)
        assert "gender: '"+case["gender"]+"'" in row
        prev=a.previous/(key+"-new.wav")
        shutil.copyfile(prev,out/(key+"-previous.wav"))
        r={"expected":case["text"],"previous":transcribe(asr,prev,case),"candidates":[],"accepted":None}
        result["cases"][key]=r; save()
        print("PREVIOUS",key,json.dumps(r["previous"],ensure_ascii=False),flush=True)
        for i,sec in enumerate(case["seconds"]):
            wav=out/f"{key}-candidate-{i+1}.wav"
            ogg=wav.with_suffix(".ogg")
            seed=(1214127465 if key.startswith("vacation") else 1696188030)+i*7919
            try:
                run(["uv","run","--no-sync","python","infer.py","--hf-checkpoint",MODELS[a.model],
                    "--text",case["text"],"--caption",case["caption"],"--no-ref",
                    "--model-device","cpu","--codec-device","cpu","--model-precision","fp32",
                    "--codec-precision","fp32","--seconds",str(sec),"--trim-tail",
                    "--seed",str(seed),"--output-wav",str(wav)],cwd=a.upstream.resolve())
                check=transcribe(asr,wav,case)
                # No speech truncation; an ambiguous or surplus candidate is rejected.
                # Listen to last clause manually before any production approval.
                passed=check["exact"] and not check["long_pause_then_sound"] and 0.25<=check["duration"]<=sec+0.35
                check.update({"file":wav.name,"seed":seed,"requested_seconds":sec,"passed":passed})
                run(["ffmpeg","-v","error","-y","-i",str(wav),"-af",
                     "loudnorm=I=-18:TP=-1.5:LRA=7","-ac","1","-ar","48000","-c:a","libvorbis","-q:a","5",str(ogg)])
                # Check decoded, normalized output as well, not only raw synthesis.
                final=transcribe(asr,ogg,case)
                check["encoded_qa"]=final
                check["passed"]=passed and final["exact"] and not final["long_pause_then_sound"]
                r["candidates"].append(check)
                print("CANDIDATE",key,json.dumps(check,ensure_ascii=False),flush=True)
                if check["passed"] and not r["accepted"]:
                    r["accepted"]=ogg.name
            except Exception as exc:
                r["candidates"].append({"file":wav.name,"error":str(exc),"passed":False})
                print("ERROR",key,str(exc),flush=True)
            save()
        rows.append("<section><h2>"+html.escape(key)+"</h2><p>"+html.escape(case["text"])+"</p><p>前回の生成</p><audio controls src='"+key+"-previous.wav'></audio>")
        for c in r["candidates"]:
            if (out/c["file"]).exists():
                rows.append("<p>"+html.escape(str(c.get("transcript",c.get("error",""))))+" / "+("ASR合格" if c["passed"] else "要確認")+"</p><audio controls src='"+html.escape(c["file"])+"'></audio>")
        rows.append("</section>")
    (out/"index.html").write_text("<!doctype html><html lang='ja'><meta charset='utf-8'><title>語尾改善試聴</title><h1>語尾改善比較</h1><p>ASR合格は人間による試聴の代わりではありません。</p>"+"".join(rows)+"</html>",encoding="utf-8")
    save()
    if not all(x["accepted"] for x in result["cases"].values()):
        raise SystemExit("No passing candidate for one or more cases; do not publish game audio.")
if __name__=="__main__":
    main()
