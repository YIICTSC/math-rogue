from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
from scipy import ndimage
import json, argparse
parser=argparse.ArgumentParser(description='Split and normalize six authorized ImageGen VFX sheets in raw/');parser.add_argument('workdir',type=Path);root=parser.parse_args().workdir.resolve();out=root/'atlas';out.mkdir(exist_ok=True)
names=['rush','meteor','prism','skyline','gale','resonance'];slot=320;report={}
for name in names:
 im=Image.open(root/'raw'/f'{name}.png').convert('RGBA');w,h=im.size;atlas=Image.new('RGBA',(slot*3,slot*3));rows=[]
 for idx in range(9):
  col=idx%3;row=idx//3;crop=im.crop((round(col*w/3),round(row*h/3),round((col+1)*w/3),round((row+1)*h/3)));data=np.asarray(crop).copy();a=data[:,:,3].astype('float32')
  # Keep drawn luminous shapes, not isolated low-alpha RGB dust. Preserve many distinct sparks.
  labels,n=ndimage.label(a>=65);sizes=np.bincount(labels.ravel());sizes[0]=0;valid=sizes>=16;valid[0]=False;core=valid[labels]
  if not core.any():raise ValueError((name,idx,'empty generated cel'))
  near=ndimage.distance_transform_edt(~core)<=18
  a[~near]=0;a[a<14]=0
  # Soft edge taper prevents hard cut lines from adjoining source cells' glows.
  yy,xx=np.indices(a.shape);edge=np.minimum.reduce([xx,yy,a.shape[1]-1-xx,a.shape[0]-1-yy]);a*=np.clip(edge/12,0,1);data[:,:,3]=np.round(a).astype('uint8');data[data[:,:,3]==0]=0
  f=Image.fromarray(data,'RGBA');bbox=f.getbbox();assert bbox;f=f.crop(bbox)
  sc=min(300/max(round(w/3),round(h/3)),300/max(f.size));f=f.resize((max(1,round(f.width*sc)),max(1,round(f.height*sc))),Image.Resampling.LANCZOS)
  x=(slot-f.width)//2;y=(slot-f.height)//2;atlas.alpha_composite(f,(col*slot+x,row*slot+y));rows.append({'x':col*slot+x,'y':row*slot+y,'w':f.width,'h':f.height,'source_bbox':bbox})
 atlas.save(out/f'{name}.webp',quality=91,method=6,exact=True);report[name]=rows
# Inspect all frames on a neutral game-like background; this is the actual delivered art.
preview=Image.new('RGB',(9*145,6*165),(27,38,59));d=ImageDraw.Draw(preview)
for row,name in enumerate(names):
 im=Image.open(out/f'{name}.webp').convert('RGBA')
 for idx in range(9):
  f=im.crop((idx%3*slot,idx//3*slot,(idx%3+1)*slot,(idx//3+1)*slot));f.thumbnail((145,145));preview.paste(f,(idx*145,row*165),f);d.text((idx*145+3,row*165+145),f'{name} {idx+1}',fill='white')
preview.save(root/'vfx-preview.jpg',quality=92); (root/'vfx-metadata.json').write_text(json.dumps(report,indent=2)); (root/'VfxAtlas.generated.ts').write_text('// Generated normalization metadata for the six original ImageGen VFX atlases.\nexport const VFX_RECTS = '+json.dumps({k:[[e['x'],e['y'],e['w'],e['h']] for e in v] for k,v in report.items()},separators=(',',':'))+' as const;\n'); print('OK',sum(len(v) for v in report.values()),'generated cels',[(x.name,x.stat().st_size) for x in out.glob('*.webp')])
