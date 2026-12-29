import sharp from 'sharp';
import {mkdir,readFile,stat,writeFile,rename} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {dirname} from 'node:path';
import {build} from 'esbuild';
import assert from 'node:assert/strict';

// Read only registered props. Never rewrite the source artwork or its manifest.
const {outputFiles}=await build({entryPoints:['src/mini-games/school-trpg/adventure/plot.ts'],bundle:true,write:false,format:'esm'});
const {props}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
const root='public/sprites/frontier-quarter/';
const ids=new Set([...props.map(p=>p.file),'joins','masonry','towns',
 'codex/cx-000001','codex/cx-000002','codex/cx-000003','codex/cx-000004','codex/cx-000005','codex/cx-000006','codex/cx-000007','codex/cx-000008','codex/cx-000009','codex/cx-000023','codex/cx-000024','codex/cx-000025','codex/cx-000026','codex/cx-000027','codex/cx-000028']);
// Every fresh CI shard performs the full decoded-pixel proof first. Later
// invocations in the same immutable checkout may reuse a proof only when both
// source and derived bytes still have their individually checked SHA-256.
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const proofKey=sha(JSON.stringify({cwd:process.cwd(),sharp:sharp.versions,version:1}));
const proofPath=join(tmpdir(),'frontier-webp-'+proofKey+'.json');
const allowReuse=process.env.CI && process.env.FRONTIER_WEBP_PROVEN_REUSE==='1';
const previous=allowReuse?await readFile(proofPath,'utf8').then(JSON.parse).catch(()=>null):null;
const proof={version:1,entries:{}};
let before=0,after=0,verified=0,reused=0;
for(const id of ids){
 const src=root+id+'.png', dst=root+'codex/webp/'+id+'.webp';
 const info=await stat(src);
 before+=info.size;
 const cached=await stat(dst).catch(()=>null);
 let original,encoded;
 const record=previous?.version===1?previous.entries?.[id]:null;
 if(allowReuse&&cached&&record){
  original=await readFile(src);
  if(sha(original)===record.source){
   encoded=await readFile(dst);
   if(sha(encoded)===record.derived){proof.entries[id]=record;after+=encoded.length;reused++;continue;}
  }
 }
 if(!cached||cached.mtimeMs<info.mtimeMs||process.env.CI){
  original??=await readFile(src);
  encoded=await sharp(original).webp({lossless:true,effort:3}).toBuffer();
  const decode=data=>sharp(data).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const a=await decode(original),b=await decode(encoded);
  assert.equal(a.info.width,b.info.width,id);
  assert.equal(a.info.height,b.info.height,id);
  for(let i=0;i<a.data.length;i+=4){
   if(a.data[i+3]!==b.data[i+3]||a.data[i+3]&&a.data.readUInt32LE(i)!==b.data.readUInt32LE(i))
    throw Error('WebP pixel mismatch '+id+' '+i);
  }
  await mkdir(dirname(dst),{recursive:true});
  await writeFile(dst,encoded);
  proof.entries[id]={source:sha(original),derived:sha(encoded)};verified++;
 }
 after+=(await stat(dst)).size;
}
if(process.env.CI){
 const tmp=proofPath+'.'+process.pid+'.tmp';await writeFile(tmp,JSON.stringify(proof));await rename(tmp,proofPath);
}
console.log('Frontier WebP',ids.size,before,after,'verified',verified,'sha-reused',reused);

// The tiny catalog cards do not need the full 4-direction placement atlases.
// Keep the exact full-size lossless derivatives above, and create a separate
// lossless preview of a deterministic resampling (192 px maximum per view).
// Source SHA and preview recipe live in a separate cache; every new recipe is
// proved by decoding the resulting WebP against the resized RGBA source.
const catalogRecipe={version:1,maxSide:384,sharp:sharp.versions};
const catalogProofPath=join(tmpdir(),'frontier-catalog-'+sha(JSON.stringify({cwd:process.cwd(),...catalogRecipe}))+'.json');
const catalogPrevious=await readFile(catalogProofPath,'utf8').then(JSON.parse).catch(()=>null);
const catalogProof={recipe:catalogRecipe,entries:{}};
let previewBefore=0,previewAfter=0,previewVerified=0,previewReused=0;
for(const id of new Set(props.map(p=>p.file))){
 const src=root+id+'.png',full=root+'codex/webp/'+id+'.webp',dst=root+'codex/webp/catalog/'+id+'.webp';
 let original;
 const source=proof.entries[id]?.source??sha(original=await readFile(src)),old=catalogPrevious?.entries?.[id];
 previewBefore+=(await stat(full)).size;
 const cached=await readFile(dst).catch(()=>null);
 if(cached&&old?.source===source&&old.derived===sha(cached)){
  catalogProof.entries[id]=old;previewAfter+=cached.length;previewReused++;continue;
 }
 original??=await readFile(src);
 const meta=await sharp(original).metadata();
 const scale=Math.min(1,catalogRecipe.maxSide/Math.max(meta.width,meta.height));
 const width=Math.max(2,Math.floor(meta.width*scale/2)*2),height=Math.max(2,Math.floor(meta.height*scale/2)*2);
 const rgba=await sharp(original).resize(width,height,{fit:'fill',kernel:'lanczos3'}).ensureAlpha().raw().toBuffer();
 const encoded=await sharp(rgba,{raw:{width,height,channels:4}}).webp({lossless:true,effort:3}).toBuffer();
 const decoded=await sharp(encoded).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 assert.equal(decoded.info.width,width,id);assert.equal(decoded.info.height,height,id);
 for(let i=0;i<rgba.length;i+=4){
  if(rgba[i+3]!==decoded.data[i+3]||rgba[i+3]&&rgba.readUInt32LE(i)!==decoded.data.readUInt32LE(i))
   throw Error('Catalog preview pixel mismatch '+id+' '+i);
 }
 await mkdir(dirname(dst),{recursive:true});await writeFile(dst,encoded);
 catalogProof.entries[id]={source,derived:sha(encoded)};previewAfter+=encoded.length;previewVerified++;
}
const catalogTmp=catalogProofPath+'.'+process.pid+'.tmp';
await writeFile(catalogTmp,JSON.stringify(catalogProof));await rename(catalogTmp,catalogProofPath);
assert.ok(previewAfter<previewBefore*.25,'catalog previews should reduce total atlas bytes by at least 75%');
console.log('Frontier catalog preview',new Set(props.map(p=>p.file)).size,previewBefore,previewAfter,'verified',previewVerified,'sha-reused',previewReused);

// Portrait wall artwork is a projected, small surface, not a four-facing atlas.
// Keep its full ImageGen original; deliver only a deterministic reduced texture.
const wallSource=root+'codex/wall/cx-000081.png',wallTarget=root+'codex/webp/wall/cx-000081.webp';
const wallPng=await readFile(wallSource);
const wallRaw=await sharp(wallPng).resize(288,384,{fit:'fill',kernel:'lanczos3'}).ensureAlpha().raw().toBuffer();
const wallEncoded=await sharp(wallRaw,{raw:{width:288,height:384,channels:4}}).webp({lossless:true,effort:3}).toBuffer();
const wallDecoded=await sharp(wallEncoded).ensureAlpha().raw().toBuffer({resolveWithObject:true});
assert.equal(wallDecoded.info.width,288);assert.equal(wallDecoded.info.height,384);
assert(wallRaw.equals(wallDecoded.data),'wall artwork resized pixel mismatch');
assert(wallEncoded.length<wallPng.length*.45,'wall texture must be substantially smaller than the full source');
await mkdir(dirname(wallTarget),{recursive:true});
const oldWall=await readFile(wallTarget).catch(()=>null);
if(!oldWall||!wallEncoded.equals(oldWall))await writeFile(wallTarget,wallEncoded);
console.log('Frontier flat wall texture',wallPng.length,wallEncoded.length,sha(wallPng),sha(wallEncoded));
