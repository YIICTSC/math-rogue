from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
from scipy import ndimage
import json, argparse
parser=argparse.ArgumentParser(description='Normalize the 18 authorized ImageGen source sheets in raw/ to game-ready atlases.'); parser.add_argument('workdir',type=Path,help='Directory with raw/{hero}-{core,secondary,special}.png; outputs atlas/ and QA metrics'); parser.add_argument('--out',type=Path);parser.add_argument('--heroes',nargs='+');args=parser.parse_args();root=args.workdir.resolve();out=(args.out or root/'atlas').resolve();out.mkdir(parents=True,exist_ok=True)
ids=args.heroes or ['warrior','assassin','mage','dodgeball','caretaker','bard']; kinds=['core','secondary','special']; slot=256
def clean_frame(crop):
 data=np.asarray(crop).copy();a=data[:,:,3];labels,n=ndimage.label(a>=160);sizes=np.bincount(labels.ravel());sizes[0]=0;main=labels==int(np.argmax(sizes))
 if not main.any():raise ValueError('Empty sprite')
 strong=ndimage.binary_dilation(main,iterations=2);a[~strong]=0;a[a<24]=0;data[a==0]=0
 clean=Image.fromarray(data,'RGBA');bbox=clean.getbbox();assert bbox
 return clean.crop(bbox),bbox,int(main.sum())
report={}
for hero in ids:
 frames=[]; metrics=[]
 for kind in kinds:
  im=Image.open(root/'raw'/f'{hero}-{kind}.png').convert('RGBA'); w,h=im.size
  for row in range(4):
   for col in range(4):
    crop=im.crop((round(col*w/4),round(row*h/4),round((col+1)*w/4),round((row+1)*h/4)))
    clean,bbox,pixels=clean_frame(crop)
    frames.append((kind,row,col,clean));metrics.append({'kind':kind,'row':row,'col':col,'bbox':list(bbox),'pixels':pixels,'size':list(clean.size)})
 # One shared scale for all 48 frames of this hero, not per-pose stretch.
 scale=min(238/max(f[3].height for f in frames),242/max(f[3].width for f in frames))
 # Orientation correction: keep all other 44 original cels/scale untouched; only the four re-generated idle cels are substituted as a shared strip.
 idle_path=root/'raw'/f'{hero}-idle-right.png'
 replacement_scale=None
 if idle_path.exists():
  original_idle_height=float(np.median([f[3].height for f in frames[:4]]))*scale
  im=Image.open(idle_path).convert('RGBA');w,h=im.size;replacements=[]
  for i in range(4):
   row=i//2;col=i%2;crop=im.crop((round(col*w/2),round(row*h/2),round((col+1)*w/2),round((row+1)*h/2)));clean,bbox,pixels=clean_frame(crop);replacements.append(('facing-idle',row,col,clean));metrics[i]={'kind':'facing-idle','row':row,'col':col,'bbox':list(bbox),'pixels':pixels,'size':list(clean.size)}
  replacement_scale=min(original_idle_height/float(np.median([f[3].height for f in replacements])),238/max(f[3].height for f in replacements),242/max(f[3].width for f in replacements));frames[:4]=replacements
 atlas=Image.new('RGBA',(slot*4,slot*12));
 for idx,(kind,row,col,im) in enumerate(frames):
  ss=replacement_scale if idx<4 and replacement_scale is not None else scale
  n=im.resize((max(1,round(im.width*ss)),max(1,round(im.height*ss))),Image.Resampling.LANCZOS)
  # Midbody center stabilizes the world anchor while long sleeves/kicks extend, foot baseline stays y=248.
  a=np.asarray(n)[:,:,3]; mid=a[round(n.height*.35):max(round(n.height*.36)+1,round(n.height*.68)),:]; xx=np.where(mid>150)[1]; cx=float(np.median(xx)) if len(xx) else n.width/2
  x=max(4,min(slot-4-n.width,round(slot/2-cx))); y=248-n.height
  atlas.alpha_composite(n,((idx%4)*slot+x,(idx//4)*slot+y)); metrics[idx].update({'dest':[x,y,n.width,n.height],'scale':ss})
 atlas.save(out/f'{hero}.webp',quality=91,method=6,exact=True); report[hero]=metrics
# actual art contact sheet reduced for visual inspection, no fake poses
preview=Image.new('RGB',(len(ids)*256,3*288),(31,42,64)); d=ImageDraw.Draw(preview)
for c,hero in enumerate(ids):
 im=Image.open(out/f'{hero}.webp').convert('RGBA')
 for r,idx in enumerate([0,10,45]):
  x=(idx%4)*slot;y=(idx//4)*slot;f=im.crop((x,y,x+slot,y+slot));preview.paste(f,(c*256,r*288),f);d.text((c*256+8,r*288+258),hero+' '+['idle','light','super'][r],fill='white')
preview.save(out/'normalized-preview.jpg',quality=93);(out/'atlas-metrics.json').write_text(json.dumps(report,indent=2));print('OK',sum(len(v) for v in report.values()),'all frames',[(p.name,p.stat().st_size) for p in out.glob('*.webp')]);
