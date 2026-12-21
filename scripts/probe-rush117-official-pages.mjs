import assert from 'node:assert/strict';
import {readdir,readFile,writeFile,appendFile} from 'node:fs/promises';
import {resolve,join,basename} from 'node:path';
import {createHash} from 'node:crypto';
const root=resolve(process.env.QA_OFFICIAL_DIR??'');
const release=process.env.QA_PUBLIC_PRODUCT_SHA;
assert.equal(release,'466ab396992eb9bdb6fd2312c134d9f77487b06d');
assert(process.env.QA_OFFICIAL_DIR&&process.env.QA_OFFICIAL_MANIFEST);
export const sha=body=>createHash('sha256').update(body).digest('hex');
const boot=await readFile(join(root,'index.html'),'utf8');
const cfg=boot.match(/<script\b[^>]*\bid=["']startup-config["'][^>]*>([\s\S]*?)<\/script>/i);
assert(cfg,'official archive contains startup-config');
const entry=basename(JSON.parse(cfg[1]).entry);
assert(/^index-[\w-]+\.js$/.test(entry),entry);
const lazy=(await readdir(join(root,'assets'))).filter(n=>/^AfterSchoolRush-[\w-]+\.(js|css)$/.test(n)).sort();
assert.equal(lazy.length,2,'official archive has one current JS & CSS for Rush');
const requests=[
 {file:'assets/'+entry},
 ...lazy.map(name=>({file:'assets/'+name})),
 ...["saltwind-barter-ports","specimen-scale-bench","sunbeam-marble-works","chalk-drift-relay","hopper-pilot"].flatMap(dir=>
  ['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(name=>({file:'arcade/'+dir+'/'+name}))),
];
for(const r of requests){const body=await readFile(join(root,r.file));r.sha256=sha(body);r.bytes=body.length;}
const scale=await readFile(join(root,'arcade/specimen-scale-bench/SOURCE.txt'),'utf8');
assert.match(scale,/Balancing Act by Zachariah Falgout/);
assert.match(scale,/author-released Arduboy download usable as an import/);
assert.match(scale,/not counted as a confirmed built-in BigFX catalog entry/);
console.log('Specimen Scale source: Balancing Act author-download/import, not a BigFX catalog entry');
await writeFile(process.env.QA_OFFICIAL_MANIFEST,JSON.stringify({release,entry,lazy,requests},null,2)+'\n');
if(process.env.GITHUB_ENV)await appendFile(process.env.GITHUB_ENV,
 'QA_EXPECTED_INDEX_ENTRY='+entry+'\nQA_EXPECTED_RUSH_BUILD='+lazy.join(',')+'\n');
console.log('Approved official immutable artifact assets',entry,lazy.join(' '),requests.map(x=>[x.file,x.sha256,x.bytes]));
