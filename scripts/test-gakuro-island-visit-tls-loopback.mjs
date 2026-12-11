/**
 * Offline transport fixture only. No shipped browser route or server startup imports this.
 * The HTTPS edge authenticates this one loopback origin, then tunnels to the existing
 * loopback service under its separately allowlisted synthetic HTTP origin.
 */
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {request as innerRequest} from 'node:http';
import {createServer,get as httpsGet} from 'node:https';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {promisify} from 'node:util';
import {build} from 'esbuild';
import WebSocket from 'ws';

const require=createRequire(import.meta.url),run=promisify(execFile);
const bind='127.0.0.1',path='/island-visit-loopback';
const directory=await mkdtemp(join(tmpdir(),'island-visit-tls-test-'));
const wsClients=new Set(),pipes=new Set();
let edge,raw;
try{
 const keyPath=join(directory,'key.pem'),certPath=join(directory,'cert.pem');
 await run('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-sha256','-days','1',
  '-keyout',keyPath,'-out',certPath,'-subj','/CN=Island loopback fixture',
  '-addext','subjectAltName=IP:'+bind],{timeout:10_000,maxBuffer:16*1024});
 const [key,cert]=await Promise.all([readFile(keyPath),readFile(certPath)]);
 const {outputFiles:[bundle]}=await build({stdin:{contents:
  "export * from './server/islandVisitLoopback'; export * from './src/mini-games/gakuro-island/islandVisitPreview';",
  resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',platform:'node',external:['ws']});
 const box={exports:{}};
 new Function('require','module','exports',bundle.text)(require,box,box.exports);
 const {startIslandVisitLoopback,createIslandVisitPreview}=box.exports;
 let address,origin,plainOrigin;
 edge=createServer({key,cert,minVersion:'TLSv1.2'},(req,res)=>{
  const isFixture=req.method==='GET'&&req.url==='/'&&req.headers.host===address&&req.socket.remoteAddress===bind;
  res.writeHead(isFixture?200:404,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','Connection':'close'});
  res.end(isFixture?'Island secure loopback fixture':'Not found');
 });
 edge.on('connection',pipe=>{pipes.add(pipe);pipe.on('close',()=>pipes.delete(pipe));});
 const deny=socket=>socket.end('HTTP/1.1 403 Forbidden\r\nContent-Length: 0\r\nConnection: close\r\n\r\n');
 edge.on('upgrade',(req,socket,head)=>{
  if(!raw||req.method!=='GET'||req.url!==path||req.headers.host!==address||
   req.socket.remoteAddress!==bind||req.headers.origin!==origin||
   req.headers.upgrade?.toLowerCase()!=='websocket'||req.headers['sec-websocket-version']!=='13'||
   typeof req.headers['sec-websocket-key']!=='string')return deny(socket);
  // After a positive exact-origin check, give the raw service only the corresponding
  // explicit loopback fixture origin. Never forward cookies, saves, arbitrary headers or a user-selected target.
  const upstream=innerRequest({hostname:bind,port:raw.port,path,method:'GET',agent:false,headers:{
   Host:bind+':'+raw.port,Origin:plainOrigin,Upgrade:'websocket',Connection:'Upgrade',
   'Sec-WebSocket-Version':'13','Sec-WebSocket-Key':req.headers['sec-websocket-key'],
  }});
  upstream.setTimeout(5_000,()=>upstream.destroy(new Error('loopback upstream handshake timed out')));
  upstream.on('error',()=>socket.destroy());
  upstream.on('response',res=>{res.resume();deny(socket);});
  socket.once('close',()=>upstream.destroy());
  upstream.on('upgrade',(response,pipe,replyHead)=>{
   if(response.statusCode!==101||typeof response.headers['sec-websocket-accept']!=='string'||socket.destroyed){pipe.destroy();socket.destroy();return;}
   pipes.add(pipe);pipe.on('close',()=>pipes.delete(pipe));
   pipe.setTimeout(0);socket.setTimeout(0);
   const close=()=>{pipe.destroy();socket.destroy();};
   pipe.on('error',close);socket.on('error',close);pipe.on('close',close);socket.on('close',close);
   socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n'+
     'Sec-WebSocket-Accept: '+response.headers['sec-websocket-accept']+'\r\n\r\n');
   if(replyHead.length)socket.write(replyHead);
   if(head.length)pipe.write(head);
   pipe.pipe(socket);socket.pipe(pipe);
  });
  upstream.end();
 });
 await new Promise((resolve,reject)=>{edge.once('error',reject);edge.listen(0,bind,resolve);});
 assert.equal(edge.address().address,bind);
 address=bind+':'+edge.address().port;
 origin='https://'+address;plainOrigin='http://'+address;
 const wss='wss://'+address+path;
 let now=20_000;
 raw=await startIslandVisitLoopback({enabled:true,origin:plainOrigin,cooperativeEnabled:true,now:()=>now});
 const httpsFixture=url=>new Promise((resolve,reject)=>{
  const req=httpsGet(url,{ca:cert,rejectUnauthorized:true,agent:false,timeout:4000},res=>{
   const identity=res.socket.authorized,policies=res.headers;
   const chunks=[];res.on('data',chunk=>chunks.push(chunk));res.on('end',()=>resolve({status:res.statusCode,text:Buffer.concat(chunks).toString(),identity,policies}));
  });
  req.on('timeout',()=>req.destroy(new Error('HTTPS fixture timed out')));
  req.on('error',reject);
 });
 const https=await httpsFixture(origin);
 assert.equal(https.status,200);assert.equal(https.identity,true);
 assert.equal(https.text,'Island secure loopback fixture');assert.equal(https.policies['cache-control'],'no-store');
 assert.equal((await httpsFixture(origin+'/saves')).status,404);

 // The test certificate must actually be used; the default trust bundle must reject it.
 await assert.rejects(new Promise((resolve,reject)=>{
  const req=httpsGet(origin,{rejectUnauthorized:true,agent:false,timeout:4000},res=>{res.resume();resolve(res);});
  req.on('timeout',()=>req.destroy(new Error('uncertified HTTPS fixture timed out')));
  req.on('error',reject);
 }),/self.signed certificate/i);
 const rejected=(url,requestOrigin)=>new Promise((resolve,reject)=>{
  let deniedStatus=false;
  const ws=new WebSocket(url,{ca:cert,rejectUnauthorized:true,origin:requestOrigin,
   perMessageDeflate:false,handshakeTimeout:4000});
  wsClients.add(ws);
  ws.on('open',()=>reject(new Error('unexpected WSS admission')));
  ws.on('error',e=>{if(!deniedStatus)reject(e);});
  ws.on('unexpected-response',(_req,res)=>{
   deniedStatus=true;res.resume();resolve(res.statusCode);ws.terminate();
  });
 });
 const wrongLocalPort=edge.address().port===65535?65534:65535;
 assert.equal(await rejected(wss,'https://'+bind+':'+wrongLocalPort),403);
 assert.equal(await rejected(wss,plainOrigin),403,'plaintext-origin page is not the HTTPS fixture');
 assert.equal(await rejected(wss,undefined),403,'origin is required');
 assert.equal(await rejected('wss://'+address+'/unrelated',origin),403,'no arbitrary path forwarding');

 const recorded=[];
 async function peer(name){
  const ws=new WebSocket(wss,{ca:cert,rejectUnauthorized:true,origin,perMessageDeflate:false,handshakeTimeout:4000});
  wsClients.add(ws);
  const inbox=[];
  ws.on('message',data=>{const sample=data.toString();recorded.push(sample);inbox.push(JSON.parse(sample));});
  const closed=new Promise(resolve=>ws.once('close',resolve));
  await new Promise((resolve,reject)=>{ws.once('open',resolve);ws.once('error',reject);});
  return {ws,closed,inbox,send:(type,params={})=>ws.send(JSON.stringify({type,...params})),async take(type,where=()=>true){
   const until=Date.now()+6500;
   while(Date.now()<until){
    const i=inbox.findIndex(packet=>packet.type===type&&where(packet));
    if(i>=0)return inbox.splice(i,1)[0];
    await new Promise(resolve=>setTimeout(resolve,5));
   }
   throw new Error(name+' did not receive '+type);
  }};
 }
 const terrain=['grass','path','sand','plaza','bridge','grass','grass','grass','path'];
 const secrets=['FIXTURE_PLAYER_PRIVATE','FIXTURE_SAVE_PRIVATE','FIXTURE_INVENTORY_PRIVATE','FIXTURE_LEARNING_PRIVATE'];
 const privateSource={width:3,height:3,playerName:secrets[0],save:secrets[1],inventory:[secrets[2]],learning:[secrets[3]],tiles:
   terrain.map((tag,i)=>({x:i%3,z:Math.floor(i/3),terrain:tag,notes:secrets[1]}))};
 const projection=createIslandVisitPreview(privateSource);assert(projection);
 assert.deepEqual(Object.keys(projection).sort(),['access','height','terrain','version','width']);
 const host=await peer('host');
 host.send('open',{confirmed:true,map:projection});
 const owner=await host.take('session');await host.take('roster');
 const invite=async label=>{
  const guest=await peer(label);
  guest.send('request',{code:owner.code});const guestSession=await guest.take('session');
  await guest.take('waiting');
  assert.equal(guest.inbox.some(p=>p.type==='view'),false,'approval gate keeps terrain off the wire');
  return {guest,guestSession};
 };
 const {guest:first,guestSession:firstSession}=await invite('first');
 const {guest:other}=await invite('other');
 host.send('approve',{seat:1});host.send('approve',{seat:2});
 assert.deepEqual((await first.take('view')).map,projection);
 assert.deepEqual((await other.take('view')).map,projection);
 assert(!first.inbox.some(p=>p.type.startsWith('coop-')));
 host.send('coop-start');
 await host.take('coop-progress');
 assert.deepEqual(await first.take('coop-status'),{type:'coop-status',status:'offered'});
 assert.deepEqual(await other.take('coop-status'),{type:'coop-status',status:'offered'});
 first.send('coop-join');
 const active=await first.take('coop-progress');
 await other.take('coop-status');
 assert(!other.inbox.some(p=>p.type==='coop-progress'),'a non-member gets no exercise checkpoints');
 first.send('coop-observe',{checkpoint:active.checkpoints[0].id});
 await first.take('coop-progress',p=>p.checkpoints[0].observedCount===1);
 first.ws.terminate();
 await first.closed;
 await host.take('roster',p=>p.guests.some(g=>g.seat===1&&!g.connected&&g.approved));
 now+=50;
 const rejoined=await peer('rejoined');
 rejoined.send('resume',{code:owner.code,token:firstSession.token});
 const resumed=await rejoined.take('session');assert.notEqual(resumed.token,firstSession.token);
 assert.deepEqual((await rejoined.take('view')).map,projection);
 assert.equal((await rejoined.take('coop-progress')).checkpoints[0].observedCount,1,'same approved seat retains ephemeral challenge contribution across reconnect');
 other.send('coop-join');
 await other.take('coop-progress');
 other.send('coop-observe',{checkpoint:active.checkpoints[0].id});
 await rejoined.take('coop-progress',p=>p.checkpoints[0].done&&p.checkpoints[0].observedCount===2);
 host.send('close');
 await rejoined.take('closed');await other.take('closed');
 await Promise.all([rejoined.closed,other.closed]);
 assert(secrets.every(secret=>recorded.every(packet=>!packet.includes(secret))), 'private fixture values never crossed the transport');
 assert(recorded.filter(s=>JSON.parse(s).type==='view').every(s=>Object.keys(JSON.parse(s)).sort().join(',')==='map,type'));
 console.log('PASS authenticated HTTPS/WSS fixture: exact localhost scheme/origin/path, allowlisted tunnel, two independently opted-in guests, terrain-only projection, close/rejoin with rotated token and no private records.');
}finally{
 for(const ws of wsClients)ws.terminate();
 for(const pipe of pipes)pipe.destroy();
 try{await raw?.close();}finally{
  if(edge?.listening)await new Promise(resolve=>edge.close(resolve));
  await rm(directory,{recursive:true,force:true});
 }
}
