"""Pinned user-requested Irodori RF40 for exclusively Lantern War fictional enemy and growth speech."""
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
def normalized(s):
    return ''.join(c for c in unicodedata.normalize('NFKC',s) if unicodedata.category(c)[0] not in ('P','Z','S','C'))
def worker():
    # Matches the existing RF enemy pipeline's CPU medium, strict kana/exact transcription
    # and independently measured terminal activity. No reference audio library is used.
    import numpy as np
    from faster_whisper import WhisperModel
    from pykakasi import kakasi
    kk=kakasi()
    def reading(s):
        return normalized(''.join(x['hira'] for x in kk.convert(s)))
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


PLAN=ROOT/'assets/lantern-war/enemy-growth-voices/voice-plan.json'
DIRECTION={
 'growth-1':'成長した達成の喜び。短く爽やかに、自分の実力が増したと感じる台詞。',
 'growth-2':'成長した達成の喜び。短く爽やかに、本人らしい別の一言。',
 'attack':'架空の戦闘アクション、短く明瞭に言い切る。',
 'skill':'架空の術技を発動する。芯のある演技で短く明瞭に。',
 'defense':'落ち着いて防御する。威勢のよい掛け声か静かな自信。',
 'damage':'短い驚き。台詞以外の叫びを入れない。',
 'defeat':'静かな敗北、役柄の品格を保つ。台詞以外の声を入れない。'
}
def load_plan():
    p=json.loads(PLAN.read_text('utf-8'))
    assert p['model']==MODEL and p['revision']==REVISION and p['upstream']==UPSTREAM and p['checkpointSHA256']==CHECKPOINT_SHA256 and p['steps']==40
    assert len(p['enemies'])==0 and len(p['growth'])==4 and len([r for r in p['growth'] if r['reuse']])==0
    actors=p['enemies']+p['growth']
    assert all(not r['actor'].startswith('elementary-') for r in actors)
    assert len({r['actor'] for r in actors})==4
    for r in p['growth']:
        assert r['reference'] and re.fullmatch(r'[0-9a-f]{40}',r['referenceGitBlob'])
        assert set(r['lines']) in ({'growth-1'},{'growth-2'})
        assert not r['reference'].startswith('public/sfx/elementary')
    for r in p['enemies']:
        assert not r['reference'] and set(r['lines'])=={'attack','skill','defense','damage','defeat'}
    assert all(set(r['alternates'])==set(r['lines']) for r in p['growth'])
    assert sorted(a for s in p['shards'] for a in s['actors'])==sorted(r['actor'] for r in actors if not r['reuse'])
    return p
def valid_pitch(a,b):
    if min(a.get('frames',0),b.get('frames',0))<4:return False
    ratio=b['hz']/max(a['hz'],1)
    return .68 <= ratio <= 1.47
def record(args):
    import base64
    plan=load_plan()
    selected=next(s for s in plan['shards'] if s['id']==args.shard)
    rows={r['actor']:r for r in plan['enemies']+plan['growth']}
    out=args.out.resolve();out.mkdir(parents=True,exist_ok=True)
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
        qa.stdin.write(json.dumps({'path':str(path),'text':text,'max_seconds':seconds+0.35,'pitch_only':pitch_only},ensure_ascii=False)+'\n');qa.stdin.flush()
        line=qa.stdout.readline()
        if not line:raise RuntimeError('QA worker exited')
        return json.loads(line)
    try:
        for actor in selected['actors']:
            r=rows[actor];assert not r['reuse']
            actor_out=out/'accepted'/actor;actor_out.mkdir(parents=True,exist_ok=True)
            ref=None;ref_qa=None
            if r['reference']:
                actual=ROOT/r['reference']
                assert run(['git','hash-object',str(actual)],cwd=ROOT,capture_output=True,text=True).stdout.strip()==r['referenceGitBlob']
                ref=out/('ref-'+actor+'.wav')
                run(['ffmpeg','-v','error','-y','-i',str(actual),'-ac','1',str(ref)])
                ref_qa=inspect(ref,pitch_only=True);assert ref_qa.get('pitch',{}).get('frames',0)>=4,(actor,ref_qa)
            # Generate an anchor action first for each new fictional enemy.
            for action,primary in r['lines'].items():
                key=actor+'/'+action
                for k,scale in enumerate((0.85,0.98,0.9,1.06)):
                    text=primary if k<2 else r['alternates'][action]
                    name=actor+'-'+action+'-'+str(k);secs=budget(text,scale)
                    attempt=out/'attempts'/name;attempt.mkdir(parents=True,exist_ok=True)
                    wav=attempt/'raw.wav';ogg=attempt/'clip.ogg'
                    caption=r['caption']+'。'+DIRECTION[action]+('。参照と同じ声質・高さ・年齢感を維持する。' if ref else '。')+COMMON
                    entry=dict(actor=actor,action=action,text=text,caption=caption,seconds=secs,seed=seed('retake-I-'+name),reference=r['reference'],reference_git_blob=r.get('referenceGitBlob'),reference_sha256=sha(ref) if ref else None,reference_pitch=ref_qa.get('pitch') if ref_qa else None)
                    try:
                        print('GENERATING',actor,action,k,secs,flush=True)
                        req=SamplingRequest(text=text,caption=caption,no_ref=ref is None,ref_wav=str(ref) if ref else None,seconds=secs,num_steps=40,
                            cfg_scale_text=3.0,cfg_scale_caption=3.0,cfg_scale_speaker=(6.0 if actor=='high-school-assassin' else 5.0) if ref else 0.0,cfg_guidance_mode='independent',
                            seed=entry['seed'],trim_tail=True,context_kv_cache=True)
                        z=runtime.synthesize(req,log_fn=None);save_wav(wav,z.audio,z.sample_rate)
                        raw=inspect(wav,text,secs)
                        if not raw.get('passed') and raw.get('exact') and not raw.get('gaps') and raw.get('tail_after_asr',0)>.55 and raw.get('words') and raw.get('clip_fraction',1)<.001:
                            # Edit only this model's existing recorded material: remove a
                            # non-dialogue terminal overhang, never synthesize missing sound.
                            # Revalidate the full retained utterance before encoding.
                            keep=min(raw['duration'],max(w['end'] for w in raw['words'])+.16)
                            if keep>=.45 and raw['duration']-keep>.35:
                                original=attempt/'before-terminal-trim.wav';wav.rename(original)
                                run(['ffmpeg','-v','error','-y','-i',str(original),'-t',str(keep),'-af',f'afade=t=out:st={max(0,keep-.045)}:d=0.045','-c:a','pcm_s16le',str(wav)])
                                entry['terminal_cleanup']=dict(retained_seconds=keep,original_sha256=sha(original),original_qa=raw)
                                raw=inspect(wav,text,secs)
                        entry['raw']=raw
                        if not raw.get('passed'):
                            ledger['attempts'][name]=entry;atomic_json(report,ledger);print('REJECT RAW',actor,action,k,raw.get('transcript'),raw.get('tail_after_asr'),flush=True);continue
                        run(['ffmpeg','-v','error','-y','-i',str(wav),'-map_metadata','-1','-af','loudnorm=I=-18:TP=-1.5:LRA=7','-ac','1','-ar','48000','-c:a','libvorbis','-q:a','5',str(ogg)])
                        checked=inspect(ogg,text,secs);entry['ogg']=checked
                        pitch_ok=checked.get('pitch',{}).get('frames',0)>=4 and (not ref_qa or valid_pitch(ref_qa['pitch'],checked.get('pitch',{})))
                        if actor=='high-school-assassin':pitch_ok=pitch_ok and .78<=checked.get('pitch',{}).get('hz',0)/max(ref_qa['pitch']['hz'],1)<=1.28
                        entry['register_ok']=pitch_ok
                        if checked.get('passed') and pitch_ok:
                            path=actor_out/(action+'.ogg');path.write_bytes(ogg.read_bytes())
                            entry['sha256']=sha(path);entry['bytes']=path.stat().st_size
                            entry['path']='sfx/lantern-war/growth/'+actor+'/'+action+'.ogg' if r['kind']=='growth' else 'sfx/lantern-war/enemy-original/'+actor+'/'+action+'.ogg'
                            entry['duration']=checked['duration'];entry['approved_model']=MODEL
                            ledger['accepted'][key]=entry
                            print('ACCEPTED',actor,action,checked.get('transcript'),checked.get('pitch'),flush=True)
                            # New speech anchors are never borrowed from another character.
                            if ref is None:
                                ref=out/('anchor-'+actor+'.wav');ref.write_bytes(wav.read_bytes());ref_qa=inspect(ref,pitch_only=True)
                                assert ref_qa.get('pitch',{}).get('frames',0)>=4
                            payload=dict(actor=actor,action=action,path=entry['path'],sha256=entry['sha256'],bytes=entry['bytes'],duration=entry['duration'],text=text,metadata=entry,b64=base64.b64encode(path.read_bytes()).decode('ascii'))
                            print('VOICE_ASSET='+json.dumps(payload,ensure_ascii=False,separators=(',',':')),flush=True)
                            ledger['attempts'][name]=entry;atomic_json(report,ledger);break
                        print('REJECT OGG/REGISTER',actor,action,k,checked.get('transcript'),checked.get('pitch'),entry['reference_pitch'],flush=True)
                    except Exception as exc:
                        entry['error']=str(exc);print('ERROR',name,str(exc),flush=True)
                    ledger['attempts'][name]=entry;atomic_json(report,ledger)
                if key not in ledger['accepted']:ledger['missing'].append(key);atomic_json(report,ledger)
    finally:
        qa.stdin.close();qa.wait(timeout=120);atomic_json(report,ledger)
    print('SHARD_RECEIPT='+json.dumps(dict(shard=args.shard,accepted=len(ledger['accepted']),expected=selected['cost'],missing=ledger['missing'])),flush=True)
    if ledger['missing']:raise SystemExit(1)
def main():
    p=argparse.ArgumentParser()
    p.add_argument('--qa-worker',action='store_true');p.add_argument('--plan',action='store_true')
    p.add_argument('--shard',type=int);p.add_argument('--upstream',type=Path);p.add_argument('--asr-python',type=Path);p.add_argument('--out',type=Path)
    args=p.parse_args()
    if args.qa_worker:return worker()
    if args.plan:load_plan();print('4 final failed-only actor matched growth lines; alternative concise text only if needed, no enemy or elementary actors.');return
    assert args.shard in range(2) and args.upstream and args.asr_python and args.out
    return record(args)
if __name__=='__main__':main()
