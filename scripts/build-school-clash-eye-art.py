"""Extract the exact painted left/right eye features from Learning Rogue's
authorized in-repository poker portraits. Rotation compensates the source
illustration's 3/4 head tilt; a softly tapered mask excludes nearby skin.
The tiny compressed UV art is applied to articulated curved 3D eye sockets.
"""
from pathlib import Path
from PIL import Image
import base64, hashlib, math, zlib
ROOT=Path(__file__).resolve().parents[1]
# Each entry: portrait ID, (center x,center y, radius x,y, tilt) of left/right eye
ROWS=[
 ('warrior',(91.7,105.3,16.2,12.8,-12),(140.5,93.0,18,12,-17)),
 ('assassin',(87.8,91.1,15.7,12,-15),(137.1,81.5,17,12,-19)),
 ('mage',(94.9,105.3,17.1,14,-10),(152.3,88.8,18,14,-15)),
 ('dodgeball',(92.6,96.8,16.8,13,-10),(141.0,86.8,17.5,13,-16)),
 ('caretaker',(81.8,104.0,15.9,13,-12),(131.1,91.5,17.5,15,-13)),
 ('bard',(112.7,101.4,15.2,15,-6),(161.0,109.0,16,15,4)),
]
SRC=ROOT/'public/sprites/after-school-poker/portraits'
W,H=64,44
def sample(img,x,y):
  x=max(0,min(img.width-2,x));y=max(0,min(img.height-2,y));ix=int(x);iy=int(y);dx=x-ix;dy=y-iy
  return tuple(round((1-dy)*((1-dx)*img.getpixel((ix,iy))[i]+dx*img.getpixel((ix+1,iy))[i])+dy*((1-dx)*img.getpixel((ix,iy+1))[i]+dx*img.getpixel((ix+1,iy+1))[i])) for i in range(3))
def payload(img,eye):
  cx,cy,rx,ry,deg=eye;theta=math.radians(deg);out=bytearray()
  for j in range(H):
    v=-(j+.5-H/2)/(H/2) # WebGL UV origin is bottom-left
    for i in range(W):
      u=(i+.5-W/2)/(W/2);x=cx+rx*u*math.cos(theta)-ry*v*math.sin(theta);y=cy+rx*u*math.sin(theta)+ry*v*math.cos(theta)
      top=-.82*max(0,1-u*u)**.55;bottom=.83*max(0,1-u*u)**.65
      alpha=min(1,max(0,(v-top)*12),max(0,(bottom-v)*12),max(0,(1-abs(u))*18))
      if alpha>0: out.extend((*sample(img,x,y),round(alpha*255)))
      else: out.extend((0,0,0,0))
  return base64.b64encode(zlib.compress(out,9)).decode('ascii')
lines=["// Generated from the original Learning Rogue high-school portrait artwork.","// Do not hand-edit; see scripts/build-school-clash-eye-art.py.","export const EYE_WIDTH=64,EYE_HEIGHT=44;","export const ORIGINAL_EYE_RGBA_ZLIB=["]
for name,left,right in ROWS:
  path=SRC/f'high-school-{name}.webp';h=hashlib.sha256(path.read_bytes()).hexdigest()
  im=Image.open(path).convert('RGB')
  # both eyes independently sampled, original reflections and pupil shapes kept
  lines.append(f'  // {name} original source SHA256 {h}\n  ["{payload(im,left)}","{payload(im,right)}"],')
lines.append("] as const;")
(ROOT/'src/mini-games/school-clash/eyeArt.generated.ts').write_text('\n'.join(lines)+'\n')
