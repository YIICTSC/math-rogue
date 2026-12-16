import concurrent.futures as cf, hashlib, json, os, pathlib, re, subprocess, sys
qc,raw,dst=(pathlib.Path(s).resolve() for s in sys.argv[1:])
def get(p): return json.loads(p.read_bytes())
def sha(b): return hashlib.sha256(b).hexdigest()
def idx(rows):
    rows=list(rows)
    d={r['id']:r for r in rows}
    assert len(d)==len(rows)
    return d
cat=idx(get(raw/'irodori-enemy-rf-manifest.json')['rows'])
old_manifest=dst/'docs/irodori-enemy-release-580.json'
old_bytes=old_manifest.read_bytes()
old=idx(json.loads(old_bytes)['accepted'])
pending=idx(get(qc/'quality-report.json')['candidates'].values())
cov=get(raw/'coverage.json')
assert (cov['complete'],cov['unique_raw_ready'],cov['approved_ready'],cov['provisional_ready'],cov['accepted_unchanged'])==(True,320,212,108,580)
assert (len(cat),len(old),len(pending))==(900,580,320)
assert not set(old)&set(pending) and set(old)|set(pending)==set(cat)
assert len({r['path'] for r in cat.values()})==900
assert len(list((qc/'encoded').glob('*.ogg')))==320
src={}
for mode in ('approved','provisional'):
    for p in (raw/mode).glob('*/raw-index.json'):
        for r in get(p)['outputs']:
            assert r['id'] not in src and r['reference_status']==mode
            w=(p.parent/r['file']).resolve()
            assert w.is_relative_to(p.parent.resolve())
            b=w.read_bytes()
            assert len(b)==r['raw_bytes'] and sha(b)==r['raw_sha256']
            src[r['id']]=r
assert set(src)==set(pending)
def verify_old():
    assert old_manifest.read_bytes()==old_bytes
    for i,r in old.items():
        assert r['path']==cat[i]['path'] and sha((dst/r['path']).read_bytes())==r['sha256'],i
verify_old()
def convert(i):
    c,r,s=cat[i],pending[i],src[i]
    p=c['path']
    assert re.fullmatch(r'public/sfx/enemy-voices(?:-vacation)?/(?:high-school|magic)/(?:hs|mg)_\d{2}/(?:spawn|attack|damage|defeat|defense|skill)\.ogg',p),p
    assert c['text']==r['line']==s['text'],i
    assert all(r[k]==s[k] for k in ('raw_sha256','reference_sha256','reference_status')),i
    b=(qc/'encoded'/f"{i}-{r['raw_sha256']}.ogg").read_bytes()
    assert b.startswith(b'OggS') and sha(b)==r['encoded_sha256'],i
    t=dst/p
    previous=sha(t.read_bytes())
    assert previous!=sha(b),i
    e=r['encoded']
    assert 0.25<=e['duration']<=r['max_seconds'] and e['rms']>0.001 and e['clip_fraction']<0.001,i
    subprocess.run(['ffmpeg','-nostdin','-v','error','-xerror','-threads','1','-i','pipe:0','-map','0:a:0','-f','null','-'],input=b,capture_output=True,check=True)
    t.write_bytes(b)
    cap=2.6 if i.startswith('standard-') else 7.5
    return {'id':i,'path':p,'previousSha256':previous,'sha256':sha(b),'rawSha256':r['raw_sha256'],'referenceStatus':r['reference_status'],'durationSeconds':e['duration'],'runtimeCapSeconds':cap,'soundAfterExistingCap':e['last_sound']>cap}
with cf.ThreadPoolExecutor(max_workers=4) as ex:
    wave=list(ex.map(convert,sorted(pending)))
verify_old()
assert set(subprocess.check_output(['git','-C',str(dst),'diff','--name-only'],text=True).splitlines())=={r['path'] for r in wave}
target=dst/'docs/irodori-enemy-release-320.json'
assert not target.exists()
doc={'schema':1,'baseCommit':os.environ['BASE'],'sourceRun':49828263218,'rawArtifact':17015690956,'oggArtifact':17017549135,'ownerApprovedAll':True,'approvalDateJST':'2026-12-17','approvalBasis':'owner accepted the 320-item batch after random 12-item audition; individual auditions not asserted','baselineUnchanged':580,'totalAfterRelease':900,'accepted':wave}
target.write_text(json.dumps(doc,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('AUDIT PASS: 320 exact source OGGs decoded; 580 original game files byte-identical; 900 total.')
print('Sound after existing cap:',[r['id'] for r in wave if r['soundAfterExistingCap']])
