import hashlib,json,runpy,subprocess,sys,tempfile,os
from pathlib import Path
from collections import Counter
from faster_whisper import WhisperModel
from pykakasi import kakasi
def read(p): return json.loads(Path(p).read_text())
def sha(p): return hashlib.sha256(Path(p).read_bytes()).hexdigest()
release=read('game/docs/irodori-enemy-release-580.json')
hist='historical/docs/irodori-enemy-rf-progress.json'
assert sha(hist)==release['sourceProgressSha256']
h=read(hist)['accepted']
accepted=release['accepted']
assert len(accepted)==580
def samplekey(r):return hashlib.sha256(('rf-approved-stratified-v1|'+r['id']).encode()).digest()
buckets={}
for r in accepted:
 mode,actor,event=r['id'].split('-')
 buckets.setdefault((mode,actor[:2],event),[]).append(r)
assert len(buckets)==24
selected=[min(rows,key=samplekey) for _,rows in sorted(buckets.items())]
print('SELECTED', [r['id'] for r in selected],flush=True)
p=runpy.run_path('scripts/irodori-enemy-rf.py')
b=runpy.run_path('scripts/irodori-enemy-rf-bulk-qa.py')
s=runpy.run_path('scripts/irodori-enemy-rf-secondary-qa.py')
k=kakasi()
def medium(rows):
 q=subprocess.run([sys.executable,'-c','import runpy;runpy.run_path("scripts/irodori-enemy-rf.py")["worker"]()'],input=''.join(json.dumps(r)+'\n' for r in rows),capture_output=True,text=True,check=True)
 out=[json.loads(l) for l in q.stdout.splitlines()]
 assert len(out)==len(rows) and all('error' not in x for x in out),q.stderr
 return out
result=[]
with tempfile.TemporaryDirectory() as tmp:
 queries=[]
 for row in selected:
  id=row['id']; old=h[id]; f=Path('game')/row['path']
  assert sha(f)==row['sha256']==old['sha256'] and old['raw']['passed'] and old['encoded']['passed']
  q=dict(path=str(f),text=old['text'],expected_reading=p['QA_ONLY_READINGS'].get(id,p['READING_OVERRIDES'].get(id,old['text'])),max_seconds=old['seconds']+.35)
  queries.append(q)
 m=medium(queries)
 model=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=4,num_workers=1)
 for row,q,primary in zip(selected,queries,m):
  cap=7.5 if row['id'].startswith('vacation') else 2.6
  rt=Path(tmp)/'runtime.wav'
  s['command']('ffmpeg','-v','error','-y','-i',q['path'],'-t',str(cap),'-c:a','pcm_s16le',str(rt))
  full=s['analyze'](model,s['pcm'](q['path'])); runtime=s['analyze'](model,s['pcm'](rt))
  vals=[full,runtime]; reasons=[]
  expected=b['canon'](q['expected_reading'],k)
  if any(b['canon'](v['transcript'],k)!=expected for v in vals): reasons.append('second_asr_reading_disagrees')
  if any(min((w['p'] or 0 for w in v['words']),default=0)<.35 for v in vals): reasons.append('second_asr_low_confidence')
  if any(v['after_word']>.25 or any(y-x>=.10 for x,y in v['isolated_after_word']) for v in vals):reasons.append('post_transcript_sound_review')
  if any(v['last_vad']>v['last_word']+.24 for v in vals):reasons.append('vad_speech_after_transcript')
  if max(full[x] for x in ['last_word','last_sound','last_vad'])>=cap-.06:reasons.append('runtime_margin_review')
  kind=b['classify']({**primary,'max_seconds':q['max_seconds']},q['expected_reading'],k)
  r=dict(**row,expected=q['expected_reading'],script=q['text'],primary=kind,primary_actual=primary['transcript'],primary_gap=primary['gaps'],primary_tail=primary['tail_after_asr'],small_full=full['transcript'],small_runtime=runtime['transcript'],secondary_reasons=reasons,full_sec=full['seconds'],runtime_sec=runtime['seconds'],runtime_cap=cap,runtime_sha256=sha(rt),full_vad=full['vad'],full_sound=full['sound_intervals'])
  result.append(r);print('RESULT',json.dumps(r,ensure_ascii=False),flush=True)
counts=dict(primary=dict(Counter(r['primary'] for r in result)),secondary=dict(Counter(t for r in result for t in (r['secondary_reasons'] or ['pass_encoded_and_runtime']))),both_pass=sum(r['primary']=='pass_reading' and not r['secondary_reasons'] for r in result))
print('SUMMARY',counts,flush=True)
Path('calibration.json').write_text(json.dumps(dict(counts=counts,rows=result,prior_approval_not_ground_truth=True,raw_replayed=False,game_sha='6ff077ecdea2e7416e68967f114ab7be97a4a753',history_sha=release['sourceCommit']),ensure_ascii=False,indent=2))
