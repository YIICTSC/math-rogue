#!/usr/bin/env python3
"""Approved-reference-only raw staging. Never writes the production ledger or game OGGs."""
import argparse, importlib.util, json, os, re, sys, wave
from collections import defaultdict
from pathlib import Path

spec=importlib.util.spec_from_file_location('rf',Path(__file__).with_name('irodori-enemy-rf.py'))
rf=importlib.util.module_from_spec(spec)
spec.loader.exec_module(rf)

def main():
    p=argparse.ArgumentParser()
    p.add_argument('--upstream',type=Path); p.add_argument('--out',type=Path)
    p.add_argument('--source',required=True); p.add_argument('--shards',type=int,default=14)
    p.add_argument('--shard',type=int,default=0); p.add_argument('--smoke',action='store_true')
    p.add_argument('--plan',action='store_true')
    p.add_argument('--rerender-selection',type=Path)
    a=p.parse_args()
    assert 1<=a.shards<=24 and 0<=a.shard<a.shards
    manifest,_,_=rf.validate()
    checkpoint_digest=rf.sha(rf.LEDGER)
    ledger=json.loads(rf.LEDGER.read_text(encoding='utf-8'))
    assert ledger['model']==rf.MODEL and ledger['revision']==rf.REVISION and ledger['manifest_sha256']==rf.sha(rf.MANIFEST)
    groups=defaultdict(list)
    pending=[r for r in manifest['rows'] if r['id'] not in ledger['accepted']]
    for row in pending:
        if row['speaker'] in ledger['references']: groups[row['speaker']].append(row)
    selection=None; picked={}; reround=None
    if a.rerender_selection:
        assert not a.smoke, 'Targeted rerender and smoke are separate'
        selection=json.loads(a.rerender_selection.read_text(encoding='utf-8'))
        assert selection['version']==1 and selection['source']==a.source
        assert selection['approved_source_only'] is True and selection['review_complete'] is True
        reround=selection['round']
        assert type(reround) is int and 102<=reround<=899
        approved={r['id']:r for rows in groups.values() for r in rows}
        allowed={'mispronunciation','omission','additional_speech','clipped_speech','non_speech_noise','internal_silence'}
        exclusion=selection['exclude_ids']
        assert isinstance(exclusion,list) and all(isinstance(i,str) for i in exclusion)
        for e in selection['targets']:
            rid=e['id']
            assert rid in approved and rid not in exclusion and rid not in picked,rid
            kind=selection.get('selection_type','validated_defect')
            assert kind in {'validated_defect','consensus_diagnostic','controlled_duration_only'},rid
            if kind=='controlled_duration_only':
                assert 105<=reround<=106 and len(selection['targets'])==3 and e.get('classification')=='tail_activity_diagnostic' and e.get('source_text')==approved[rid]['text'] and 'reading_variant' not in e,rid
                assert type(e.get('factor')) is float and e['factor'] in (.9,.82),rid
            elif kind=='consensus_diagnostic':
                assert e.get('classification')=='multi_asr_disagreement_diagnostic' and e.get('source_text')==approved[rid]['text'],rid
                assert e.get('reading_variant') is None or re.fullmatch(r'[ぁ-ゖァ-ヺー、。！？]+',e['reading_variant']),rid
            else:
                assert e.get('classification')=='confirmed_synthesis_defect' and e.get('defect') in allowed and 'reading_variant' not in e,rid
            assert e.get('reference_status')=='approved' and e.get('speaker')==approved[rid]['speaker'],rid
            assert re.fullmatch('[0-9a-f]{64}',e.get('source_raw_sha256','')) and isinstance(e.get('review'),str) and e['review'].strip(),rid
            assert type(e.get('prev_round')) is int and e['prev_round']!=reround,rid
            assert f'{rid}-r{reround}-0' not in ledger['attempts'],rid
            budget=e.get('seconds_override')
            assert budget is None or (type(budget) in (float,int) and 2.5<=budget<=8.0 and e['defect']=='internal_silence'),rid
            picked[rid]=e
        assert 1<=len(picked)<=len(approved)
        groups={speaker:[r for r in rows if r['id'] in picked] for speaker,rows in groups.items()}
        groups={speaker:rows for speaker,rows in groups.items() if rows}
        assert a.shards<=len(groups), 'Use no more shards than selected speakers'
    buckets=[[] for _ in range(a.shards)]
    for speaker,rows in sorted(groups.items(),key=lambda kv:(-len(kv[1]),kv[0])):
        buckets[min(range(a.shards),key=lambda n:(len(buckets[n]),n))].extend(rows)
    smoke_only=['standard-hs_03-attack','standard-hs_05-attack','standard-mg_06-attack','standard-mg_21-spawn']
    all_rows=[r for bucket in buckets for r in bucket]
    smoke=[r for r in all_rows if r['id'] in smoke_only]
    if selection: assert max(map(len,buckets))<=18, 'Use additional shards for at most 18 lines per runner'
    rows=smoke if a.smoke else buckets[a.shard]
    print('Pending',len(pending),'approved-reference',len(all_rows),'new-reference',len(pending)-len(all_rows),'shards',[len(b) for b in buckets],flush=True)
    assert len({r['id'] for r in all_rows})==len(all_rows)
    print('Selected:',','.join(r['id'] for r in rows),flush=True)
    if a.plan: return
    assert a.upstream and a.out and rows
    if a.smoke: assert len(rows)==4
    upstream=a.upstream.resolve();out=a.out.resolve()
    assert rf.run(['git','rev-parse','HEAD'],cwd=upstream,capture_output=True,text=True).stdout.strip()==rf.UPSTREAM
    out.mkdir(parents=True,exist_ok=True)
    sys.path.insert(0,str(upstream))
    from huggingface_hub import snapshot_download
    from irodori_tts.inference_runtime import InferenceRuntime,RuntimeKey,SamplingRequest,save_wav
    ckpt=Path(rf.pinned_model_snapshot(snapshot_download))/'model.safetensors'
    runtime=InferenceRuntime.from_key(RuntimeKey(checkpoint=str(ckpt),model_device='cpu',codec_device='cpu',model_precision='fp32',codec_precision='fp32'))
    index={'version':1,'model':rf.MODEL,'revision':rf.REVISION,'upstream':rf.UPSTREAM,'production_source':a.source,
           'source_ledger_sha256':checkpoint_digest,'run_id':os.environ.get('GITHUB_RUN_ID'),'shard':a.shard,
           'unverified':True,'outputs':[],'errors':[]}
    if selection: index['selection_sha256']=rf.sha(a.rerender_selection)
    source_refs=out.parent/(out.name+'-refs')
    source_refs.mkdir(exist_ok=True)
    for row in rows:
        rid=row['id']; speaker=row['speaker']
        try:
            ref=rf.REFS/(speaker+'.flac')
            expected=ledger['references'][speaker]['sha256']
            assert ref.is_file() and rf.sha(ref)==expected
            refwav=source_refs/(speaker+'.wav')
            if not refwav.exists():
                rf.run(['ffmpeg','-v','error','-y','-i',str(ref),str(refwav)])
            rnd=reround if selection else (100 if a.smoke else 101)
            while f'{rid}-r{rnd}-0' in ledger['attempts']: rnd+=1
            key=f'{rid}-r{rnd}-0'
            s=rf.seed(key)
            spoken=picked.get(rid,{}).get('reading_variant') or rf.READING_OVERRIDES.get(rid,row['text'])
            count=len(rf.normalized(spoken))+sum('\u4e00'<=c<='\u9fff' for c in spoken)
            seconds=round(max(1.25,min(8.5,(0.55+0.14*count)*1.15)),2)
            budget=picked.get(rid,{}).get('seconds_override')
            experiment=bool(selection and selection.get('selection_type')=='controlled_duration_only')
            baseline_seconds=seconds
            if experiment:
                e=picked[rid]
                assert rnd in (105,106) and e['prev_round']==101 and seconds==e['baseline_seconds'] and spoken==e['baseline_spoken'],rid
                s=rf.seed(f'{rid}-r101-0')
                assert s==e['baseline_seed'] and expected==e['baseline_reference_sha256'],rid
                seconds=round(seconds*e['factor'],2)
            if budget is not None: seconds=float(budget)
            gender='男性' if row['gender']=='male' else '女性'
            cap=rf.SPECIAL.get(speaker) or f'{gender}の架空のアニメRPGキャラクター。役柄は{row["role"]}。外見は{row["appearance"]}。役柄に合う年齢感と声の高さ、明瞭な日本語。'
            cap+=rf.DIRECTION[row['action']]+'台詞のみを自然に発声。語尾を明瞭に言い切る。BGMや残響のないスタジオ録音。'+rf.DELIVERY_CUES.get(rid,'')
            if budget is not None:
                cap+='文中で長く止めず、一息で流れよく、語尾までしっかり言い切る。'
            if experiment: assert cap==picked[rid]['baseline_caption'],rid
            result=runtime.synthesize(SamplingRequest(text=spoken,caption=cap,no_ref=False,ref_wav=str(refwav),
                     seconds=seconds,num_steps=40,cfg_scale_text=3.0,cfg_scale_caption=3.0,cfg_scale_speaker=5.0,
                     cfg_guidance_mode='independent',seed=s,trim_tail=True,context_kv_cache=True),log_fn=None)
            wav=out/(key+'.wav');save_wav(wav,result.audio,result.sample_rate)
            with wave.open(str(wav),'rb') as w: duration=round(1000*w.getnframes()/w.getframerate())
            entry={'id':rid,'path':row['path'],'speaker':speaker,'text':row['text'],'spoken_text':spoken,'caption':cap,
                   'expected_reading':picked.get(rid,{}).get('reading_variant') or rf.QA_ONLY_READINGS.get(rid,rf.READING_OVERRIDES.get(rid,row['text'])),
                   'seconds':seconds,'max_seconds':(baseline_seconds if experiment else seconds)+.35,'seed':s,'round':rnd,'attempt_key':key,'file':wav.name,
                   'reference_sha256':expected,'raw_sha256':rf.sha(wav),'raw_bytes':wav.stat().st_size,'duration_ms':duration,
                   'reference_status':'approved','verdict':'pending'}
            if selection: entry['rerender_of']=picked[rid]
            index['outputs'].append(entry)
            print('RAW',rid,key,duration,flush=True)
        except Exception as exc:
            index['errors'].append({'id':rid,'error':str(exc)})
            print('ERROR',rid,str(exc),flush=True)
        rf.atomic_json(out/'raw-index.json',index)
    assert rf.sha(rf.LEDGER)==checkpoint_digest
    print('Raw saved',len(index['outputs']),'of',len(rows),'unverified',flush=True)
    if index['errors']: raise SystemExit(1)

if __name__=='__main__': main()
