import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {EXPECTED_RUSH_COUNT} from './fixtures/pocket-native-expectations.mjs';
const dist=process.argv[2]??'dist';
const assets=JSON.parse(await readFile('src/mini-games/after-school-rush/pocket/gameplayThumbs.json','utf8'));
const prefix='sprites/after-school-rush/gameplay-thumbs/';
const web=JSON.parse(await readFile(join(dist,'web-asset-manifest.json'),'utf8'));
const android=JSON.parse(await readFile(join(dist,'android-asset-pack-manifest.json'),'utf8'));
assert.equal(Object.keys(assets).length,EXPECTED_RUSH_COUNT);
const index=manifest=>{
 const rows=Object.values(manifest.packs).flatMap(p=>p.files).filter(f=>f.path.startsWith(prefix));
 assert.equal(rows.length,EXPECTED_RUSH_COUNT);
 const map=new Map(rows.map(f=>[f.path,f]));assert.equal(map.size,EXPECTED_RUSH_COUNT);return map;
};
const webIndex=index(web),androidIndex=index(android);
for(const record of Object.values(assets)){
 const path=prefix+record.file,actual=await readFile(join(dist,path));
 assert.equal(actual.length,record.bytes,path);
 assert.equal(createHash('sha256').update(actual).digest('hex'),record.digest,path);
 assert.deepEqual(webIndex.get(path),{path,size:record.bytes,revision:record.digest},'actual exact image in generated Web manifest');
 assert.deepEqual(androidIndex.get(path),{path,size:record.bytes,sha256:record.digest},'actual exact image in scoped Android manifest');
}
console.log('PASS all '+EXPECTED_RUSH_COUNT+' genuine play images: Web manifest, Android manifest, and actual production bytes.');
