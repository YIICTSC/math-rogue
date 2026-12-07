import assert from 'node:assert/strict';
import http from 'node:http';
import { createHash } from 'node:crypto';
import { readFile, mkdir } from 'node:fs/promises';
import { resolve, extname, join } from 'node:path';
import { chromium } from 'playwright';

// Development-only real build test; both origins are loopback and no external requests are allowed.
const stage=resolve(process.argv[2]), scope='/math-rogue/';
const shots=resolve(process.env.AUDIT_SCREENSHOTS_DIR || 'pages-release-156-browser');
await mkdir(shots,{recursive:true});
const route=JSON.parse(await readFile(join(stage,'routing-preview.json'),'utf8'));
const summary=JSON.parse(await readFile(join(stage,'split-summary.json'),'utf8'));
assert.equal(summary.mahjongKept,156);
const MP3='bgm/school_psyche.mp3', mahjong='sfx/mahjong/magic-akari/chi.ogg';
const sideSamples=['web-audio/bgm/school_psyche.ogg','sprites/point-exchange/cast/kotoba-sora.webp','models/academy-sports/equipment.glb'];
assert(sideSamples.every(p=>Object.hasOwn(route,p)),'expected representative paths in the candidate partition');
const all=new Set();
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.ogg':'audio/ogg','.mp3':'audio/mpeg','.glb':'model/gltf-binary','.woff2':'font/woff2','.wasm':'application/wasm'};
const pathFor=req=>{
 try{
  const u=decodeURIComponent(new URL(req.url,'http://loopback').pathname);
  if(!u.startsWith(scope))return null;
  const p=u.slice(scope.length)||'index.html';
  return p.split('/').every(s=>s&&s!=='.'&&s!=='..')&&!/[\\\0]/.test(p)?p:null;
 }catch{return null}
};
const send=(res,status,body,type='text/plain',headers={})=>{res.writeHead(status,{'Content-Type':type,'Content-Length':Buffer.byteLength(body),...headers});res.end(body)};
const serve=(part,handler)=>new Promise((result,reject)=>{
 const server=http.createServer(async (req,res)=>{
  const p=pathFor(req);
  try{
   if(!p)return send(res,404,'outside test scope');
   const custom=await handler(p,req,res);if(custom)return;
   const buf=await readFile(join(stage,part,p));return send(res,200,buf,mime[extname(p)]||'application/octet-stream');
  }catch(e){if(!res.headersSent)send(res,e.code==='ENOENT'?404:500,String(e.code??'file unavailable'));else res.end()}
 });
 server.on('error',reject);server.listen(0,'127.0.0.1',()=>result('http://127.0.0.1:'+server.address().port));all.add(server);
});
let remoteBlocked=true, secondaryHits=0;
const side=await serve('secondary',async(p,req,res)=>{
 secondaryHits++;
 if(remoteBlocked){send(res,503,'simulated asset host block','text/plain',{'Access-Control-Allow-Origin':'*'});return true}
 if(!Object.hasOwn(route,p)){send(res,404,'not part of split');return true}
 // In this fixture every remote response is a complete public asset and no cookies are used.
 const buf=await readFile(join(stage,'secondary',p));
 send(res,200,buf,mime[extname(p)]||'application/octet-stream',{'Access-Control-Allow-Origin':'*'});return true;
});
const prelude=String.raw`
(() => {
 const remote=__REMOTE__, scope='/math-rogue/', pathMap=__ROUTES__;
 const cacheName='pages-split-preview-v1', pending=new Map();
 const hex=bytes=>Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
 self.addEventListener('fetch',event=>{
   const q=event.request,u=new URL(q.url);
   if(q.method!=='GET'||u.origin!==self.location.origin||!u.pathname.startsWith(scope))return;
   let p;try{p=decodeURIComponent(u.pathname.slice(scope.length))}catch{return}
   if(!Object.hasOwn(pathMap,p))return;
   const meta=pathMap[p];
   event.stopImmediatePropagation();
   event.respondWith((async()=>{
    const cache=await caches.open(cacheName), cacheKey=u.origin+u.pathname+'?sha='+meta.sha;
    let response=await cache.match(cacheKey);
    if(!response){
     if(!pending.has(cacheKey)){
      pending.set(cacheKey,(async()=>{
       const r=await fetch(new URL(u.pathname,remote),{credentials:'omit',mode:'cors',redirect:'error'});
       if(r.status!==200)throw Error('Asset host temporarily unavailable');
       const b=await r.arrayBuffer();
       if(b.byteLength!==meta.bytes||hex(await crypto.subtle.digest('SHA-256',b))!==meta.sha)throw Error('Wrong asset revision');
       await cache.put(cacheKey,new Response(b,{headers:{'Content-Type':r.headers.get('Content-Type')||'application/octet-stream','Content-Length':b.byteLength,'Accept-Ranges':'bytes'}}));
      })().finally(()=>pending.delete(cacheKey)));
     }
     await pending.get(cacheKey);response=await cache.match(cacheKey);
    }
    const range=q.headers.get('range');
    if(!range)return response;
    const b=await response.arrayBuffer();const r=/^bytes=(\d*)-(\d*)$/.exec(range);
    const fail=()=>new Response(null,{status:416,headers:{'Content-Range':'bytes */'+b.byteLength}});
    if(!r||!r[1]&&!r[2])return fail();
    const first=r[1]?Number(r[1]):Math.max(0,b.byteLength-Number(r[2]));
    const last=r[1]&&r[2]?Math.min(b.byteLength-1,Number(r[2])):b.byteLength-1;
    if(!Number.isSafeInteger(first)||first>last||first>=b.byteLength)return fail();
    const partial=b.slice(first,last+1), headers=new Headers(response.headers);
    headers.set('Content-Range','bytes '+first+'-'+last+'/'+b.byteLength);
    headers.set('Content-Length',String(partial.byteLength));
    return new Response(partial,{status:206,headers});
   })().catch(()=>new Response('Asset temporarily unavailable',{status:503})));
 });
})();
`.replace('__REMOTE__',JSON.stringify(side)).replace('__ROUTES__',JSON.stringify(route));
const main=await serve('primary',async(p,req,res)=>{
 if(p==='sw.js'){
  const real=await readFile(join(stage,'primary','sw.js'),'utf8');
  send(res,200,prelude+'\n'+real,'text/javascript');return true;
 }
 return false;
});
const sha=b=>createHash('sha256').update(b).digest('hex');
const b=await chromium.launch({args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
let diagnosticPage;
try{
 const c=await b.newContext({locale:'ja-JP',viewport:{width:1360,height:900}});
 await c.route('**/*',r=>[main,side].includes(new URL(r.request().url()).origin)?r.continue():r.abort().catch(()=>{}));
 await c.addInitScript(()=>{if(!localStorage.getItem('pixel_spire_clear_count_v1'))localStorage.setItem('pixel_spire_clear_count_v1','4')});
 const p=diagnosticPage=await c.newPage();p.setDefaultTimeout(25000);
 const button=name=>p.getByRole('button',{name,exact:true}).first();
 await p.goto(main+scope,{waitUntil:'domcontentloaded'});
 await button('ミニゲーム').waitFor({timeout:65000});
 for(const name of ['小学1年生','あとで決める','このまま続ける'])if(await button(name).isVisible())await button(name).click();
 await p.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:35000});
 console.log('PASS primary-only actual game shell and real service worker');
 const bytes=path=>p.evaluate(async u=>{
  const r=await fetch(u),v=await r.arrayBuffer(),sum=await crypto.subtle.digest('SHA-256',v);
  const hex=Array.from(new Uint8Array(sum),n=>n.toString(16).padStart(2,'0')).join('');
  return {status:r.status,len:v.byteLength,sha:hex};
 },scope+path);
 for(const protectedPath of [MP3,mahjong]){
  const expected=await readFile(join(stage,'primary',protectedPath));
  assert.deepEqual(await bytes(protectedPath),{status:200,len:expected.byteLength,sha:sha(expected)});
 }
 assert.equal((await bytes(sideSamples[0])).status,503,'blocked secondary must not masquerade as a playable track');
 const played=await p.evaluate(async x=>{const el=new Audio(x);await el.play();el.pause();return el.currentSrc},scope+MP3);
 assert(played.endsWith(MP3));
 // Grade selection schedules the first-time ranking modal in a subsequent effect.
 // Dismiss it through its normal anonymous opt-out, never by bypassing the overlay.
 const profile=p.locator('[data-gamepad-initial-scope="online-profile-register"]');
 const optOut=profile.getByRole('button',{name:'ランキングに参加しない',exact:true});
 const closeProfile=async()=>{
  if(await profile.isVisible()){
   await optOut.click();
   await profile.waitFor({state:'hidden'});
   console.log('PASS dismissed optional ranking enrollment without creating an account');
  }
 };
 await closeProfile();
 // A trial click waits for pointer readiness without changing app state.
 try{await button('ミニゲーム').click({trial:true,timeout:3000})}
 catch(error){if(!await profile.isVisible())throw error;await closeProfile()}
 await button('ミニゲーム').click();const tile=p.locator('[data-mini-game-id=MAHJONG]');await tile.click();
 const nav=p.locator('.illustrated-mini-entry nav button').first();
 const setup=p.locator('#mj-protagonist');
 const which=await Promise.race([nav.waitFor().then(()=>'nav'),setup.waitFor().then(()=>'setup')]);
 if(which==='nav')await nav.click();
 await setup.waitFor();assert.equal(await setup.locator('option').count(),26);
 await p.screenshot({path:join(shots,'01-mahjong-primary-only.png'),timeout:8000});
 console.log('PASS actual Mahjong lobby shows 26 heroes without second origin; existing school BGM plays from primary');
 remoteBlocked=false;
 for(const p of sideSamples)assert.deepEqual(await bytes(p),{status:200,len:route[p].bytes,sha:route[p].sha});
 const before=secondaryHits;remoteBlocked=true;
 await c.setOffline(true);
 for(const p of sideSamples)assert.deepEqual(await bytes(p),{status:200,len:route[p].bytes,sha:route[p].sha});
 assert.equal(secondaryHits,before);
 await p.reload({waitUntil:'domcontentloaded'});await button('ミニゲーム').waitFor({timeout:45000});
 await p.screenshot({path:join(shots,'02-title-offline.png'),timeout:8000});
 console.log('PASS actual game reopens offline and cached split audio/image/3D bytes remain exact');
}catch(error){
 if(diagnosticPage){
  console.error('visible audit buttons:',await diagnosticPage.getByRole('button').allTextContents().then(values=>values.slice(0,40)).catch(()=>[]));
  await diagnosticPage.screenshot({path:join(shots,'failed-step.png'),timeout:5000}).catch(()=>{});
 }
 throw error;
}finally{
 await b.close();for(const s of all){s.closeAllConnections();s.close()}
}
