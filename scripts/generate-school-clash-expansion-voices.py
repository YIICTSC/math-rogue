#!/usr/bin/env python3
"""Generate original pair dialogue with pinned Irodori-TTS v5 MeanFlow on CPU.

Each independent shard handles exactly one speaker and phase (10 utterances).
Audio is normalized, decoded and checked with optional independent Japanese ASR.
The same original high-school combat references as School Clash v8 are used.
"""
from __future__ import annotations
import argparse, base64, difflib, hashlib, json, os, re, subprocess, tempfile, unicodedata
from pathlib import Path

p=argparse.ArgumentParser()
p.add_argument('--repo',type=Path,required=True)
p.add_argument('--plan',type=Path,required=True)
p.add_argument('--output',type=Path,required=True)
p.add_argument('--shard',required=True)
p.add_argument('--asr',action='store_true')
a=p.parse_args()
root=a.repo.resolve(); plan=json.loads(a.plan.read_text()); out=a.output.resolve()

import torch, numpy as np, soundfile as sf
from huggingface_hub import snapshot_download
from irodori_tts.inference_runtime import InferenceRuntime, RuntimeKey, SamplingRequest, save_wav
torch.set_num_threads(min(4,os.cpu_count() or 2))

heroes=plan['heroes']
shard=plan['shards'][a.shard]
a.speaker=shard['speaker']; a.phase=shard['phase']
assert a.speaker in heroes
revision=subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip()
assert revision==plan['revision'],revision
checkpoint=Path(snapshot_download(repo_id=plan['model'],revision=plan['model_revision'],
    allow_patterns=['model.safetensors','tokenizer/*']))/'model.safetensors'
def digest(path):
    with open(path,'rb') as f: return hashlib.file_digest(f,'sha256').hexdigest()
checkpoint_sha=digest(checkpoint)
assert checkpoint_sha==plan['checkpoint_sha256'],checkpoint_sha
runtime=InferenceRuntime.from_key(RuntimeKey(checkpoint=str(checkpoint),model_device='cpu',codec_device='cpu',model_precision='fp32',codec_precision='fp32'))
assert runtime.watermarker.ready,'SilentCipher unavailable'

lines=plan['lines']
expected=set(plan['expected'])
assert set(lines)==expected and len(expected)==plan['expected_count']
for key,v in lines.items():
    assert v['speaker'] in heroes and key.endswith('.ogg') and '/' not in key
    assert isinstance(v['text'],str) and 2<=len(v['text'])<=100
    assert v['path'].startswith('public/sfx/school-clash-') and '..' not in v['path']
jobs=[(key,lines[key]) for key in shard['keys']]
assert jobs and len(jobs)==8 and all(v['speaker']==a.speaker and v['phase'] in ('opening','ending') for key,v in jobs)

asr_model=None; kakasi=None
if a.asr:
    from faster_whisper import WhisperModel
    from pykakasi import kakasi as make_kakasi
    asr_model=WhisperModel("medium",device="cpu",compute_type="int8",cpu_threads=4,num_workers=1)
    kakasi=make_kakasi()

def reading(text):
    text=unicodedata.normalize('NFKC',text)
    if kakasi is not None:
        text=''.join(row['hira'] for row in kakasi.convert(text))
    text=''.join(chr(ord(ch)-96) if '\u30a1'<=ch<='\u30f6' else ch for ch in text)
    return re.sub(r'[^\wぁ-んー]', '', text)

def measure_audio(path):
    data,rate=sf.read(path)
    assert data.ndim==1 and rate==24000 and np.isfinite(data).all()
    duration=len(data)/rate
    assert .26<duration<=max_seconds+.1,(path,duration)
    peak=float(np.max(np.abs(data))); rms=float(np.sqrt(np.mean(data**2)))
    assert peak>.012 and peak<.995 and rms>.003,(path,peak,rms)
    window=rate//100
    chunk=np.pad(data,(0,(-len(data))%window)).reshape(-1,window)
    energy=np.sqrt(np.mean(chunk**2,axis=1))
    active=np.flatnonzero(energy>=max(0.002,float(np.max(energy))*.035))
    assert len(active)>8,(path,'insufficient active speech')
    start=float(active[0]/100); end=float((active[-1]+1)/100)
    assert end-start>.16 and start<1.3 and duration-end<1.6,(path,duration,start,end)
    return {'seconds':round(duration,4),'peak':round(peak,6),'rms':round(rms,6),
        'active_start':round(start,4),'active_end':round(end,4),
        'active_fraction':round(len(active)/len(energy),4),
        'sample_rate':rate,'channels':1}

def recognize(path,text):
    if asr_model is None: return {'transcript':None,'similarity':None}
    pcm=subprocess.check_output(['ffmpeg','-v','error','-i',str(path),'-ac','1','-ar','16000','-f','f32le','-'])
    samples=np.frombuffer(pcm,dtype='<f4').copy()
    seg,_=asr_model.transcribe(samples,language='ja',beam_size=3,temperature=0,condition_on_previous_text=False,
        vad_filter=False,without_timestamps=False)
    rows=list(seg); transcript=''.join(s.text for s in rows).strip()
    want=reading(text); got=reading(transcript)
    score=difflib.SequenceMatcher(None,want,got).ratio()
    return {'transcript':transcript,'similarity':round(score,4),'expected_kana':want,'recognized_kana':got}

out.mkdir(parents=True,exist_ok=True)
manifest={}
phase_style={'opening':'夏の海辺の大会へ向かう直前、気の置けない相棒に直接話しかける自然な会話。夏を楽しみながら前向きで軽やかに。','ending':'海辺の夏の大会後、相棒に直接話しかける自然な会話。さわやかな夏夕暮れの達成感があり穏やか。','combat':'格闘ゲームの緊迫した戦闘中。キャラクターらしい迫力ある短い声。','combo':'相棒と息を合わせる連携必殺技の戦闘中。迫力を持たせながらも短く、明瞭で自然な掛け合い。'}
max_seconds=8
with tempfile.TemporaryDirectory() as d:
    temp=Path(d)
    refs=[]; ref_hashes={}
    for idx,ref in enumerate(plan['reference_paths'][a.speaker]):
        src=root/ref['path']
        assert digest(src)==ref['sha256'],src
        wav=temp/('%02d.wav'%idx)
        subprocess.run(['ffmpeg','-v','error','-y','-i',str(src),'-ac','1','-ar','24000',str(wav)],check=True)
        refs.append(str(wav));ref_hashes[ref['path']]=digest(src)
    for key,line in jobs:
        a.phase=line['phase']
        text=line['text']; caption=heroes[a.speaker]+' '+phase_style[a.phase]+' 読む言葉は指定の台詞のみ。自然な標準語の発音。参照音声と同じキャラクター。余分な掛け声、笑い、音楽、効果音なし。最後まで明瞭に発音。'
        tag={'opening':'[clear, natural, determined]','ending':'[warm, sincere, relieved]','combat':'[clear, intense battle call]','combo':'[clear, determined, dynamic battle call]'}[a.phase]
        if a.phase=='combat':
            tag=line.get('tag',tag)
        candidates=[]
        for attempt in range(7 if asr_model else 2):
            seed=20270105+int(hashlib.sha256((key+'/'+str(attempt)).encode()).hexdigest()[:7],16)
            tmpwav=temp/'line.wav'; tmpogg=temp/f'candidate-{attempt}.ogg'
            try:
                result=runtime.synthesize(SamplingRequest(text=tag+line.get('reading',text),style_caption=caption,ref_wavs=refs,
                    num_steps=4,seed=seed,max_seconds=max_seconds,seconds=line.get("seconds"),duration_scale=line.get("duration_scale",1.0),split_long_text=False),log_fn=lambda msg:print(msg,flush=True))
                save_wav(str(tmpwav),result.audio,result.sample_rate)
                subprocess.run(['ffmpeg','-v','error','-y','-i',str(tmpwav),'-af','loudnorm=I=-18:TP=-1.5:LRA=7','-ac','1','-ar','24000','-c:a','libvorbis','-q:a','4',str(tmpogg)],check=True)
                metrics=measure_audio(tmpogg)
                sig,_=sf.read(tmpogg)
                edge=float(np.sqrt(np.mean(sig[-720:]**2)))
                tail=metrics['seconds']-metrics['active_end']
                if tail<.03 and edge>max(.035,metrics['rms']*1.25):
                    raise ValueError('audible hard cutoff')
                asr=recognize(tmpogg,line.get('expected_reading',text))
                candidate={'file':tmpogg,'attempt':attempt,'seed':seed,'metrics':metrics,'asr':asr}
                candidates.append(candidate)
                print('QA_CANDIDATE',key,attempt,metrics,asr,flush=True)
                if asr['similarity'] is None or asr['similarity']>=.99:break
            except Exception as err:
                print('QA_RETRY',key,attempt,repr(err),flush=True)
        if not candidates: raise ValueError('No valid audio: '+key)
        selected=max(candidates,key=lambda c:c['asr']['similarity'] if c['asr']['similarity'] is not None else 1)
        dest=out/key;dest.write_bytes(selected['file'].read_bytes())
        qa=selected['asr']; status='independent_asr_match' if qa['similarity'] is not None and qa['similarity']>=.86 else ('asr_review_required' if qa['similarity'] is not None else 'signal_verified_only')
        entry={'text':text,'independent_asr_model':'medium','duration_scale':line.get('duration_scale',1.0),'manual_seconds':line.get('seconds'),'path':line['path'],'synthesis_text':line.get('reading',text),'speaker':a.speaker,'phase':a.phase,'caption':caption,'tag':tag,
            'seed':selected['seed'],'attempt':selected['attempt'],'sha256':digest(dest),'bytes':dest.stat().st_size,
            'revision':revision,'model':plan['model'],'model_revision':plan['model_revision'],
            'checkpoint_sha256':checkpoint_sha,'device':'cpu','codec':'cpu','silentcipher':True,'steps':4,
            'refs':ref_hashes,'metrics':selected['metrics'],'asr':qa,'qa_status':status}
        manifest[key]=entry
        print('PAIR_META '+key+' '+base64.b64encode(json.dumps(entry,ensure_ascii=False).encode()).decode(),flush=True)
        b64=base64.b64encode(dest.read_bytes()).decode()
        # Chunk records keep log retrieval bounded and checksum-verifiable.
        parts=[b64[i:i+8192] for i in range(0,len(b64),8192)]
        for i,part in enumerate(parts):print(f'PAIR_CLIP {key} {i+1}/{len(parts)} {part}',flush=True)
        (out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
print(f'PAIR_AUDIO_DONE {a.shard} {a.speaker} {a.phase} {len(manifest)}',flush=True)
