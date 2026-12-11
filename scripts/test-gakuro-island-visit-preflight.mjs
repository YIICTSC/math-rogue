import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {createHash,randomBytes,X509Certificate} from 'node:crypto';
import {mkdtemp,mkdir,readFile,rm} from 'node:fs/promises';
import {get} from 'node:https';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {promisify} from 'node:util';
import {chromium} from 'playwright';
import WebSocket from 'ws';
import {startIslandVisitPreflight} from './island-visit-preflight.mjs';
const run=promisify(execFile),out=process.env.QA_OUTPUT;
const dir=await mkdtemp(join(tmpdir(),'island-visit-preflight-'));
const clients=[];
let rig;
try{
 const keyFile=join(dir,'key.pem'),certFile=join(dir,'cert.pem'),admissionKey=randomBytes(32).toString('base64url');
 await run('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-sha256','-days','1','-keyout',keyFile,'-out',certFile,
  '-subj','/CN=Island isolated acceptance','-addext','subjectAltName=IP:127.0.0.1'],{timeout:10_000,maxBuffer:16*1024});
 const [key,cert]=await Promise.all([readFile(keyFile),readFile(certFile)]);
 const pin=createHash('sha256').update(new X509Certificate(cert).publicKey.export({type:'spki',format:'der'})).digest('base64');
 await assert.rejects(startIslandVisitPreflight({key,cert,admissionKey}),/explicit loopback/i);
 await assert.rejects(startIslandVisitPreflight({enabled:true,key,cert,admissionKey:'weak'}),/admission key/i);
 rig=await startIslandVisitPreflight({enabled:true,key,cert,admissionKey});
 const wss=rig.origin.replace('https://','wss://')+rig.path;
 const req=(url,ca)=>new Promise((resolve,reject)=>{
  const socket=get(url,{ca,rejectUnauthorized:true,agent:false,timeout:4000},res=>{
   const chunks=[];res.on('data',x=>chunks.push(x));res.on('end',()=>resolve({status:res.statusCode,authorized:res.socket.authorized,
    text:Buffer.concat(chunks).toString(),cache:res.headers['cache-control']}));
  });
  socket.on('error',reject);socket.on('timeout',()=>socket.destroy(new Error('Preflight HTTPS request timed out')));
 });
 await assert.rejects(req(rig.url,undefined),/self.signed certificate/i);
 const login=await req(rig.url,cert);assert.equal(login.authorized,true);assert.equal(login.status,200);
 assert.equal(login.cache,'no-store');assert.match(login.text,/name="key"/);
 for(const p of ['/','/health','/island-visit-loopback','/saves','/island-visit-preflight/client.js'])
  assert.equal((await req(rig.origin+p,cert)).status,404);
 const rejected=(url,origin,cookie)=>new Promise((resolve,reject)=>{
  const s=new WebSocket(url,{ca:cert,rejectUnauthorized:true,origin,headers:cookie?{cookie}:undefined,handshakeTimeout:4000});
  let denied=false;
  s.once('unexpected-response',(_req,res)=>{denied=true;res.resume();resolve(res.statusCode);s.terminate();});
  s.once('open',()=>{s.terminate();reject(new Error('Unexpected WebSocket admission'));});
  s.once('error',e=>{if(!denied)reject(e);});
 });
 assert.equal(await rejected(wss,rig.origin,null),403,'a valid origin without a trial admission must fail');
 const canary='QA-DATA-MUST-STAY-LOCAL';
 async function session(size){
  // Each launch owns a wholly separate browser instance, not just another tab.
  const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--ignore-certificate-errors-spki-list='+pin],
   executablePath:process.env.CHROMIUM_PATH||undefined});
  clients.push(browser);
  const ctx=await browser.newContext({viewport:size,hasTouch:size.width<600});
  const page=await ctx.newPage();page.setDefaultTimeout(15000);
  const wire=[],errors=[],badCsp=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/content security policy/i.test(m.text()))badCsp.push(m.text());});
  page.on('websocket',sock=>{
   assert.equal(sock.url(),wss);
   for(const side of ['framesent','framereceived'])sock.on(side,f=>wire.push({side,data:JSON.parse(String(f.payload))}));
  });
  await page.addInitScript(()=>{
   const ws=window.WebSocket;
   window.WebSocket=new Proxy(ws,{construct(target,args,kind){const socket=Reflect.construct(target,args,kind);window.preflightQAConnection=socket;return socket;}});
  });
  await page.goto(rig.url);await page.getByLabel('試験の入場鍵').fill(admissionKey);
  const resources=[];
  page.on('response',res=>resources.push({path:new URL(res.url()).pathname,status:res.status()}));
  const post=page.waitForResponse(res=>new URL(res.url()).pathname==='/island-visit-preflight/admit');
  await page.getByRole('button',{name:'試験に入る'}).click();
  assert.equal((await post).status(),303,'exact-origin form must yield an admission');
  try{await page.getByRole('button',{name:'島の見学を試す'}).waitFor();}
  catch(e){console.error(JSON.stringify({resources,errors,badCsp}));throw e;}
  const cookie=(await ctx.cookies()).find(c=>c.name==='__Host-island-preflight');
  assert(cookie&&cookie.secure&&cookie.httpOnly&&cookie.sameSite==='Strict'&&cookie.path==='/');
  await page.evaluate(value=>localStorage.setItem('gakuro-island-save-v1',value),canary);
  await page.getByRole('button',{name:'島の見学を試す'}).click();
  return {browser,ctx,page,wire,errors,badCsp,cookie:cookie.name+'='+cookie.value,panel:page.locator('[data-island-visit-panel]')};
 }
 const host=await session({width:1100,height:730}),guest=await session({width:390,height:844});
 assert.notEqual(host.browser,guest.browser);assert.notEqual(host.cookie,guest.cookie);
 assert.equal(await rejected(wss,'https://example.invalid',guest.cookie),403);
 assert.equal(await rejected(wss,undefined,guest.cookie),403);
 assert.equal(await rejected(rig.origin.replace('https://','wss://')+'/island-visit-loopback',rig.origin,guest.cookie),403);
 await host.panel.getByLabel('見学できる範囲').selectOption('whole');
 await host.panel.getByRole('checkbox').check();
 await host.panel.getByLabel('見学できる範囲').selectOption('near');
 assert.equal(await host.panel.getByRole('checkbox').isChecked(),false);
 assert.equal(await host.panel.getByRole('button',{name:'招待を開く'}).isDisabled(),true);
 await host.panel.getByRole('checkbox').check();await host.panel.getByRole('button',{name:'招待を開く'}).click();
 const code=await host.panel.locator('.island-visit-code').innerText();
 await guest.panel.getByLabel('招待番号').fill(code);await guest.panel.getByRole('button',{name:'見学を申し込む'}).tap();
 await guest.panel.locator('[data-island-visit-phase="waiting"]').waitFor();
 assert.equal(await guest.panel.locator('[data-island-visit-map]').count(),0);
 assert.equal(guest.wire.filter(x=>x.data.type==='view').length,0);
 await host.panel.getByRole('button',{name:/見学者 [0-9]+を承認/}).click();
 const map=guest.panel.locator('[data-island-visit-map]');await map.waitFor();
 assert.equal(await map.locator('svg').getAttribute('viewBox'),'0 0 7 7');
 assert.equal(await guest.panel.locator('[data-island-visit-cooperative],[data-island-visit-treasure],[data-island-visit-building],[data-island-visit-pond]').count(),0);
 for(const message of [...host.wire,...guest.wire]){
  if(message.data.map)assert.deepEqual(Object.keys(message.data.map).sort(),['access','height','terrain','version','width']);
  assert(!JSON.stringify(message.data).includes(canary));
 }
 await guest.panel.getByRole('button',{name:'地形を散策する'}).tap();
 const pos=guest.panel.locator('[data-island-visit-guest-position]');await pos.waitFor();const from=await pos.getAttribute('data-island-visit-guest-position');
 await guest.page.keyboard.press('ArrowRight');
 await guest.page.waitForFunction(from=>document.querySelector('[data-island-visit-guest-position]')?.getAttribute('data-island-visit-guest-position')!==from,from);
 if(out){await mkdir(out,{recursive:true});await guest.panel.locator('[data-island-visit-guest-walk]').screenshot({path:join(out,'preflight-guest-walk-ja.png')});}
 await guest.page.evaluate(()=>window.preflightQAConnection.close());
 await guest.panel.locator('[data-island-visit-phase="paused"]').waitFor();assert.equal(await map.count(),0);
 await guest.panel.getByRole('button',{name:'この画面で再接続'}).tap();
 await guest.panel.locator('[data-island-visit-phase="viewing"]').waitFor();await map.waitFor();
 await host.panel.getByRole('button',{name:/見学者 [0-9]+の許可を取り消/}).click();
 await guest.panel.locator('[data-island-visit-phase="ended"]').waitFor();assert.equal(await map.count(),0);
 for(const x of [host,guest]){
  assert.deepEqual(x.errors,[]);assert.deepEqual(x.badCsp,[]);
  assert.equal(await x.page.evaluate(()=>localStorage.getItem('gakuro-island-save-v1')),canary);
 }
 console.log('PASS distinct browser processes: separate HTTPS admission, scope preview and opt-in, approval gate, read-only projected walk, reconnect and revoke, no ordinary save or activity traffic.');
 // Restart the same explicitly isolated address; stale admission cookies no longer work.
 const oldPort=Number(new URL(rig.origin).port);await rig.close();rig=await startIslandVisitPreflight({enabled:true,key,cert,admissionKey,port:oldPort});
 assert.equal(await rejected(wss,rig.origin,guest.cookie),403);
 console.log('PASS default off, strict test trust, exact trial routes, no public endpoints, stale admission invalid after restart.');
}finally{
 await Promise.all(clients.map(b=>b.close()));await rig?.close();await rm(dir,{recursive:true,force:true});
}
