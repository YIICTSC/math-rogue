import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';

const {outputFiles}=await build({entryPoints:['src/mini-games/gakuro-island/islandVisitCottageStore.ts'],bundle:true,format:'esm',write:false});
const server=createServer((req,res)=>{
 if(req.url==='/store.js'){res.setHeader('Content-Type','text/javascript');res.end(outputFiles[0].text);return;}
 res.setHeader('Content-Type','text/html');res.end('<!doctype html><title>Private cottage storage test</title>');
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try {
 const context=await browser.newContext(),first=await context.newPage(),second=await context.newPage();
 const url='http://127.0.0.1:'+server.address().port;
 await Promise.all([first.goto(url),second.goto(url)]);
 const writes=await Promise.all([first,second].map((page,i)=>page.evaluate(async (x)=>{
  const {commitIslandCottageStore}=await import('/store.js');
  return commitIslandCottageStore(indexedDB,'local-adventure-one',()=>({
   code:'ready',expectedRevision:0,next:{revision:1,markers:[{x,z:4,style:'navy'}]},
  }));
 },i+5)));
 assert.deepEqual(writes.map(r=>r.code).sort(),['saved','stale-draft']);
 const winner=writes.find(r=>r.code==='saved').draft;
 await first.reload();
 assert.deepEqual(await first.evaluate(async()=>{
  const {readIslandCottageStore}=await import('/store.js');
  return readIslandCottageStore(indexedDB,'local-adventure-one');
 }),{code:'loaded',draft:winner});
 assert.deepEqual(await second.evaluate(async()=>{
  const {commitIslandCottageStore,readIslandCottageStore}=await import('/store.js');
  const stale=await commitIslandCottageStore(indexedDB,'local-adventure-one',()=>({code:'stale-room'}));
  const original=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=()=>{throw new DOMException('Synthetic test','QuotaExceededError');};
  let quota;
  try{quota=await commitIslandCottageStore(indexedDB,'local-adventure-one',draft=>({
   code:'ready',expectedRevision:1,next:{revision:2,markers:[...draft.markers,{x:9,z:9,style:'mint'}]},
  }));}finally{IDBObjectStore.prototype.put=original;}
  const blocked=await readIslandCottageStore({open(){const request={};queueMicrotask(()=>request.onblocked());return request;}},'local-adventure-one');
  const other=await readIslandCottageStore(indexedDB,'local-free-two');
  const preserved=await readIslandCottageStore(indexedDB,'local-adventure-one');
  return [stale,quota,blocked,other,preserved];
 }),[{code:'stale-room'},{code:'storage-error'},{code:'storage-error'},{code:'loaded',draft:{revision:0,markers:[]}},{code:'loaded',draft:winner}]);
 console.log('Two same-origin tabs, native IndexedDB CAS/reload, separate local slots, and fail-closed storage errors passed.');
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
