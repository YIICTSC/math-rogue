import assert from 'node:assert/strict';
import {createHmac,randomBytes,randomUUID} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {createServer} from 'node:https';
import {connect} from 'node:net';
import {mkdtemp,readFile,readdir,rm} from 'node:fs/promises';
import {build} from 'esbuild';
import {WebSocket} from 'ws';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
const work=await mkdtemp(join(process.cwd(),'.island-visit-exchange-'));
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
 const secret=randomBytes(32);let clock=1_000_000,failSave=false;
 const dir=join(work,'ledger');
 async function start(){
  const store=createIslandGardenDevStore(dir);
  stage=createIslandVisitStagingService(origin,secret,{now:()=>clock,gardenStore:{...store,commitExchange(...args){return !failSave&&store.commitExchange(...args);}}});
  stagePort=await stage.listen();
 }
 await start();
 const hostSub=randomBytes(16).toString('hex'),guestSub=randomBytes(16).toString('hex'),otherSub=randomBytes(16).toString('hex');
 function credential(sub,patch={}){
  const body=Buffer.from(JSON.stringify({v:1,scope:'island-visit-trial',aud:origin,sub,iat:clock,exp:clock+300_000,...patch})).toString('base64url');
  return body+'.'+createHmac('sha256',secret).update('learning-rogue:island:closed-trial:v1\n').update(body).digest('base64url');
 }
 async function client(website=origin){
  const s=new WebSocket(url,{origin:website,ca:cert});sockets.push(s);
  const q=[];s.on('message',data=>q.push(JSON.parse(data.toString())));
  await new Promise((ok,no)=>{s.once('open',ok);s.once('error',no);});
  return {messages:q,send:m=>s.send(JSON.stringify(m)),close:()=>new Promise(ok=>{s.once('close',ok);s.close();}),
   async next(t,test=()=>true){const end=Date.now()+2500;while(Date.now()<end){
    const i=q.findIndex(x=>x.type===t&&test(x));if(i>=0)return q.splice(i,1)[0];await new Promise(r=>setTimeout(r,9));
   }throw Error('Did not get '+t+' · '+JSON.stringify(q.map(x=>x.type)));}};
 }
 async function authenticate(clientToken){
  const c=await client();c.send({type:'authenticate',credential:clientToken});await c.next('authenticated');return c;
 }

 const map={version:1,access:'view-only',width:2,height:1,terrain:['sand','sea']};
 const balance=(p,rev,seed,shell)=>p.next('exchange',x=>x.exchange.rev===rev&&x.exchange.balance?.seed===seed&&x.exchange.balance.shell===shell).then(x=>x.exchange);
 const act=(p,rev,action,args={},op=randomUUID())=>{clock+=1001;p.send({type:'exchange-act',command:{op,rev,action,...args}});return op;};
 const result=(p,value)=>p.next('exchange-result',x=>x.result===value);
 const host=await authenticate(credential(hostSub));host.send({type:'open',map,confirmed:true,sharedGarden:true});
 const h=await host.next('session');
 async function attend(p,code,id,approve=true){
  p.send({type:'request',code});await p.next('session');await p.next('waiting');
  if(approve){host.send({type:'approve',id});await p.next('view');}
 }
 const guest=await authenticate(credential(guestSub)),other=await authenticate(credential(otherSub));
 await attend(guest,h.code,1,false);act(guest,0,'join');await result(guest,'unavailable');
 assert(!guest.messages.some(x=>x.type==='exchange'));
 host.send({type:'approve',id:1});await guest.next('view');await attend(other,h.code,2);
 act(host,0,'join');await result(host,'accepted');await balance(host,1,2,1);
 act(guest,1,'join');await result(guest,'accepted');await balance(guest,2,2,1);
 act(other,2,'join');await result(other,'accepted');await balance(other,3,2,1);
 act(host,3,'offer',{to:1,give:'seed',want:'shell'});await result(host,'accepted');
 const proposed=await balance(guest,4,2,1);const swap=proposed.offers[0];
 assert.deepEqual({peer:swap.peer,give:swap.give,want:swap.want},{peer:0,give:'seed',want:'shell'});
 assert.deepEqual((await balance(other,4,2,1)).offers,[]);
 act(other,4,'answer',{id:swap.id,accept:true});await result(other,'invalid');
 failSave=true;
 const confirm=act(guest,4,'answer',{id:swap.id,accept:true});await result(guest,'storage');
 const file=join(dir,(await readdir(dir))[0]);
 let saved=await readFile(file,'utf8');
 assert.equal(JSON.parse(saved).exchange.rev,4);assert(!saved.includes(guestSub));assert(!saved.includes(otherSub));
 failSave=false;
 act(guest,4,'answer',{id:swap.id,accept:true},confirm);await result(guest,'accepted');
 assert.deepEqual((await balance(host,5,1,2)).offers,[]);
 await balance(guest,5,3,0);
 act(guest,4,'answer',{id:swap.id,accept:true},confirm);await result(guest,'duplicate');
 act(guest,5,'offer',{to:0,give:'seed',want:null});await result(guest,'accepted');
 await balance(host,6,1,2);act(host,6,'answer',{id:6,accept:false});await result(host,'accepted');await balance(guest,7,3,0);
 act(host,7,'offer',{to:1,give:'seed',want:null});await result(host,'accepted');
 await guest.next('exchange',x=>x.exchange.rev===8&&x.exchange.offers.length===1);
 clock+=60_001;
 await guest.next('exchange',x=>x.exchange.rev===8&&x.exchange.offers.length===0);
 act(guest,8,'answer',{id:8,accept:true});await result(guest,'unavailable');
 act(host,8,'offer',{to:1,give:'seed',want:null});await result(host,'accepted');await balance(host,9,1,2);
 host.send({type:'remove',id:1});await guest.next('closed');
 const returning=await authenticate(credential(guestSub));await attend(returning,h.code,3);
 assert.deepEqual((await balance(returning,9,3,0)).offers,[]);
 act(returning,9,'answer',{id:9,accept:true});await result(returning,'unavailable');
 act(host,9,'offer',{to:3,give:'seed',want:null});await result(host,'accepted');await balance(returning,10,3,0);
 await stage.close();stage=null;await start();
 const owner=await authenticate(credential(hostSub));owner.send({type:'restore-garden',confirmed:true,proof:h.recovery});
 const resumed=await owner.next('session');assert.notEqual(resumed.code,h.code);
 assert.deepEqual((await balance(owner,10,1,2)).offers,[]);
 const returned=await authenticate(credential(guestSub));returned.send({type:'request',code:resumed.code});
 await returned.next('session');await returned.next('waiting');owner.send({type:'approve',id:1});
 assert.deepEqual((await balance(returned,10,3,0)).offers,[]);
 const stranger=await authenticate(credential(randomBytes(16).toString('hex')));stranger.send({type:'request',code:resumed.code});
 await stranger.next('session');await stranger.next('waiting');owner.send({type:'approve',id:2});
 await stranger.next('exchange',x=>x.exchange.balance===null);
 console.log('PASS durable plaza exchange over WSS: opt-in and approval, private accounts, atomic swap, failed store/retry, dedupe, decline, expiry, revocation, WSS restart preserves accepted stock only.');
}finally{
 for(const s of sockets)s.terminate();
 for(const s of upgrades)s.destroy();
 await stage?.close();if(proxy)await new Promise(r=>proxy.close(r));await rm(work,{recursive:true,force:true});
}
