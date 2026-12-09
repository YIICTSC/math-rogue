import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {build} from 'esbuild';
import {WebSocket} from 'ws';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
const work=await mkdtemp(join(process.cwd(),'.island-visit-service-'));
let service;const sockets=[];
try{
 const compiled=join(work,'service.mjs');
 await build({entryPoints:['server/islandVisitDevelopment.ts'],outfile:compiled,bundle:true,format:'esm',platform:'node',packages:'external'});
 const {createIslandVisitDevService}=await import(pathToFileURL(compiled).href);
 assert.throws(()=>createIslandVisitDevService('https://example.com'));
 const origin='http://127.0.0.1:4173';
 let clock=1000;
 service=createIslandVisitDevService(origin,{now:()=>clock,roomMs:20000,rejoinMs:5000});
 const url='ws://127.0.0.1:'+await service.listen()+'/island-visit-dev';
 async function socket(){
  const s=new WebSocket(url,{origin});sockets.push(s);
  const pending=[];s.on('message',bytes=>pending.push(JSON.parse(bytes.toString())));
  await new Promise((ok,fail)=>{s.once('open',ok);s.once('error',fail);});
  return {s,send:m=>s.send(JSON.stringify(m)),pending,
   close:()=>new Promise(ok=>{s.once('close',ok);s.close();}),
   async expect(type,fn=()=>true){
    const end=Date.now()+2500;
    while(Date.now()<end){const i=pending.findIndex(x=>x.type===type&&fn(x));if(i>=0)return pending.splice(i,1)[0];await new Promise(r=>setTimeout(r,8));}
    throw Error('Did not receive '+type+' · '+JSON.stringify(pending.map(x=>x.type)));
   }};
 }
 const map={version:1,access:'view-only',width:2,height:1,terrain:['sand','sea']};
 const host=await socket();
 host.send({type:'open',confirmed:false,map});await host.expect('denied');
 host.send({type:'open',confirmed:true,map:{...map,inventory:{wood:5}}});await host.expect('denied');
 host.send({type:'open',confirmed:true,map});const {code}=await host.expect('session',x=>x.role==='host');await host.expect('roster');
 const guests=[];
 for(let i=1;i<=3;i++){
  const g=await socket();g.send({type:'request',code});
  await g.expect('session',x=>x.role==='guest');await g.expect('waiting');
  const seat=await host.expect('roster',x=>x.guests.length===i);assert.equal(seat.guests.at(-1).approved,false);
  guests.push(g);
 }
 const fourth=await socket();fourth.send({type:'request',code});await fourth.expect('denied');
 host.send({type:'approve',id:1});assert.deepEqual((await guests[0].expect('view')).map,map);await guests[1].expect('waiting');await guests[2].expect('waiting');
 await guests[0].close();await host.expect('roster',x=>x.guests[0].connected===false);
 clock+=5000;
 fourth.send({type:'request',code});await fourth.expect('session',x=>x.role==='guest');await fourth.expect('waiting');
 clock+=15000;
 const last=await socket();last.send({type:'request',code});await last.expect('denied');await host.expect('closed');
 console.log('PASS local WS service: mandatory consent, geometry-only map, waiting until approval, bounded 3 guests, seat reclaimed, room expires at deadline.');
}finally{
 for(const s of sockets)s.terminate();await service?.close();await rm(work,{recursive:true,force:true});
}
