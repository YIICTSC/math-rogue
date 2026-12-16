from pathlib import Path
import sys, json, datetime, unicodedata, re, traceback
from faster_whisper import WhisperModel
from pykakasi import kakasi
from f0 import measure
from difflib import SequenceMatcher
kk=kakasi(); m=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=3,num_workers=1)
expected={r['id']:r['text'] for r in json.load(open('manifest.json'))['rows']}
def normalize(v):return ''.join(c for c in unicodedata.normalize('NFKC',v) if unicodedata.category(c)[0] in 'LNM')
def kana(v):return normalize(''.join(x['hira'] for x in kk.convert(v)))
def check(p):
 want=expected[p.stem]; stat=measure(p)
 segs,_=m.transcribe(str(p),language='ja',beam_size=5,temperature=0,condition_on_previous_text=False,word_timestamps=True,vad_filter=False)
 ss=list(segs); read=''.join(x.text for x in ss)
 words=[w for a in ss for w in (a.words or [])]
 ratio=SequenceMatcher(None,kana(want),kana(read)).ratio()
 exact=normalize(want)==normalize(read) or kana(want)==kana(read)
 print(json.dumps(dict(id=p.stem,file=str(p),reading=read,text=want,ratio=ratio,exact=exact,stat=stat,start=round(words[0].start,3) if words else None,end=round(words[-1].end,3) if words else None),ensure_ascii=False),flush=True)
for d in sys.argv[1:]:
 for p in sorted(Path(d).glob('*')):
  if p.suffix in ['.ogg','.wav'] and p.stem in expected:
   try:check(p)
   except Exception:traceback.print_exc()
