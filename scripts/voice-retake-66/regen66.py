from pathlib import Path
import os, sys, json, hashlib, re, subprocess
import numpy as np
from huggingface_hub import snapshot_download
from irodori_tts.inference_runtime import InferenceRuntime, RuntimeKey, SamplingRequest, save_wav
import f0, rf
P=Path(__file__).resolve().parent
D=P/'regen66';D.mkdir(exist_ok=True)
A=D/'anchors';A.mkdir(exist_ok=True)
profile={
 'standard-mg_13':('雷指揮のコンダクター','男性。銀髪の成人指揮者。澄んで芯のある中低音。余裕のある静かな語りから指揮棒を振る瞬間だけ鋭く強める。','第一楽章。私の指揮に合わせなさい。',(118,192)),
 'standard-mg_19':('禁術学園の風紀長','男性。成人の厳格な風紀長。低めで乾いた重い声。他者を圧する短い指示、硬く切る語尾。','腕章を見ろ。ここから先は、私が裁く。',(102,177)),
 'vacation-mg_13':('雷鳴の浜辺指揮者','男性。銀髪の成人指揮者。澄んだ厚みのある中低音。海辺でショーを始めるように流麗で、軽い遊び心を含む。','潮風も、今日は私の楽団だ。準備はいいか。',(125,201)),
 'vacation-mg_16':('真夏の時計塔術師','男性。成人の時計塔の術師。落ち着いた中低音で柔らかい。時計の針のように間を均等に取り、穏やかだが言い切る。','針が進む。さあ、君の番だ。',(122,192)),
 'vacation-hs_05':('赤シャツの救難隊長','男性。成人の救難隊長。響きのある低めの地声。屋外でも通る張り、歯切れのいい豪快な口調。叫びっぱなしにはしない。','救難隊、出動。波が高いぞ、足元に気をつけろ。',(101,185)),
 'vacation-hs_07':('銀髪の珊瑚研究員','男性。銀髪の若い青年研究員。軽やかだが高く裏返らない中音。音量控えめで理性的、観察した結果を淡々と告げる。','水温は安定している。次は、この潮の変化を見よう。',(135,211)),
 'vacation-hs_19':('盾持ち救難員','男性。成人の頑丈な救難員。胸に響く太い低音。落ち着いて仲間を安心させる、急がない口調。','俺の盾から離れるな。ここなら波は届かない。',(100,176)),
 'vacation-hs_25':('浜辺剣道の門番','男性。成人の剣道家。芯のある中低音。短く明瞭、技の掛け声は鋭いが甲高くしない。','構えろ。ここから先は、俺の間合いだ。',(115,196)),
 'vacation-hs_27':('赤服の救護執行者','男性。成人の救護担当。低めで少しかすれた地声。頼もしさと気遣いがあり、緊急時だけ強い口調。','動けるか。無理はするな、俺が先に行く。',(103,180)),
 'vacation-hs_44':('海軍旗の作戦官','男性。若い成人の海軍作戦官。すっきりした中低音。冷静で几帳面。落ち着いた早口で、命令は明確に言い切る。','旗を上げろ。全員、予定通りの位置につけ。',(119,201)),
 'vacation-hs_49':('海辺の電算ハッカー','男性。若い青年ハッカー。自然な中音で少し気だるく、軽く早口。冗談めかした自信があり、高い裏声にはしない。','回線は見つけた。あとは、俺に任せな。',(132,213)),
}
actions={'spawn':'自然な話す声で、第一声を明瞭に。','attack':'短く鋭く、立ち上がりに力を込める。','defense':'受け止めながらも落ち着いて。','skill':'技に勢いを出すが、役の声色と明瞭さは保つ。','damage':'不意に息をのむ程度。台本にない唸りや叫びを足さない。','defeat':'力が抜けた小さめの声で、最後の言葉まで聞こえるように。'}
rows={x['id']:x for x in json.load(open(P/'manifest.json'))['rows']}
assert len(profile)==11 and len({x['path'] for x in rows.values() if x['id'].rsplit('-',1)[0] in profile})==66
(P/'regen66_profiles.json').write_text(json.dumps({k:{'name':v[0],'direction':v[1],'anchorText':v[2],'anchorTargetHz':v[3]} for k,v in profile.items()},ensure_ascii=False,indent=2))
if '--plan' in sys.argv:
 for k,v in profile.items():
  print(k,v[0],v[1])
 sys.exit(0)
checkpoint=os.environ.get('IRODORI_LOCAL_CHECKPOINT')
if not checkpoint: checkpoint=str(Path(snapshot_download(rf.MODEL,revision=rf.REVISION,allow_patterns=['model.safetensors','tokenizer/*']))/'model.safetensors')
print('MODEL READY',flush=True)
runtime=InferenceRuntime.from_key(RuntimeKey(checkpoint=checkpoint,model_device='cpu',codec_device='cpu',model_precision='fp32',codec_precision='fp32'))
print('RUNTIME READY',flush=True)
def synth(dest,text,style,sec,ref=None,steps=28,variant=0):
 if dest.is_file():return dest
 seed=int(hashlib.sha256((dest.stem+':directed66:'+str(variant)).encode()).hexdigest()[:7],16)
 req=SamplingRequest(text=text,caption=style+' 記載の台詞だけを日本語で自然に発声。音楽、残響、掛け声の付け足しはなし。語尾まで聞き取れるように。',no_ref=ref is None,ref_wav=str(ref) if ref else None,seconds=sec,num_steps=steps,cfg_scale_text=3.0,cfg_scale_caption=4.2,cfg_scale_speaker=4.6 if ref else 0,cfg_guidance_mode='independent',seed=seed,trim_tail=True,context_kv_cache=True)
 result=runtime.synthesize(req,log_fn=None)
 tmp=dest.with_name(dest.stem+'.part.wav'); save_wav(tmp,result.audio,result.sample_rate);tmp.replace(dest)
 return dest
def log(data):print(json.dumps(data,ensure_ascii=False),flush=True)
order=[k for k in sys.argv[1:] if k in profile] or list(profile)
only={x for x in sys.argv[1:] if x in rows}
variant=int(os.environ.get('IRODORI_RETAKE','0'))
if only:
 assert all(x.rsplit('-',1)[0] in profile for x in only)
 order=[k for k in order if any(x.startswith(k+'-') for x in only)]
 if variant:
  failed=D/'retakes'/str(variant);failed.mkdir(parents=True,exist_ok=True)
  for i in only:
   old=D/(i+'.wav')
   if old.is_file() and not (failed/old.name).exists():
    old.replace(failed/old.name)

def anchor(key):
 name,voice,text,band=profile[key]
 stable=A/(key+'.wav')
 if stable.is_file() and f0.measure(stable)['voiced']>12: return stable
 best=None
 for n in range(5):
  ad=f'{voice} 地声で自然に話す。普段の会話。' + (' 甲高い声や裏声にせず、落ち着いた低めの響き。' if n>=2 else '')
  raw=synth(A/f'{key}-{n}.wav',text,ad,4.8,steps=28,variant=n)
  st=f0.measure(raw)
  score=(max(band[0]-st['pitch'],0,st['pitch']-band[1])+max(0,24-st['voiced'])*8)
  log(dict(type='anchor',id=key,v=n,score=score,stat=st))
  if best is None or score<best[0]:best=(score,raw)
  if score==0:break
 if best is not None and best[0]<=30:
  # Only synthetic anchors made with the same role direction, never the old shipped recording.
  import shutil
  shutil.copyfile(best[1],stable);return stable
 log(dict(type='anchor-use-caption-only',id=key))
 return None
refs={}
# Write one complete first-pass clip for each character before working through additional lines.
for action in ('spawn','attack','defense','skill','damage','defeat'):
 for k in order:
  x=rows[k+'-'+action]; ident=x['id']
  if only and ident not in only:continue
  text=rf.READING_OVERRIDES.get(ident,x['text'])
  if k not in refs:refs[k]=anchor(k)
  ref=refs[k]
  cap=2.52 if x['mode']=='standard' else 7.15
  units=sum(1.4 if '\u4e00'<=c<='\u9fff' else 1 for c in re.sub(r'[、。！？…「」]','',text))
  sec=min(cap,max(1.5,0.8+units*.175))
  dest=D/(ident+'.wav'); synth(dest,text,profile[k][1]+actions[action],sec,ref,steps=36 if variant else 28,variant=variant)
  stat=f0.measure(dest)
  log(dict(type='generated',id=ident,ref=str(ref.name) if ref else None,expected=x['text'],stat=stat))
check=only or {k+'-'+a for k in order for a in actions}
assert all((D/(i+'.wav')).is_file() for i in check)
log(dict(type='complete',count=len(check),retake=variant))
