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
