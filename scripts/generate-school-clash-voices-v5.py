#!/usr/bin/env python3
"""Generate original school-clash lines on CPU with the official Irodori v5 runtime."""
import argparse, base64, hashlib, json, math, os, pathlib, subprocess, sys, tempfile
from pathlib import Path
p=argparse.ArgumentParser()
p.add_argument('--repo',type=Path,required=True)
p.add_argument('--plan',type=Path,required=True)
p.add_argument('--output',type=Path,required=True)
p.add_argument('--heroes',nargs='+',required=True)
a=p.parse_args(); root=a.repo.resolve(); output=a.output.resolve(); plan=json.loads(a.plan.read_text())
import torch, numpy as np, soundfile as sf
from irodori_tts.inference_runtime import InferenceRuntime, RuntimeKey, SamplingRequest, download_hf_checkpoint, save_wav
torch.set_num_threads(min(4,os.cpu_count() or 2))
revision=subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip()
assert revision==plan['revision'],revision
checkpoint=Path(download_hf_checkpoint(plan['model']))
def digest(file):
    with open(file,'rb') as f: return hashlib.file_digest(f,'sha256').hexdigest()
checkpoint_sha=digest(checkpoint)
runtime=InferenceRuntime.from_key(RuntimeKey(checkpoint=str(checkpoint),model_device='cpu',codec_device='cpu',model_precision='fp32',codec_precision='fp32'))
assert runtime.watermarker.ready,'SilentCipher unavailable'
output.mkdir(parents=True,exist_ok=True)
manifest={}
styles={'ready':'明瞭で自信のある試合前の一言。','jump':'一瞬の短い掛け声。息を吐き切ってすぐ終わる。','super':'必殺技の名前を一息で鋭く叫ぶ。','assist':'相棒に素早く合図する。','win':'試合に勝った直後の自然な喜び。'}
for hero in a.heroes:
    spec=plan['heroes'][hero]
    with tempfile.TemporaryDirectory() as d:
        temp=Path(d)
        references=[]
        reference_hashes={}
        for variant in plan['reference_variants']:
            source=root/'public/sfx/high-school-voices'/hero/(variant+'.ogg')
            wav=temp/(variant+'.wav')
            subprocess.run(['ffmpeg','-v','error','-y','-i',str(source),'-ac','1','-ar','24000',str(wav)],check=True)
            references.append(str(wav));reference_hashes[str(source.relative_to(root))]=digest(source)
        for event,spoken in spec['lines'].items():
            seed=20270102+int(hashlib.sha256((hero+'/'+event).encode()).hexdigest()[:6],16)
            caption=spec['style']+' '+styles[event]+' 読む語句は指定した台詞だけ。音楽や効果音なし。参照の同一キャラクターの声質を維持。'
            tag={'jump':'[brief exertion]','super':'[powerful, energetic]','assist':'[urgent, clear]','ready':'[confident, clear]','win':'[pleased, confident]'}[event]
            result=runtime.synthesize(SamplingRequest(text=tag+spoken,style_caption=caption,ref_wavs=references,num_steps=4,seed=seed,max_seconds=4.0,split_long_text=False),log_fn=lambda line:print(line,flush=True))
            wav=temp/(event+'.wav'); save_wav(str(wav),result.audio,result.sample_rate)
            data,rate=sf.read(wav);seconds=len(data)/rate
            assert 0.18<seconds<=4.2 and np.isfinite(data).all() and np.max(np.abs(data))>.008,(hero,event,seconds)
            dest=output/hero.lower()/(event+'.ogg');dest.parent.mkdir(exist_ok=True)
            subprocess.run(['ffmpeg','-v','error','-y','-i',str(wav),'-af','loudnorm=I=-18:TP=-1.5:LRA=7','-ac','1','-ar','24000','-c:a','libvorbis','-q:a','4',str(dest)],check=True)
            out,rate=sf.read(dest); duration=len(out)/rate
            assert .18<duration<=4.2 and rate==24000 and np.isfinite(out).all() and np.max(np.abs(out))>.005
            rel=hero.lower()+'/'+event+'.ogg'
            manifest[rel]={'text':spoken,'caption':caption,'seed':seed,'sha256':digest(dest),'bytes':dest.stat().st_size,'seconds':round(duration,4),'refs':reference_hashes,'revision':revision,'model':plan['model'],'checkpoint_sha256':checkpoint_sha,'device':'cpu','codec':'cpu','silentcipher':True,'steps':4}
            print('CLASH_META '+rel+' '+base64.b64encode(json.dumps(manifest[rel],ensure_ascii=False).encode()).decode(),flush=True)
            print('CLASH_CLIP '+rel+' '+base64.b64encode(dest.read_bytes()).decode(),flush=True)
            (output/('manifest-'+'-'.join(a.heroes)+'.json')).write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
