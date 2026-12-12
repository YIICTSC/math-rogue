import assert from 'node:assert/strict';
import {readdir,readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {isSourceAsset} from './source-asset-exclusions.mjs';

const root=path.resolve('dist'),limit=1_000_000_000,exts=new Set(['.css','.html','.js']),excludedExts=new Set(['.wav','.md','.txt']);
const startupHtml=await readFile(path.join(root,'index.html'),'utf8');
const startupMatch=startupHtml.match(/<script type="application\/json" id="startup-config">([\s\S]*?)<\/script>/);
assert(startupMatch,'ordinary production HTML must contain the startup plan');
const startup=JSON.parse(startupMatch[1]);
const sizes=new Map(),groups={},counts={unmodifiedBuild:0,pagesPayload:0,cleanupExcluded:0,hiddenExcluded:0,files:0,pagesFiles:0};
const fileSizes=[];
async function walk(dir, prefix=''){
 for(const entry of await readdir(dir,{withFileTypes:true})){
  const relative=prefix+entry.name,file=path.join(dir,entry.name);
  if(entry.isDirectory()){await walk(file,relative+'/');continue;}
  assert(entry.isFile(),'Unexpected special file in dist: '+relative);
  const ext=path.extname(relative).toLowerCase(),bytes=(await stat(file)).size;
  const rebased=exts.has(ext)?Buffer.byteLength((await readFile(file,'utf8')).replaceAll('/sprites/','/math-rogue/sprites/')):bytes;
  counts.files++;counts.unmodifiedBuild+=bytes;
  if(isSourceAsset(relative)||excludedExts.has(ext)){counts.cleanupExcluded+=rebased;continue;}
  if(relative.split('/').some(segment=>segment.startsWith('.'))){counts.hiddenExcluded+=rebased;continue;}
  counts.pagesFiles++;counts.pagesPayload+=rebased;
  sizes.set(relative,{bytes,rebased});fileSizes.push([relative,rebased]);
  const group=relative.includes('/')?relative.split('/')[0]:'[root]';
  groups[group]=(groups[group]??0)+rebased;
 }
}
await walk(root);
const manifest=JSON.parse(await readFile(path.join(root,'.vite/manifest.json'),'utf8'));
for(const slot of Object.values(manifest)){
 for(const file of [slot.file,...(slot.css??[]),...(slot.assets??[])])assert(sizes.has(file),'Missing deployable Vite graph output: '+file);
 for(const dep of [...(slot.imports??[]),...(slot.dynamicImports??[])])assert(manifest[dep],'Missing production chunk entry: '+dep);
}
const startupChanges=[];
for(const planned of startup.resources){
 const key=planned.url.replace(/^\.\//,'');
 assert(sizes.has(key),'Previous startup resource will be excluded: '+key);
 const {bytes,rebased}=sizes.get(key);
 assert.equal(planned.bytes,bytes,'Exact pristine build startup bytes differ: '+key);
 if(rebased!==bytes)startupChanges.push({file:key,buildBytes:bytes,pagesBytes:rebased,diff:rebased-bytes});
}
console.log(JSON.stringify({
  ...counts,officialSiteLimitDecimalBytes:limit,bytesOverLimit:Math.max(0,counts.pagesPayload-limit),
  pagesPayloadTopGroups:Object.entries(groups).sort((a,b)=>b[1]-a[1]).slice(0,12),
  largestFinalFiles:fileSizes.sort((a,b)=>b[1]-a[1]).slice(0,7),
  startupChanges,
  methodology:'No upload, deploy, archive creation, or asset deletion. Count logical file bytes after in-memory Pages URL rewrite, source-asset rules and Pages default hidden-file rules; bytes are neither archive compression nor transfer size.'
 },null,2));
console.log('PASS all production Vite manifest targets and startup resources remain present in predicted Pages payload; retained files stay untouched.');
