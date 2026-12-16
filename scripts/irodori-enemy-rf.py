"""Bounded RF CPU production. Only fully verified samples replace existing OGGs."""
import argparse
import hashlib
import json
import math
import os
import re
import shutil
import subprocess
import sys
import time
import unicodedata
from collections import Counter
from email.utils import parsedate_to_datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "docs/irodori-enemy-rf-manifest.json"
BATCH = ROOT / "docs/irodori-enemy-rf-batch.json"
LEDGER = ROOT / "docs/irodori-enemy-rf-progress.json"
REFS = ROOT / "docs/irodori-enemy-rf-references"
MODEL = "Aratako/Irodori-TTS-v4.1-Small"
REVISION = "2b28324dc263ed5e6638b3cf3dd94c82ead07b4b"
UPSTREAM = "f01c08cd40c0afa62a862439a5de12f6dcf62054"
READING_OVERRIDES = {
    "standard-hs_22-defense": "とめるっ、ビーカーぼうぎょ。",
    "vacation-hs_10-attack": "くろかさのふちからにげられるとおもうな。",
    "vacation-hs_20-skill": "かいがらアンプぜんかい！はまをふるわせろ！",
    "vacation-hs_16-skill": "とくべつメニュー！すなはまひゃっぽんしょうぶだ！",
    "standard-mg_17-defense": "ろうへき、たれろ。",
    "standard-mg_17-damage": "ひがゆらいだ。",
    "standard-mg_17-defeat": "しょうとうです。",
    "vacation-hs_02-attack": "サンプルさいしゅ。ていこうはむいみよ。",
    "vacation-hs_02-spawn": "そのさんご、さいしゅきょかはでてる？",
    "vacation-hs_02-skill": "さんごはんのう、きけんいき――かくりする！",
}
# Whole-line readings used only by QA. Keep the original synthesis text and time budget.
QA_ONLY_READINGS = {
    "vacation-hs_23-attack": "フラッシュ！そのすきいただき！",
    "standard-mg_05-defeat": "やしろへもどります。",
    "vacation-hs_49-attack": "せつぞくかんりょうおまえのすきにしんにゅうする。",
    "vacation-mg_06-spawn": "とげはりくだけにはえるとおもった？",
}
ACTIONS = ("spawn","attack","defense","skill","damage","defeat")
DIRECTION = {
    "spawn":"登場の一言。キャラクターの自信と余裕。",
    "attack":"戦闘の掛け声。鋭い立ち上がりと力強いアクセント。",
    "defense":"攻撃を受け止める。短く明確、落ち着いた強さ。",
    "skill":"必殺技の発動。力を込め、決め台詞を明瞭に言い切る。",
    "damage":"痛みや驚きの反応。短く自然に、台詞以外の声は出さない。",
    "defeat":"敗北の悔しさや疲労。最後まで言葉を明瞭に伝える。",
}
DELIVERY_CUES = {
    "standard-hs_04-defeat": "語尾の「します」は母音を引き延ばさず、普通の長さで静かに言い切る。",
    "standard-hs_24-defense": "「影へ」の助詞も省かずに明瞭に発音し、台詞をそのまま読む。",
    "vacation-hs_47-defense": "「抵抗ごと受け流す」を一息で読み、間に助詞を付け足さない。",
    "standard-hs_13-defense": "「校則簿」の最後の「ぼ」は短い一拍。引き延ばさず「前へ」に移る。"
}
# These are original fictional character voices, not imitations of real actors.
SPECIAL = {
    "ENEMY_MG_17":"若い男性の死霊術師。静かで暗い中低音、神秘的で明瞭。",
    "ENEMY_VACATION_HS_02":"成人女性の海洋研究者。知的で冷静な中音、余裕のある皮肉。",
    "ENEMY_HS_13":"年長男性。校長らしく深く重い声、威厳。",
    "ENEMY_HS_14":"年長男性。真の校長らしく重低音、圧倒的な威厳。",
    "ENEMY_MG_20":"成熟した女性の大魔女。気品ある低音、威厳。",
    "ENEMY_MG_21":"成熟した女性の女王。神秘的な中低音、冷静な威圧。",
}
def run(cmd, **kw):
    return subprocess.run(cmd, check=True, **kw)

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def atomic_json(path, data):
    path.parent.mkdir(parents=True,exist_ok=True)
    tmp=path.with_suffix(path.suffix+".tmp")
    tmp.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    tmp.replace(path)

def seed(key):
    return int.from_bytes(hashlib.sha256(key.encode()).digest()[:4],"little")%2000000000

def normalized(s):
    return "".join(c for c in unicodedata.normalize("NFKC",s) if unicodedata.category(c)[0] not in ("P","Z","S","C"))

def validate():
    m=json.loads(MANIFEST.read_text(encoding="utf-8"))
    rows=m["rows"]
    assert m["model"]==MODEL and len(rows)==900
    assert len({r["id"] for r in rows})==len({r["path"] for r in rows})==900
    counts=Counter((r["mode"],r["theme"]) for r in rows)
    assert counts=={("standard","high-school"):318,("vacation","high-school"):318,("standard","magic"):132,("vacation","magic"):132}
    groups={}
    for r in rows:
        prefix="enemy-voices-vacation" if r["mode"]=="vacation" else "enemy-voices"
        assert r["action"] in ACTIONS and r["gender"] in ("male","female") and r["text"].strip()
        assert re.fullmatch(r"(hs|mg)_\d{2}",r["enemyId"])
        assert r["path"]==f'public/sfx/{prefix}/{r["theme"]}/{r["enemyId"]}/{r["action"]}.ogg'
        assert r["id"]==f'{r["mode"]}-{r["enemyId"]}-{r["action"]}'
        assert (ROOT/r["path"]).is_file(),r["path"]
        groups.setdefault(r["speaker"],[]).append(r)
    assert len(groups)==150
    for group in groups.values():
        assert {r["action"] for r in group}==set(ACTIONS) and len(group)==6
        assert len({(r["gender"],r["mode"],r["enemyId"]) for r in group})==1
    cfg=json.loads(BATCH.read_text(encoding="utf-8"))
    if cfg.get("mode") == "pending":
        assert "utterances" not in cfg
        assert type(cfg["max_speakers"]) is int and 2 <= cfg["max_speakers"] <= 4
        assert type(cfg["retry_slots"]) is int and 1 <= cfg["retry_slots"] < cfg["max_speakers"]
    else:
        assert cfg.get("mode", "manual") == "manual"
        speakers=cfg["speakers"]
        assert 1<=len(speakers)<=4 and len(set(speakers))==len(speakers) and set(speakers)<=set(groups)
        assert 0<=cfg["round"]<=20
        selected_utterances(groups,cfg)
    assert 1<=cfg["attempts"]<=3
    validate_reference_anchors(groups,cfg)
    print(f"Manifest: {len(rows)} paths, {len(groups)} speakers",flush=True)
    return m,groups,cfg


def selected_utterances(groups,cfg):
    ids=cfg.get("utterances")
    if ids is None:
        assert "utterances" not in cfg
        return None
    assert cfg.get("mode","manual")=="manual" and isinstance(ids,list)
    assert 1<=len(ids)<=4 and all(type(rid) is str for rid in ids) and len(set(ids))==len(ids)
    owners={r["id"]:speaker for speaker in cfg["speakers"] for r in groups[speaker]}
    assert set(ids)<=set(owners) and {owners[rid] for rid in ids}==set(cfg["speakers"])
    return frozenset(ids)


def validate_reference_anchors(groups,cfg):
    if "reference_anchors" not in cfg:
        return
    requested=cfg["reference_anchors"]
    assert type(requested) is dict and 1<=len(requested)<=3
    assert cfg.get("mode")=="manual" and cfg.get("attempts")==1
    assert selected_utterances(groups,cfg) is not None
    assert set(requested)<=set(cfg["speakers"])
    for speaker,rid in requested.items():
        assert type(rid) is str and any(r["id"]==rid for r in groups[speaker]),(speaker,rid)


def reference_anchor(speaker,group,cfg):
    # Select from all six canonical lines, not just the delivery subset.
    chosen=cfg.get("reference_anchors",{}).get(speaker)
    if chosen is not None:
        return next(r for r in group if r["id"]==chosen)
    return next(r for r in group if r["action"]==("defense" if speaker=="ENEMY_VACATION_HS_02" else "spawn"))


def validate_scoped_reference_readiness(groups,cfg,ledger):
    scope=selected_utterances(groups,cfg)
    if scope is None:
        return
    explicit=cfg.get("reference_anchors",{})
    for speaker in cfg["speakers"]:
        if speaker in explicit:
            for row in groups[speaker]:
                rid=row["id"]
                if rid in scope and rid not in ledger["accepted"]:
                    key=f'{rid}-r{cfg["round"]}-0'
                    assert key not in ledger["attempts"],f"Utterance seed already tried: {key}"
        if speaker in ledger["references"]:
            continue # A passing reference is always reused.
        assert speaker in explicit, f"No approved or explicitly planned reference: {speaker}"
        assert not any(r["id"] in ledger["accepted"] for r in groups[speaker]),f"Cannot alter a used reference: {speaker}"
        key=f'{speaker}-ref-r{cfg["round"]}-0'
        assert key not in ledger["attempts"],f"Reference seed already tried: {key}"


def plan_batch(groups, cfg, ledger):
    """Select pending speakers and allocate new deterministic seeds per retry."""
    if cfg.get("mode") != "pending":
        return [(speaker,cfg["round"]) for speaker in cfg["speakers"]]
    owners={rid:speaker for speaker,group in groups.items()
            for rid in [speaker+"-ref", *(r["id"] for r in group)]}
    rounds={speaker:set() for speaker in groups}
    for key in ledger["attempts"]:
        match=re.fullmatch(r"(.+)-r(\d+)-\d+",key)
        if match and match[1] in owners:
            rounds[owners[match[1]]].add(int(match[2]))
    fresh=[]; retry=[]
    for speaker,group in groups.items():
        remaining=sum(r["id"] not in ledger["accepted"] for r in group)
        if not remaining: continue
        if not rounds[speaker]:
            fresh.append((speaker,0))
        else:
            # Prefer fewer tried rounds, then a nearly complete speaker.
            retry.append((len(rounds[speaker]),remaining,speaker,max(rounds[speaker])+1))
    retry.sort()
    retry=[(speaker,round_index) for _,_,speaker,round_index in retry]
    slots=cfg["max_speakers"]
    retry_count=min(cfg["retry_slots"],len(retry))
    fresh_count=min(slots-retry_count,len(fresh))
    retry_count=min(slots-fresh_count,len(retry))
    # Start new speakers before retries so the batch always advances.
    return fresh[:fresh_count]+retry[:retry_count]


def worker():
    import numpy as np
    from faster_whisper import WhisperModel
    from pykakasi import kakasi
    kk=kakasi()
    def reading(s):
        return normalized("".join(x["hira"] for x in kk.convert(s)))
    asr=WhisperModel("medium",device="cpu",compute_type="int8",cpu_threads=4,num_workers=1)
    for line in sys.stdin:
        try:
            q=json.loads(line); path=q["path"]
            pcm=run(["ffmpeg","-v","error","-i",path,"-vn","-ac","1","-ar","16000","-f","f32le","-"],capture_output=True).stdout
            a=np.frombuffer(pcm,dtype="<f4").copy()
            if not a.size or not np.isfinite(a).all(): raise ValueError("Invalid PCM")
            rms=float(np.sqrt(np.mean(a*a))); peak=float(np.max(np.abs(a)))
            clip=float(np.mean(np.abs(a)>=0.999))
            dur=len(a)/16000
            segs,_=asr.transcribe(a,language="ja",beam_size=5,temperature=0,condition_on_previous_text=False,word_timestamps=True,vad_filter=False)
            segs=list(segs); txt="".join(s.text for s in segs)
            words=[{"text":w.word,"start":w.start,"end":w.end,"probability":w.probability} for s in segs for w in (s.words or [])]
            actual=reading(txt); expected=reading(q.get("expected_reading", q["text"]))
            exact=bool(actual) and (normalized(txt)==normalized(q["text"]) or actual==expected)
            log=run(["ffmpeg","-hide_banner","-i",path,"-af","silencedetect=noise=-35dB:d=0.55","-f","null","-"],capture_output=True,text=True).stderr
            starts=re.findall(r"silence_start:\s*([0-9.]+)",log); ends=re.findall(r"silence_end:\s*([0-9.]+)",log)
            gaps=[{"start":float(x),"end":float(y)} for x,y in zip(starts,ends) if float(x)>0.3 and dur-float(y)>0.18]
            # Measure terminal audible activity independently of ASR.
            blocks=np.sqrt(np.mean(a[:len(a)//320*320].reshape(-1,320)**2,axis=1)) if len(a)>=320 else np.array([])
            voiced=np.flatnonzero(blocks>10**(-35/20))
            last_sound=(int(voiced[-1])+1)*0.02 if len(voiced) else 0
            word_end=max((w["end"] for w in words),default=0)
            tail=max(0,last_sound-word_end)
            passed=exact and bool(words) and not gaps and 0.25<=dur<=q["max_seconds"] and rms>0.001 and clip<0.001 and tail<=0.55
            print(json.dumps(dict(passed=bool(passed),transcript=txt,reading=actual,expected_reading=expected,exact=exact,
                duration=dur,rms=rms,peak=peak,clip_fraction=clip,words=words,gaps=gaps,last_sound=last_sound,tail_after_asr=tail),ensure_ascii=False),flush=True)
        except Exception as exc:
            print(json.dumps({"passed":False,"error":str(exc)},ensure_ascii=False),flush=True)

def pinned_model_snapshot(download):
    """Perform at most one retry after a server-specified 429 cooldown."""
    options = dict(repo_id=MODEL, revision=REVISION,
                   allow_patterns=["model.safetensors", "tokenizer/*", "README.md"])
    try:
        return download(**options)
    except Exception as exc:
        # snapshot_download can wrap the underlying HTTP error in
        # LocalEntryNotFoundError when the pinned snapshot isn't cached.
        cause = exc
        response = None
        for _ in range(8):
            response = getattr(cause, "response", None)
            if response is not None:
                break
            cause = cause.__cause__
            if cause is None:
                break
        if response is None or response.status_code != 429:
            raise
        headers = response.headers
        retry_after = headers.get("Retry-After", "").strip()
        delay = 300
        if retry_after.isascii() and retry_after.isdigit():
            if len(retry_after) > 3:
                raise
            delay = int(retry_after)
        elif retry_after:
            try:
                date = parsedate_to_datetime(retry_after)
                if date.tzinfo is not None:
                    delay = max(0, math.ceil(date.timestamp() - time.time()))
            except (ValueError, TypeError, OverflowError, OSError):
                pass
        else:
            reset = re.search(r'(?:^|[;,])\s*t=(\d+)(?=\s*(?:[;,]|$))', headers.get("RateLimit", ""))
            if reset:
                seconds = reset.group(1)
                if len(seconds) > 3:
                    raise
                delay = int(seconds)
        if delay > 300:
            raise
        print(f"Pinned RF model service rate limited; waiting {delay + 1}s before its only retry", flush=True)
        time.sleep(delay + 1)
    # A second error is surfaced rather than starting a retry loop.
    return download(**options)


def main():
    p=argparse.ArgumentParser()
    p.add_argument("--validate",action="store_true")
    p.add_argument("--plan",action="store_true")
    p.add_argument("--qa-worker",action="store_true")
    p.add_argument("--upstream",type=Path)
    p.add_argument("--asr-python",type=Path)
    p.add_argument("--out",type=Path)
    a=p.parse_args()
    if a.qa_worker: return worker()
    manifest,groups,cfg=validate()
    if a.validate: return
    ledger=json.loads(LEDGER.read_text(encoding="utf-8")) if LEDGER.exists() else {"model":MODEL,"revision":REVISION,"upstream":UPSTREAM,"manifest_sha256":sha(MANIFEST),"accepted":{},"references":{},"attempts":{}}
    assert ledger["model"]==MODEL and ledger["revision"]==REVISION and ledger["manifest_sha256"]==sha(MANIFEST)
    allrows={r["id"]:r for r in manifest["rows"]}
    for key,entry in ledger["accepted"].items():
        assert key in allrows and entry["path"]==allrows[key]["path"]
        assert sha(ROOT/entry["path"])==entry["sha256"],f"Accepted audio changed: {key}"
        assert entry["raw"]["passed"] and entry["encoded"]["passed"]
    scope=selected_utterances(groups,cfg)
    validate_scoped_reference_readiness(groups,cfg,ledger)
    plan=plan_batch(groups,cfg,ledger)
    print(f"Accepted {len(ledger['accepted'])}/900; planned speaker rounds: {plan}",flush=True)
    if cfg.get("reference_anchors"):
        print("Explicit missing references:",[(speaker,reference_anchor(speaker,groups[speaker],cfg)["id"])
              for speaker,_ in plan if speaker in cfg["reference_anchors"] and speaker not in ledger["references"]],flush=True)
    if a.plan or not plan: return
    assert a.upstream and a.asr_python and a.out
    upstream=a.upstream.resolve(); out=a.out.resolve(); out.mkdir(parents=True,exist_ok=True)
    assert run(["git","rev-parse","HEAD"],cwd=upstream,capture_output=True,text=True).stdout.strip()==UPSTREAM
    sys.path.insert(0,str(upstream))
    from huggingface_hub import snapshot_download
    from irodori_tts.inference_runtime import InferenceRuntime,RuntimeKey,SamplingRequest,save_wav
    checkpoint=Path(pinned_model_snapshot(snapshot_download))/"model.safetensors"
    runtime=InferenceRuntime.from_key(RuntimeKey(checkpoint=str(checkpoint),model_device="cpu",codec_device="cpu",model_precision="fp32",codec_precision="fp32"))
    qa=subprocess.Popen([str(a.asr_python),str(Path(__file__).resolve()),"--qa-worker"],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True,bufsize=1)
    def inspect(path,text,seconds,expected_reading=None):
        qa.stdin.write(json.dumps({"path":str(path),"text":text,"max_seconds":seconds+0.35,"expected_reading":expected_reading or text},ensure_ascii=False)+"\n");qa.stdin.flush()
        line=qa.stdout.readline()
        if not line: raise RuntimeError("ASR worker exited")
        return json.loads(line)
    def save():
        ledger["remaining"]=900-len(ledger["accepted"])
        atomic_json(LEDGER,ledger)
        atomic_json(out/"report.json",ledger)
    def synth(text,caption,key,seconds,ref=None):
        req=SamplingRequest(text=text,caption=caption,no_ref=ref is None,ref_wav=str(ref) if ref else None,
            seconds=seconds,num_steps=40,cfg_scale_text=3.0,cfg_scale_caption=3.0,
            cfg_scale_speaker=5.0 if ref else 0.0,cfg_guidance_mode="independent",
            seed=seed(key),trim_tail=True,context_kv_cache=True)
        result=runtime.synthesize(req,log_fn=None)
        wav=out/(key+".wav")
        save_wav(wav,result.audio,result.sample_rate)
        return wav
    def budget(text,scale):
        # Conservative bounded length based on kana estimate; no hard cutting.
        n=len(normalized(text)); kana_extra=sum(1 for c in text if "\u4e00"<=c<="\u9fff")
        return round(max(1.25,min(8.5,(0.55+(n+kana_extra)*0.14)*scale)),2)
    def caption(row):
        gender="男性" if row["gender"]=="male" else "女性"
        special=SPECIAL.get(row["speaker"])
        if special: return special
        return f'{gender}の架空のアニメRPGキャラクター。役柄は{row["role"]}。外見は{row["appearance"]}。役柄に合う年齢感と声の高さ、明瞭な日本語。'
    common="台詞のみを自然に発声。語尾を明瞭に言い切る。BGMや残響のないスタジオ録音。"
    selected=[]
    save()
    try:
        for speaker,round_index in plan:
            group=groups[speaker]
            if scope is not None:
                group=[r for r in group if r["id"] in scope]
            selected.extend(r["id"] for r in group)
            if all(r["id"] in ledger["accepted"] for r in group): continue
            ref=REFS/(speaker+".flac")
            refwav=out/(speaker+"-reference.wav")
            if speaker in ledger["references"]:
                assert ref.is_file() and sha(ref)==ledger["references"][speaker]["sha256"]
                run(["ffmpeg","-v","error","-y","-i",str(ref),str(refwav)])
            else:
                anchor=reference_anchor(speaker,groups[speaker],cfg)
                # Synthetic anchor from the same fictional character, no real-person cloning.
                text=anchor["text"]
                for i,scale in enumerate((1.0,0.88,1.12)[:cfg["attempts"]]):
                    key=f'{speaker}-ref-r{round_index}-{i}'
                    secs=budget(text,scale)
                    wav=synth(READING_OVERRIDES.get(anchor["id"],text),caption(anchor)+common,key,secs)
                    check=inspect(wav,text,secs)
                    ledger["attempts"][key]=check;save()
                    if check["passed"]:
                        ref.parent.mkdir(parents=True,exist_ok=True)
                        run(["ffmpeg","-v","error","-y","-i",str(wav),"-c:a","flac",str(ref)])
                        run(["ffmpeg","-v","error","-y","-i",str(ref),str(refwav)])
                        ledger["references"][speaker]={"sha256":sha(ref),"text":text,"qa":check,"seed":seed(key),"caption":caption(anchor)+common}
                        save();break
                if speaker not in ledger["references"]:
                    print("REFERENCE FAILED",speaker,flush=True);continue
            for row in group:
                rid=row["id"]
                if rid in ledger["accepted"]: continue
                for i,scale in enumerate((1.0,0.88,1.12)[:cfg["attempts"]]):
                    key=f'{rid}-r{round_index}-{i}'
                    secs=budget(READING_OVERRIDES.get(rid,row["text"]),scale * (1.15 if round_index >= 3 else 1.0))
                    cap=caption(row)+DIRECTION[row["action"]]+common+DELIVERY_CUES.get(rid,"")
                    try:
                        # Alternate orthography without changing the intended utterance.
                        variants = {
                            "vacation-mg_08-skill": ("マリンドール劇場、みんな一緒に踊ろう？",) * 3,
                            "vacation-hs_00-spawn": ("笛が鳴ったらそこまでだ、海でも規則は規則。",) * 3,
                            "vacation-hs_18-spawn": ("灯台の影は静かに、本を濡らしたら罰よ。",) * 3,
                            "vacation-hs_21-spawn": ("砂でも抜ける、止められるなら止めてみろ！",) * 3,
                            "vacation-hs_19-defense": ("ここが安全地帯だ、俺の後ろへ！",) * 3,
                            "vacation-hs_03-spawn": ("禁書は日陰で読むものよ、砂を挟まないで。",) * 3,
                            "vacation-hs_49-skill": ("管理者権限取得、ビーチネットを掌握する！",) * 3,
                            "vacation-hs_48-skill": ("クライマックス、仮面の主役はここにいる！",) * 3,
                            "vacation-mg_00-skill": ("太陽借用、今日だけ大魔女級でいくよ！",) * 3,
                            "vacation-hs_14-skill": ("天候指導開始、雷鳴よ、号令に応えろ！",) * 3,
                            "vacation-hs_21-skill": ("ビーチドライブ、リングまで一直線！",) * 3,
                            "vacation-mg_02-skill": ("禁書開帳、海風よ、文字を魔法に変えて！",) * 3,
                            "vacation-hs_18-defeat": ("閉館ね、続きはまた今度。",) * 3,
                            "vacation-hs_35-skill": ("副隊長命令、左右から一気に詰める！",) * 3,
                            "vacation-hs_45-spawn": ("日陰とお茶は用意したわ、降参する席もね。",) * 3,
                            "vacation-hs_00-skill": ("全員停止、監督官権限で浜を封鎖する！",) * 3,
                            # Local reading cues for repeatedly misread words; the full QA reading stays unchanged.
                            "standard-hs_10-attack": ("袖口、こおれ。",) * 3,
                            "standard-hs_37-skill": ("ついし、決定。",) * 3,
                            "standard-mg_10-skill": ("もんしょうぼうへき。",) * 3,
                            "vacation-mg_06-attack": ("うみいばらよ、足首を捕らえろ！",) * 3,
                            "standard-hs_01-skill": ("もくそう、終わり。",) * 3,
                            "standard-hs_19-damage": ("くっ、ねふだが飛んだ。",) * 3,
                            "standard-hs_35-skill": ("たいれつ、組み直し。",) * 3,
                            "standard-hs_51-defense": ("つるで受ける。",) * 3,
                            "standard-hs_14-defeat": ("げこうを許可する。",) * 3,
                            "standard-hs_19-skill": ("限定品、ぼっしゅう。",) * 3,
                            "standard-mg_14-defeat": ("しもに戻る。",) * 3,
                            "vacation-mg_09-defense": ("あつでの鍋なら魔法だって受けられる！",) * 3,
                            "vacation-hs_10-attack": ("黒傘のふちから逃げられると思うな。",) * 3,
                            "vacation-hs_23-skill": ("緊急ごうがい、決定的瞬間を撮るぞ！",) * 3,
                            "standard-hs_23-skill": ("ごうがい、発行。",) * 3,
                            "vacation-hs_20-skill": ("貝殻アンプ全開、浜をふるわせろ！",) * 3,
                            "vacation-hs_22-skill": ("深度限界突破、サンゴ装備最大出力！",) * 3,
                            "vacation-hs_15-attack": ("ラストじゅうメートル、加速して！",) * 3,
                            "vacation-hs_16-skill": ("特別メニュー！砂浜ひゃっぽん勝負だ！",) * 3,
                            "standard-mg_17-damage": ("火が揺らいだ。", "ひが揺らいだ。", "火がゆらいだ。"),
                            "standard-mg_17-defeat": ("消灯です。", "しょうとうです。", "消灯、です。"),
                            "vacation-hs_02-spawn": ("その珊瑚、採取許可は出てる？", "そのサンゴ、採取許可は出てる？", "その珊瑚、さいしゅ許可は出てる？"),
                            "vacation-hs_02-attack": ("サンプル採取。抵抗は無意味よ。", "サンプル採取、抵抗は無意味よ。", "サンプルさいしゅ。抵抗は無意味よ。"),
                            "vacation-hs_02-skill": ("珊瑚反応、危険域――隔離する！", "サンゴ反応、危険域、隔離する！", "珊瑚反応、危険域、かくりする！"),
                        }
                        spoken=READING_OVERRIDES[rid] if round_index >= 4 and i == 0 and rid in READING_OVERRIDES else variants[rid][i] if rid in variants else READING_OVERRIDES.get(rid,row["text"])
                        wav=synth(spoken,cap,key,secs,refwav)
                        expected=QA_ONLY_READINGS.get(rid,READING_OVERRIDES.get(rid))
                        raw=inspect(wav,row["text"],secs,expected)
                        ogg=out/(key+".ogg")
                        run(["ffmpeg","-v","error","-y","-i",str(wav),"-af","loudnorm=I=-18:TP=-1.5:LRA=7","-ac","1","-ar","48000","-c:a","libvorbis","-q:a","5",str(ogg)])
                        encoded=inspect(ogg,row["text"],secs,expected)
                        entry={"path":row["path"],"text":row["text"],"speaker":speaker,"gender":row["gender"],
                            "seed":seed(key),"seconds":secs,"caption":cap,"asr_model":"medium","spoken_text":spoken,"raw":raw,"encoded":encoded,
                            "reference_sha256":ledger["references"][speaker]["sha256"],"sha256":sha(ogg)}
                        ledger["attempts"][key]=entry
                        if raw["passed"] and encoded["passed"]:
                            dst=ROOT/row["path"]
                            tmp=dst.with_suffix(".ogg.tmp")
                            shutil.copyfile(ogg,tmp);tmp.replace(dst)
                            ledger["accepted"][rid]=entry
                            print("ACCEPTED",rid,flush=True);save();break
                        print("REJECTED",rid,key,raw.get("transcript"),encoded.get("transcript"),flush=True)
                    except Exception as exc:
                        ledger["attempts"][key]={"error":str(exc),"path":row["path"]}
                        print("ERROR",key,exc,flush=True)
                    save()
    finally:
        qa.stdin.close();qa.wait(timeout=120)
        save()
    missing=[x for x in selected if x not in ledger["accepted"]]
    print(f"Total accepted {len(ledger['accepted'])}/900; batch missing {missing}",flush=True)
    if missing: raise SystemExit(1)

if __name__=="__main__":
    main()
