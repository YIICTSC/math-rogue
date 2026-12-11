import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {createHash,randomBytes,X509Certificate} from 'node:crypto';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {request as plainRequest} from 'node:http';
import {request as tlsRequest} from 'node:https';
import {tmpdir} from 'node:os';
import {checkServerIdentity} from 'node:tls';
import {join} from 'node:path';
import {promisify} from 'node:util';
import {chromium} from 'playwright';
import WebSocket from 'ws';
import {startIslandVisitPreflightEdge} from './island-visit-preflight-edge.mjs';
const run=promisify(execFile),BASE='/island-visit-preflight/';
const dir=await mkdtemp(join(tmpdir(),'island-visit-edge-'));
const ws=new Set();
let edge,browser;
try{
 const keyPath=join(dir,'key.pem'),certPath=join(dir,'cert.pem');
 await run('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-sha256','-days','1','-keyout',keyPath,'-out',certPath,
  '-subj','/CN=Island isolated edge','-addext','subjectAltName=IP:127.0.0.1'],{timeout:10_000,maxBuffer:16*1024});
 const [key,cert]=await Promise.all([readFile(keyPath),readFile(certPath)]);
 const secret=()=>randomBytes(32).toString('base64url');
 const keys={admissionKey:secret(),operatorKey:secret(),edgeKey:secret()};
 const args={enabled:true,key,cert,...keys};
 await assert.rejects(startIslandVisitPreflightEdge({...args,enabled:false}),/Explicit trial/);
 await assert.rejects(startIslandVisitPreflightEdge({...args,expectedOrigin:'http://127.0.0.1:18000'}),/Explicit trial/);
 await assert.rejects(startIslandVisitPreflightEdge({...args,expectedOrigin:'https://example.invalid:18000'}),/Explicit trial/);
 await assert.rejects(startIslandVisitPreflightEdge({...args,expectedOrigin:'https://127.0.0.1:1'}),/differs from the listening edge/);
 await assert.rejects(startIslandVisitPreflightEdge({...args,edgeKey:'invalid'}),/independent/);
 await assert.rejects(startIslandVisitPreflightEdge({...args,operatorKey:keys.admissionKey}),/independent/);
 edge=await startIslandVisitPreflightEdge(args);
 const authority=new URL(edge.origin).host;
 const requests=[];
 function request(path,{origin=edge.origin,headers={},method='GET',body=''}={}){
  const target=new URL(path,origin);
  const plain=target.protocol==='http:';
  requests.push({method,path:target.pathname,searchPresent:target.search!==''});
  return new Promise((resolve,reject)=>{
   const r=(plain?plainRequest:tlsRequest)(target,{method,ca:cert,rejectUnauthorized:true,checkServerIdentity:(_name,peer)=>checkServerIdentity('127.0.0.1',peer),agent:false,timeout:4000,headers:{
    ...(method==='POST'?{'Content-Type':'application/x-www-form-urlencoded','Content-Length':Buffer.byteLength(body)}:{}),...headers,
   }},res=>{res.resume();res.once('end',()=>resolve({status:res.statusCode,headers:res.headers}));});
   r.once('error',reject);r.once('timeout',()=>r.destroy(new Error('Loopback request timed out')));
   r.end(body);
  });
 }
 const noCookie=(m,status)=>{assert.equal(m.status,status);assert.equal(m.headers['set-cookie'],undefined);};
 const entry=(pathname,opts={})=>request(BASE+pathname,{method:'POST',body:'key='+keys.admissionKey,...opts});
 await assert.rejects(entry('admit',{origin:edge.origin.replace('https:','http:'),headers:{Origin:edge.origin}}),/socket hang up|ECONNRESET/);
 noCookie(await entry('admit',{headers:{Origin:edge.origin,Host:'wrong.invalid','X-Forwarded-Host':authority}}),404);
 noCookie(await entry('admit',{headers:{Origin:'https://unrelated.invalid'}}),403);
 noCookie(await entry('operator/admit',{headers:{Origin:edge.origin}}),403);
 noCookie(await entry('admit',{origin:edge.backendOrigin,headers:{Origin:edge.origin,Host:authority,'X-Island-Pilot-Edge':secret()}}),404);
 noCookie(await request(BASE+'?unsupported=1'),404);
 console.log('PASS smoke: startup default off, wrong token configuration rejected, plaintext and wrong Host/Origin/edge key never receive a cookie.');
 // Use browser-visible paths without query/hash material. The operator login is out of the guest UI.
 const pin=createHash('sha256').update(new X509Certificate(cert).publicKey.export({type:'spki',format:'der'})).digest('base64');
 browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--ignore-certificate-errors-spki-list='+pin],
  executablePath:process.env.CHROMIUM_PATH||undefined});
 async function player(isOperator){
  const ctx=await browser.newContext({viewport:isOperator?{width:1024,height:740}:{width:390,height:844}});
  await ctx.addInitScript(()=>{const Native=window.WebSocket;window.WebSocket=new Proxy(Native,{construct(target,args,next){
   const w=Reflect.construct(target,args,next);window.lastTrialQAConnection=w;return w;
  }});});
  const page=await ctx.newPage();page.setDefaultTimeout(12000);
  const browserUrls=[],frames=[],errors=[];
  page.on('request',req=>browserUrls.push(req.url()));
  page.on('pageerror',e=>errors.push(e.message));
  page.on('websocket',s=>{assert.equal(s.url(),edge.origin.replace('https:','wss:')+BASE+'ws');s.on('framereceived',f=>frames.push(JSON.parse(String(f.payload))));});
  await page.goto(isOperator?edge.operatorUrl:edge.url);
  await page.getByLabel(isOperator?'ホストの管理鍵':'試験の入場鍵').fill(isOperator?keys.operatorKey:keys.admissionKey);
  await page.getByRole('button',{name:'試験に入る'}).click();
  await page.getByRole('button',{name:'島の見学を試す'}).waitFor();
  const cookie=(await ctx.cookies()).find(c=>c.name==='__Host-island-preflight');assert(cookie?.secure&&cookie?.httpOnly&&cookie?.sameSite==='Strict');
  const panel=page.locator('[data-island-visit-panel]');
  assert.equal(await page.getByRole('button',{name:'試験のアクセスを停止'}).count(),isOperator?1:0);
  await page.getByRole('button',{name:'島の見学を試す'}).click();
  if(!isOperator)assert.equal(await panel.getByRole('button',{name:'招待を開く'}).count(),0);
  const cdp=await ctx.newCDPSession(page);
  const hist=await cdp.send('Page.getNavigationHistory');
  return {page,panel,cookie:cookie.name+'='+cookie.value,urls:browserUrls,history:hist.entries.map(e=>e.url),frames,errors};
 }
 const host=await player(true),guest=await player(false),orig=edge.origin;
 let reply=await request(BASE+'operator/stop',{method:'POST',headers:{Origin:orig,Cookie:guest.cookie}});
 noCookie(reply,403);
 noCookie(await request(BASE+'operator/stop',{method:'POST',headers:{Origin:'https://foreign.invalid',Cookie:host.cookie}}),403);
 const wss=orig.replace('https:','wss:')+BASE+'ws';
 const peer=(cookie,origin=orig)=>new Promise((resolve,reject)=>{
  const conn=new WebSocket(wss,{ca:cert,rejectUnauthorized:true,origin,headers:{Cookie:cookie},handshakeTimeout:5000});ws.add(conn);
  conn.once('unexpected-response',(_r,res)=>{res.resume();resolve({denied:res.statusCode});conn.terminate();});
  conn.once('error',e=>{if(conn.readyState<2)reject(e);});
  conn.once('open',()=>resolve({conn}));
 });
 assert.equal((await peer(guest.cookie,'https://foreign.invalid')).denied,403);
 assert.equal((await peer('')).denied,403);
 const wire=async (cookie,packet)=>{const {conn}=await peer(cookie);assert(conn);
  try{return await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(new Error('Expected protocol response did not arrive')),3000);
   conn.once('message',m=>{clearTimeout(timer);resolve(JSON.parse(String(m)));});
   conn.send(JSON.stringify(packet));
  });}finally{conn.terminate();}
 };
 const map={version:1,access:'view-only',width:3,height:3,terrain:Array(9).fill('grass')};
 assert.equal((await wire(guest.cookie,{type:'open',confirmed:true,map})).type,'denied','visitor cannot create an invitation even with a valid WSS cookie');
 console.log('PASS role boundary: admitted visitor cannot manage or open a room through HTTP or WSS.');
 await host.panel.getByLabel('見学できる範囲').selectOption('near');
 await host.panel.getByRole('checkbox').check();await host.panel.getByRole('button',{name:'招待を開く'}).click();
 const invite=await host.panel.locator('.island-visit-code').innerText();
 await guest.panel.getByLabel('招待番号').fill(invite);await guest.panel.getByRole('button',{name:'見学を申し込む'}).click();
 await guest.panel.locator('[data-island-visit-phase="waiting"]').waitFor();
 assert.equal(guest.frames.some(x=>x.type==='view'),false);
 await host.panel.getByRole('button',{name:/見学者 [0-9]+を承認/}).click();
 const terrain=guest.panel.locator('[data-island-visit-map]');await terrain.waitFor();assert.equal(await terrain.locator('svg').getAttribute('viewBox'),'0 0 7 7');
 const lastHost=host.frames.find(x=>x.type==='session'&&x.role==='host');assert(lastHost);
 await host.page.evaluate(()=>window.lastTrialQAConnection.close());
 await host.panel.locator('[data-island-visit-phase="paused"]').waitFor();
 await guest.panel.locator('[data-island-visit-phase="paused"]').waitFor();assert.equal(await terrain.count(),0);
 assert.equal((await wire(guest.cookie,{type:'resume',code:lastHost.code,token:lastHost.token})).type,'denied');
 await host.panel.getByRole('button',{name:'この画面で再接続'}).click();await terrain.waitFor();
 console.log('PASS live visit: authenticated WSS through the mock edge, scoped consent, pause and correctly-typed reconnect.');
 const stopped=await request(BASE+'operator/stop',{method:'POST',headers:{Origin:orig,Cookie:host.cookie}});
 assert.equal(stopped.status,200);assert.match(stopped.headers['set-cookie']?.[0]??'',/Max-Age=0/);
 await guest.panel.locator('[data-island-visit-phase="paused"]').waitFor();assert.equal(await terrain.count(),0);
 noCookie(await entry('admit',{headers:{Origin:orig}}),410);
 assert.equal((await peer(guest.cookie)).denied,403);
 const exported=JSON.stringify([requests,host.urls,guest.urls,host.history,guest.history]);
 for(const value of [...Object.values(keys),invite,host.cookie,guest.cookie,lastHost.token])assert(!exported.includes(value),'admission, session or invite material must not occur in URL history/route-only trace');
 assert.deepEqual(host.errors,[]);assert.deepEqual(guest.errors,[]);
 const port=Number(new URL(orig).port);
 await edge.close();edge=await startIslandVisitPreflightEdge({...args,port,expectedOrigin:orig});
 assert.equal((await peer(guest.cookie)).denied,403);
 const fresh=await entry('admit',{headers:{Origin:orig}});
 assert.equal(fresh.status,303);
 const replacement=fresh.headers['set-cookie'][0].split(';')[0];
 assert.equal((await wire(replacement,{type:'request',code:invite})).type,'denied','old room cannot exist after a clean restart');
 console.log('PASS secure mock edge: fixed HTTPS/authority, role-bound guest vs host, protected WebSocket upgrade, stop, opaque URL history and old room invalidation.');
}finally{
 for(const w of ws)w.terminate();
 await browser?.close();await edge?.close();await rm(dir,{recursive:true,force:true});
}
