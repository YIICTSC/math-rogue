import assert from 'node:assert/strict';
import {createHmac,randomBytes} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {createServer} from 'node:https';
import {connect} from 'node:net';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {build} from 'esbuild';
import {WebSocket} from 'ws';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
const work=await mkdtemp(join(process.cwd(),'.island-visit-stage-'));
let stage,proxy;const sockets=[],upgrades=new Set();
try{
 await build({entryPoints:['server/islandVisitDevelopment.ts','server/islandGardenDevStore.ts'],outdir:work,outExtension:{'.js':'.mjs'},bundle:true,format:'esm',platform:'node',packages:'external'});
 const {createIslandVisitStagingService}=await import(pathToFileURL(join(work,'islandVisitDevelopment.mjs')).href);
 const {createIslandGardenDevStore}=await import(pathToFileURL(join(work,'islandGardenDevStore.mjs')).href);
 const certPath=join(work,'cert.pem'),keyPath=join(work,'key.pem');
 execFileSync('openssl',['req','-x509','-nodes','-newkey','rsa:2048','-days','1','-keyout',keyPath,'-out',certPath,'-subj','/CN=localhost','-addext','subjectAltName=IP:127.0.0.1'],{stdio:'ignore'});
 const cert=await readFile(certPath),key=await readFile(keyPath);let stagePort=0;
 proxy=createServer({key,cert},(_req,res)=>res.writeHead(404).end());
 proxy.on('upgrade',(req,socket,head)=>{
  if(req.url!=='/island-visit-trial'||!stagePort){socket.destroy();return;}
  upgrades.add(socket);socket.on('close',()=>upgrades.delete(socket));
  const upstream=connect(stagePort,'127.0.0.1',()=>{
   const headers=[];for(let i=0;i<req.rawHeaders.length;i+=2)headers.push(req.rawHeaders[i]+': '+req.rawHeaders[i+1]);
   upstream.write('GET /island-visit-trial HTTP/1.1\r\n'+headers.join('\r\n')+'\r\n\r\n');
   if(head.length)upstream.write(head);
   socket.pipe(upstream);upstream.pipe(socket);
  });
  socket.on('error',()=>upstream.destroy());socket.on('close',()=>upstream.destroy());
  upstream.on('error',()=>socket.destroy());upstream.on('close',()=>socket.destroy());
 });
 await new Promise((ok,no)=>{proxy.once('error',no);proxy.listen(0,'127.0.0.1',ok);});
 const origin='https://127.0.0.1:'+proxy.address().port,url=origin.replace('https:','wss:')+'/island-visit-trial';
 const secret=randomBytes(32);let clock=1_000_000;
 stage=createIslandVisitStagingService(origin,secret,{now:()=>clock,gardenStore:createIslandGardenDevStore(join(work,'garden'))});
 stagePort=await stage.listen();
 const hostSub=randomBytes(16).toString('hex'),guestSub=randomBytes(16).toString('hex'),otherSub=randomBytes(16).toString('hex');
 function credential(sub,patch={}){
  const body=Buffer.from(JSON.stringify({v:1,scope:'island-visit-trial',aud:origin,sub,iat:clock,exp:clock+300_000,...patch})).toString('base64url');
  return body+'.'+createHmac('sha256',secret).update('learning-rogue:island:closed-trial:v1\n').update(body).digest('base64url');
 }
 async function client(website=origin){
  const s=new WebSocket(url,{origin:website,ca:cert});sockets.push(s);
  const q=[];s.on('message',data=>q.push(JSON.parse(data.toString())));
  await new Promise((ok,no)=>{s.once('open',ok);s.once('error',no);});
  return {send:m=>s.send(JSON.stringify(m)),close:()=>new Promise(ok=>{s.once('close',ok);s.close();}),
   async next(t,test=()=>true){const end=Date.now()+2500;while(Date.now()<end){
    const i=q.findIndex(x=>x.type===t&&test(x));if(i>=0)return q.splice(i,1)[0];await new Promise(r=>setTimeout(r,9));
   }throw Error('Did not get '+t+' · '+JSON.stringify(q.map(x=>x.type)));}};
 }
 async function authenticate(clientToken){
  const c=await client();c.send({type:'authenticate',credential:clientToken});await c.next('authenticated');return c;
 }
 await assert.rejects(client('https://example.invalid'));
 const map={version:1,access:'view-only',width:2,height:1,terrain:['sand','sea']};
 const uncredentialed=await client();uncredentialed.send({type:'open',map,confirmed:true});await uncredentialed.next('denied');
 for(const invalid of [{aud:'https://example.invalid'},{exp:clock},{scope:'teacher'},{iat:clock+1}]){
  const c=await client();c.send({type:'authenticate',credential:credential(hostSub,invalid)});await c.next('denied');
 }
 const host=await authenticate(credential(hostSub));host.send({type:'open',map,confirmed:true,sharedGarden:true});
 const h=await host.next('session',x=>x.role==='host');
 const duplicate=await authenticate(credential(hostSub));duplicate.send({type:'request',code:h.code});await duplicate.next('denied');
 const guest=await authenticate(credential(guestSub));guest.send({type:'request',code:h.code});
 const g=await guest.next('session',x=>x.role==='guest');await guest.next('waiting');
 host.send({type:'approve',id:1});await guest.next('view');
 await guest.close();await host.next('roster',x=>x.guests[0]&&!x.guests[0].connected);
 const other=await authenticate(credential(otherSub));other.send({type:'resume',code:h.code,token:g.token});await other.next('denied');
 const guestRejoin=await authenticate(credential(guestSub));guestRejoin.send({type:'resume',code:h.code,token:g.token});await guestRejoin.next('session');await guestRejoin.next('view');
 host.send({type:'close'});await host.next('closed');await guestRejoin.next('closed');
 other.send({type:'restore-garden',confirmed:true,proof:h.recovery});await other.next('denied');
 const hostRestore=await authenticate(credential(hostSub));hostRestore.send({type:'restore-garden',confirmed:true,proof:h.recovery});await hostRestore.next('session',x=>x.role==='host'&&x.code!==h.code);
 console.log('PASS locally terminated WSS with valid trust root: exact HTTPS origin, closed-trial credential, expiry and scope checks; owner-bound restore and participant-bound resume.');
}finally{
 for(const s of sockets)s.terminate();
 for(const s of upgrades)s.destroy();
 await stage?.close();if(proxy)await new Promise(r=>proxy.close(r));await rm(work,{recursive:true,force:true});
}
