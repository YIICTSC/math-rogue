"""Pack the four directional Blender renders into one bounded lossless WebP."""
from pathlib import Path
import sys

from PIL import Image

source = Path(sys.argv[1])
root = Path(__file__).resolve().parents[2]
out = root / "public/sprites/rpg/gakuroid"
out.mkdir(parents=True, exist_ok=True)
poses = [
    "idle", "walk", "run", "turn", "jump", "mine", "build", "collect",
    "carry", "press", "done", "cheer", "puzzled", "error", "charge", "sleep",
]
frame_size = 64
sheet = Image.new("RGBA", (frame_size*len(poses)*2, frame_size*4))
for direction in range(4):
    for index, pose in enumerate(poses):
        for frame in range(2):
            image = Image.open(source / f"{direction}-{pose}-{frame}.png").convert("RGBA")
            sheet.paste(image.resize((frame_size, frame_size), Image.Resampling.LANCZOS),
                        (frame_size*(index*2+frame), direction*frame_size))
sheet.save(out / "motion.webp", lossless=True, method=6)
Image.open(source / "portrait.png").save(out / "portrait.webp", lossless=True, method=6)
