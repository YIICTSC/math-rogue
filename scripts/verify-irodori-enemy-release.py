"""Check the exact independently accepted enemy voice wave; never synthesize audio."""
import argparse
import concurrent.futures
import hashlib
import json
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parent.parent
MANIFEST = 'docs/irodori-enemy-release-580.json'
CHECKS = {MANIFEST, '.github/workflows/irodori-enemy-release.yml',
          'scripts/verify-irodori-enemy-release.py'}
VOICE_PATH = re.compile(r'public/sfx/enemy-voices(?:-vacation)?/(?:high-school|magic)/(?:hs|mg)_\d{2}/'
                        r'(?:spawn|attack|damage|defeat|defense|skill)\.ogg')


def verify(row):
    path = ROOT / row['path']
    data = path.read_bytes()
    if not data.startswith(b'OggS') or hashlib.sha256(data).hexdigest() != row['sha256']:
        raise ValueError(f"Asset bytes do not match the accepted OGG: {row['path']}")
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-xerror', '-threads', '1', '-i', str(path),
                    '-map', '0:a:0', '-f', 'null', '-'], check=True)
    return len(data)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--base', help='PR base, used to enforce the exact voice-only diff')
    args = parser.parse_args()
    manifest = json.loads((ROOT / MANIFEST).read_text(encoding='utf-8'))
    rows = manifest['accepted']
    paths = {row['path'] for row in rows}
    if len(rows) != len(paths) or len(rows) != 580 or manifest['total'] != 900:
        raise ValueError('This release must contain 580 independently accepted clips out of 900')
    if sum('/enemy-voices-vacation/' in path for path in paths) != 313 or not all(VOICE_PATH.fullmatch(p) for p in paths):
        raise ValueError('Expected 267 standard and 313 vacation OGGs under the game asset paths')
    if args.base:
        diff = subprocess.check_output(['git', 'diff', '--name-only', '-z', f'{args.base}...HEAD'], cwd=ROOT)
        touched = {p.decode() for p in diff.split(b'\0') if p}
        if touched != paths | CHECKS:
            raise ValueError(f'Unexpected release diff: {sorted(touched ^ (paths | CHECKS))[:12]}')
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        size = sum(pool.map(verify, rows))
    print(f'PASS: {len(rows)} accepted OGG files hash-verified and decoded ({size:,} bytes); 320 excluded.')


if __name__ == '__main__':
    main()
