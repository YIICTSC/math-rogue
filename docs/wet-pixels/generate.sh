#!/bin/sh
set -eu
: "${WET_PIXELS_SCRIPTS:?point at the verified CLI scripts directory}"
export PYTHONPATH="$WET_PIXELS_SCRIPTS"
mkdir -p results/frontier-motion
python3 -B -m wet_pixels vfx shield --duration-ms 420 --fps 24 --seed 27 --size 128 128 --at 64 78 --lift 18 --scale .9 --palette '#21384d' '#4985b3' '#93dfe9' '#dcfcff' '#ffffff' -o results/frontier-motion/guard.webp
python3 -B -m wet_pixels vfx heal --variant heal --duration-ms 420 --fps 24 --seed 29 --size 128 128 --at 64 100 --lift 10 --palette '#174b48' '#33986b' '#8ed696' '#cdffbc' '#f9fff7' -o results/frontier-motion/heal.webp
python3 -B -m wet_pixels vfx impact --variant hit --duration-ms 420 --fps 24 --seed 19 --size 128 128 --at 64 64 --palette '#633322' '#d07238' '#ffc471' '#fff3ae' '#fffdf1' -o results/frontier-motion/collision.webp
python3 - <<'PY'
from PIL import Image
from pathlib import Path
for p in (Path('results/frontier-motion')/n for n in ('guard.webp','heal.webp','collision.webp')):
 im=Image.open(p); assert im.n_frames==10
 sheet=Image.new('RGBA',(8*128,128))
 for j in range(8):
  im.seek(round((im.n_frames-1)*j/7));sheet.alpha_composite(im.convert('RGBA'),(128*j,0))
 sheet.save(p.parent/(p.stem+'-strip.webp'),lossless=True,method=6)
PY
