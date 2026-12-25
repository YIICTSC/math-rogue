"""Consolidate only qualified pinned Irodori speech artifacts; no synthesis.
The official workflow downloads the exact artifact ids into an isolated folder.
Validate all expected files before touching any runtime asset, and never replace
an existing different voice or modify an old declaration path.
"""
import argparse, array, concurrent.futures, hashlib, json, math, re, shutil, subprocess, tempfile, zipfile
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
def transcode_ogg(path,entry,reuse=None):
    # Use the same native Ogg/Vorbis mono 48 kHz format as the existing school voices.
    # Retain exact source MP3 digest and text QA in the audit; only OGG ships.
    source_name,source_ms=metadata(path,entry)
    target=path.with_suffix('.ogg')
    cmd=['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-i',str(path),'-map','0:a:0','-vn','-map_metadata','-1','-map_metadata:s:a','-1','-fflags','+bitexact','-flags:a','+bitexact','-c:a','libvorbis','-q:a','4','-ar','48000','-ac','1','-f','ogg','-y',str(target)]
    if reuse:
        cached,cached_record=reuse
        require(file_sha(cached)==cached_record['sha256'],cached,'preconverted payload changed')
        shutil.copyfile(cached,target)
    else:subprocess.run(cmd,check=True,capture_output=True)
    probe=json.loads(subprocess.run(['ffprobe','-v','error','-show_entries','stream=codec_name,sample_rate,channels:stream_tags:format=format_name,duration,size:format_tags','-of','json',str(target)],check=True,capture_output=True,text=True).stdout)
    st=probe['streams'];f=probe['format']
    require(len(st)==1 and st[0]['codec_name']=='vorbis' and st[0]['sample_rate']=='48000' and st[0]['channels']==1 and f['format_name']=='ogg',target,'wrong OGG media')
    require(not(set((st[0].get('tags') or {}).keys())-{'encoder'}) and not(set((f.get('tags') or {}).keys())-{'encoder'}),target,'unexpected audio tags')
    ogg_ms=round(float(f['duration'])*1000);require(abs(ogg_ms-source_ms)<=120,target,'duration drift',ogg_ms,source_ms)
    def pcm(media):
        data=subprocess.run(['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-i',str(media),'-map','0:a:0','-ar','48000','-ac','1','-f','s16le','pipe:1'],check=True,capture_output=True).stdout
        x=array.array('h');x.frombytes(data);return x
    x,y=pcm(path),pcm(target);n=min(len(x),len(y))
    require(n>=12000 and abs(len(x)-len(y))<=5760,target,'decoded sample length drift')
    xx=sum(v*v for v in x[:n]);yy=sum(v*v for v in y[:n]);dot=sum(i*j for i,j in zip(x[:n],y[:n]))
    require(xx>0 and yy>0,target,'silent transcoding')
    correlation=dot/math.sqrt(xx*yy);ratio=math.sqrt(yy/xx)
    clip=sum(abs(v)>=32760 for v in y)/len(y)
    require(correlation>=.92 and .9<=ratio<=1.1 and clip<.001,target,'lossy codec fidelity/level',correlation,ratio,clip)
    payload=target.read_bytes()
    require(payload[:4]==b'OggS' and len(payload)==int(f['size']),target,'OGG container/size failure')
    if reuse:require(digest(payload)==cached_record['sha256'] and len(payload)==cached_record['bytes'],target,'preconverted bytes mismatch')
    return {'path':entry['path'].removesuffix('.mp3')+'.ogg','sha256':digest(payload),'bytes':len(payload),'decodedDurationMs':ogg_ms,'codec':'vorbis','sampleRate':48000,'channels':1,'pcmCorrelation':round(correlation,6),'rmsRatio':round(ratio,6),'clipFraction':round(clip,8),'sourceMP3':{'path':entry['path'],'sha256':entry['sha256'],'bytes':entry['bytes'],'decodedDurationMs':source_ms}}
def check_metrics(q,expected_duration,identity):
    require(q.get('passed') is True and q.get('exact') is True and q.get('words') and not q.get('gaps'),identity,'ASR/words/gap failure')
    require(float(q['rms'])>.001 and float(q['clip_fraction'])<.001 and float(q['tail_after_asr'])<=.55,identity,'silence/clipping/tail failure')
    require(.25<=float(q['duration'])<=7.35,identity,'duration outside tested range')
    require(q.get('reading') and q.get('expected_reading') and q.get('transcript'),identity,'missing transcript')

def validate_silence_cleanup(entry,identity):
    # A corrective retake may shorten only objectively detected internal quiet
    # intervals. The final raw and MP3 still must pass all of the original QA.
    c=entry.get('internal_silence_cleanup')
    if not c:return
    o=c['source_qa'];require(o['exact'] and o['words'] and o['gaps'] and o['clip_fraction']<.001,identity,'source silence proof')
    require(re.fullmatch(r'[0-9a-f]{64}',c['source_sha256']),identity,'source raw digest')
    require((c['original_detect_db'],c['confirmed_detect_db'],c['boundary_retained_seconds'])==(-35,-40,.10),identity,'silence detection thresholds')
    removed=[(x['start'],x['end']) for x in c['removed_intervals']]
    retained=[(x['start'],x['end']) for x in c['retained_intervals']]
    require(1<=len(removed)<=4 and len(retained)==len(removed)+1,identity,'silence interval count')
    last=0.
    for i,(a,b) in enumerate(removed):
        require(b-a>=.15 and a>last and any(g['end']-g['start']>=.55 and a>=g['start']+.10-1e-7 and b<=g['end']-.10+1e-7 for g in o['gaps']),identity,'excised interval outside measured silence')
        require(abs(retained[i][0]-last)<1e-7 and abs(retained[i][1]-a)<1e-7,identity,'retained interval mismatch')
        last=b
    require(abs(retained[-1][0]-last)<1e-7 and abs(retained[-1][1]-o['duration'])<1e-7,identity,'retained trailing segment')
    require(abs(sum(b-a for a,b in removed)-c['removed_seconds'])<1e-6,identity,'silence amount')
    require(entry['raw']['exact'] and entry['raw']['passed'] and not entry['raw']['gaps'] and entry['raw']['duration']<=o['duration']-c['removed_seconds']+.12,identity,'silence edited audio qualification')

def read_preconverted(paths,work,selected,master):
    cache={}
    for path in paths:
        require(path.is_file(),path,'missing verified preconversion archive')
        with zipfile.ZipFile(path) as z:
            members=z.namelist();require(len(members)==len(set(members)) and 'preconversion-receipt.json' in members,path,'invalid OGG archive')
            receipt=json.loads(z.read('preconversion-receipt.json'));clips=receipt['clips']
            require(receipt['model']==master['model'] and receipt['revision']==master['revision'] and receipt['checkpointSHA256']==master['checkpointSHA256'] and receipt['productCodec']=='ogg-vorbis-mono-48000-q4-bitexact',path,'preconversion model/codec mismatch')
            require(receipt['count']==len(clips) and receipt['oggBytes']==sum(e['bytes'] for e in clips.values()),path,'preconversion size/count mismatch')
            require(set(members)=={'preconversion-receipt.json',*(f'ogg/{k}.ogg' for k in clips)},path,'unexpected OGG archive member')
            for k,e in clips.items():
                require(k in selected and k not in cache,k,'unexpected or duplicate preconverted identity')
                source=selected[k];ref=e['sourceMP3']
                require((ref['sha256'],ref['bytes'],ref['path'])==(source['sha256'],source['bytes'],source['path']),k,'preconverted source MP3 mismatch')
                require(e['path']==source['path'].removesuffix('.mp3')+'.ogg' and e['codec']=='vorbis' and e['sampleRate']==48000 and e['channels']==1,k,'wrong preconverted format')
                b=z.read('ogg/'+k+'.ogg');require(b[:4]==b'OggS' and digest(b)==e['sha256'] and len(b)==e['bytes'],k,'preconverted OGG hash mismatch')
                target=work/'preconverted'/(k+'.ogg');target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(b);cache[k]=(target,e)
    return cache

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
                    validate_silence_cleanup(entry,identity)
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
        cache=read_preconverted(args.preconverted_zip,work,selected,master)
        print('Verified prior official OGG files for reuse',len(cache),flush=True)
        results={}
        with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
            future={ex.submit(transcode_ogg,path,e,cache.get(identity)):identity for identity,path,e in probes}
            for f in concurrent.futures.as_completed(future):
                identity=future[f];results[identity]=f.result()
                if len(results)%100==0:print('Converted OGG',len(results),flush=True)
        require(len({r['sha256'] for r in results.values()})==len(results),'duplicate OGG payload')
        durations={k:v['decodedDurationMs'] for k,v in results.items()}
        print('Qualified source media',len(selected),'source bytes',sum(e['bytes'] for e in selected.values()),'OGG bytes',sum(e['bytes'] for e in results.values()),'missing',len(missing),'min/max OGG ms',min(durations.values(),default=0),max(durations.values(),default=0))
        if args.verify_subset:
            if args.preconvert_dir:
                target=args.preconvert_dir.resolve();target.mkdir(parents=True,exist_ok=True)
                for identity,e in results.items():
                    dst=target/'ogg'/(identity+'.ogg');dst.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(work/(identity+'.ogg'),dst)
                json_write(target/'preconversion-receipt.json',{'model':master['model'],'revision':master['revision'],'checkpointSHA256':master['checkpointSHA256'],'productCodec':'ogg-vorbis-mono-48000-q4-bitexact','count':len(results),'sourceMP3Bytes':sum(e['bytes'] for e in selected.values()),'oggBytes':sum(e['bytes'] for e in results.values()),'sourceGenerationPlanSHA256':file_sha(args.master),'artifactReceiptsSHA256':file_sha(args.receipts),'clips':{k:{**e,'originalArtifactId':source_mapping[k]} for k,e in results.items()}})
                print('Official OGG subset ready',len(results),flush=True)
            return
        require(args.preconvert_dir is None,'preconversion output may only be used in subset mode')
        # Existing conversion archives retain their original logical source path. Only the
        # final product uses its dedicated new-media prefix, leaving legacy declaration
        # MP3 routes and tracked Android hosted manifest entries unchanged.
        for identity,e in results.items():
            require(e['path']==f'sfx/table-declarations/{identity}.ogg',identity,'unexpected preconversion source path')
            e['path']=f'sfx/card-club-recommended-declarations/{identity}.ogg'
        # Fail before writing any clip if an existing product path differs.
        # Source MP3s remain solely in the verified Irodori archives.
        for identity,e in results.items():
            dst=root/'public'/e['path'];source=root/'public'/e['sourceMP3']['path']
            require(not source.exists() and not dst.with_suffix('.mp3').exists(),identity,'unexpected duplicate MP3 product file')
            require(not dst.exists() or file_sha(dst)==e['sha256'],identity,'refusing to replace existing different clip')
        for identity,e in results.items():
            dst=root/'public'/e['path'];dst.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(work/(identity+'.ogg'),dst)
        json_write(root/'src/data/recommendedDeclarationVoiceMs.json',durations)
        json_write(root/'assets/card-club/recommended-declarations/accepted-voice-audit.json',{
          'model':master['model'],'revision':master['revision'],'upstream':master['upstream'],'checkpointSHA256':master['checkpointSHA256'],'numSteps':master['steps'],'actors':refs,
          'acceptance':'User approved all generated qualified audio on 2026-12-25 16:08 JST without further individual audition; convert directly to OGG.',
          'productCodec':'ogg-vorbis-mono-48000-q4-bitexact','count':len(selected),'totalBytes':sum(e['bytes'] for e in results.values()),'sourceMP3Bytes':sum(e['bytes'] for e in selected.values()),'preconversionReusedCount':len(cache),
          'artifactReceipts':records,'clips':{k:{**v,**results[k],'artifactId':source_mapping[k]} for k,v in selected.items()}})
        print('All approved source MP3s verified and converted to Ogg/Vorbis; only OGG files shipped.')
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--repo',type=Path,default=Path('.'))
    p.add_argument('--master',type=Path,required=True)
    p.add_argument('--receipts',type=Path,required=True)
    p.add_argument('--zip-dir',type=Path,required=True)
    p.add_argument('--verify-subset',action='store_true')
    p.add_argument('--preconvert-dir',type=Path)
    p.add_argument('--preconverted-zip',type=Path,action='append',default=[])
    assemble(p.parse_args())
