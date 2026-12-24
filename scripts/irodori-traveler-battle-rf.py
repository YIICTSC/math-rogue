"""Phase 2: one confirmed synthetic anchor per fictional elementary hero, RF40.
Do not publish until all accepted action variants have clear speech/audio QA.
Pending equivalent short-reading clips are retained separately for human review.
"""
import argparse, importlib.util, json, re, shutil, subprocess, sys
from pathlib import Path

P=Path(__file__).resolve()
spec=importlib.util.spec_from_file_location('traveler_audition_rf',P.with_name('irodori-traveler-rf.py'))
rf=importlib.util.module_from_spec(spec);spec.loader.exec_module(rf)
ROOT=rf.ROOT
AUD=ROOT/'voice-production/traveler/auditions'
APPROVAL=ROOT/'docs/irodori-traveler-approved-voices.json'
DIRECTION={
 'attack':'短く明瞭な攻撃アクション。台詞が先。鋭い立ち上がり、語尾は止める。',
 'skill':'技の発動。子どものキャラクター本来の声を保ち、言葉を明瞭に。',
 'ultimate':'とっておきの技。自信と勢い、声を張る場合も自然な発声。',
 'damage':'短い驚きや痛み。台詞だけ、演出の余分な叫びやうめきを入れない。',
 'heal':'励まし、優しさ、回復のかけ声。キャラクターらしく明瞭に。',
 'win':'達成した喜び。語尾を自然に、追加拍手や声を入れない。',
 'defeat':'悔しさ、静かな落胆。台詞以外の嗚咽や余計な発音を入れない。'
}
def approvals():
    plan=rf.load_plan()
    a=json.loads(APPROVAL.read_text(encoding='utf-8'));ledger=json.loads((AUD/'ledger.json').read_text(encoding='utf-8'))
    assert ledger['model']==rf.MODEL and ledger['revision']==rf.REVISION and ledger['plan_sha256']==rf.sha(rf.PLAN)
    assert a['plan_sha256']==rf.sha(rf.PLAN) and bool(a['heroes']) and set(a['heroes'])<=set(rf.IDS)
    for row in plan['heroes']:
        sp=row['id']
        if sp not in a['heroes']:continue
        entry=ledger['references'][sp];confirmed=a['heroes'][sp]
        assert confirmed['reference_sha256']==entry['sha256']['reference.flac']
        assert confirmed['caption']==entry['caption'] and confirmed['sample']==entry['text']
        assert confirmed['source_sha256']==entry['sha256']['sample.mp3']
        if confirmed['qualification']=='strict':
            assert all(entry[k]['passed'] for k in ('raw','ogg','mp3'))
        else:
            assert confirmed['qualification']=='exact-sentence-pause-candidate' and entry['audition_review']['strict_original_pass_flags_retained']
            assert entry['audition_review']['raw_ogg_mp3_text_exact'] and not entry['audition_review']['human_hearing_claimed']
            assert all(entry[k]['exact'] and entry[k]['rms']>.001 and entry[k]['clip_fraction']<.001 and entry[k]['tail_after_asr']<=.15 and all(g['end']-g['start']<=1.1 for g in entry[k]['gaps']) for k in ('raw','ogg','mp3'))
        assert rf.sha(AUD/sp/'reference.flac')==confirmed['reference_sha256']
    return plan,a,ledger

def short_equivalent(q,text,secs):
    """Suggest, never silently adopt, narrowly equivalent ASR terminal notation.
    All clipping, silence, tail and duration gates must still pass.
    """
    if q.get('passed'):return True
    expected=q.get('expected_reading','');actual=q.get('reading','')
    if not expected or not actual or len(expected)>12:return False
    def soft(s):
        return re.sub(r'[っッー]+$','',s)
    audible=(bool(q.get('words')) and not q.get('gaps') and 0.25<=q.get('duration',-1)<=secs+0.35
       and q.get('rms',0)>0.001 and q.get('clip_fraction',1)<0.001 and q.get('tail_after_asr',999)<=0.55)
    return bool(audible and soft(actual) and soft(actual)==soft(expected))
def battle(args):
    plan,a,ledger=approvals();row=next(r for r in plan['heroes'] if r['id']==args.speaker);speaker=row['id']
    out=args.out.resolve();out.mkdir(parents=True,exist_ok=True);rp=out/(speaker+'.json')
    result=dict(speaker=speaker,model=rf.MODEL,revision=rf.REVISION,upstream=rf.UPSTREAM,checkpoint_sha256=rf.CHECKPOINT_SHA256,
                plan_sha256=rf.sha(rf.PLAN),reference_sha256=a['heroes'][speaker]['reference_sha256'],accepted={},pending={},attempts={})
    rf.atomic_json(rp,result)
    ref=out/'synthetic-reference.wav'
    rf.run(['ffmpeg','-v','error','-y','-i',str(AUD/speaker/'reference.flac'),str(ref)])
    assert rf.run(['git','rev-parse','HEAD'],cwd=args.upstream,capture_output=True,text=True).stdout.strip()==rf.UPSTREAM
    sys.path.insert(0,str(args.upstream.resolve()))
    from huggingface_hub import snapshot_download
    from irodori_tts.inference_runtime import InferenceRuntime,RuntimeKey,SamplingRequest,save_wav
    ck=Path(rf.pinned_snapshot(snapshot_download))/'model.safetensors'
    assert rf.sha(ck)==rf.CHECKPOINT_SHA256
    runtime=InferenceRuntime.from_key(RuntimeKey(checkpoint=str(ck),model_device='cpu',codec_device='cpu',model_precision='fp32',codec_precision='fp32'))
    qa=subprocess.Popen([str(args.asr_python),str(P),'--qa-worker'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True,bufsize=1)
    def inspect(path,text,seconds):
        qa.stdin.write(json.dumps({'path':str(path),'text':text,'max_seconds':seconds+0.35},ensure_ascii=False)+'\n');qa.stdin.flush()
        line=qa.stdout.readline()
        if not line:raise RuntimeError('ASR worker exited')
        return json.loads(line)
    def preserve(group,clip,entry,ogg,mp3):
        dst=out/group/clip;dst.mkdir(parents=True,exist_ok=True)
        for x in (ogg,mp3):shutil.copyfile(x,dst/x.name)
        entry['sha256']={x.name:rf.sha(x) for x in (ogg,mp3)}
        result[group][clip]=entry
    try:
        for action,lines in row['lines'].items():
            for j,text in enumerate(lines,1):
                clip=f'{action}-{j}'
                # Three bounded attempts with different stable seeds and length
                # budgets. Reference is the same approved original synthetic anchor.
                for k,scale in enumerate((1.0,0.85,1.15)):
                    key=f'{speaker}-{clip}-v1-{k}';secs=rf.budget(text,scale)
                    caption=row['caption']+'。'+DIRECTION[action]+rf.COMMON
                    entry=dict(speaker=speaker,clip=clip,action=action,text=text,caption=caption,seconds=secs,
                        seed=rf.seed(key),reference_sha256=result['reference_sha256'],asr_model='medium')
                    work=out/'attempts'/key;work.mkdir(parents=True,exist_ok=True)
                    wav=work/'raw.wav';ogg=work/'clip.ogg';mp3=work/'clip.mp3'
                    try:
                        print('GENERATING',speaker,clip,k,secs,flush=True)
                        req=SamplingRequest(text=text,caption=caption,no_ref=False,ref_wav=str(ref),seconds=secs,
                            num_steps=40,cfg_scale_text=3.0,cfg_scale_caption=3.0,cfg_scale_speaker=5.0,cfg_guidance_mode='independent',
                            seed=rf.seed(key),trim_tail=True,context_kv_cache=True)
                        generated=runtime.synthesize(req,log_fn=None);save_wav(wav,generated.audio,generated.sample_rate)
                        raw=inspect(wav,text,secs)
                        common=['ffmpeg','-v','error','-y','-i',str(wav),'-af','loudnorm=I=-18:TP=-1.5:LRA=7','-ac','1','-ar','48000']
                        rf.run(common+['-c:a','libvorbis','-q:a','5',str(ogg)])
                        rf.run(common+['-c:a','libmp3lame','-b:a','96k',str(mp3)])
                        og=inspect(ogg,text,secs);mp=inspect(mp3,text,secs)
                        entry.update(raw=raw,ogg=og,mp3=mp)
                        if all(q.get('passed') for q in (raw,og,mp)):
                            preserve('accepted',clip,entry,ogg,mp3)
                            if clip in result['pending']:
                                result['pending'].pop(clip);shutil.rmtree(out/'pending'/clip)
                            print('ACCEPTED',speaker,clip,raw['transcript'],flush=True)
                            result['attempts'][key]=entry;rf.atomic_json(rp,result);break
                        if clip not in result['pending'] and all(short_equivalent(q,text,secs) for q in (raw,og,mp)):
                            # The source waveform must be auditioned before this can
                            # join production. It is never counted in the exact bank.
                            entry['review_reason']='ASR short terminal kana/elongation notation only; all audio quality gates passed; human review required'
                            preserve('pending',clip,entry,ogg,mp3)
                            print('REVIEW CANDIDATE',speaker,clip,raw.get('transcript'),flush=True)
                        else:
                            print('REJECTED',speaker,clip,k,raw.get('transcript'),og.get('transcript'),mp.get('transcript'),flush=True)
                    except Exception as exc:
                        entry['error']=str(exc);print('ERROR',key,exc,flush=True)
                    result['attempts'][key]=entry;rf.atomic_json(rp,result)
    finally:
        qa.stdin.close();qa.wait(timeout=120);rf.atomic_json(rp,result)
    print('BATTLE',speaker,'exact',len(result['accepted']),'pending',len(result['pending']),flush=True)
    if len(result['accepted'])!=16:raise SystemExit(1)

def collect(args):
    plan,a,ledger=approvals();src=args.collect.resolve();out=args.out.resolve();out.mkdir(parents=True,exist_ok=True)
    book=dict(model=rf.MODEL,revision=rf.REVISION,upstream=rf.UPSTREAM,checkpoint_sha256=rf.CHECKPOINT_SHA256,
      plan_sha256=rf.sha(rf.PLAN),accepted={},pending={},missing=[],reports=[])
    for row in plan['heroes']:
        sp=row['id']
        if sp not in a['heroes']:continue
        expected={f'{act}-{i}' for act,lines in row['lines'].items() for i,_ in enumerate(lines,1)}
        matches=list(src.rglob(sp+'.json'));found=set()
        if len(matches)==1:
            p=matches[0];data=json.loads(p.read_text(encoding='utf-8'))
            assert data['speaker']==sp and data['reference_sha256']==a['heroes'][sp]['reference_sha256']
            assert data['model']==rf.MODEL and data['revision']==rf.REVISION and data['checkpoint_sha256']==rf.CHECKPOINT_SHA256
            assert data['plan_sha256']==rf.sha(rf.PLAN)
            book['reports'].append(data)
            for stage in ('accepted','pending'):
                for clip,entry in data[stage].items():
                    assert clip in expected and clip not in found
                    if stage=='accepted':assert all(entry[x]['passed'] for x in ('raw','ogg','mp3'))
                    else:assert entry.get('review_reason')
                    target=out/stage/sp/clip;target.mkdir(parents=True,exist_ok=True)
                    for name,pin in entry['sha256'].items():
                        old=p.parent/stage/clip/name
                        assert name in ('clip.ogg','clip.mp3') and rf.sha(old)==pin
                        shutil.copyfile(old,target/name)
                    book[stage][sp+'/'+clip]=entry
                    rf.atomic_json(target/'qa.json',entry);found.add(clip)
        book['missing']+=sorted(sp+'/'+clip for clip in expected-found)
    rf.atomic_json(out/'ledger.json',book)
    print('BATTLE COLLECT',len(book['accepted']),'exact',len(book['pending']),'review required,',len(book['missing']),'missing',flush=True)
def main():
    p=argparse.ArgumentParser();p.add_argument('--plan',action='store_true');p.add_argument('--qa-worker',action='store_true')
    p.add_argument('--speaker',choices=rf.IDS);p.add_argument('--upstream',type=Path);p.add_argument('--asr-python',type=Path)
    p.add_argument('--out',type=Path);p.add_argument('--collect',type=Path);args=p.parse_args()
    if args.qa_worker:return rf.worker()
    if args.plan:
        approvals();print('Confirmed original synthetic anchors and selected battle utterances validated.');return
    if args.collect:return collect(args)
    assert args.speaker and args.upstream and args.asr_python and args.out
    return battle(args)
if __name__=='__main__':main()
