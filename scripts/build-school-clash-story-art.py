"""Normalize original ImageGen story sprites into fixed 256px cells and stage panoramas."""
from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np
from scipy import ndimage
import argparse,hashlib,json
p=argparse.ArgumentParser();p.add_argument('raw',type=Path,nargs=4);p.add_argument('--out',type=Path,default=Path('public/sprites/school-clash/story'));a=p.parse_args()
a.out.mkdir(parents=True,exist_ok=True);labels=['sunset','arcade','academy'];meta={}
for i,source in enumerate(a.raw[:3]):
 im=Image.open(source).convert('RGBA');w,h=im.size;atlas=Image.new('RGBA',(1024,768));rows=[]
 for row in range(3):
  cells=[]
  for col in range(4):
   f=im.crop((round(col*w/4),round(row*h/3),round((col+1)*w/4),round((row+1)*h/3)))
   data=np.array(f);alpha=data[:,:,3];lab,n=ndimage.label(alpha>=160);counts=np.bincount(lab.ravel());counts[0]=0;main=lab==counts.argmax();assert main.sum()>2000
   alpha[~ndimage.binary_dilation(main,iterations=2)]=0;alpha[alpha<24]=0;data[alpha==0]=0
   f=Image.fromarray(data);box=f.getbbox();assert box;cells.append(f.crop(box))
  scale=min(238/max(x.height for x in cells),240/max(x.width for x in cells))
  for col,f in enumerate(cells):
   f=f.resize((round(f.width*scale),round(f.height*scale)),Image.Resampling.LANCZOS)
   alpha=np.asarray(f)[:,:,3];xx=np.where(alpha[round(f.height*.35):round(f.height*.68)]>150)[1];center=float(np.median(xx)) if len(xx) else f.width/2
   x=max(6,min(250-f.width,round(128-center)));y=248-f.height
   atlas.alpha_composite(f,(col*256+x,row*256+y));rows.append({'row':row,'col':col,'bounds':[x,y,f.width,f.height]})
 dest=a.out/(labels[i]+'-rivals.webp');atlas.save(dest,quality=90,method=6,exact=True);meta[dest.name]={'sourceSha256':hashlib.sha256(source.read_bytes()).hexdigest(),'cells':rows}
bg=Image.open(a.raw[3]).convert('RGB')
for i,name in enumerate(labels):
 strip=bg.crop((0,round(bg.height*i/3),bg.width,round(bg.height*(i+1)/3)))
 dest=a.out/(name+'-panorama.webp');strip.save(dest,quality=88,method=6);meta[dest.name]={'sourceSha256':hashlib.sha256(a.raw[3].read_bytes()).hexdigest(),'size':list(strip.size)}
(a.out/'art-manifest.json').write_text(json.dumps(meta,indent=2)+'\n')
print('Nine original fighters, 36 cels and 3 panoramas.')
