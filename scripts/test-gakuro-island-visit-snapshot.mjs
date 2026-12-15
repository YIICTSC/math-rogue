import assert from 'node:assert/strict';
import {build} from 'esbuild';

const out=await build({entryPoints:['src/mini-games/gakuro-island/islandVisitSnapshot.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const {encodeIslandVisitSnapshot:encode,decodeIslandVisitSnapshot:decode,createIslandVisitSnapshotLink:link}=
 await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const fields=['grass','sand','sea','river','bridge','plaza','path'];
const grid=(width,height)=>({version:1,access:'view-only',width,height,terrain:Array.from({length:width*height},(_,i)=>fields[(i*13+3)%7])});
for(let width=1;width<=13;width++)for(let height=1;height<=13;height++){
 const map=grid(width,height),hash=encode(map);
 assert(hash&&hash.length<=96);
 assert.deepEqual(decode(hash),map);
 assert.equal(encode(decode(hash)),hash);
}
assert.equal(encode(grid(14,2)),null);
assert.equal(decode(''),null);
assert.equal(decode('#v2.AQEBBg'),null);
assert.equal(decode('#v1.'+'A'.repeat(97)),null);
assert.equal(decode('#v1.AQEBBw'),null,'terrain code 7 is undefined');
assert.equal(decode('#v1.AQEBCA'),null,'non-canonical unused bit');
assert.equal(decode('#v1.AQ4BAA'),null,'width 14 is out of bounds');
assert.equal(decode('#v1.AQEBBgAA'),null,'trailing bytes');
assert.equal(decode('#v1.AQEBBg=='),null,'padding is not canonical');
assert.equal(decode('#v1.%41QEBBg'),null,'percent-encoded data not accepted');
assert.equal(encode({...grid(1,1),terrain:['nickname']}),null);
assert.equal(link(grid(1,1),'http://localhost/'),null);
for(const start of ['https://example.test/math-rogue/?debug=1#old','https://example.test/math-rogue/index.html']){
 const u=new URL(link(grid(7,7),start));
 assert.equal(u.pathname,'/math-rogue/island-visit.html');
 assert.equal(u.search,'');
 assert.deepEqual(decode(u.hash),grid(7,7));
 assert(!u.href.includes('grass')&&!u.href.includes('nickname'));
}
console.log('PASS all 169 sizes: canonical terrain-only fragments, bounds and URL separation');
