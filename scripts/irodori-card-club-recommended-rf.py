"""Pinned user-requested Irodori RF40 for exclusively Card Club public fictional-character declaration speech."""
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
MODEL = 'Aratako/Irodori-TTS-v4.1-Small'
REVISION = '2b28324dc263ed5e6638b3cf3dd94c82ead07b4b'
CHECKPOINT_SHA256 = 'c85de88c01700cb53538e706f128ebcb1b8513ad21d7d0e75f58bc82cdbf89f6'
UPSTREAM = 'f01c08cd40c0afa62a862439a5de12f6dcf62054'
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
def number_spelling(s):
    """Exact numeral equivalence only before explicit Japanese counters.
    A digit value is never accepted for another, and no kana consonants,
    vowels or elongation marks are relaxed (ベッド != ベット).
    """
    s=unicodedata.normalize('NFKC',s)
    names='零一二三四五六七八九'
    def kanji(m):
        n=int(m.group(0))
        if n==0:return names[0]
        h,n=divmod(n,100);t,u=divmod(n,10)
        return (('' if h==1 else names[h])+'百' if h else '')+(('' if t==1 else names[t])+'十' if t else '')+(names[u] if u else '')
    return re.sub(r'(?<![0-9.])[0-9]{1,3}(?=(?:枚|点|倍|トリック|回|勝|人))',kanji,s)
def normalized(s):
    return ''.join(c for c in number_spelling(s) if unicodedata.category(c)[0] not in ('P','Z','S','C'))
def worker():
    # Matches the existing RF enemy pipeline's CPU medium, strict kana/exact transcription
    # and independently measured terminal activity. No reference audio library is used.
    import numpy as np
    from faster_whisper import WhisperModel
    from pykakasi import kakasi
    kk=kakasi()
    def reading(s):
        return normalized(''.join(x['hira'] for x in kk.convert(number_spelling(s))))
    def pitch(a):
        # Robust voiced-frame F0 proxy. This detects gross register changes;
        # speaker identity still relies on the exact reference and audition.
        peaks=[]
        for i in range(0,max(0,len(a)-960),320):
            x=a[i:i+960].astype(np.float64);x-=x.mean()
            if np.sqrt(np.mean(x*x))<0.018:continue
            cc=np.correlate(x,x,'full')[len(x)-1:]
            if cc[0]<=0:continue
            cc=cc/cc[0]
            cand=[j for j in range(35,267) if cc[j]>=cc[j-1] and cc[j]>cc[j+1] and cc[j]>.40]
            if not cand:continue
            best=max(cc[j] for j in cand)
            j=min(j for j in cand if cc[j]>=best*.9)
            peaks.append(16000/j)
        return dict(hz=float(np.median(peaks)) if peaks else 0.0,frames=len(peaks))
    asr=WhisperModel('medium',device='cpu',compute_type='int8',cpu_threads=4,num_workers=1)
    for line in sys.stdin:
        try:
            q=json.loads(line); path=q['path']
            pcm=run(['ffmpeg','-v','error','-i',path,'-vn','-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout
            a=np.frombuffer(pcm,dtype='<f4').copy()
            if not a.size or not np.isfinite(a).all(): raise ValueError('Invalid PCM')
            rms=float(np.sqrt(np.mean(a*a)));peak=float(np.max(np.abs(a)));clip=float(np.mean(np.abs(a)>=0.999));dur=len(a)/16000
            f0=pitch(a)
            if q.get('pitch_only'):
                print(json.dumps(dict(pitch=f0,duration=dur,rms=rms,peak=peak),ensure_ascii=False),flush=True)
                continue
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
            passed=exact and bool(words) and not gaps and 0.25<=dur<=q['max_seconds'] and rms>0.001 and clip<0.001 and tail<=0.55
            print(json.dumps(dict(passed=bool(passed),transcript=txt,reading=actual,expected_reading=expected,exact=exact,
                duration=dur,rms=rms,peak=peak,clip_fraction=clip,words=words,gaps=gaps,last_sound=last_sound,tail_after_asr=tail,pitch=f0),ensure_ascii=False),flush=True)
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
    return round(max(1.65,min(7.0,(0.83+(n+extra)*0.16)*scale)),2)


PLAN=ROOT/'assets/card-club/recommended-declarations/voice-plan.json'
HERO_IDS={
 'high-school-warrior','high-school-caretaker','high-school-assassin','high-school-mage','high-school-dodgeball','high-school-bard','high-school-librarian','high-school-chef','high-school-gardener',
 'magic-akari','magic-shizuku','magic-hiyori','magic-tsubasa','magic-rei','magic-madoka','magic-koharu','magic-mirai','magic-sera','magic-ren','magic-soma','magic-minato','magic-riku','magic-yamato','magic-leon','magic-elliot','magic-sakuya'
}
def load_plan():
    p=json.loads(PLAN.read_text('utf-8'))
    assert (p['model'],p['revision'],p['upstream'],p['checkpointSHA256'],p['steps'])==(MODEL,REVISION,UPSTREAM,CHECKPOINT_SHA256,40)
    actors=p['actors'];assert actors and {a['id'] for a in actors}<=HERO_IDS
    assert len({a['id'] for a in actors})==len(actors)
    for a in actors:
        kind,ident=a['id'].rsplit('-',1)
        assert a['reference']==f'public/sfx/{kind}-voices/{ident.upper()}/attack-1.ogg'
        assert re.fullmatch(r'[0-9a-f]{40}',a['referenceGitBlob']) and re.fullmatch(r'[0-9a-f]{64}',a['referenceSHA256'])
        assert a['lines'] and all(re.fullmatch(r'[a-z][a-z0-9-]*',k) and v and len(v)<=3 and all(isinstance(x,str) and 1<=len(x)<=24 for x in v) for k,v in a['lines'].items())
    assert sorted(x for shard in p['shards'] for x in shard['actors'])==sorted(a['id'] for a in actors)
    return p

def valid_pitch(a,b):
    if min(a.get('frames',0),b.get('frames',0))<4:return False
    ratio=b['hz']/max(a['hz'],1)
    return .68 <= ratio <= 1.47

def shorten_confirmed_internal_silence(wav,raw,attempt):
    """Edit only the quiet centre of independently detected internal pauses.

    This does not change the voice model, text, pitch, syllables or thresholds.
    The before bytes and ASR receipt are preserved in the ledger. After editing,
    the caller reruns the entire strict ASR/audio qualification on raw and MP3.
    """
    if not (raw.get('exact') and raw.get('words') and raw.get('gaps') and raw.get('clip_fraction',1)<.001):
        return None
    duration=float(raw['duration'])
    log=run(['ffmpeg','-hide_banner','-i',str(wav),'-af','silencedetect=noise=-40dB:d=0.25','-f','null','-'],capture_output=True,text=True).stderr
    starts=re.findall(r'silence_start:\s*([0-9.]+)',log)
    ends=re.findall(r'silence_end:\s*([0-9.]+)',log)
    deep=[(float(x),float(y)) for x,y in zip(starts,ends)]
    removed=[]
    for gap in raw['gaps']:
        x,y=float(gap['start']),float(gap['end'])
        if not (x>.3 and duration-y>.18 and y-x>=.55):continue
        # Keep at least 100 ms at both actual gap boundaries, and stay at
        # least 25 ms within the quieter separately measured -40 dB interval.
        candidates=[(max(x+.10,lo+.025),min(y-.10,hi-.025)) for lo,hi in deep]
        candidates=[(a,b) for a,b in candidates if b-a>=.15]
        if candidates:removed.append(max(candidates,key=lambda z:z[1]-z[0]))
    if not removed:return None
    removed.sort()
    if len(removed)>4 or any(a<0 or b>duration or (i and a<removed[i-1][1]) for i,(a,b) in enumerate(removed)):return None
    kept=[];last=0.
    for a,b in removed:
        kept.append((last,a));last=b
    kept.append((last,duration))
    if any(b-a<.05 for a,b in kept):return None
    shortened=sum(b-a for a,b in removed)
    if duration-shortened<.35:return None
    before=attempt/'before-internal-silence-trim.wav'
    wav.rename(before)
    graph=';'.join(f'[0:a]atrim=start={a:.8f}:end={b:.8f},asetpts=PTS-STARTPTS[a{i}]' for i,(a,b) in enumerate(kept))
    graph+=';'+''.join(f'[a{i}]' for i in range(len(kept)))+f'concat=n={len(kept)}:v=0:a=1[clean]'
    try:
        run(['ffmpeg','-v','error','-y','-i',str(before),'-filter_complex',graph,'-map','[clean]','-map_metadata','-1','-c:a','pcm_s16le',str(wav)])
    except Exception:
        if wav.exists():wav.unlink()
        before.rename(wav)
        raise
    return dict(source_sha256=sha(before),source_qa=raw,removed_intervals=[dict(start=a,end=b) for a,b in removed],retained_intervals=[dict(start=a,end=b) for a,b in kept],removed_seconds=round(shortened,8),original_detect_db=-35,confirmed_detect_db=-40,boundary_retained_seconds=.10)

def render(args):
    p=load_plan();shard=next(s for s in p['shards'] if s['id']==args.shard)
    actors={a['id']:a for a in p['actors']};out=args.out.resolve();out.mkdir(parents=True,exist_ok=True)
    ledger=dict(shard=args.shard,model=MODEL,revision=REVISION,upstream=UPSTREAM,checkpoint_sha256=CHECKPOINT_SHA256,plan_sha256=sha(PLAN),accepted={},missing=[],attempts={})
    report=out/'ledger.json';atomic_json(report,ledger)
    assert run(['git','rev-parse','HEAD'],cwd=args.upstream,capture_output=True,text=True).stdout.strip()==UPSTREAM
    sys.path.insert(0,str(args.upstream.resolve()))
    from huggingface_hub import snapshot_download
    from irodori_tts.inference_runtime import InferenceRuntime,RuntimeKey,SamplingRequest,save_wav
    ck=Path(pinned_snapshot(snapshot_download))/'model.safetensors';assert sha(ck)==CHECKPOINT_SHA256
    runtime=InferenceRuntime.from_key(RuntimeKey(checkpoint=str(ck),model_device='cpu',codec_device='cpu',model_precision='fp32',codec_precision='fp32'))
    qa=subprocess.Popen([str(args.asr_python),str(Path(__file__).resolve()),'--qa-worker'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True,bufsize=1)
    def inspect(path,text='',seconds=0.,pitch_only=False):
        qa.stdin.write(json.dumps({'path':str(path),'text':text,'max_seconds':seconds+.35,'pitch_only':pitch_only},ensure_ascii=False)+'\n');qa.stdin.flush()
        line=qa.stdout.readline()
        if not line:raise RuntimeError('QA worker exited')
        return json.loads(line)
    try:
        for actor in shard['actors']:
            a=actors[actor];original=ROOT/a['reference']
            assert run(['git','hash-object',str(original)],cwd=ROOT,capture_output=True,text=True).stdout.strip()==a['referenceGitBlob']
            assert sha(original)==a['referenceSHA256'],('reference source hash mismatch',actor)
            ref=out/('ref-'+actor+'.wav')
            run(['ffmpeg','-v','error','-y','-i',str(original),'-map_metadata','-1','-ac','1',str(ref)])
            ref_qa=inspect(ref,pitch_only=True);assert ref_qa.get('pitch',{}).get('frames',0)>=4,(actor,ref_qa)
            actor_out=out/'accepted'/actor;actor_out.mkdir(parents=True,exist_ok=True)
            for key,variants in a['lines'].items():
                identity=actor+'/'+key
                for k,scale in enumerate((.83,1.02,.89,1.06,.94,1.14)):
                    text=variants[min(k//2,len(variants)-1)]
                    name=actor+'-'+key+'-'+str(k);secs=budget(text,scale)
                    attempt=out/'attempts'/name;attempt.mkdir(parents=True,exist_ok=True)
                    wav=attempt/'raw.wav';mp3=attempt/'clip.mp3'
                    caption=a['caption']+'。カードゲーム中、公開の宣言を一言だけ、その役らしい自然な短い声で明瞭に伝える。参照と同じ声質・高さ・年齢感を維持。'+COMMON
                    entry=dict(actor=actor,key=key,text=text,caption=caption,seconds=secs,seed=seed(p.get('seed','cardclub-rf40')+'-'+name),reference=a['reference'],reference_git_blob=a['referenceGitBlob'],reference_sha256=a['referenceSHA256'],reference_pitch=ref_qa['pitch'],num_steps=40)
                    try:
                        print('GENERATING',actor,key,k,secs,flush=True)
                        req=SamplingRequest(text=text,caption=caption,no_ref=False,ref_wav=str(ref),seconds=secs,num_steps=40,cfg_scale_text=3.0,cfg_scale_caption=3.0,cfg_scale_speaker=5.0,cfg_guidance_mode='independent',seed=entry['seed'],trim_tail=True,context_kv_cache=True)
                        z=runtime.synthesize(req,log_fn=None);save_wav(wav,z.audio,z.sample_rate)
                        raw=inspect(wav,text,secs)
                        if not raw.get('passed') and raw.get('exact') and raw.get('gaps'):
                            cleanup=shorten_confirmed_internal_silence(wav,raw,attempt)
                            if cleanup:
                                entry['internal_silence_cleanup']=cleanup
                                raw=inspect(wav,text,secs)
                        if not raw.get('passed') and raw.get('exact') and not raw.get('gaps') and raw.get('tail_after_asr',0)>.55 and raw.get('words') and raw.get('clip_fraction',1)<.001:
                            keep=min(raw['duration'],max(w['end'] for w in raw['words'])+.16)
                            if keep>=.38 and raw['duration']-keep>.35:
                                before=attempt/'before-terminal-trim.wav';wav.rename(before)
                                run(['ffmpeg','-v','error','-y','-i',str(before),'-t',str(keep),'-af',f'afade=t=out:st={max(0,keep-.045)}:d=0.045','-c:a','pcm_s16le',str(wav)])
                                entry['terminal_cleanup']=dict(retained_seconds=keep,source_sha256=sha(before),source_qa=raw)
                                raw=inspect(wav,text,secs)
                        entry['raw']=raw
                        if not raw.get('passed'):
                            ledger['attempts'][name]=entry;atomic_json(report,ledger);print('REJECT RAW',actor,key,k,raw.get('transcript'),raw.get('tail_after_asr'),flush=True);continue
                        run(['ffmpeg','-v','error','-y','-i',str(wav),'-map_metadata','-1','-af','loudnorm=I=-18:TP=-1.5:LRA=7','-ac','1','-ar','44100','-c:a','libmp3lame','-b:a','96k',str(mp3)])
                        checked=inspect(mp3,text,secs);entry['mp3']=checked
                        pitch_ok=valid_pitch(ref_qa['pitch'],checked.get('pitch',{}));entry['register_ok']=pitch_ok
                        if checked.get('passed') and pitch_ok:
                            path=actor_out/(key+'.mp3');path.write_bytes(mp3.read_bytes())
                            entry.update(sha256=sha(path),bytes=path.stat().st_size,path=f'sfx/table-declarations/{actor}/{key}.mp3',duration=checked['duration'],approved_model=MODEL)
                            ledger['accepted'][identity]=entry
                            print('ACCEPTED',actor,key,checked['transcript'],checked['duration'],checked['pitch'],flush=True)
                            ledger['attempts'][name]=entry;atomic_json(report,ledger);break
                        print('REJECT MP3/REGISTER',actor,key,k,checked.get('transcript'),checked.get('pitch'),entry['reference_pitch'],flush=True)
                    except Exception as exc:
                        entry['error']=str(exc);print('ERROR',name,str(exc),flush=True)
                    ledger['attempts'][name]=entry;atomic_json(report,ledger)
                if identity not in ledger['accepted']:
                    ledger['missing'].append(identity);atomic_json(report,ledger)
    finally:
        qa.stdin.close();qa.wait(timeout=20)
    print('QUALIFIED',len(ledger['accepted']),'MISSING',ledger['missing'],flush=True)
    if ledger['missing']:sys.exit(2)

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--plan',action='store_true');p.add_argument('--qa-worker',action='store_true');p.add_argument('--shard',type=int,default=0);p.add_argument('--upstream',type=Path);p.add_argument('--asr-python',type=Path);p.add_argument('--out',type=Path,default=Path('speech'));a=p.parse_args()
    if a.qa_worker:worker()
    elif a.plan:
        v=load_plan();print('Qualified plan',len(v['actors']),'actors',sum(len(x['lines']) for x in v['actors']),'public declaration lines')
    else:render(a)
