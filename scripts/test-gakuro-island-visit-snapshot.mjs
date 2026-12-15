import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';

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

const scope='https://example.test/math-rogue/';
let handler,guestCached=false;
const cachedMain=new Response('main shell'),cachedGuest=new Response('dedicated guest shell');
const cacheLookup=(request)=>{
 const url=typeof request==='string'?request:request.url;
 if(guestCached&&url===scope+'island-visit.html')return cachedGuest;
 if(url===scope||url===scope+'index.html')return cachedMain;
};
runInNewContext(await readFile('public/sw.js','utf8'),{
 URL,Response,Request,Map,Promise,setTimeout,clearTimeout,
 self:{location:new URL(scope),registration:{scope},addEventListener(event,fn){if(event==='fetch')handler=fn;}},
 caches:{match:async request=>cacheLookup(request)},
 fetch:async()=>{throw Error('simulated offline');},
});
function navigation(path){
 let result;
 handler({request:{method:'GET',mode:'navigate',url:scope+path},respondWith(promise){result=promise;},waitUntil(){}});
 return result;
}
assert.equal((await navigation('island-visit.html')).status,503,'uncached visit never falls back to the title shell');
guestCached=true;
assert.equal(await (await navigation('island-visit.html')).text(),'dedicated guest shell');
assert.equal(await (await navigation('unrelated')).text(),'main shell');
console.log('PASS service worker preserves the dedicated visit page on reload/offline');
