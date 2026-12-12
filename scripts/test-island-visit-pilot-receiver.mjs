import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { randomBytes, createHash, X509Certificate } from 'node:crypto';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { request as upstream } from 'node:http';
import { createServer, request as httpsRequest } from 'node:https';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { promisify } from 'node:util';
import { checkServerIdentity } from 'node:tls';
import { chromium } from 'playwright';
import { WebSocket, WebSocketServer } from 'ws';
import { startIslandVisitPilotReceiver, PILOT } from './island-visit-pilot-receiver.mjs';

const run=promisify(execFile), dir=await mkdtemp(join(tmpdir(),'island-visit-private-pilot-'));
const keyPath=join(dir,'tls.key'), crtPath=join(dir,'tls.crt');
const keyString=()=>randomBytes(32).toString('base64url');
const operatorKey=keyString(),edgeKey=keyString();
let browser,receiver,front,frontWs,origin;
const tcp=new Set();
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const storageKey='normal-save-sentinel';
const fixture='{"island":"private synthetic sentinel","energy":12,"learning":4,"items":["shell"]}';
try {
 await run('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-sha256','-days','1','-keyout',keyPath,'-out',crtPath,
  '-subj','/CN=Island private pilot test','-addext','subjectAltName=IP:127.0.0.1'],{timeout:8000});
 const key=await readFile(keyPath),cert=await readFile(crtPath);
 const pin=createHash('sha256').update(new X509Certificate(cert).publicKey.export({type:'spki',format:'der'})).digest('base64');
 frontWs=new WebSocketServer({noServer:true,maxPayload:4096,perMessageDeflate:false});
 const headers=req=>({
  host:req.headers.host, 'x-island-pilot-edge':edgeKey,
  ...(req.headers.origin?{origin:req.headers.origin}:{}),
  ...(req.headers.cookie?{cookie:req.headers.cookie}:{}),
  ...(req.headers['content-type']?{'content-type':req.headers['content-type']}:{}),
  ...(req.headers['content-length']!==undefined?{'content-length':req.headers['content-length']}:{}),
 });
 front=createServer({key,cert,minVersion:'TLSv1.2'},(req,res)=>{
  if(!receiver){res.writeHead(503);res.end();return;}
  const up=upstream({host:'127.0.0.1',port:receiver.port,path:req.url,method:req.method,headers:headers(req)},resp=>{
   res.writeHead(resp.statusCode,resp.headers);resp.pipe(res);
  });
  up.on('error',()=>res.destroy());req.pipe(up);
 });
 front.on('connection',s=>{tcp.add(s);s.once('close',()=>tcp.delete(s));});
 front.on('upgrade',(req,s,head)=>{
  let handled=false;
  const reject=(status=403)=>{
   if(handled)return;
   handled=true;s.end('HTTP/1.1 '+status+' Unavailable\r\nContent-Length: 0\r\nConnection: close\r\n\r\n');
  };
  if(!receiver)return reject(503);
  const inner=new WebSocket('ws://127.0.0.1:'+receiver.port+req.url,{headers:headers(req),handshakeTimeout:2500,perMessageDeflate:false});
  inner.once('error',()=>reject());inner.once('unexpected-response',(_req,res)=>{res.resume();reject(res.statusCode);inner.terminate();});
  s.on('close',()=>inner.terminate());s.on('error',()=>inner.terminate());
  inner.once('open',()=>{
   if(handled||s.destroyed){inner.terminate();return;}
   handled=true;
   frontWs.handleUpgrade(req,s,head,outer=>{
    const end=()=>{inner.terminate();outer.terminate();};
    outer.on('message',(msg,isBinary)=>inner.send(msg,{binary:isBinary}));
    inner.on('message',(msg,isBinary)=>outer.send(msg,{binary:isBinary}));
    outer.on('error',end);inner.on('error',end);
    outer.on('close',end);inner.on('close',end);
   });
  });
 });
 front.listen(0,'127.0.0.1');await once(front,'listening');
 origin='https://127.0.0.1:'+front.address().port;
 const options={enabled:true,publicOrigin:origin,operatorKey,edgeKey,until:Date.now()+2*60_000};
 await assert.rejects(startIslandVisitPilotReceiver({...options,enabled:false}),/explicit enable/);
 await assert.rejects(startIslandVisitPilotReceiver({...options,publicOrigin:origin+'/nested'}),/exact HTTPS origin/);
 await assert.rejects(startIslandVisitPilotReceiver({...options,until:Date.now()+16*60_000}),/deadline/);
 await assert.rejects(startIslandVisitPilotReceiver({...options,edgeKey:operatorKey}),/separate keys/);
 receiver=await startIslandVisitPilotReceiver(options);
 const get=(path,options={})=>new Promise((resolve,reject)=>{
  const body=options.body??'';
  const req=httpsRequest(origin+path,{method:options.method??'GET',ca:cert,rejectUnauthorized:true,checkServerIdentity:(_name,peer)=>checkServerIdentity('127.0.0.1',peer),agent:false,headers:{
   ...(options.method==='POST'?{Origin:origin,'Content-Type':'application/x-www-form-urlencoded','Content-Length':Buffer.byteLength(body)}:{}),
   ...options.headers,
  }},res=>{
   let data='';res.setEncoding('utf8');res.on('data',x=>data+=x);res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,data}));
  });
  req.on('error',reject);req.end(body);
 });
 const unauth=await get(PILOT+'play');
 assert.equal(unauth.status,404);assert.equal((await get(PILOT+'client.js')).status,404);
 assert.equal((await get(PILOT,{headers:{Host:'unrelated.invalid'}})).status,403);
 assert.equal((await get('/health')).status,404);assert.equal((await get('/island-visit-loopback')).status,404);
 assert.equal((await get(PILOT+'operator/admit',{method:'POST',body:'key='+operatorKey,headers:{Origin:'https://wrong.invalid'}})).status,403);
 const directStatus=await new Promise((resolve,reject)=>{
  const req=upstream({host:'127.0.0.1',port:receiver.port,path:PILOT,headers:{Host:new URL(origin).host}},res=>{res.resume();resolve(res.statusCode);});
  req.on('error',reject);req.end();
 });
 assert.equal(directStatus,403);
 assert.match((await get(PILOT)).data,/開始を待って/);
 console.log('PASS locked by default; exact HTTPS authority and proxy proof, no ordinary routes or anonymous app.');
 browser=await chromium.launch({args:['--ignore-certificate-errors-spki-list='+pin]});
 const host=await browser.newContext({viewport:{width:1024,height:740}});
 const guest=await browser.newContext({viewport:{width:390,height:844}});
 await guest.addInitScript(()=>{const Base=window.WebSocket;window.WebSocket=class extends Base{constructor(...a){super(...a);window.pilotQASocket=this;}};});
 const manager=await host.newPage(),gp=await guest.newPage();let hp=manager;hp.setDefaultTimeout(12000);gp.setDefaultTimeout(12000);
 const errors=[];for(const page of [hp,gp])page.on('pageerror',e=>errors.push(e.name));
 const views=[];gp.on('websocket',ws=>{assert.equal(ws.url(),origin.replace('https:','wss:')+PILOT+'ws');ws.on('framereceived',frame=>{
  const m=JSON.parse(String(frame.payload));if(m.type==='view')views.push(m.map);
 });});
 await hp.goto(origin+PILOT+'operator');
 await hp.evaluate(({k,v})=>localStorage.setItem(k,v),{k:storageKey,v:fixture});
 await hp.getByLabel('試験の管理鍵').fill(operatorKey);
 const [operatorAdmission]=await Promise.all([hp.waitForResponse(r=>r.url()===origin+PILOT+'operator/admit'),hp.getByRole('button',{name:'試験に入る'}).click()]);
 assert.equal(operatorAdmission.status(),303,'Operator browser form must receive admission redirect');
 await hp.getByRole('button',{name:'この試験を開始'}).click();
 await hp.getByText('参加者用の今回限りの入場鍵',{exact:true}).click();
 const visitorKey=await hp.locator('[data-visitor-key]').innerText();
 const hostCookie=(await host.cookies()).find(c=>c.name==='__Host-island-visit-pilot');
 assert(hostCookie?.secure&&hostCookie?.httpOnly&&hostCookie.sameSite==='Strict');
 const [play]=await Promise.all([host.waitForEvent('page'),manager.getByRole('link',{name:'ホスト画面を開く'}).click()]);
 hp=play;hp.setDefaultTimeout(12000);hp.on('pageerror',e=>errors.push(e.name));await hp.waitForLoadState('domcontentloaded');
 await gp.goto(origin+PILOT);
 await gp.evaluate(({k,v})=>localStorage.setItem(k,v),{k:storageKey,v:fixture});
 await gp.getByLabel('試験の入場鍵').fill(visitorKey);
 const [visitorAdmission]=await Promise.all([gp.waitForResponse(r=>r.url()===origin+PILOT+'admit'),gp.getByRole('button',{name:'試験に入る'}).click()]);
 assert.equal(visitorAdmission.status(),303,'Visitor browser form must receive admission redirect');
 const guestCookie=(await guest.cookies()).find(c=>c.name==='__Host-island-visit-pilot');
 assert(guestCookie?.secure&&guestCookie?.httpOnly&&guestCookie.sameSite==='Strict');
 assert.equal((await get(PILOT+'operator/stop',{method:'POST',headers:{Cookie:guestCookie.name+'='+guestCookie.value}})).status,403);
 const probe=new WebSocket(origin.replace('https:','wss:')+PILOT+'ws',{ca:cert,rejectUnauthorized:true,
  origin,headers:{Cookie:hostCookie.name+'='+hostCookie.value},handshakeTimeout:5000});
 await once(probe,'open');
 const reply=once(probe,'message');
 probe.send(JSON.stringify({type:'open',confirmed:true,map:{version:1,access:'view-only',width:7,height:7,terrain:Array(49).fill('grass')}}));
 assert.equal(JSON.parse((await reply)[0].toString()).type,'denied');
 probe.close();
 for(const page of [hp,gp]) await page.getByRole('button',{name:'島の見学を試す'}).click();
 const hpane=hp.locator('[data-island-visit-panel]'),gpane=gp.locator('[data-island-visit-panel]');
 assert.equal(await gpane.getByRole('button',{name:'招待を開く'}).count(),0);
 await hpane.getByLabel('見学できる範囲').selectOption('near');
 await hpane.getByRole('checkbox').check();
 await hpane.getByRole('button',{name:'招待を開く'}).click();
 const invite=await hpane.locator('.island-visit-code').innerText();
 await gpane.getByLabel('招待番号').fill(invite);
 await gpane.getByRole('button',{name:'見学を申し込む'}).click();
 await gpane.locator('[data-island-visit-phase="waiting"]').waitFor();
 assert.equal(views.length,0);
 await hpane.getByRole('button',{name:/見学者 [0-9]+を承認/}).click();
 const terrain=gpane.locator('[data-island-visit-map]');
 await terrain.waitFor();assert.equal(await terrain.locator('svg').getAttribute('viewBox'),'0 0 7 7');
 assert.deepEqual(Object.keys(views.at(-1)).sort(),['access','height','terrain','version','width']);
 await gp.evaluate(()=>window.pilotQASocket.close());
 await gpane.locator('[data-island-visit-phase="paused"]').waitFor();
 await terrain.waitFor({state:'hidden'});
 await gpane.getByRole('button',{name:'この画面で再接続'}).click();
 await terrain.waitFor();assert.equal(await terrain.locator('svg').getAttribute('viewBox'),'0 0 7 7');
 assert.equal(await gp.evaluate(k=>localStorage.getItem(k),storageKey),fixture);
 assert.equal(await hp.evaluate(k=>localStorage.getItem(k),storageKey),fixture);
 assert.equal(await gp.evaluate(()=>navigator.serviceWorker.getRegistrations().then(x=>x.length)),0);
 console.log('PASS real host/guest browsers: approval, seven-square scope, socket disconnect and reconnect.');
 await manager.getByRole('button',{name:'試験のアクセスを停止'}).click();
 await manager.getByText('試験を停止しました。').waitFor();
 await terrain.waitFor({state:'hidden'});
 assert.equal((await get(PILOT)).status,410);
 assert.equal((await get(PILOT+'admit',{method:'POST',body:'key='+visitorKey})).status,410);
 assert.equal(await gp.evaluate(k=>localStorage.getItem(k),storageKey),fixture);
 assert.equal(errors.length,0);
 const noLeaks=[manager.url(),hp.url(),gp.url()].join(' ');
 assert(![operatorKey,edgeKey,visitorKey,invite,hostCookie.value,guestCookie.value].some(v=>noLeaks.includes(v)));
 console.log('PASS browser consent and guest reconnect, server-fixture-only scope, ordinary-save sentinel unchanged, stop removed terrain.');
 await receiver.close();
 receiver=await startIslandVisitPilotReceiver({...options,until:Date.now()+15_000});
 assert.match((await get(PILOT,{headers:{Cookie:guestCookie.name+'='+guestCookie.value}})).data,/開始を待って/);
 const login=await get(PILOT+'operator/admit',{method:'POST',body:'key='+operatorKey});
 const newHostCookie=login.headers['set-cookie']?.[0]?.split(';')[0];
 assert(newHostCookie);
 assert.equal((await get(PILOT+'operator/arm',{method:'POST',headers:{Cookie:newHostCookie}})).status,303);
 assert.equal((await get(PILOT+'admit',{method:'POST',body:'key='+visitorKey})).status,403);
 await receiver.close();
 const ttl=Date.now()+4500;
 receiver=await startIslandVisitPilotReceiver({...options,until:ttl});
 await wait(Math.max(1,ttl-Date.now()+50));
 assert.equal((await get(PILOT+'operator/admit',{method:'POST',body:'key='+operatorKey})).status,410);
 console.log('PASS restart stays locked and rotates guest key; absolute deadline rejects new sessions.');
} finally {
 await browser?.close();await receiver?.close();
 for(const s of tcp)s.destroy();
 if(front?.listening)await new Promise(r=>front.close(()=>r()));
 if(frontWs)await new Promise(r=>frontWs.close(()=>r()));
 await rm(dir,{recursive:true,force:true});
}
