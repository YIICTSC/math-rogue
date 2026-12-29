import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,symlinkSync,writeFileSync,readFileSync,statSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {isSourceAsset} from './source-asset-exclusions.mjs';
const repo=process.cwd(),scope='sprites/frontier-quarter/',tmp=mkdtempSync(join(tmpdir(),'frontier-pack-proof-'));
const webIds=['common','elementary','high-school','magic'],androidIds=['visual-elementary','visual-high-school','visual-magic','audio-common','audio-high-school','audio-magic'];
const sentinel={path:'sprites/high-school/existing-unrelated.webp',size:431,revision:'unchanged-visual'};
const sound={path:'bgm/existing-unrelated.ogg',size:517,revision:'unchanged-audio'};
const aSentinel={path:sentinel.path,size:sentinel.size,sha256:'unchanged-visual'},aSound={path:sound.path,size:sound.size,sha256:'unchanged-audio'};
try{
 mkdirSync(join(tmp,'public/sprites'),{recursive:true});symlinkSync(resolve('public/sprites/frontier-quarter'),join(tmp,'public/sprites/frontier-quarter'),'dir');
 const base=(ids,entries)=>({packs:Object.fromEntries(ids.map(id=>[id,{files:entries[id]??[]}]))});
 writeFileSync(join(tmp,'public/web-asset-manifest.json'),JSON.stringify(base(webIds,{'high-school':[sentinel],common:[sound]})));
 writeFileSync(join(tmp,'public/android-asset-pack-manifest.json'),JSON.stringify(base(androidIds,{'visual-high-school':[aSentinel],'audio-common':[aSound]})));
 for(const script of ['generate-web-asset-manifest.mjs','generate-android-asset-manifest.mjs']){
  const r=spawnSync(process.execPath,[join(repo,'scripts',script),'--update-prefix',scope],{cwd:tmp,encoding:'utf8'});assert.equal(r.status,0,r.stderr?.slice(-1000));if(r.stdout)console.log(r.stdout.trim());
 }
 const web=JSON.parse(readFileSync(join(tmp,'public/web-asset-manifest.json'),'utf8')),android=JSON.parse(readFileSync(join(tmp,'public/android-asset-pack-manifest.json'),'utf8'));
 assert.deepEqual(web.packs['high-school'].files,[sentinel]);assert(web.packs.common.files.some(e=>JSON.stringify(e)===JSON.stringify(sound)));
 assert.deepEqual(android.packs['visual-high-school'].files,[aSentinel]);assert.deepEqual(android.packs['audio-common'].files,[aSound]);
 const flat=x=>new Map(Object.values(x.packs).flatMap(p=>p.files).map(e=>[e.path,e]));
 const w=flat(web),a=flat(android);let olderRawRemoved=0,newRawExcluded=0,derived=0;
 const rawFiles=Array.from({length:49},(_,i)=>scope+'codex/cx-'+String(i+32).padStart(6,'0')+'.png').concat(scope+'codex/wall/cx-000081.png',Array.from({length:12},(_,i)=>scope+'codex/cx-'+String(i+82).padStart(6,'0')+'.png'));
 const verifyDerived=(path,map,hashKey)=>{const e=map.get(path);assert(e,path+' missing');assert(!isSourceAsset(path));const bytes=readFileSync(join(repo,'public',path));assert.equal(e.size,bytes.length);assert.equal(e[hashKey],createHash('sha256').update(bytes).digest('hex'));return bytes.length;};
 for(const [i,raw] of rawFiles.entries()){
  assert(isSourceAsset(raw),raw);assert(!w.has(raw)&&!a.has(raw),raw+' leaked in runtime pack');
  const size=statSync(join(repo,'public',raw)).size;if(i<42)olderRawRemoved+=size;else newRawExcluded+=size;
  const webp=scope+'codex/webp/'+(raw.includes('/wall/')?'wall/':'codex/')+raw.split('/').at(-1).replace('.png','.webp');
  derived+=verifyDerived(webp,w,'revision');verifyDerived(webp,a,'sha256');
  if(!raw.includes('/wall/')){const preview=scope+'codex/webp/catalog/codex/'+raw.split('/').at(-1).replace('.png','.webp');verifyDerived(preview,w,'revision');verifyDerived(preview,a,'sha256');}
 }
 console.log('PASS source PNGs retained in Git, scoped web and Android manifests excluding 62 source PNGs, all corresponding WebP plus catalog preview SHA256 verified, outside-scope records preserved:',{olderRawRemoved,newRawExcluded,derived});
}finally{rmSync(tmp,{recursive:true,force:true});}
