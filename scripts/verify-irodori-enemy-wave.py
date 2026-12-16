"""Read-only approval/diff/audio checks for a pending Irodori release wave."""
import argparse
import concurrent.futures
import hashlib
import json
import re
import subprocess
from pathlib import Path

ROOT=Path(__file__).resolve().parent.parent
BASELINE='docs/irodori-enemy-release-580.json'
WAVE='docs/irodori-enemy-release-approved-wave.json'
VERIFIER='scripts/verify-irodori-enemy-wave.py'
TESTER='scripts/test-irodori-enemy-wave.py'
HANDBOOK='docs/irodori-enemy-wave-gate.md'
WORKFLOW='.github/workflows/irodori-enemy-wave.yml'
CATALOG_HASH='57d0770dfec97777a4fb82040c93b34458f446b93bee27031af6dd3f699ba939'
HEX64=re.compile(r'[0-9a-f]{64}')
HEX40=re.compile(r'[0-9a-f]{40}')
ID=re.compile(r'(standard|vacation)-(hs|mg)_(\d{2})-(spawn|attack|damage|defeat|defense|skill)')
RUNTIME_CAP={'standard':2600,'vacation':7500}

def require(ok,message):
    if not ok: raise ValueError(message)

def sha(data):
    return hashlib.sha256(data).hexdigest()

def load_json(data):
    def keys(pairs):
        out={}
        for key,value in pairs:
            require(key not in out,f'Duplicate JSON key: {key}')
            out[key]=value
        return out
    return json.loads(data,object_pairs_hook=keys)

def canonical(identifier):
    match=ID.fullmatch(identifier) if isinstance(identifier,str) else None
    require(match is not None,f'Invalid slot ID: {identifier!r}')
    mode,cast,index,action=match.groups()
    folder='high-school' if cast=='hs' else 'magic'
    root='enemy-voices-vacation' if mode=='vacation' else 'enemy-voices'
    return (mode,f'public/sfx/{root}/{folder}/{cast}_{index}/{action}.ogg')

def indexed(rows):
    require(isinstance(rows,list),'Expected rows list')
    seen={}
    for row in rows:
        require(isinstance(row,dict),'Expected object row')
        identifier=row.get('id')
        _,path=canonical(identifier)
        require(row.get('path')==path,f'Unmatched ID/path for {identifier}')
        require(identifier not in seen,f'Duplicate slot: {identifier}')
        seen[identifier]=row
    return seen

def valid_hash(value, pattern=HEX64):
    return isinstance(value,str) and bool(pattern.fullmatch(value))

def validate_documents(catalog_data,baseline_data,wave_data,base,*,historical_count=580,catalog_count=900,catalog_hash=CATALOG_HASH):
    require(sha(catalog_data)==catalog_hash,'900-slot catalog hash mismatch')
    catalog=indexed(load_json(catalog_data)['rows'])
    published=load_json(baseline_data)
    history=indexed(published['accepted'])
    require(len(catalog)==catalog_count and published['total']==catalog_count,'Unexpected catalog count')
    require(len(history)==historical_count and set(history)<=set(catalog),'Unexpected historical scope')
    require(all(valid_hash(x.get('sha256')) for x in history.values()),'Historical SHA-256 is invalid')
    wave=load_json(wave_data)
    require(isinstance(wave,dict) and type(wave.get('schema')) is int and wave['schema']==1,'Unknown wave schema')
    require(valid_hash(base,HEX40) and wave.get('baseCommit')==base,'Wave review pinned to a different exact base')
    require(wave.get('catalogSha256')==catalog_hash,'Wave uses a different catalog')
    require(valid_hash(wave.get('productionCommit'),HEX40),'Missing exact production commit')
    require(valid_hash(wave.get('approvalReportSha256')),'Missing independent approval report hash')
    rows=indexed(wave['approved'])
    require(0<len(rows)<=catalog_count-historical_count,'No approvals or too many approvals')
    require(set(rows)<=set(catalog)-set(history),'Wave contains an already-published or unknown slot')
    allowed={'id','path','oldSha256','newSha256','decision','rawSha256','reviewEvidence','runtimeCapMs'}
    for identifier,row in rows.items():
        mode,_=canonical(identifier)
        require(set(row)==allowed,f'Incomplete/unknown review fields: {identifier}')
        require(row['decision']=='passed',f'Missing passed review: {identifier}')
        require(all(valid_hash(row[name]) for name in ('oldSha256','newSha256','rawSha256')),f'Missing hash: {identifier}')
        require(row['oldSha256']!=row['newSha256'],f'No actual replacement: {identifier}')
        require(isinstance(row['reviewEvidence'],str) and re.fullmatch(r'[a-zA-Z0-9_./:@#-]{1,230}',row['reviewEvidence']),f'Invalid review evidence reference: {identifier}')
        require(type(row['runtimeCapMs']) is int and row['runtimeCapMs']==RUNTIME_CAP[mode],f'Untrusted runtime cap: {identifier}')
    return history,rows,wave['approvalReportSha256']

def command(*args):
    return subprocess.check_output(args,cwd=ROOT)

def git_bytes(rev,path):
    return command('git','show',f'{rev}:{path}')

def diff_policy(paths,touched,tracked_support):
    allowed={WAVE,VERIFIER,TESTER,HANDBOOK,WORKFLOW}
    require(tracked_support<=allowed-{WAVE},'Unexpected support path requested')
    expected=set(paths)|{WAVE}|tracked_support
    require(touched==expected,f'Unexpected release diff: {sorted(touched^expected)[:20]}')

def verify_preserved(row,base,head):
    path=row['path']
    require(sha(git_bytes(base,path))==row['sha256'],f'Historical baseline drift: {path}')
    require(sha(git_bytes(head,path))==row['sha256'],f'Previously published asset modified: {path}')

def decode_metadata(data):
    probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries',
        'stream=codec_type,codec_name,sample_rate,channels:format=duration','-of','json','-i','pipe:0'],input=data))
    # stdin cannot always seek for Ogg duration. Compute decoded PCM duration instead.
    streams=probe.get('streams',[])
    require(len(streams)==1 and streams[0]['codec_type']=='audio','Expected one audio stream only')
    stream=streams[0]
    require(stream['codec_name'] in {'vorbis','opus'} and stream['sample_rate']=='48000' and stream['channels']==1,
        'Expected mono 48 kHz OGG voice')
    pcm=subprocess.check_output(['ffmpeg','-nostdin','-v','error','-xerror','-threads','1',
        '-i','pipe:0','-map','0:a:0','-f','s16le','-acodec','pcm_s16le','-'],input=data)
    return len(pcm)*1000/(48000*2)

def validate_audio(row,old,new,decoder=decode_metadata):
    path=row['path']
    require(sha(old)==row['oldSha256'],f'Old clip hash mismatch: {path}')
    require(new.startswith(b'OggS') and sha(new)==row['newSha256'],f'Approved OGG bytes differ: {path}')
    duration=decoder(new)
    require(100<=duration<=row['runtimeCapMs'],f'Audio out of playback window: {path} ({duration:.1f} ms)')
    return duration

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--base',required=True,help='Exact 40-character PR base SHA')
    ap.add_argument('--head',required=True,help='Exact 40-character PR head SHA, not a merge commit')
    ap.add_argument('--catalog',type=Path,required=True,help='Read-only canonical 900-slot RF manifest (not an asset in the PR)')
    ap.add_argument('--approval-report',type=Path,required=True,help='Actual independent QA report, already signed off (JSON)')
    ap.add_argument('--support',action='append',default=[],help='Additional explicitly staged supported check/document file')
    args=ap.parse_args()
    require(valid_hash(args.base,HEX40) and valid_hash(args.head,HEX40),'Require exact Git SHAs')
    require(command('git','merge-base',args.base,args.head).strip().decode()==args.base,'Head not based on the exact supplied base')
    baseline=git_bytes(args.base,BASELINE)
    require(git_bytes(args.head,BASELINE)==baseline,'Do not rewrite the original 580 manifest')
    history,wave,approval_hash=validate_documents(args.catalog.read_bytes(),baseline,git_bytes(args.head,WAVE),args.base)
    approval_bytes=args.approval_report.read_bytes()
    require(sha(approval_bytes)==approval_hash,'Independent approval report hash mismatch')
    reviewed=indexed(load_json(approval_bytes)['approved'])
    for identifier,row in wave.items():
        require(reviewed.get(identifier)==row,f'Wave differs from independently reviewed row: {identifier}')
    diff=command('git','diff','--no-renames','--name-only','-z',args.base,args.head)
    diff_policy((row['path'] for row in wave.values()),{x.decode() for x in diff.split(b'\0') if x},set(args.support))
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(lambda row:verify_preserved(row,args.base,args.head),history.values()))
        duration=list(pool.map(lambda row:validate_audio(row,git_bytes(args.base,row['path']),git_bytes(args.head,row['path'])),wave.values()))
    print(f'PASS: {len(history)} original voices unchanged; {len(wave)} independently reviewed OGGs decoded; {900-len(history)-len(wave)} retained; longest new clip {max(duration):.1f} ms.')

if __name__=='__main__':
    main()
