"""Reproducible, hue-selective finishes of the existing original four-view sheets.
Preserves each pixel's lightness/shading and alpha; only the fabric or timber is altered.
Run from repository root with Pillow. No originals are modified.
"""
from PIL import Image, ImageChops
from pathlib import Path
import colorsys
ROOT=Path("public/sprites/frontier-quarter/codex/webp")
OUT=ROOT.parent/"dyes"
# Warm bench slats only; blue textile bands, not timber or white stripes.
SPEC=[
 (10000184,"wataame/wt-000046", (0.54,0.70), {"sage":.39,"wine":.95}),
 (10000040,"wataame/wt-000010", (0.48,0.67), {"sage":.39,"wine":.95}),
 (10000036,"wataame/wt-000009", (0.035,.17), {"walnut":.075,"ash":.13}),
]
OUT.mkdir(exist_ok=True)
for fid,source,(lo,hi),finishes in SPEC:
 original=Image.open(ROOT/(source+".webp")).convert("RGBA")
 original.thumbnail((640,640),Image.Resampling.LANCZOS)
 for label,hue in finishes.items():
  pixels=[]
  for r,g,b,a in original.getdata():
   h,l,s=colorsys.rgb_to_hls(r/255,g/255,b/255)
   # Soft selection around the hue and saturation boundaries preserves
   # antialiasing, near-neutral fabric highlights, grain and metal hardware.
   weight=max(0,min(1,(h-lo)/.018,(hi-h)/.018,(s-.16)/.16))
   if a and weight:
    if label=="walnut": nh,ns,nl=hue,s*.68,l*.74
    elif label=="ash": nh,ns,nl=hue,s*.40,min(1,l*1.12)
    else: nh,ns,nl=hue,s*.78,l
    nr,ng,nb=colorsys.hls_to_rgb(nh,nl,ns)
    r,g,b=[round(x*(1-weight)+y*255*weight) for x,y in zip((r,g,b),(nr,ng,nb))]
   pixels.append((r,g,b,a))
  out=Image.new("RGBA",original.size);out.putdata(pixels)
  target=OUT/f"{fid}-{label}.webp"
  out.save(target,lossless=True,method=6)
  decoded=Image.open(target).convert("RGBA")
  assert ImageChops.difference(original.getchannel("A"),decoded.getchannel("A")).getbbox() is None
  for x,y in ((0,0),(1,0),(0,1),(1,1)):
   box=(x*original.width//2,y*original.height//2,(x+1)*original.width//2,(y+1)*original.height//2)
   src,final=original.crop(box),decoded.crop(box)
   visible=sum(p[3]>127 for p in src.getdata())
   changed=sum(p[3]>127 and p[:3]!=q[:3] for p,q in zip(src.getdata(),final.getdata()))
   assert .06<changed/visible<.89, (fid,label,x,y,changed,visible)
