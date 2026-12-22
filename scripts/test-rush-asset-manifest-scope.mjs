import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdir,mkdtemp,readFile,copyFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {EXPECTED_RUSH_COUNT} from './fixtures/pocket-native-expectations.mjs';

const previousRef=process.argv[2];
assert(previousRef&&/^[a-f0-9]{40}$/.test(previousRef),'supply the verified previous Git revision');
const prefix='sprites/after-school-rush/gameplay-thumbs/';
const manifest='public/android-asset-pack-manifest.json',versions='src/generated/androidAssetPackVersions.ts';
const generator=resolve('scripts/generate-android-asset-manifest.mjs');
const images=JSON.parse(await readFile('src/mini-games/after-school-rush/pocket/gameplayThumbs.json','utf8'));
assert.equal(Object.keys(images).length,EXPECTED_RUSH_COUNT);
const priorText=execFileSync('git',['show',previousRef+':'+manifest],{maxBuffer:8*1024*1024,encoding:'utf8'});
const installed=await readFile(manifest,'utf8'),v=await readFile(versions,'utf8');
const old=JSON.parse(priorText),next=JSON.parse(installed),out=new Map(),affected=[];
assert.equal(old.schemaVersion,next.schemaVersion);assert.equal(old.hostedBaseUrl,next.hostedBaseUrl);
assert.deepEqual(Object.keys(old.packs),Object.keys(next.packs));
for(const [id,after] of Object.entries(next.packs)){
 const before=old.packs[id],oldScoped=before.files.filter(f=>f.path.startsWith(prefix));
 const newScoped=after.files.filter(f=>f.path.startsWith(prefix));
 assert.deepEqual(after.files.filter(f=>!f.path.startsWith(prefix)),before.files.filter(f=>!f.path.startsWith(prefix)),
  'no Android path outside the one Rush image folder changes, reorders or disappears in '+id);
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
 await mkdir(join(temp,'public',prefix),{recursive:true});await writeFile(join(temp,manifest),priorText);
 await Promise.all(Object.values(images).map(({file})=>copyFile('public/'+prefix+file,join(temp,'public',prefix,file))));
 const regen=()=>execFileSync(process.execPath,[generator,'--update-prefix',prefix],{cwd:temp,stdio:'pipe'});
 regen();assert.equal(await readFile(join(temp,manifest),'utf8'),installed,'exact generated Android output with full untouched assets and genuine images');
 assert.equal(await readFile(join(temp,versions),'utf8'),v,'exact generated Android pack version module');
 regen();assert.equal(await readFile(join(temp,manifest),'utf8'),installed,'deterministic repeat');
}finally{await rm(temp,{recursive:true,force:true});}
console.log('Verified '+out.size+' actual gameplay WebPs in Android '+affected.join(', ')+'; all other packs, and all unrelated manifest paths, exactly preserved.');
