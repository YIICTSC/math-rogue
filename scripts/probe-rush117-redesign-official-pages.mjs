import assert from 'node:assert/strict';
import {readdir,readFile,writeFile,appendFile} from 'node:fs/promises';
import {resolve,join,basename} from 'node:path';
import {createHash} from 'node:crypto';
const root=resolve(process.env.QA_OFFICIAL_DIR??'');
const release=process.env.QA_PUBLIC_PRODUCT_SHA;
assert.equal(release,'377d93032e758829db0061401bb4a60002ed08e7');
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
 ...["hopper-pilot","word-window-archive","sunbeam-marble-works","glaze-stamp-guild"].flatMap(dir=>
  ['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(name=>({file:'arcade/'+dir+'/'+name}))),
];
for(const r of requests){const body=await readFile(join(root,r.file));r.sha256=sha(body);r.bytes=body.length;}
const dir='sprites/after-school-rush/gameplay-thumbs/';
const thumbs=JSON.parse(await readFile('src/mini-games/after-school-rush/pocket/gameplayThumbs.json','utf8'));
assert.equal(Object.keys(thumbs).length,117);assert.equal(new Set(Object.values(thumbs).map(x=>x.digest)).size,117);
assert.deepEqual((await readdir(join(root,dir))).sort(),Object.values(thumbs).map(x=>x.file).sort());
for(const [id,t] of Object.entries(thumbs)){
 assert.equal(t.file,id.replace('/','--')+'.webp');
 const b=await readFile(join(root,dir,t.file));assert.equal(b.length,t.bytes);assert.equal(sha(b),t.digest);assert(b.subarray(0,4).toString()==='RIFF'&&b.subarray(8,12).toString()==='WEBP');
}
console.log('PASS all 117 unique authored gameplay screenshots in exact deployed artifact');
await writeFile(process.env.QA_OFFICIAL_MANIFEST,JSON.stringify({release,entry,lazy,requests,thumbs},null,2)+'\n');
if(process.env.GITHUB_ENV)await appendFile(process.env.GITHUB_ENV,
 'QA_EXPECTED_INDEX_ENTRY='+entry+'\nQA_EXPECTED_RUSH_BUILD='+lazy.join(',')+'\n');
console.log('Approved official immutable artifact assets',entry,lazy.join(' '),requests.map(x=>[x.file,x.sha256,x.bytes]));
