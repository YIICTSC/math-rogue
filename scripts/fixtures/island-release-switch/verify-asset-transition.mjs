import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {chromium} from 'playwright';

const prefix='/math-rogue/';
const hash=x=>createHash('sha256').update(x).digest('hex').slice(0,16);
const make=version=>{
 const chunk='export const version='+JSON.stringify(version)+';';
 const late='assets/late-'+hash(chunk)+'.js';
 const module=[
  "document.querySelector('#current').textContent="+JSON.stringify(version)+";",
  "const key='fixture-island-save';",
  "window.readFixtureSave=()=>JSON.parse(localStorage.getItem(key)||'null');",
  "document.querySelector('#save').onclick=()=>localStorage.setItem(key,JSON.stringify({island:'synthetic',coins:17,correct:2}));",
  "document.querySelector('#load').onclick=async()=>{const status=document.querySelector('#late');try{const next=await import("+JSON.stringify('./'+late.split('/').at(-1))+");status.textContent=next.version;}catch{status.textContent='missing';}};",
 ].join('\n');
 const main='assets/main-'+hash(module)+'.js';
 const html='<!doctype html><meta charset="utf-8"><p id="current"></p><button id="save">Save test island</button><button id="load">Load delayed chunk</button><p id="late"></p><script type="module" src="./'+main+'"></script>';
 return Object.freeze({version,html,files:new Map([[main,module],[late,chunk]]),late});
};
const v1=make('version-one'),v2=make('version-two');
const releases=new Map([[v1.version,v1]]);
let active=v1.version;
const calls=[];
const sound=Buffer.alloc(76);
sound.write('RIFF',0);sound.writeUInt32LE(sound.length-8,4);sound.write('WAVEfmt ',8);
sound.writeUInt32LE(16,16);sound.writeUInt16LE(1,20);sound.writeUInt16LE(1,22);sound.writeUInt32LE(8000,24);
sound.writeUInt32LE(8000,28);sound.writeUInt16LE(1,32);sound.writeUInt16LE(8,34);sound.write('data',36);
sound.writeUInt32LE(sound.length-44,40);for(let i=44;i<sound.length;i++)sound[i]=128+(i%8)-4;
const missing=res=>{res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}).end('Not found');};
const server=createServer((req,res)=>{
 const path=new URL(req.url,'http://127.0.0.1').pathname;
 calls.push({path,method:req.method});
 if(path===prefix||path===prefix+'index.html'){
  const release=releases.get(active);
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}).end(release.html);return;
 }
 if(path===prefix+'sfx/fixture.wav'){
  const common={'Content-Type':'audio/wav','Accept-Ranges':'bytes','Cache-Control':'no-store'},r=req.headers.range;
  if(!r){res.writeHead(200,{...common,'Content-Length':sound.length}).end(req.method==='HEAD'?undefined:sound);return;}
  const m=/^bytes=(\d+)-(\d*)$/.exec(r);
  const start=m?Number(m[1]):NaN,end=m&&m[2]?Math.min(Number(m[2]),sound.length-1):sound.length-1;
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=sound.length||end<start){
   res.writeHead(416,{...common,'Content-Range':'bytes */'+sound.length}).end();return;
  }
  const part=sound.subarray(start,end+1);
  res.writeHead(206,{...common,'Content-Range':'bytes '+start+'-'+end+'/'+sound.length,'Content-Length':part.length})
    .end(req.method==='HEAD'?undefined:part);return;
 }
 if(!path.startsWith(prefix+'assets/')){missing(res);return;}
 const file=path.slice(prefix.length);
 for(const version of releases.values()){
  const data=version.files.get(file);
  if(data!==undefined){res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-store'}).end(data);return;}
 }
 // Data/chunk misses are not eligible for catch-all application HTML responses.
 missing(res);
});
const origin=await new Promise((ok,no)=>{
 server.once('error',no);server.listen(0,'127.0.0.1',()=>ok('http://127.0.0.1:'+server.address().port));
});
const base=origin+prefix;
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 const ctx=await browser.newContext({serviceWorkers:'block'});
 const tabs=[await ctx.newPage(),await ctx.newPage(),await ctx.newPage()];
 const [oldTab,noChunkTab,newTab]=tabs;
 const waitText=(page,selector,value)=>page.waitForFunction(({selector,value})=>document.querySelector(selector)?.textContent===value,{selector,value});
 for(const page of [oldTab,noChunkTab]){await page.goto(base);await waitText(page,'#current',v1.version);}
 await oldTab.getByRole('button',{name:'Save test island'}).click();
 const oldSave=await oldTab.evaluate(()=>window.readFixtureSave());
 assert.deepEqual(oldSave,{island:'synthetic',coins:17,correct:2});
 assert(!calls.some(c=>c.path===prefix+v1.late),'Old delayed hashed module has not been requested before switch');
 // Stage all bytes, then expose the new HTML by replacing only the release pointer.
 releases.set(v2.version,v2);active=v2.version;
 await newTab.goto(base);await waitText(newTab,'#current',v2.version);
 assert.deepEqual(await newTab.evaluate(()=>window.readFixtureSave()),oldSave);
 const oldImport=oldTab.waitForResponse(r=>new URL(r.url()).pathname===prefix+v1.late);
 await oldTab.getByRole('button',{name:'Load delayed chunk'}).click();
 assert.equal((await oldImport).status(),200);await waitText(oldTab,'#late',v1.version);
 await newTab.getByRole('button',{name:'Load delayed chunk'}).click();
 await waitText(newTab,'#late',v2.version);
 assert.equal(new URL(newTab.url()).origin,origin);
 assert.deepEqual(await oldTab.evaluate(()=>window.readFixtureSave()),oldSave);
 releases.delete(v1.version);
 const gone=noChunkTab.waitForResponse(r=>new URL(r.url()).pathname===prefix+v1.late);
 await noChunkTab.getByRole('button',{name:'Load delayed chunk'}).click();
 const goneResponse=await gone;
 assert.equal(goneResponse.status(),404);assert.match(goneResponse.headers()['content-type'],/^text\/plain/);
 await waitText(noChunkTab,'#late','missing');
 const forced=await fetch(base+v1.late,{headers:{Accept:'text/html'}});
 assert.equal(forced.status,404);assert.doesNotMatch(await forced.text(),/<(?:html|script)/i);
 await newTab.reload();await waitText(newTab,'#current',v2.version);
 assert.deepEqual(await newTab.evaluate(()=>window.readFixtureSave()),oldSave);
 console.log('PASS actual Chrome old and new hashed JS coexist through pointer switch; ordinary same-origin test save survives; absent stale chunk produces real non-HTML 404');
 const partial=await newTab.evaluate(async()=>{
  const r=await fetch('./sfx/fixture.wav',{headers:{Range:'bytes=44-51'}});
  return {status:r.status,range:r.headers.get('content-range'),length:r.headers.get('content-length'),body:Array.from(new Uint8Array(await r.arrayBuffer()))};
 });
 assert.deepEqual(partial,{status:206,range:'bytes 44-51/76',length:'8',body:[...sound.subarray(44,52)]});
 const all=await fetch(base+'sfx/fixture.wav',{method:'HEAD'});
 assert.equal(all.status,200);assert.equal(all.headers.get('accept-ranges'),'bytes');assert.equal(all.headers.get('content-length'),'76');
 const invalid=await fetch(base+'sfx/fixture.wav',{headers:{Range:'bytes=76-'}});
 assert.equal(invalid.status,416);assert.equal(invalid.headers.get('content-range'),'bytes */76');
 console.log('PASS synthetic localhost WAV Range returned exact bytes and HTTP 206, HEAD size/range support, and 416 beyond end; no Safari/CDN/audio playback claims');
}finally{
 await browser?.close();
 await new Promise(resolve=>{server.close(resolve);server.closeAllConnections();});
}
