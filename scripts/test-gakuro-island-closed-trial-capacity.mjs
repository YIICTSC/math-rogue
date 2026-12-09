import assert from 'node:assert/strict';
import {createHmac,randomBytes,randomUUID} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {createServer} from 'node:https';
import {connect} from 'node:net';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {build} from 'esbuild';
import {WebSocket} from 'ws';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
const work=await mkdtemp(join(process.cwd(),'.island-visit-capacity-'));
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

 function credential(sub,patch={}){
  const body=Buffer.from(JSON.stringify({v:1,scope:'island-visit-trial',aud:origin,sub,iat:clock,exp:clock+300_000,...patch})).toString('base64url');
  return body+'.'+createHmac('sha256',secret).update('learning-rogue:island:closed-trial:v1\n').update(body).digest('base64url');
 }
 async function client(website=origin){
  const s=new WebSocket(url,{origin:website,ca:cert});sockets.push(s);
  const q=[],metrics={bytes:0,mapPackets:0,packets:0};
  s.on('message',data=>{
   const packet=JSON.parse(data.toString());q.push(packet);metrics.bytes+=data.length;metrics.packets++;
   if(packet.type==='view')metrics.mapPackets++;
  });
  await new Promise((ok,no)=>{s.once('open',ok);s.once('error',no);});
  return {metrics,send:m=>s.send(JSON.stringify(m)),close:()=>new Promise(ok=>{s.once('close',ok);s.close();}),
   async next(t,test=()=>true){const end=Date.now()+2500;while(Date.now()<end){
    const i=q.findIndex(x=>x.type===t&&test(x));if(i>=0)return q.splice(i,1)[0];await new Promise(r=>setTimeout(r,9));
   }throw Error('Did not get '+t+' · '+JSON.stringify(q.map(x=>x.type)));}};
 }
 async function authenticate(clientToken){
  const c=await client();c.send({type:'authenticate',credential:clientToken});await c.next('authenticated');return c;
 }

 const map={version:1,access:'view-only',width:64,height:64,terrain:Array.from({length:4096},(_,i)=>['sand','grass','sea','bridge'][i%4])};
 const sub=()=>randomBytes(16).toString('hex');
 const support=typeof process.env.ISLAND_CAPACITY_RUNS==='string'?Number(process.env.ISLAND_CAPACITY_RUNS):3;
 assert(Number.isSafeInteger(support)&&support>=1&&support<=10);
 const telemetry=[];
 for(const size of [8,10,12]){
  for(let run=0;run<support;run++){
   const path=join(work,'garden-'+size+'-'+run);
   async function start(){
    stage=createIslandVisitStagingService(origin,secret,{now:()=>clock,gardenStore:createIslandGardenDevStore(path),maxPlayers:size});
    stagePort=await stage.listen();
   }
   await start();
   const thread=[];const hostSubject=sub(),host=await authenticate(credential(hostSubject));thread.push(host);
   host.send({type:'open',map,confirmed:true,sharedGarden:true});
   const h=await host.next('session');assert.equal(h.maxPlayers,size);
   const viewers=[];
   const began=performance.now();
   for(let id=1;id<size;id++){
    clock+=1001;
    const subject=sub(),guest=await authenticate(credential(subject));thread.push(guest);
    guest.send({type:'request',code:h.code});const session=await guest.next('session');assert.equal(session.maxPlayers,size);await guest.next('waiting');
    host.send({type:'approve',id});await guest.next('view');
    await guest.next('garden',x=>x.board.rev===0);
    viewers.push({id,subject,token:session.token,p:guest});
   }
   assert(viewers.every(g=>g.p.metrics.mapPackets===1),'Existing approvals must not re-send the maximum-size map');
   const overflow=await authenticate(credential(sub()));thread.push(overflow);overflow.send({type:'request',code:h.code});await overflow.next('denied');
   const current=[host,...viewers.map(g=>g.p)];
   let last;
   for(let rev=0;rev<18;rev++){
    clock+=1001;
    const action=['plant','water','harvest'][rev%3];
    for(const p of current)p.send({type:'garden-act',command:{id:randomUUID(),rev,action,plot:0}});
    const results=await Promise.all(current.map(p=>p.next('garden-result')));
    assert.equal(results.filter(x=>x.result==='accepted').length,1);
    assert.equal(results.filter(x=>x.result==='stale').length,size-1);
    const boards=await Promise.all(current.map(p=>p.next('garden',x=>x.board.rev===rev+1).then(x=>x.board)));
    last=boards[0];assert(boards.every(x=>JSON.stringify(x)===JSON.stringify(last)));
   }
   const old=viewers.at(-1);
   await old.p.close();
   await host.next('roster',x=>x.guests.some(g=>g.id===old.id&&!g.connected));
   const substitute=await authenticate(credential(sub()));thread.push(substitute);
   substitute.send({type:'request',code:h.code});await substitute.next('denied');
   const removed=await authenticate(credential(sub()));thread.push(removed);
   removed.send({type:'resume',code:h.code,token:old.token});await removed.next('denied');
   const reconnect=await authenticate(credential(old.subject));thread.push(reconnect);
   reconnect.send({type:'resume',code:h.code,token:old.token});await reconnect.next('session');await reconnect.next('view');
   assert.equal((await reconnect.next('garden',x=>x.board.rev===18)).board.harvest,6);
   await stage.close();stage=null;await start();
   const restarted=await authenticate(credential(hostSubject));thread.push(restarted);
   restarted.send({type:'restore-garden',confirmed:true,proof:h.recovery});
   const h2=await restarted.next('session');assert.notEqual(h2.code,h.code);assert.equal(h2.maxPlayers,size);
   assert.deepEqual((await restarted.next('garden',x=>x.board.rev===18)).board,last);
   const fresh=await authenticate(credential(old.subject));thread.push(fresh);
   fresh.send({type:'request',code:h2.code});await fresh.next('session');await fresh.next('waiting');
   assert.equal(fresh.metrics.mapPackets,0);
   const data=thread.reduce((total,p)=>total+p.metrics.bytes,0);
   telemetry.push({size,run:run+1,actions:size*18,bytes:data,ms:Math.round(performance.now()-began)});
   await stage.close();stage=null;
  }
 }
 console.log(JSON.stringify({scope:'local WSS, real sockets, no actual external network or humans',telemetry}));
 console.log('PASS 8 / 10 / 12 seats, excess refused, max map only when visibility changes, durable 18-way revisions, reconnect and recovery with fresh approval.');
}finally{
 for(const s of sockets)s.terminate();
 for(const s of upgrades)s.destroy();
 await stage?.close();if(proxy)await new Promise(r=>proxy.close(r));await rm(work,{recursive:true,force:true});
}
