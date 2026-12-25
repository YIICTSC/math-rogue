import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const load=async p=>JSON.parse(await fs.readFile(p,'utf8'));
const base='assets/card-club/recommended-declarations/';
const master=await load(base+'generation-plan.json'),audit=await load(base+'accepted-voice-audit.json');
const terms=await load('src/data/recommendedDeclarationLines.json'),durations=await load('src/data/recommendedDeclarationVoiceMs.json');
const manifest=await load('public/android-asset-pack-manifest.json');
const expected=master.actors.flatMap(x=>Object.keys(terms).map(k=>x.id+'/'+k)).sort();
assert.equal(expected.length,2626);assert.equal(new Set(expected).size,2626);
assert.deepEqual(Object.keys(audit.clips).sort(),expected);assert.deepEqual(Object.keys(durations).sort(),expected);
assert.equal(audit.count,expected.length);assert.equal(audit.model,master.model);assert.equal(audit.revision,master.revision);assert.equal(audit.upstream,master.upstream);assert.equal(audit.checkpointSHA256,master.checkpointSHA256);assert.equal(audit.numSteps,40);
const manifests=new Map(Object.values(manifest.packs).flatMap(pack=>pack.files.map(f=>[f.path,{...f,pack:pack.id}])));
const unique=new Set();let bytes=0;
for(const identity of expected){
 const e=audit.clips[identity],p='sfx/card-club-recommended-declarations/'+identity+'.ogg',b=await fs.readFile('public/'+p),ref=master.actors.find(x=>x.id===e.actor),m=manifests.get(p);
 assert.equal(e.path,p);assert.equal(b.subarray(0,4).toString(),'OggS');assert.equal(e.codec,'vorbis');assert.equal(e.sampleRate,48000);assert.equal(e.channels,1);assert(e.pcmCorrelation>=.92&&e.rmsRatio>=.9&&e.rmsRatio<=1.1&&e.clipFraction<.001);assert.equal(e.sourceMP3.path,'sfx/table-declarations/'+identity+'.mp3');assert(await fs.stat('public/'+p.replace(/\.ogg$/,'.mp3')).then(()=>false,()=>true),'duplicate new-prefix MP3');assert.match(e.sourceMP3.sha256,/^[a-f0-9]{64}$/);assert(await fs.stat('public/'+e.sourceMP3.path).then(()=>false,()=>true),'duplicate source MP3');assert.equal(sha(b),e.sha256);assert.equal(b.length,e.bytes);assert(!unique.has(e.sha256),identity);unique.add(e.sha256);bytes+=b.length;
 assert.equal(e.reference_git_blob,ref.referenceGitBlob);assert.equal(e.reference_sha256,ref.referenceSHA256);
 assert(master.phrases[e.key].includes(e.text));assert(e.mp3.exact&&e.mp3.passed&&e.raw.exact&&e.raw.passed&&e.register_ok);
 assert(e.mp3.tail_after_asr<=.55&&e.mp3.clip_fraction<.001&&e.mp3.rms>.001&&!e.mp3.gaps.length);
 assert.equal(e.approved_model,master.model);assert.equal(e.num_steps,40);
 assert.equal(durations[identity],e.decodedDurationMs);assert(durations[identity]>=250&&durations[identity]<=7500);
 assert.equal(m?.sha256,e.sha256);assert.equal(m?.size,e.bytes);assert.equal(m?.pack,e.actor.startsWith('magic-')?'audio-magic':'audio-high-school');
 if(master.audition.accepted[identity])assert.equal(e.sourceMP3.sha256,master.audition.accepted[identity].sha256);
}
assert.equal(bytes,audit.totalBytes);assert.equal(audit.productCodec,'ogg-vorbis-mono-48000-q4-bitexact');assert.equal(Object.values(audit.clips).reduce((t,e)=>t+e.sourceMP3.bytes,0),audit.sourceMP3Bytes);assert.equal(new Set(Object.values(audit.clips).map(e=>e.sourceMP3.sha256)).size,2626);
if(process.env.BEFORE_ANDROID_MANIFEST){
 const old=await load(process.env.BEFORE_ANDROID_MANIFEST);
 for(const [id,pack] of Object.entries(old.packs)){
   const current=manifest.packs[id];
   const before=new Map(pack.files.map(f=>[f.path,f]));
   const after=new Map(current.files.map(f=>[f.path,f]));
   for(const [p,v] of before)assert.deepEqual(after.get(p),v,'Existing Android path changed '+p);
   const added=[...after.keys()].filter(p=>!before.has(p));
   const target=expected.filter(k=>k.startsWith(id==='audio-high-school'?'high-school-':id==='audio-magic'?'magic-':'!')).map(k=>'sfx/card-club-recommended-declarations/'+k+'.ogg').sort();
   assert.deepEqual(added.sort(),target,id+' unexpected Android asset changes');
   if(!added.length)assert.deepEqual(current,pack,id+' unrelated pack changed');
 }
}
if(process.env.VERIFY_WEB_MANIFEST==='1'){
 const web=await load('public/web-asset-manifest.json');
 const files=new Map(Object.values(web.packs).flatMap(pack=>pack.files.map(f=>[f.path,{...f,pack:pack.id}])));
 for(const k of expected){const p='sfx/card-club-recommended-declarations/'+k+'.ogg',f=files.get(p),e=audit.clips[k];assert.equal(f?.revision,e.sha256,p+' web hash');assert.equal(f?.size,e.bytes);assert.equal(f?.pack,e.actor.startsWith('magic-')?'magic':'high-school');}
}
console.log(JSON.stringify({qualifiedVoices:expected.length,uniqueMedia:unique.size,totalBytes:bytes,androidExact:true,webManifest:process.env.VERIFY_WEB_MANIFEST==='1',approvedAuditionSourceBytesPreserved:true,oggVorbis:true}));
