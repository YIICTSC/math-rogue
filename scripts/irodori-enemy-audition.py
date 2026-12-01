"""Generate audition-only audio with pinned upstream; never edit game assets."""
import argparse
import hashlib
import html
import json
import math
import re
import shutil
import subprocess
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MODELS = {"mf": "Aratako/Irodori-TTS-v4.1-Small-MF", "rf": "Aratako/Irodori-TTS-v4.1-Small"}
# Existing standard script uses the documented dialogue, while vacation uses TS unique lines.
SAMPLES = [
    ("standard", "high-school", "hs_02", "attack", "はっ！メス、入ります！",
     "male", "若い男性の理系査問官。知的で冷静な中低音、最初の掛け声は短く鋭く、後半は自信を持って言い切る。"),
    ("vacation", "high-school", "hs_02", "attack", "サンプル採取。抵抗は無意味よ。",
     "female", "成人女性の海洋研究者。涼しげな中音、知的で余裕のある皮肉、後半を冷たく強調。"),
    ("standard", "magic", "mg_17", "skill", "死霊、出席。",
     "male", "若い男性の死霊術師。静かで暗い中低音、神秘的な間を置き、呪文の最後を明瞭に響かせる。"),
    ("vacation", "magic", "mg_17", "skill", "キャンドルゴースト！夜の浜へ全員集合！",
     "female", "若い女性の灯火の死霊術師。少し不思議で透明感のある声、前半を魔法の掛け声として力強く、後半は楽しげに抑揚をつける。"),
]
COMMON = "日本語のアニメRPG戦闘ボイス。台詞だけを自然に演じる。明瞭な子音、自然なアクセント、感情に応じた高低差、歯切れのよい発声。無音のスタジオ録音、BGM・残響・雑音なし。"

def run(cmd, **kwargs):
    return subprocess.run(cmd, check=True, **kwargs)

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--upstream", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--model", choices=MODELS, required=True)
    args = parser.parse_args()
    out = args.output.resolve()
    out.mkdir(parents=True, exist_ok=True)
    source = (ROOT / "src/data/humanoidEnemyVoiceLines.ts").read_text(encoding="utf-8")
    docs = (ROOT / "docs/humanoid-enemy-voice-lines.md").read_text(encoding="utf-8")
    report = []
    errors = []
    upstream = args.upstream.resolve()
    revision = run(["git", "rev-parse", "HEAD"], cwd=upstream, capture_output=True, text=True).stdout.strip()
    for mode, theme, enemy, action, line, gender, direction in SAMPLES:
        key = f"{mode}-{enemy}-{action}"
        speaker = "ENEMY_" + ("VACATION_" if mode == "vacation" else "") + enemy.upper()
        seedrow = next((s for s in source.splitlines() if f"speakerId: '{speaker}'" in s), "")
        assert f"gender: '{gender}'" in seedrow, f"Gender mismatch: {key}"
        name = re.search(r"name: '([^']+)'", seedrow).group(1)
        if mode == "vacation":
            block = re.search(r'"' + enemy + r'":\s*\{(.*?)\n\s*\}', source, re.S)
            assert block and f'{action}: "{line}"' in block.group(1), f"Dialogue mismatch: {key}"
        else:
            block = re.search(r"^### " + re.escape(name) + r"\s*$([\s\S]*?)(?=^### |\Z)", docs, re.M)
            assert block and line in block.group(1), f"Dialogue mismatch: {key}"
        original = ROOT / "public/sfx" / ("enemy-voices-vacation" if mode == "vacation" else "enemy-voices") / theme / enemy / (action + ".ogg")
        shutil.copyfile(original, out / (key + "-old.ogg"))
        wav = out / (key + "-new.wav")
        ogg = out / (key + "-new.ogg")
        seed = int.from_bytes(hashlib.sha256(key.encode()).digest()[:4], "little") % 2000000000
        caption = direction + COMMON
        start = time.monotonic()
        try:
            run(["uv", "run", "--no-sync", "python", "infer.py", "--hf-checkpoint", MODELS[args.model],
                 "--text", line, "--caption", caption, "--no-ref", "--model-device", "cpu",
                 "--codec-device", "cpu", "--model-precision", "fp32", "--codec-precision", "fp32",
                 "--seed", str(seed), "--output-wav", str(wav)], cwd=upstream)
            duration = float(run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                "-of", "default=noprint_wrappers=1:nokey=1", str(wav)], capture_output=True, text=True).stdout)
            assert math.isfinite(duration) and 0.25 <= duration <= 15, f"Unexpected duration: {duration}"
            # Measure decoded signal, reject silence/nonfinite audio before conversion.
            import array
            pcm = run(["ffmpeg", "-v", "error", "-i", str(wav), "-ac", "1", "-f", "f32le", "-"], capture_output=True).stdout
            vals = array.array("f"); vals.frombytes(pcm)
            assert vals and all(math.isfinite(v) for v in vals), "Invalid PCM"
            rms = math.sqrt(sum(v*v for v in vals)/len(vals))
            peak = max(abs(v) for v in vals)
            assert rms > 0.001, "Silent audio"
            run(["ffmpeg", "-v", "error", "-y", "-i", str(wav), "-af", "loudnorm=I=-18:TP=-1.5:LRA=7",
                 "-ac", "1", "-ar", "48000", "-c:a", "libvorbis", "-q:a", "5", str(ogg)])
            run(["ffmpeg", "-v", "error", "-i", str(ogg), "-f", "null", "-"])
            report.append(dict(key=key, name=name, mode=mode, theme=theme, gender=gender, text=line,
                               caption=caption, seed=seed, seconds=duration, rms=rms, peak=peak,
                               elapsed_seconds=round(time.monotonic()-start,2)))
        except Exception as exc:
            errors.append({"key": key, "error": str(exc)})
            print(f"ERROR {key}: {exc}", flush=True)
        (out / "report.json").write_text(json.dumps(dict(model=MODELS[args.model], upstream=revision, results=report, errors=errors), ensure_ascii=False, indent=2), encoding="utf-8")
    rows = []
    for item in report:
        key = item["key"]
        rows.append(f'<section><h2>{html.escape(item["mode"]+" / "+item["name"]+" / "+item["gender"])}</h2><p>{html.escape(item["text"])}</p><p>既存</p><audio controls src="{key}-old.ogg"></audio><p>新規</p><audio controls src="{key}-new.ogg"></audio></section>')
    (out / "index.html").write_text('<!doctype html><html lang="ja"><meta charset="utf-8"><title>敵ボイス試聴</title><h1>Irodori敵ボイス比較</h1><p>'+html.escape(MODELS[args.model])+'</p>'+''.join(rows)+'</html>', encoding="utf-8")
    if errors or len(report) != len(SAMPLES):
        raise SystemExit("Audition incomplete; inspect report.json and logs.")
if __name__ == "__main__":
    main()
