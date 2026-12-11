import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {createDeferredMediaPolicy,fetchDeferredMedia} from './deferred-media-policy.mjs';

const required='sprites/magic/events/授業.webp', media='sprites/magic/events/夕焼け.webp';
const media404='sprites/high-school/events/missing.webp', mediaRedirect='sprites/high-school/events/redirect.webp';
const scope={appBase:'https://lesson.test/math-rogue/',mediaBase:'https://media.test/2026/',enabled:true};
const allowlist=[media,media404,mediaRedirect,required,'index.html','sw.js','web-asset-manifest.json','bgm/magic-female/math.mp3','fonts/game.woff2'];
const config={...scope,allowlist,requiredPaths:[required]};
const decide=createDeferredMediaPolicy(config),escaped=encodeURIComponent('夕焼け.webp');
assert.deepEqual(decide(media,'optional-media'),{sameOrigin:scope.appBase+'sprites/magic/events/'+escaped,alternate:scope.mediaBase+'sprites/magic/events/'+escaped});
assert.equal(createDeferredMediaPolicy({...config,enabled:false})(media,'optional-media').alternate,null);
assert.equal(createDeferredMediaPolicy({...config,mediaBase:'https://user:secret@media.test/'})(media,'optional-media').alternate,null);
assert.equal(createDeferredMediaPolicy({...config,mediaBase:'https://lesson.test/other/'})(media,'optional-media').alternate,null);
assert.equal(createDeferredMediaPolicy({...config,mediaBase:'http://media.test/'})(media,'optional-media').alternate,null);
const cases=[
 ['index.html','startup'],['index.html','optional-media'],['sw.js','optional-media'],['assets/title.js','startup'],
 ['web-asset-manifest.json','offline-manifest'],['web-asset-manifest.json','optional-media'],
 ['manifest.webmanifest','offline-manifest'],['fonts/game.woff2','school'],['bgm/magic-female/math.mp3','school'],
 [required,'optional-media'],[media,'required-offline'],[media,'critical'],[media,'unknown-purpose'],
 ['sprites/magic/events/unlisted.webp','optional-media'],['sprites/backgrounds/title.webp','optional-media'],
 ];
for(const [pathname,role] of cases)assert.deepEqual(decide(pathname,role),{
 sameOrigin:scope.appBase+pathname.split('/').map(encodeURIComponent).join('/'),alternate:null});
for(const untrusted of ['/sprites/x.webp','//media.test/foo','foo/../secret','foo/%2e%2e/x','https://media.test/','foo/a.webp?student=x','foo/a.webp#keep','foo\\a','foo//a','foo/\u0000x']){
 assert.throws(()=>decide(untrusted,'optional-media'),TypeError);
}
const stops=new AbortController();
stops.abort();
const blackhole=async()=>{throw new DOMException('cancelled','AbortError');};
await assert.rejects(fetchDeferredMedia(decide(media,'optional-media'),{signal:stops.signal,request:blackhole}),{name:'AbortError'});

const open=async handler=>{
 const server=createServer(handler);
 const port=await new Promise((ok,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',()=>ok(server.address().port));});
 return {origin:'http://127.0.0.1:'+port,close:()=>new Promise((ok,no)=>server.close(e=>e?no(e):ok()))};
};
const script=await readFile(new URL('./deferred-media-policy.mjs',import.meta.url));
const headers={},localRequests=[],remoteRequests=[];
let app,asset,browser;
try {
 app=await open((req,res)=>{
  const p=new URL(req.url,'http://127.0.0.1').pathname;
  localRequests.push(p);
  if(p==='/math-rogue/'){
   res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'});
   res.end('<!doctype html><meta charset=utf-8><h1>Offline fixture</h1><script type=module>import * as policy from "./deferred-media-policy.mjs"; window.localQa=policy;</script>');return;
  }
  if(p==='/math-rogue/deferred-media-policy.mjs'){res.writeHead(200,{'Content-Type':'text/javascript'});res.end(script);return;}
  res.writeHead(200,{'Content-Type':'text/plain','Cache-Control':'no-store'});res.end('local:'+decodeURIComponent(p));
 });
 asset=await open((req,res)=>{
  const p=new URL(req.url,'http://127.0.0.1').pathname;
  remoteRequests.push(p);
  headers[p]={cookie:req.headers.cookie??null,referer:req.headers.referer??null,origin:req.headers.origin??null};
  const cors={'Access-Control-Allow-Origin':app.origin,'Cache-Control':'no-store'};
  if(p.endsWith('/missing.webp')){res.writeHead(404,cors);res.end('missing');return;}
  if(p.endsWith('/redirect.webp')){res.writeHead(302,{...cors,Location:app.origin+'/remote-redirect-must-not-be-followed'});res.end();return;}
  res.writeHead(200,{'Content-Type':'text/plain',...cors});res.end('remote:'+decodeURIComponent(p));
 });
 const browserScope={appBase:app.origin+'/math-rogue/',mediaBase:asset.origin+'/version/',enabled:true,allowlist,requiredPaths:[required],loopback:true};
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 const ctx=await browser.newContext(),page=await ctx.newPage(),errors=[];
 page.on('pageerror',err=>errors.push(err.message));
 await page.goto(browserScope.appBase);
 await page.waitForFunction(()=>window.localQa!==undefined);
 const key='gakuro-island-synthetic-routing-save',save={avatar:'QA',coins:321,done:4};
 await page.evaluate(({key,save})=>{
  localStorage.setItem(key,JSON.stringify(save));
  document.cookie='qa_cookie=local_only; Path=/; SameSite=Lax';
 },{key,save});
 const request=(path,purpose='optional-media')=>page.evaluate(async({browserScope,path,purpose})=>{
  const route=window.localQa.createDeferredMediaPolicy(browserScope);
  return (await window.localQa.fetchDeferredMedia(route(path,purpose))).text();
 },{browserScope,path,purpose});
 const remotePath='/version/sprites/magic/events/'+escaped;
 assert.equal(await request(media),'remote:/version/'+media);
 assert.deepEqual(headers[remotePath],{cookie:null,referer:null,origin:app.origin});
 assert.equal(await request(required),'local:/math-rogue/'+required);
 assert.equal(await request(media,'required-offline'),'local:/math-rogue/'+media);
 assert.equal(await request('web-asset-manifest.json','offline-manifest'),'local:/math-rogue/web-asset-manifest.json');
 assert.equal(await request(media404),'local:/math-rogue/'+media404);
 assert.equal(await request(mediaRedirect),'local:/math-rogue/'+mediaRedirect);
 assert(!localRequests.includes('/remote-redirect-must-not-be-followed'));
 const remoteBeforeBlock=remoteRequests.length;
 await ctx.route(asset.origin+'/**',route=>route.abort('blockedbyclient'));
 assert.equal(await request(media),'local:/math-rogue/'+media);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.localQa!==undefined);
 assert.equal(await request(media),'local:/math-rogue/'+media);
 assert.equal(remoteRequests.length,remoteBeforeBlock,'Blocked local test asset origin must receive no requests');
 assert.deepEqual(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key),save);
 assert.equal(new URL(page.url()).origin,app.origin);
 assert.deepEqual(errors,[]);
 console.log('PASS explicit optional paths only, two local loopback origins, no cross-origin cookies/referrer/redirects, local fallback on 404 and origin blocking, unchanged synthetic app-origin save after reload');
}finally{
 await browser?.close();
 await Promise.all([app?.close(),asset?.close()]);
}
