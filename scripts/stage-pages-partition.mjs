import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, writeFile, stat, copyFile, realpath } from 'node:fs/promises';
import { constants, createReadStream } from 'node:fs';
import { resolve, relative, join, dirname, basename } from 'node:path';
import {candidateGroups,trialGroups,keepFromTrial,keepFirstUse,title} from './pages-partition-rules.mjs';

const [input,target,voiceFile='docs/mahjong/irodori-voice-manifest.json',islandFile='scripts/pages-partition-island-protection.json']=process.argv.slice(2);
assert(input&&target,'provide original dist and a new verification-only scratch directory');
const root=await realpath(input), out=resolve(await realpath(dirname(resolve(target))),basename(target));
const disjoint=(a,b)=>a!==b&&!a.startsWith(b+'/')&&!b.startsWith(a+'/');
assert(disjoint(out,root),'staging output must be outside and separate from source');
const manifest=JSON.parse(await readFile(join(root,'web-asset-manifest.json'),'utf8'));
const voiceManifest=JSON.parse(await readFile(voiceFile,'utf8'));
const island=JSON.parse(await readFile(islandFile,'utf8')).entries;
const known=new Map();
const isPath=p=>typeof p==='string'&&p===p.normalize('NFC')&&p.split('/').every(s=>s&&s!=='.'&&s!=='..')&&!/[\\\u0000-\u001f?#]/.test(p);
const isSha=v=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v);
const manifestFiles=new Set();
for(const pack of Object.values(manifest.packs))for(const row of pack.files){
 assert(isPath(row.path)&&isSha(row.revision)&&Number.isSafeInteger(row.size)&&row.size>=0&&row.size!==undefined,row.path);
 assert(!manifestFiles.has(row.path.toLowerCase()),'Repeated or case-aliased manifest path: '+row.path);
 manifestFiles.add(row.path.toLowerCase());known.set(row.path,row);
}
assert.equal(Object.keys(voiceManifest).length,156);
assert.equal(island.length,77);
const voice=new Map(Object.entries(voiceManifest).map(([k,v])=>['sfx/mahjong/'+k+'.ogg',v]));
const protections=new Set([...island.map(x=>x.path),...keepFromTrial,...voice.keys()]);
const files=new Map();
const diskKeys=new Set();
async function collect(folder){
 for(const e of await readdir(folder,{withFileTypes:true})){
  const fp=join(folder,e.name);
  if(e.isDirectory()){await collect(fp);continue}
  assert(e.isFile(),'source must contain only directories and ordinary files: '+fp);
  const p=relative(root,fp);
  assert(isPath(p)&&!diskKeys.has(p.toLowerCase()),'Unexpected or aliased source path: '+p);
  diskKeys.add(p.toLowerCase());files.set(p,await stat(fp).then(x=>x.size));
 }
}
await collect(root);
assert.deepEqual([...known.keys()].filter(k=>!files.has(k)),[],'Manifest contains paths absent from dist');
assert.deepEqual([...known].filter(([p,m])=>files.get(p)!==m.size).map(([p])=>p),[],'Manifest size mismatch');
for(const p of protections)assert(files.has(p),'protected file missing: '+p);
for(const [p,sha] of voice)assert.equal(known.get(p)?.revision,sha,'Mahjong release mismatch: '+p);
const direct=new Set(), unresolvedDirect=new Set();
for(const p of files.keys()){
 if(!/\.(?:css|html)$/i.test(p))continue;
 const text=await readFile(join(root,p),'utf8');
 const rx=/(?:url\(\s*['"]?|\b(?:href|src|poster)=['"])([^\s"'\)<>]+)(?=['"\s\)>])/gi;
 for(const match of text.matchAll(rx)){
  let u=match[1].split(/[?#]/,1)[0];
  if(!u||/^(?:\/\/|[a-z][-+.\w]*:)/i.test(u))continue;
  try {
   u=decodeURIComponent(u);const relativeTo=p.includes('/')?dirname(p)+'/':'';
   const full=new URL(u.startsWith('/')?u:('/math-rogue/'+relativeTo+u),'http://localhost').pathname;
   const path=decodeURIComponent(full).replace(/^(?:\/math-rogue)+\//,'/').replace(/^\//,'');
   if(files.has(path))direct.add(path);
   else if(/^(assets|sprites|models|bgm|bgm-new|sfx|web-audio)\//.test(path))unresolvedDirect.add(path);
  } catch {}
 }
}
const isLocalBgm=p=>/^(?:bgm|bgm-new)\/.*\.mp3$/i.test(p);
const isProtected=p=>!known.has(p)||protections.has(p)||direct.has(p)||title.has(p)||keepFirstUse.test(p)||
 /(?:^|\/)(?:gakuro[-_]?island|gakuroisland|island|classroom|pwa|protagonists?|question[-_]?banks?|startup)(?:$|[\/_.-])/i.test(p)
 ||/\/(?:title(?:[-_][^/]*)?|[^/]*banner[^/]*)\.[a-z0-9]+$/i.test(p)||/^sfx\/mahjong\//i.test(p)
 ||isLocalBgm(p);
const matchingGroup=(p,groups)=>Object.entries(groups).find(([,prefixes])=>prefixes.some(x=>p.startsWith(x)))?.[0];
function sideReason(p){
 if(isProtected(p))return null;
 if(/^web-audio\/(?:bgm|bgm-new)\/.*\.ogg$/i.test(p)){
  const mp3=p.slice(10).replace(/\.ogg$/i,'.mp3');
  // An exact, present compatibility-path sibling must remain primary and is byte-verified below.
  if(isLocalBgm(mp3)&&known.has(mp3)&&files.has(mp3))return 'oggWithPrimaryMp3';
  return null;
 }
 if(/^(?:web-audio\/)?(?:bgm|bgm-new)\//i.test(p))return null;
 return matchingGroup(p,candidateGroups)??matchingGroup(p,trialGroups)??null;
}
const hashes=async f=>{const h=createHash('sha256');for await(const chunk of createReadStream(f))h.update(chunk);return h.digest('hex')};
await mkdir(out);
await mkdir(join(out,'primary'));await mkdir(join(out,'secondary'));
const groups={}, sides={primary:{files:0,bytes:0},secondary:{files:0,bytes:0}};
const table=Object.create(null), mp3s=[], oggs=[]; const work=[...files];
const concurrency=8;let offset=0;
await Promise.all(Array.from({length:concurrency},async()=>{
 while(offset<work.length){
  const [p,bytes]=work[offset++];
  const f=join(root,p), meta=known.get(p);
  const reason=sideReason(p), side=reason?'secondary':'primary';
  const dst=join(out,side,p);
  await mkdir(dirname(dst),{recursive:true});
  // Clone when supported; otherwise copy. No links and no edits to the input.
  const original=await hashes(f); if(meta)assert.equal(original,meta.revision,'manifest SHA drift: '+p);
  await copyFile(f,dst,constants.COPYFILE_FICLONE|constants.COPYFILE_EXCL);
  assert.equal(await hashes(dst),original,'copy SHA drift: '+p);
  table[p]={side,bytes,sha:original,reason};
  sides[side].files++;sides[side].bytes+=bytes;
  if(reason){const g=groups[reason]??={files:0,bytes:0};g.files++;g.bytes+=bytes}
  if(isLocalBgm(p))mp3s.push(p);
  if(reason==='oggWithPrimaryMp3')oggs.push(p);
 }
}));
assert.equal(Object.keys(table).length,files.size);
assert.equal(sides.primary.files+sides.secondary.files,files.size);
assert.equal(sides.primary.bytes+sides.secondary.bytes,[...files.values()].reduce((a,b)=>a+b,0));
assert.equal(mp3s.length,174);
for(const p of [...protections,...mp3s,...direct])assert.equal(table[p]?.side,'primary','protected path moved: '+p);
for(const p of oggs)assert.equal(table[p.slice(10).replace(/\.ogg$/i,'.mp3')]?.side,'primary','missing original audio: '+p);
const ordered=Object.fromEntries(Object.entries(table).sort(([a],[b])=>a<b?-1:a>b?1:0));
const routing=Object.fromEntries(Object.entries(ordered).filter(([,row])=>row.side==='secondary').map(([p,{bytes,sha}])=>[p,{bytes,sha}]));
const routeBytes=Buffer.byteLength(JSON.stringify(routing));
await writeFile(join(out,'routing-preview.json'),JSON.stringify(routing));
await writeFile(join(out,'complete-placement-ledger.json'),JSON.stringify(ordered));
const projected=sides.primary.bytes+routeBytes;
const report={classification:'verification copies only; no deployment or route activated',version:manifest.contentVersion,
 sides,groups, totalSourceFiles:files.size, fullSourceBytes:sides.primary.bytes+sides.secondary.bytes,
 originalMp3Kept:mp3s.length,alternateOggCount:oggs.length, mahjongKept:voice.size,islandProtected:island.length,
 directCssHtmlKept:direct.size, unresolvedDirectReferences:[...unresolvedDirect].sort(), hypotheticalRoutingBytes:routeBytes, projectedPrimaryBytes:projected,
 headroomTo1GB:1e9-projected, targetHeadroom:100e6, atLeastTargetHeadroom:projected<=9e8};
await writeFile(join(out,'split-summary.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
