"""Consolidate only qualified pinned Irodori speech artifacts; no synthesis.
The official workflow downloads the exact artifact ids into an isolated folder.
Validate all expected files before touching any runtime asset, and never replace
an existing different voice or modify an old declaration path.
"""
import argparse, concurrent.futures, hashlib, json, math, re, shutil, subprocess, tempfile, zipfile
from pathlib import Path

def digest(b):return hashlib.sha256(b).hexdigest()
def file_sha(p):return digest(p.read_bytes())
def json_file(p):return json.loads(p.read_text(encoding='utf-8'))
def require(condition,*detail):
    if not condition:raise ValueError(' '.join(map(str,detail)))
def json_write(path,data):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(data,ensure_ascii=False,sort_keys=True,separators=(',',':'))+'\n',encoding='utf-8')
def metadata(path,entry):
    proc=subprocess.run(['ffprobe','-v','error','-show_entries','stream=codec_name,sample_rate,channels:format=duration,size:format_tags','-of','json',str(path)],check=True,capture_output=True,text=True)
    p=json.loads(proc.stdout);streams=p['streams'];f=p['format']
    require(len(streams)==1 and streams[0]['codec_name']=='mp3' and streams[0]['sample_rate']=='44100' and streams[0]['channels']==1,path,'unexpected MP3 format')
    require(int(f['size'])==entry['bytes'],path,'size mismatch')
    require(abs(float(f['duration'])-entry['duration'])<=.12,path,'decoded duration mismatch',f['duration'],entry['duration'])
    require(not (set((f.get('tags') or {}).keys())-{'encoder'}),path,'unexpected media tags')
    return (path.name,round(float(f['duration'])*1000))
def check_metrics(q,expected_duration,identity):
    require(q.get('passed') is True and q.get('exact') is True and q.get('words') and not q.get('gaps'),identity,'ASR/words/gap failure')
    require(float(q['rms'])>.001 and float(q['clip_fraction'])<.001 and float(q['tail_after_asr'])<=.55,identity,'silence/clipping/tail failure')
    require(.25<=float(q['duration'])<=7.35,identity,'duration outside tested range')
    require(q.get('reading') and q.get('expected_reading') and q.get('transcript'),identity,'missing transcript')
def assemble(args):
    root=args.repo.resolve()
    master=json_file(args.master);receipts=json_file(args.receipts)
    model=(master['model'],master['revision'],master['upstream'],master['checkpointSHA256'],master['steps'])
    require(model==('Aratako/Irodori-TTS-v4.1-Small','2b28324dc263ed5e6638b3cf3dd94c82ead07b4b','f01c08cd40c0afa62a862439a5de12f6dcf62054','c85de88c01700cb53538e706f128ebcb1b8513ad21d7d0e75f58bc82cdbf89f6',40),'model pin mismatch')
    refs={r['id']:r for r in master['actors']};phrases=master['phrases'];expected={actor+'/'+key for actor in refs for key in phrases}
    require(len(refs)==26 and len(phrases)==101 and len(expected)==2626 and not any(x.startswith('elementary-') for x in refs),'scope mismatch')
    require(all(re.fullmatch(r'(high-school|magic)-[a-z]+',actor) for actor in refs) and all(re.fullmatch(r'cc-[a-z0-9-]+',k) for k in phrases),'invalid path')
    for a,r in refs.items():
        source=root/r['reference'];require(source.is_file() and file_sha(source)==r['referenceSHA256'],a,'existing reference SHA')
        blob=subprocess.run(['git','hash-object',str(source)],cwd=root,check=True,capture_output=True,text=True).stdout.strip()
        require(blob==r['referenceGitBlob'],a,'reference git blob')
    approved_sample=master['audition']['accepted']
    selected={};all_hashes=set();source_mapping={};records=[]
    require(len({r['artifactId'] for r in receipts['artifacts']})==len(receipts['artifacts']),'duplicate artifacts')
    with tempfile.TemporaryDirectory(prefix='card-club-approved-voices-') as work:
        work=Path(work);probes=[]
        for receipt in receipts['artifacts']:
            aid=int(receipt['artifactId']);zpath=args.zip_dir/f'artifact-{aid}.zip'
            require(zpath.is_file() and file_sha(zpath)==receipt['zipSHA256'],aid,'archive SHA mismatch')
            require(re.fullmatch(r'[0-9a-f]{40}',receipt['headSHA']) and re.fullmatch(r'[0-9a-f]{64}',receipt['planSHA256']),aid,'invalid provenance')
            with zipfile.ZipFile(zpath) as z:
                members=z.namelist();require(len(set(members))==len(members) and 'ledger.json' in members,aid,'duplicate/missing archive member')
                ledger=json.loads(z.read('ledger.json'))
                require((ledger.get('model'),ledger.get('revision'),ledger.get('upstream'),ledger.get('checkpoint_sha256'))==model[:4],aid,'model identity')
                require(ledger.get('plan_sha256')==receipt['planSHA256'] and int(ledger.get('shard'))==int(receipt['shard']),aid,'shard/plan identity')
                accepted=ledger['accepted'];require(sorted(accepted)==sorted(receipt['acceptedKeys']),aid,'artifact receipt differs')
                want={'ledger.json',*(f'accepted/{identity}.mp3' for identity in accepted)}
                require(set(members)==want,aid,'unexpected archive members')
                require(not set(accepted).intersection(ledger.get('missing',[])),aid,'accepted marked missing')
                records.append({**receipt,'ledgerSHA256':digest(z.read('ledger.json')),'attempts':len(ledger.get('attempts',{})),'failedKeys':ledger.get('missing',[])})
                for identity,entry in accepted.items():
                    require(identity in expected and identity not in selected,aid,identity,'unexpected or duplicate accepted clip')
                    actor,key=identity.split('/');ref=refs[actor]
                    require(entry['actor']==actor and entry['key']==key and entry['text'] in phrases[key],identity,'wrong line')
                    require((entry['reference'],entry['reference_git_blob'],entry['reference_sha256'])==(ref['reference'],ref['referenceGitBlob'],ref['referenceSHA256']),identity,'wrong reference')
                    require(entry['approved_model']==model[0] and entry['num_steps']==model[4] and entry['register_ok'] is True,identity,'wrong synthesis/register')
                    require(entry['path']==f'sfx/table-declarations/{identity}.mp3',identity,'wrong target destination')
                    check_metrics(entry['raw'],entry['duration'],identity);check_metrics(entry['mp3'],entry['duration'],identity)
                    require(entry['duration']==entry['mp3']['duration'],identity,'duration receipt mismatch')
                    pitch=entry['mp3']['pitch'];rp=entry['reference_pitch']
                    require(min(pitch['frames'],rp['frames'])>=4 and .68<=pitch['hz']/rp['hz']<=1.47,identity,'pitch mismatch')
                    b=z.read(f'accepted/{identity}.mp3');h=digest(b)
                    require(h==entry['sha256'] and len(b)==entry['bytes'] and h not in all_hashes,identity,'byte hash/size/duplicate mismatch')
                    if identity in approved_sample:require(entry['sha256']==approved_sample[identity]['sha256'],identity,'user-approved audition bytes changed')
                    all_hashes.add(h)
                    path=work/(identity+'.mp3');path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(b);probes.append((identity,path,entry))
                    selected[identity]=entry;source_mapping[identity]=aid
        missing=sorted(expected-set(selected))
        if args.verify_subset:require(not (set(selected)-expected),'unexpected partial clip')
        else:require(not missing and len(selected)==2626,'incomplete accepted audio: ',missing)
        results={}
        with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
            future={ex.submit(metadata,path,e):identity for identity,path,e in probes}
            for f in concurrent.futures.as_completed(future):results[future[f]]=f.result()[1]
        print('Qualified media',len(selected),'total bytes',sum(e['bytes'] for e in selected.values()),'missing',len(missing),'min/max MP3 ms',min(results.values(),default=0),max(results.values(),default=0))
        if args.verify_subset:return
        # Fail before writing any clip if an existing product path differs.
        for identity,e in selected.items():
            dst=root/'public'/e['path']
            require(not dst.exists() or file_sha(dst)==e['sha256'],identity,'refusing to replace existing different clip')
        for identity,e in selected.items():
            dst=root/'public'/e['path'];dst.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(work/(identity+'.mp3'),dst)
        json_write(root/'src/data/recommendedDeclarationVoiceMs.json',{k:v for k,v in results.items()})
        json_write(root/'assets/card-club/recommended-declarations/accepted-voice-audit.json',{
          'model':master['model'],'revision':master['revision'],'upstream':master['upstream'],'checkpointSHA256':master['checkpointSHA256'],'numSteps':master['steps'],'actors':refs,
          'count':len(selected),'totalBytes':sum(e['bytes'] for e in selected.values()),
          'artifactReceipts':records,'clips':{k:{**v,'artifactId':source_mapping[k],'decodedDurationMs':results[k]} for k,v in selected.items()}})
        print('All approved voices copied without altering any audio bytes.')
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--repo',type=Path,default=Path('.'))
    p.add_argument('--master',type=Path,required=True)
    p.add_argument('--receipts',type=Path,required=True)
    p.add_argument('--zip-dir',type=Path,required=True)
    p.add_argument('--verify-subset',action='store_true')
    assemble(p.parse_args())
