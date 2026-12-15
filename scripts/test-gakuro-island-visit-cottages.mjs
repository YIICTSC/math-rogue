import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import { WebSocket } from 'ws';

const bundle=await build({entryPoints:['server/islandVisitPublic.ts'],bundle:true,write:false,format:'cjs',platform:'node',external:['ws']});
const mod={exports:{}};
new Function('require','module','exports',bundle.outputFiles[0].text)(createRequire(import.meta.url),mod,mod.exports);
const {createIslandVisitPublic}=mod.exports;
const origin='https://island-web.example.test';
const endpoint='/island-visit/v1',status=endpoint+'/availability';
const sockets=[],servers=[];
const delay=(ms)=>new Promise(resolve=>setTimeout(resolve,ms));
const map={version:1,access:'view-only',width:2,height:2,terrain:['grass','sand','sea','path']};
async function listen(enabled,origins,trial){
 const app=createIslandVisitPublic(enabled,origins,trial);
 const server=createServer((req,res)=>{if(!app.status(req,res)){res.writeHead(404);res.end();}});
 server.on('upgrade',(req,socket,head)=>{if(!app.upgrade(req,socket,head))socket.destroy();});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const close=async()=>{app.close();await new Promise(resolve=>server.close(resolve));};
 servers.push(close);
 const addr='127.0.0.1:'+server.address().port;
 return {http:'http://'+addr,socket:'ws://'+addr+endpoint,close};
}
const headers={Origin:origin};
async function verifyDisabled(settings,origins){
 const service=await listen(settings,origins);
 assert.equal((await fetch(service.http+status,{headers})).status,404);
 await rejects(service.socket,{origin});
}
function rejects(url,opts){
 return new Promise((resolve,reject)=>{
  const socket=new WebSocket(url,opts);
  sockets.push(socket);
  socket.on('open',()=>{socket.terminate();reject(Error('Upgrade must not succeed'));});
  socket.on('error',e=>{try{assert.match(e.message,/403|socket hang up/);resolve();}catch(error){reject(error);}});
 });
}
async function connect(addr){
 const socket=new WebSocket(addr,{origin});const queue=[],history=[];
 sockets.push(socket);socket.on('error',()=>{});
 socket.on('message',raw=>{const p=JSON.parse(raw.toString());queue.push(p);history.push(p);});
 await new Promise((resolve,reject)=>{socket.once('open',resolve);socket.once('error',reject);});
 return {
  history,
  send:p=>socket.send(JSON.stringify(p)),
  async take(type,predicate=()=>true){
   const deadline=Date.now()+2500;
   while(Date.now()<deadline){
    const i=queue.findIndex(p=>p.type===type&&predicate(p));
    if(i>=0)return queue.splice(i,1)[0];
    await delay(8);
   }
   assert.fail('Expected '+type+'; packet types: '+queue.map(p=>p.type).join(','));
  },
  stop:()=>new Promise(resolve=>{if(socket.readyState===WebSocket.CLOSED)resolve();else{socket.once('close',resolve);socket.close();}}),
 };
}
async function verifyCottages(){
 const service=await listen('1',origin,'1');
 const hello=await fetch(service.http+status,{headers});
 assert.deepEqual(await hello.json(),{version:1,mode:'terrain-read-only',cottages:true});
 const host=await connect(service.socket),a=await connect(service.socket),b=await connect(service.socket);
 host.send({type:'open',confirmed:true,map});const room=await host.take('session');
 host.send({type:'cottages-listen'});await host.take('cottages-state',p=>p.revision===0);
 a.send({type:'request',code:room.code});const ticket=await a.take('session');await a.take('waiting');
 a.send({type:'cottages-listen'});
 a.send({type:'cottage-place',revision:0,tile:0,style:'cedar'});await a.take('cottages-unavailable');
 assert(!a.history.some(p=>p.type==='cottages-state'||p.type==='view'));
 b.send({type:'request',code:room.code});await b.take('session');await b.take('waiting');
 const {guests:[first,second]}=await host.take('roster',p=>p.guests.length===2);
 host.send({type:'approve',seat:first.seat});await a.take('view');await a.take('cottages-state',p=>p.revision===0);
 host.send({type:'approve',seat:second.seat});await b.take('view');
 a.send({type:'cottages-open',revision:0,tiles:[0]});
 assert.deepEqual((await a.take('cottages-state',p=>p.revision===0)).plots,[]);
 host.send({type:'cottages-open',revision:0,tiles:[2]});
 assert.deepEqual((await host.take('cottages-state',p=>p.revision===0)).plots,[]);
 host.send({type:'cottages-open',revision:0,tiles:[0,1]});
 await a.take('cottages-state',p=>p.revision===1);
 assert(!b.history.some(p=>p.type==='cottages-state'));
 b.send({type:'cottages-listen'});await b.take('cottages-state',p=>p.revision===1);
 a.send({type:'cottage-place',revision:1,tile:0,style:'navy'});
 const occupied=await b.take('cottages-state',p=>p.revision===2);
 assert.deepEqual(occupied.plots[0],{tile:0,seat:first.seat,style:'navy'});
 b.send({type:'cottage-place',revision:1,tile:1,style:'mint'});
 assert.equal((await b.take('cottages-state',p=>p.revision===2)).plots[1].seat,null);
 b.send({type:'cottage-remove',revision:2,tile:0});
 assert.equal((await b.take('cottages-state',p=>p.revision===2)).plots[0].seat,first.seat);
 b.send({type:'cottage-place',revision:2,tile:1,style:'mint'});
 await a.take('cottages-state',p=>p.revision===3);
 await a.stop();await host.take('roster',p=>p.guests.some(g=>g.seat===first.seat&&!g.connected));
 const again=await connect(service.socket);
 again.send({type:'resume',code:room.code,token:ticket.token});const rotated=await again.take('session');
 assert.notEqual(rotated.token,ticket.token);
 assert.deepEqual(await again.take('view'),{type:'view',map});
 again.send({type:'cottages-listen'});
 assert.equal((await again.take('cottages-state',p=>p.revision===3)).plots[0].seat,first.seat);
 host.send({type:'revoke',seat:first.seat});await again.take('closed');
 const removed=await b.take('cottages-state',p=>p.revision===4);
 assert.equal(removed.plots[0].seat,null);
 assert.equal(removed.plots[1].seat,second.seat);
 await host.stop();await b.take('paused');
 b.send({type:'cottage-remove',revision:4,tile:1});await b.take('cottages-unavailable');
 await service.close();servers.pop();
}
try{
 await verifyCottages();
 await verifyDisabled(undefined,origin);
 await verifyDisabled('1',undefined);
 await verifyDisabled('1',origin+',http://insecure.example.test');
 const service=await listen('1',origin);
 for(const hs of [{},{Origin:'https://no.example.test'}]){
  const res=await fetch(service.http+status,{headers:hs});
  assert.equal(res.status,404);assert.equal(res.headers.get('access-control-allow-origin'),null);
 }
 const ok=await fetch(service.http+status,{headers});
 assert.equal(ok.status,200);
 assert.equal(ok.headers.get('access-control-allow-origin'),origin);
 assert.equal(ok.headers.get('cache-control'),'no-store');
 assert.deepEqual(await ok.json(),{version:1,mode:'terrain-read-only'});
 assert.equal((await fetch(service.http+status,{headers,method:'POST'})).status,404);
 assert.equal((await fetch(service.http+'/online',{headers})).status,404);
 await rejects(service.socket,{origin:'https://no.example.test'});
 await rejects(service.socket,{});
 await rejects(service.socket+'?secret=forbidden',{origin});
 const host=await connect(service.socket),guest=await connect(service.socket);
 host.send({type:'open',confirmed:false,map});await host.take('denied');
 host.send({type:'open',confirmed:true,map: {...map,name:'test private detail'}});await host.take('denied');
 host.send({type:'open',confirmed:true,map});const owner=await host.take('session');
 assert.equal(owner.role,'host');assert.equal(owner.maxPlayers,4);
 guest.send({type:'request',code:owner.code});const ticket=await guest.take('session');await guest.take('waiting');
 assert.equal(ticket.role,'guest');assert.notEqual(owner.token,ticket.token);
 const {guests:[row]}=await host.take('roster',p=>p.guests.length===1);
 assert.deepEqual(row,{seat:row.seat,approved:false,connected:true});
 guest.send({type:'approve',seat:row.seat});
 await delay(80);assert(!guest.history.some(p=>p.type==='view'||p.type==='roster'));
 host.send({type:'approve',seat:row.seat});assert.deepEqual(await guest.take('view'),{type:'view',map});
 for(const type of ['farm-enable','cook-enable','coop-start','treasure-start','pond-start','gift-enable']){
  host.send({type});await host.take('denied');
 }
 await host.stop();await guest.take('paused');
 const reconnect=await connect(service.socket);
 reconnect.send({type:'resume',code:owner.code,token:owner.token});
 const resumed=await reconnect.take('session');assert.notEqual(resumed.token,owner.token);
 assert.deepEqual(await guest.take('view'),{type:'view',map});
 reconnect.send({type:'revoke',seat:row.seat});await guest.take('closed');
 const rejectedResume=await connect(service.socket);
 rejectedResume.send({type:'resume',code:owner.code,token:ticket.token});await rejectedResume.take('denied');
 assert(!rejectedResume.history.some(p=>p.type==='view'||p.type==='session'));
 reconnect.send({type:'close'});await reconnect.take('closed');
 const ended=await connect(service.socket);
 ended.send({type:'request',code:owner.code});await ended.take('denied');
 assert(!ended.history.some(p=>p.type==='view'||p.type==='session'));
 console.log('PASS production-mode transport: default-off and strict Origin, roles/consent, read-only projection, feature separation, resume and revocation');
}finally{
 for(const socket of sockets)socket.terminate();
 await Promise.all(servers.map(close=>close()));
}

