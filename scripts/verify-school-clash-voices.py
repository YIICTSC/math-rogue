"""Verify exact generated asset receipts and retained original reference voice files."""
import hashlib,json,os,subprocess
from pathlib import Path
root=Path(__file__).resolve().parents[1]
manifest=json.loads((root/'assets/school-clash/voice-build.json').read_text())
plan=json.loads((root/'assets/school-clash/voice-plan.json').read_text())
expected={h.lower()+'/'+e+'.ogg' for h,v in plan['heroes'].items() for e in v['lines']}
assert set(manifest)==expected
def digest(p):
 with open(p,'rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
for rel,clip in manifest.items():
 file=root/'public/sfx/school-clash-voices'/rel
 assert file.is_file() and digest(file)==clip['sha256'] and file.stat().st_size==clip['bytes']
 assert clip['model']==plan['model'] and clip['revision']==plan['revision'] and clip['device']==clip['codec']=='cpu' and clip['silentcipher']
 assert .18<clip['seconds']<=4.2 and clip['steps']==4
 assert clip['text']==plan['heroes'][rel.split('/')[0].upper()]['lines'][Path(rel).stem]
 for source,sha in clip['refs'].items():assert digest(root/source)==sha,source
 assert file.read_bytes()[:4]==b'OggS'
print('Verified',len(manifest),'unique generated OGGs, reference checksums and CPU Irodori provenance.')
