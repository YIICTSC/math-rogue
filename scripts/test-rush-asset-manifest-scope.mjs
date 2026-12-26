import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdir,mkdtemp,readFile,copyFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {EXPECTED_RUSH_COUNT} from './fixtures/pocket-native-expectations.mjs';

const previousRef=process.argv[2],externalLauncher=process.argv[3]==='--preserve-quiz-show-launcher',fourOnly=process.argv[3]==='--assert-four-new-only';
assert(previousRef&&/^[a-f0-9]{40}$/.test(previousRef),'supply the verified previous Git revision');
assert(process.argv[3]===undefined||externalLauncher||fourOnly,'only the reviewed exact external launcher migration is allowed');
const prefix='sprites/after-school-rush/gameplay-thumbs/';
const manifest='public/android-asset-pack-manifest.json',versions='src/generated/androidAssetPackVersions.ts';
const generator=resolve('scripts/generate-android-asset-manifest.mjs');
const images=JSON.parse(await readFile('src/mini-games/after-school-rush/pocket/gameplayThumbs.json','utf8'));
assert.equal(Object.keys(images).length,EXPECTED_RUSH_COUNT);
const priorText=execFileSync('git',['show',previousRef+':'+manifest],{maxBuffer:8*1024*1024,encoding:'utf8'});
const installed=await readFile(manifest,'utf8'),v=await readFile(versions,'utf8');
const old=JSON.parse(priorText),next=JSON.parse(installed),out=new Map(),affected=[];
// The latest external quiz-show launcher was present in Git but absent from its Android manifest.
// This is an explicit one-time reconciliation of that exact existing source, not permission to change any other asset.
let externalRow=null,baselineText=priorText;
if(externalLauncher){
 assert.equal(previousRef,'c485968360744e6989a3e88e2c7dce8e90c02fab','exact independently published external parent only');
 const path='sprites/quiz-show-launcher.webp',source='public/'+path;
 const ref=execFileSync('git',['show',previousRef+':'+source],{maxBuffer:8*1024*1024}),actual=await readFile(source);
 assert.deepEqual(actual,ref,'preserve the actual external launcher bytes exactly');
 assert.equal(createHash('sha1').update('blob '+ref.length+'\0').update(ref).digest('hex'),'40f14f2b9148b669242bc6e5b0e6b5344163fca3');
 assert.equal(ref.length,61592);assert.equal(createHash('sha256').update(ref).digest('hex'),'13ec1c991ca7d89c09f01a9b7a75ac07d4f038e497160a472b38fec17677694b');
 assert(!Object.values(old.packs).some(pack=>pack.files.some(row=>row.path===path)),'new source was not listed in the actual external parent');
 const single=await mkdtemp(join(tmpdir(),'rush-external-launcher-'));
 try{
  await mkdir(join(single,'public','sprites'),{recursive:true});await copyFile(source,join(single,source));
  execFileSync(process.execPath,[generator],{cwd:single,stdio:'pipe'});
  const generated=JSON.parse(await readFile(join(single,manifest),'utf8'));
  assert.equal(Object.values(generated.packs).reduce((n,p)=>n+p.files.length,0),1,'official generator only sees the genuine launcher here');
  [externalRow]=generated.packs['visual-elementary'].files;
  assert.deepEqual(externalRow,{path,size:ref.length,sha256:createHash('sha256').update(ref).digest('hex')});
 }finally{await rm(single,{recursive:true,force:true});}
 const baseline=structuredClone(old);baseline.packs['visual-elementary'].files.push(externalRow);
 // The canonical scoped generator retains every unrelated row and recalculates all pack and content hashes.
 baselineText=JSON.stringify(baseline)+'\n';
 const previous=new Map(Object.entries(old.packs).flatMap(([id,p])=>p.files.map(f=>[f.path,{id,...f}])));
 const current=new Map(Object.entries(next.packs).flatMap(([id,p])=>p.files.map(f=>[f.path,{id,...f}])));
 for(const [path,row] of previous)assert.deepEqual(current.get(path),row,'all external-parent existing asset rows byte-identical '+path);
 const added=[...current.keys()].filter(p=>!previous.has(p)).sort();
 const newThumbs=Object.values(images).map(i=>prefix+i.file).filter(p=>!previous.has(p)).sort();
 assert.equal(newThumbs.length,4,'exact four new Rush media rows');
 assert.deepEqual(added,[externalRow.path,...newThumbs].sort(),'exact four Rush images and one external launcher, no other changes');
 assert.deepEqual(current.get(externalRow.path),{id:'visual-elementary',...externalRow});
}
if(fourOnly){
 const beforeRows=new Map(Object.entries(old.packs).flatMap(([id,p])=>p.files.map(f=>[f.path,{id,...f}])));
 const afterRows=new Map(Object.entries(next.packs).flatMap(([id,p])=>p.files.map(f=>[f.path,{id,...f}])));
 for(const [path,row] of beforeRows)assert.deepEqual(afterRows.get(path),row,'every previous asset row is immutable '+path);
 const newImages=Object.values(images).map(i=>prefix+i.file).filter(p=>!beforeRows.has(p)).sort();
 assert.equal(newImages.length,4,'exact four new Rush gameplay images');
 assert.deepEqual([...afterRows.keys()].filter(p=>!beforeRows.has(p)).sort(),newImages,'no additions except four true Rush images');
}
assert.equal(old.schemaVersion,next.schemaVersion);assert.equal(old.hostedBaseUrl,next.hostedBaseUrl);
assert.deepEqual(Object.keys(old.packs),Object.keys(next.packs));
for(const [id,after] of Object.entries(next.packs)){
 const before=old.packs[id],oldScoped=before.files.filter(f=>f.path.startsWith(prefix));
 const newScoped=after.files.filter(f=>f.path.startsWith(prefix));
 const afterOutside=after.files.filter(f=>!f.path.startsWith(prefix)),beforeOutside=before.files.filter(f=>!f.path.startsWith(prefix));
 if(externalRow&&id==='visual-elementary'){
  assert.equal(afterOutside.filter(f=>f.path===externalRow.path).length,1,'only the exact external launcher is added');
  assert.deepEqual(afterOutside.find(f=>f.path===externalRow.path),externalRow);
  assert.deepEqual(afterOutside.filter(f=>f.path!==externalRow.path),beforeOutside,'every pre-existing non-Rush row and order remains exact');
 }else assert.deepEqual(afterOutside,beforeOutside,'no Android path outside the one Rush image folder changes, reorders or disappears in '+id);
 assert.equal(after.totalBytes,after.files.reduce((n,f)=>n+f.size,0));
 if(!newScoped.length&&!oldScoped.length)assert.deepEqual(after,before,'unaffected pack, including version '+id);
 else {
  if(JSON.stringify(oldScoped)!==JSON.stringify(newScoped))assert.notEqual(after.version,before.version);
  affected.push(id);
  for(const {path,size,sha256} of newScoped){assert(!out.has(path),'duplicate runtime path '+path);out.set(path,{size,sha256});}
 }
}
assert.equal(out.size,EXPECTED_RUSH_COUNT);
for(const [id,{file,bytes,digest}] of Object.entries(images)){
 assert.equal(file,id.replace('/','--')+'.webp');const path=prefix+file;
 assert.deepEqual(out.get(path),{size:bytes,sha256:digest},'Android file for the authentic gameplay capture '+id);
 const fileData=await readFile('public/'+path);assert.equal(fileData.length,bytes);
 assert.equal(createHash('sha256').update(fileData).digest('hex'),digest);
}
const temp=await mkdtemp(join(tmpdir(),'rush-thumb-scope-'));
try {
 await mkdir(join(temp,'public',prefix),{recursive:true});await writeFile(join(temp,manifest),baselineText);
 await Promise.all(Object.values(images).map(({file})=>copyFile('public/'+prefix+file,join(temp,'public',prefix,file))));
 const regen=()=>execFileSync(process.execPath,[generator,'--update-prefix',prefix],{cwd:temp,stdio:'pipe'});
 regen();assert.equal(await readFile(join(temp,manifest),'utf8'),installed,'exact generated Android output with full untouched assets and genuine images');
 assert.equal(await readFile(join(temp,versions),'utf8'),v,'exact generated Android pack version module');
 regen();assert.equal(await readFile(join(temp,manifest),'utf8'),installed,'deterministic repeat');
}finally{await rm(temp,{recursive:true,force:true});}
console.log('Verified '+out.size+' actual gameplay WebPs in Android '+affected.join(', ')+(externalRow?'; reconciled the one exact existing external quiz-show launcher':'')+'; all other packs, and all unrelated existing manifest paths, exactly preserved.');
