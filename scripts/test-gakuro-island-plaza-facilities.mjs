import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtemp,readdir,readFile,writeFile,rm} from 'node:fs/promises';
import {build} from 'esbuild';
import {WebSocket} from 'ws';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';

const work=await mkdtemp(join(process.cwd(),'.island-shared-room-test-')),origin='http://127.0.0.1:4188';
const sockets=[];let service,url,t=Date.now();
try{
 await build({entryPoints:['server/islandVisitDevelopment.ts','server/islandGardenDevStore.ts'],outdir:work,outExtension:{'.js':'.mjs'},bundle:true,format:'esm',platform:'node',packages:'external'});
 const {createIslandVisitDevService}=await import(pathToFileURL(join(work,'islandVisitDevelopment.mjs')).href);
 const {createIslandGardenDevStore}=await import(pathToFileURL(join(work,'islandGardenDevStore.mjs')).href);
 const records=join(work,'records');
 async function start(){
  const store=createIslandGardenDevStore(records);
  service=createIslandVisitDevService(origin,{now:()=>t,gardenStore:store});
  url='ws://127.0.0.1:'+await service.listen()+'/island-visit-dev';
 }
 async function peer(){
  const socket=new WebSocket(url,{origin}),messages=[];sockets.push(socket);
  socket.on('message',r=>messages.push(JSON.parse(r.toString())));
  await new Promise((done,fail)=>{socket.once('open',done);socket.once('error',fail);});
  return {messages,send:v=>socket.send(JSON.stringify(v)),async take(type,when=()=>true){
   const deadline=Date.now()+2500;
   while(Date.now()<deadline){
    const i=messages.findIndex(v=>v.type===type&&when(v));
    if(i>=0)return messages.splice(i,1)[0];
    await new Promise(r=>setTimeout(r,8));
   }
   throw new Error('No '+type+': '+JSON.stringify(messages.map(x=>x.type)));
  }};
 }




 const map={version:1,access:'view-only',width:2,height:2,terrain:['grass','sea','plaza','sand']};
 const view=(p,test)=>p.take('plaza-presence',x=>test(x.presence)).then(x=>x.presence);
 const step=(p,dx,dz)=>{t+=1001;p.send({type:'plaza-walk',dx,dz});};
 await start();
 const host=await peer();host.send({type:'open',confirmed:true,sharedGarden:true,map});const room=await host.take('session');
 const guest=await peer();guest.send({type:'request',code:room.code});await guest.take('session');await guest.take('waiting');
 guest.send({type:'plaza-door-enter',i:22});assert(!guest.messages.some(m=>m.type==='plaza-presence'));
 host.send({type:'approve',id:1});await guest.take('view');
 for(const [rev,i,kit] of [[0,22,'museum'],[1,9,'shop']]){
  host.send({type:'build-act',command:{id:randomUUID(),rev,action:'place',kit,i}});
  await host.take('build-result',x=>x.result==='accepted');
 }
 // From center (8,8) the museum (9,8) is a real adjacent door; the shop is two tiles north.
 host.send({type:'plaza-enter'});await view(host,p=>!p.facility&&p.walkers.length===1);
 guest.send({type:'plaza-enter'});await view(host,p=>!p.facility&&p.walkers.length===2);
 await view(guest,p=>!p.facility&&p.walkers.length===2);
 host.send({type:'plaza-door-enter',i:9});assert(!host.messages.some(m=>m.presence?.facility?.kind==='shop'));
 host.send({type:'plaza-door-enter',i:22});
 const indoors=await view(host,p=>p.facility?.kind==='museum');assert.equal(indoors.walkers.length,1);
 await view(guest,p=>!p.facility&&p.walkers.length===1);
 // Guest starts at 8,7 (adjacent to shop at 8,6) and does not see the museum's occupants.
 guest.send({type:'plaza-door-enter',i:9});
 const shop=await view(guest,p=>p.facility?.kind==='shop');assert.equal(shop.walkers.length,1);
 guest.send({type:'plaza-door-exit'});await view(guest,p=>!p.facility&&p.walkers.length===1);
 step(guest,0,1);await view(guest,p=>!p.facility&&p.walkers[0]?.z===8);
 guest.send({type:'plaza-door-enter',i:22});
 const hMuseum=await view(host,p=>p.facility?.kind==='museum'&&p.walkers.length===2);
 const gMuseum=await view(guest,p=>p.facility?.kind==='museum'&&p.walkers.length===2);
 assert.deepEqual(hMuseum.walkers,gMuseum.walkers);
 const old=gMuseum.walkers.find(p=>p.seat===1);
 step(guest,-1,0);
 await view(host,p=>p.facility?.kind==='museum'&&p.walkers.find(p=>p.seat===1)?.x===old.x-1);
 // Removing an occupied facility evacuates both approved users to the shared outdoors.
 host.send({type:'build-act',command:{id:randomUUID(),rev:2,action:'place',kit:'clear',i:22}});
 await host.take('build-result',x=>x.result==='accepted');
 await view(host,p=>!p.facility&&p.walkers.length===2&&p.walkers.every(w=>w.x===8&&w.z===8));
 await view(guest,p=>!p.facility&&p.walkers.length===2&&p.walkers.every(w=>w.x===8&&w.z===8));
 console.log('PASS shared facilities: adjacent doorway, denied preapproval entry, separate interiors, shared museum and movement, evacuation when removed.');
}finally{for(const s of sockets)s.terminate();await service?.close();await rm(work,{recursive:true,force:true});}
