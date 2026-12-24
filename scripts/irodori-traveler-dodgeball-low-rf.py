"""Isolated fictional protagonist auditions using the same pinned Irodori RF40 CPU/ASR route
as enemy voice production. Never reads or writes existing game voice banks.
An accepted candidate becomes a reference only after exact raw/encoded speech QA.
"""
import argparse
import hashlib
import json
import math
import os
import re
import subprocess
import sys
import time
import unicodedata
from email.utils import parsedate_to_datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PLAN = ROOT / 'docs/irodori-traveler-voice-plan.json'
MODEL = 'Aratako/Irodori-TTS-v4.1-Small'
REVISION = '2b28324dc263ed5e6638b3cf3dd94c82ead07b4b'
CHECKPOINT_SHA256 = 'c85de88c01700cb53538e706f128ebcb1b8513ad21d7d0e75f58bc82cdbf89f6'
UPSTREAM = 'f01c08cd40c0afa62a862439a5de12f6dcf62054'
ACTIONS = ('attack','skill','ultimate','damage','heal','win','defeat')
IDS = ('elementary-warrior','elementary-caretaker','elementary-assassin','elementary-dodgeball',
       'elementary-bard','elementary-librarian','elementary-chef','elementary-gardener','elementary-mage')
COMMON = '完全オリジナルのゲームキャラクターボイス。台詞だけを日本語で自然に発声する。語尾は明瞭に言い切る。余分な言葉、うめき声、ため息、息継ぎ後の声は足さない。BGM、残響、効果音なし。'
def run(args, **kwargs):
    return subprocess.run(args, check=True, **kwargs)
def sha(path):
    h = hashlib.sha256()
    with Path(path).open('rb') as f:
        for b in iter(lambda:f.read(1024*1024), b''):
            h.update(b)
    return h.hexdigest()
def atomic_json(path, value):
    path.parent.mkdir(parents=True,exist_ok=True)
    temp=path.with_suffix(path.suffix+'.tmp')
    temp.write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    temp.replace(path)
def seed(key):
    return int.from_bytes(hashlib.sha256(key.encode()).digest()[:4],'little')%2000000000
def normalized(s):
    return ''.join(c for c in unicodedata.normalize('NFKC',s) if unicodedata.category(c)[0] not in ('P','Z','S','C'))
def load_plan():
    p=json.loads(PLAN.read_text(encoding='utf-8'))
    assert tuple(p['actions'])==ACTIONS and tuple(x['id'] for x in p['heroes'])==IDS
    all_rows=[]
    for row in p['heroes']:
        assert row['name'] and row['caption'] and row['sample'] and row['portrait']
        assert tuple(row['lines'])==ACTIONS
        for action in ACTIONS:
            lines=row['lines'][action]
            assert len(lines)==(3 if action in ('attack','skill') else 2)
            assert all(isinstance(t,str) and t.strip() for t in lines)
            all_rows.extend((row['id'],action,j,t) for j,t in enumerate(lines))
    assert len(all_rows)==144 and len({x[:3] for x in all_rows})==144
    return p

def worker():
    # Matches the existing RF enemy pipeline's CPU medium, strict kana/exact transcription
    # and independently measured terminal activity. No reference audio library is used.
    import numpy as np
    from faster_whisper import WhisperModel
    from pykakasi import kakasi
    kk=kakasi()
    def reading(s):
        return normalized(''.join(x['hira'] for x in kk.convert(s)))
    asr=WhisperModel('medium',device='cpu',compute_type='int8',cpu_threads=4,num_workers=1)
    for line in sys.stdin:
        try:
            q=json.loads(line); path=q['path']
            pcm=run(['ffmpeg','-v','error','-i',path,'-vn','-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout
            a=np.frombuffer(pcm,dtype='<f4').copy()
            if not a.size or not np.isfinite(a).all(): raise ValueError('Invalid PCM')
            rms=float(np.sqrt(np.mean(a*a)));peak=float(np.max(np.abs(a)));clip=float(np.mean(np.abs(a)>=0.999));dur=len(a)/16000
            segs,_=asr.transcribe(a,language='ja',beam_size=5,temperature=0,condition_on_previous_text=False,word_timestamps=True,vad_filter=False)
            segs=list(segs);txt=''.join(s.text for s in segs)
            words=[dict(text=w.word,start=w.start,end=w.end,probability=w.probability) for s in segs for w in (s.words or [])]
            actual=reading(txt);expected=reading(q['text'])
            exact=bool(actual) and (normalized(txt)==normalized(q['text']) or actual==expected)
            log=run(['ffmpeg','-hide_banner','-i',path,'-af','silencedetect=noise=-35dB:d=0.55','-f','null','-'],capture_output=True,text=True).stderr
            starts=re.findall(r'silence_start:\s*([0-9.]+)',log);ends=re.findall(r'silence_end:\s*([0-9.]+)',log)
            gaps=[dict(start=float(x),end=float(y)) for x,y in zip(starts,ends) if float(x)>0.3 and dur-float(y)>0.18]
            blocks=np.sqrt(np.mean(a[:len(a)//320*320].reshape(-1,320)**2,axis=1)) if len(a)>=320 else np.array([])
            voiced=np.flatnonzero(blocks>10**(-35/20));last_sound=(int(voiced[-1])+1)*0.02 if len(voiced) else 0
            word_end=max((w['end'] for w in words),default=0);tail=max(0,last_sound-word_end)
            # Descriptive pitch evidence, not a speaker gender classifier.
            pitch=[]
            for start in range(0,len(a)-640,320):
                x=a[start:start+640].astype(np.float64);x-=x.mean()
                if np.sqrt(np.mean(x*x))<.025:continue
                corr=np.correlate(x,x,'full')[639:];corr/=max(corr[0],1e-10)
                idx=np.array([i for i in range(32,174) if corr[i]>=.55 and corr[i]>corr[i-1] and corr[i]>=corr[i+1]])
                if idx.size:pitch.append(16000/int(idx[np.argmax(corr[idx])]))
            f0=float(np.median(pitch)) if pitch else None
            passed=exact and bool(words) and not gaps and 0.25<=dur<=q['max_seconds'] and rms>0.001 and clip<0.001 and tail<=0.55
            print(json.dumps(dict(passed=bool(passed),transcript=txt,reading=actual,expected_reading=expected,exact=exact,
                duration=dur,rms=rms,peak=peak,clip_fraction=clip,words=words,gaps=gaps,last_sound=last_sound,tail_after_asr=tail,pitch_estimate_hz=f0),ensure_ascii=False),flush=True)
        except Exception as exc:
            print(json.dumps({'passed':False,'error':str(exc)},ensure_ascii=False),flush=True)

def pinned_snapshot(download):
    options=dict(repo_id=MODEL,revision=REVISION,allow_patterns=['model.safetensors','tokenizer/*','README.md'])
    try:return download(**options)
    except Exception as exc:
        cause=exc;response=None
        for _ in range(8):
            response=getattr(cause,'response',None)
            if response is not None:break
            cause=cause.__cause__
            if cause is None:break
        if response is None or response.status_code!=429:raise
        headers=response.headers;retry_after=headers.get('Retry-After','').strip();delay=300
        if retry_after.isascii() and retry_after.isdigit():
            if len(retry_after)>3:raise
            delay=int(retry_after)
        elif retry_after:
            try:
                date=parsedate_to_datetime(retry_after)
                if date.tzinfo is not None:delay=max(0,math.ceil(date.timestamp()-time.time()))
            except (ValueError,TypeError,OverflowError,OSError):pass
        else:
            reset=re.search(r'(?:^|[;,])\s*t=(\d+)(?=\s*(?:[;,]|$))',headers.get('RateLimit',''))
            if reset:
                if len(reset.group(1))>3:raise
                delay=int(reset.group(1))
        if delay>300:raise
        print('Pinned model service rate limit; respecting server cooldown before only retry:',delay,flush=True)
        time.sleep(delay+1)
    return download(**options)

def budget(text,scale):
    n=len(normalized(text));extra=sum(1 for c in text if '\u4e00'<=c<='\u9fff')
    return round(max(1.35,min(9.5,(0.68+(n+extra)*0.14)*scale)),2)

def audition(args):
    rows=[r for r in load_plan()['heroes'] if r['id']==args.speaker]
    assert len(rows)==1
    out=args.out.resolve();out.mkdir(parents=True,exist_ok=True)
    report=out/('alternate-'+args.speaker+'.json')
    ledger=dict(model=MODEL,revision=REVISION,checkpoint_sha256=CHECKPOINT_SHA256,upstream=UPSTREAM,speaker=args.speaker,
                plan_sha256=sha(PLAN),accepted={},attempts={})
    atomic_json(report,ledger)
    assert run(['git','rev-parse','HEAD'],cwd=args.upstream,capture_output=True,text=True).stdout.strip()==UPSTREAM
    sys.path.insert(0,str(args.upstream.resolve()))
    from huggingface_hub import snapshot_download
    from irodori_tts.inference_runtime import InferenceRuntime,RuntimeKey,SamplingRequest,save_wav
    ck=Path(pinned_snapshot(snapshot_download))/'model.safetensors'
    actual=sha(ck);assert actual==CHECKPOINT_SHA256,('model checksum mismatch',actual)
    print('RF checkpoint verified: ',actual,flush=True)
    runtime=InferenceRuntime.from_key(RuntimeKey(checkpoint=str(ck),model_device='cpu',codec_device='cpu',model_precision='fp32',codec_precision='fp32'))
    qa=subprocess.Popen([str(args.asr_python),str(Path(__file__).resolve()),'--qa-worker'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True,bufsize=1)
    def inspect(path,text,seconds):
        qa.stdin.write(json.dumps({'path':str(path),'text':text,'max_seconds':seconds+0.35},ensure_ascii=False)+'\n');qa.stdin.flush()
        line=qa.stdout.readline()
        if not line:raise RuntimeError('ASR worker exited')
        return json.loads(line)
    try:
        for row in rows:
            speaker=row['id'];text='俺に任せろ。次は絶対、当てるぞ！';caption={
                'elementary-dodgeball':'小学六年生ぐらいの男の子。少年らしい自然な中音、声に芯と少しかすかなハスキー感。声変わり直前の爽やかなスポーツ少年。元気で熱いが、裏声や甲高い叫びは使わず、落ち着いた話し声の高さで堂々と。',
                'elementary-bard':'小学校高学年の女の子。明るく澄んでいるが幼児のように甲高くない、自然な中音から中高音。落ち着いた放送委員のアナウンス、はっきり聞き取れる発声。裏声でなく地声の優しい高さ。',
            }[speaker]+COMMON
            for k,scale in enumerate((1.0,0.94,1.08)):
                caption=[
                    '11歳から12歳くらいの男の子の男性声。小学校高学年。声変わりが始まりかけた少年の地声、やや低い中低音で明瞭な男の子の声。爽やかなスポーツ少年、自然な少しハスキーな響き、語尾は短めに落ち着いて堂々と。',
                    '男の子の自然な中低音の話し声。小学校六年生ぐらいで、少年らしい男性の芯と少しざらっとした響き。声の高さを抑え、仲間に頼もしく声をかける。勢いはあるが普通の音量、地声で短く明瞭に。',
                    '小学六年生の男子。若い男性らしい声の響きで、声変わりの手前の低めの地声。スポーツが得意で自信があり、落ち着いて明るい少年、少しハスキー。甲高い発声を避け、語尾を丁寧に言い切る。',
                ][k]+COMMON
                key=speaker+'-audition-boyish-v2-'+str(k);secs=budget(text,scale)
                entry=dict(speaker=speaker,text=text,caption=caption,seconds=secs,seed=seed(key),asr_model='medium')
                work=out/'attempts'/key;work.mkdir(parents=True,exist_ok=True)
                wav=work/'raw.wav';ogg=work/'sample.ogg';mp3=work/'sample.mp3';flac=work/'reference.flac'
                try:
                    print('GENERATING',speaker,k,secs,flush=True)
                    req=SamplingRequest(text=text,caption=caption,no_ref=True,ref_wav=None,seconds=secs,num_steps=40,
                        cfg_scale_text=3.0,cfg_scale_caption=3.0,cfg_scale_speaker=0.0,cfg_guidance_mode='independent',
                        seed=seed(key),trim_tail=True,context_kv_cache=True)
                    result=runtime.synthesize(req,log_fn=None)
                    # Existing RF default watermark is not changed.
                    save_wav(wav,result.audio,result.sample_rate)
                    raw=inspect(wav,text,secs)
                    common=['ffmpeg','-v','error','-y','-i',str(wav),'-af','loudnorm=I=-18:TP=-1.5:LRA=7','-ac','1','-ar','48000']
                    run(common+['-c:a','libvorbis','-q:a','5',str(ogg)])
                    run(common+['-c:a','libmp3lame','-b:a','96k',str(mp3)])
                    ogg_check=inspect(ogg,text,secs);mp3_check=inspect(mp3,text,secs)
                    entry.update(raw=raw,ogg=ogg_check,mp3=mp3_check)
                    pitch=raw.get('pitch_estimate_hz')
                    target=295
                    entry['lower_pitch_target_met']=bool(pitch and 120<=pitch<=target)
                    if raw['passed'] and ogg_check['passed'] and mp3_check['passed'] and entry['lower_pitch_target_met']:
                        # Keep the original generated and qualified sample itself as the
                        # lossless speaker anchor after audition approval; never external voices.
                        run(['ffmpeg','-v','error','-y','-i',str(wav),'-c:a','flac',str(flac)])
                        target=out/'accepted'/speaker;target.mkdir(parents=True,exist_ok=True)
                        for src in (ogg,mp3,flac):
                            dest=target/src.name;dest.write_bytes(src.read_bytes())
                        entry['sha256']={x.name:sha(x) for x in (ogg,mp3,flac)}
                        ledger['accepted'][speaker]=entry
                        print('ACCEPTED',speaker,raw['transcript'],flush=True)
                        ledger['attempts'][key]=entry;atomic_json(report,ledger);break
                    print('REVIEW',speaker,k,'pitch',pitch,raw.get('transcript'),ogg_check.get('transcript'),mp3_check.get('transcript'),flush=True)
                except Exception as exc:
                    entry['error']=str(exc);print('ERROR',key,exc,flush=True)
                ledger['attempts'][key]=entry;atomic_json(report,ledger)
    finally:
        qa.stdin.close();qa.wait(timeout=120)
        atomic_json(report,ledger)
    missing=[r['id'] for r in rows if r['id'] not in ledger['accepted']]
    print('ALTERNATE AUDITION',args.speaker,'accepted',len(ledger['accepted']),'missing',missing,flush=True)
    if missing:raise SystemExit(1)

def collect(args):
    plan=load_plan();src=args.collect.resolve();out=args.out.resolve();out.mkdir(parents=True,exist_ok=True)
    accepted={};reports=[]
    for shard in range(3):
        matches=list(src.rglob('shard-'+str(shard)+'.json'))
        if len(matches)!=1:
            print('Missing unique shard ledger:',shard,flush=True);continue
        path=matches[0];ledger=json.loads(path.read_text(encoding='utf-8'))
        assert ledger['model']==MODEL and ledger['revision']==REVISION and ledger['checkpoint_sha256']==CHECKPOINT_SHA256 and ledger['upstream']==UPSTREAM
        assert ledger['plan_sha256']==sha(PLAN) and ledger['shard']==shard
        reports.append(ledger)
        for speaker,entry in ledger['accepted'].items():
            assert speaker in IDS[shard*3:(shard+1)*3] and speaker not in accepted
            assert all(entry[k]['passed'] for k in ('raw','ogg','mp3'))
            target=out/speaker;target.mkdir(parents=True,exist_ok=True)
            for name,pin in entry['sha256'].items():
                assert name in ('sample.ogg','sample.mp3','reference.flac')
                old=path.parent/'accepted'/speaker/name
                assert sha(old)==pin
                (target/name).write_bytes(old.read_bytes())
            accepted[speaker]=entry
            atomic_json(target/'qa.json',entry)
    missing=[r['id'] for r in plan['heroes'] if r['id'] not in accepted]
    atomic_json(out/'ledger.json',dict(model=MODEL,revision=REVISION,checkpoint_sha256=CHECKPOINT_SHA256,upstream=UPSTREAM,
        plan_sha256=sha(PLAN),accepted=accepted,missing=missing,shards=reports))
    print('Audition collection',len(accepted),'of 9 qualified; pending',missing,flush=True)

def main():
    p=argparse.ArgumentParser()
    p.add_argument('--plan',action='store_true');p.add_argument('--qa-worker',action='store_true')
    p.add_argument('--speaker',choices=('elementary-dodgeball',));p.add_argument('--upstream',type=Path);p.add_argument('--asr-python',type=Path)
    p.add_argument('--out',type=Path);p.add_argument('--collect',type=Path)
    a=p.parse_args()
    if a.qa_worker:return worker()
    if a.plan:print('Validated 9 fictional voice designs and 144 battle lines, no existing audio references.');return load_plan()
    if a.collect:return collect(a)
    assert a.speaker and a.upstream and a.asr_python and a.out
    return audition(a)
if __name__=='__main__':main()
