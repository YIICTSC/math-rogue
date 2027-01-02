import assert from 'node:assert/strict';
import {readdir,readFile,stat} from 'node:fs/promises';
import {join} from 'node:path';
const root=process.argv[2]??'public';
assert((await stat(root)).isDirectory());
const bad=[];
async function walk(dir){
 for(const e of await readdir(dir,{withFileTypes:true})){
  const path=join(dir,e.name);
  if(/(?:^|[\\/])(?:earth-world[\\/](?:kanto-v1|street-v1)|earth-vector-legacy|earth-stream-ranges)(?:[\\/]|$)/.test(path))bad.push(path);
  if(e.isDirectory())await walk(path);
 }
}
await walk(root);assert.deepEqual(bad,[],'No regional source material, stills or CI range fixtures in shipped files');
const manifest=await readFile(join(root,'android-asset-pack-manifest.json'),'utf8').catch(()=>null);
if(manifest)assert(!/earth-world\/(?:kanto-v1|street-v1)|earth-vector-legacy|earth-stream-ranges/.test(manifest));
console.log('PASS no bundled Earth regional geography/photos/test fixtures in',root);
