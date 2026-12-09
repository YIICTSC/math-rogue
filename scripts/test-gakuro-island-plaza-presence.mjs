import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtemp,readdir,readFile,writeFile,rm} from 'node:fs/promises';
import {build} from 'esbuild';
import {WebSocket} from 'ws';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';

const work=await mkdtemp(join(process.cwd(),'.island-shared-walk-test-')),origin='http://127.0.0.1:4188';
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
 const step=(p,dx,dz)=>p.send({type:'plaza-walk',dx,dz});
 const get=(p,seat)=>p.walkers.find(x=>x.seat===seat);
 await start();
 const host=await peer();host.send({type:'open',confirmed:true,sharedGarden:true,map});const h=await host.take('session');
 const guest=await peer();guest.send({type:'request',code:h.code});const g=await guest.take('session');await guest.take('waiting');
 guest.send({type:'plaza-enter'});assert(!guest.messages.some(m=>m.type==='plaza-presence'));
 host.send({type:'plaza-enter'});const born=await view(host,p=>p.walkers.length===1);assert.deepEqual(get(born,0),{seat:0,x:8,z:8});
 host.send({type:'approve',id:1});await guest.take('view');
 guest.send({type:'plaza-enter'});const [two,arrived]=await Promise.all([view(host,p=>p.walkers.length===2),view(guest,p=>p.walkers.length===2)]);
 assert.deepEqual(two.walkers,arrived.walkers);assert.equal(arrived.self,1);
 const initial=get(arrived,1);
 assert(initial.x!==8||initial.z!==8);
 step(guest,2,0);step(guest,1,1);step(guest,0,1);
 const moved=await view(host,p=>get(p,1)?.z===initial.z+1);
 assert.equal(get(moved,1).x,initial.x);
 await view(guest,p=>get(p,1)?.z===initial.z+1);
 assert(!('token' in moved.walkers[0]));
 const i=(initial.z+1-5)*6+(initial.x-5);
 host.send({type:'build-act',command:{id:randomUUID(),rev:0,action:'place',kit:'pond',i}});
 await host.take('build-result',x=>x.result==='accepted');
 const rehome=await view(guest,p=>get(p,1)?.z!==initial.z+1||get(p,1)?.x!==initial.x);
 assert.equal(rehome.walkers.length,2);
 guest.send({type:'plaza-exit'});await view(host,p=>p.walkers.length===1);
 guest.send({type:'plaza-enter'});await view(host,p=>p.walkers.length===2);
 host.send({type:'remove',id:1});await guest.take('closed');await view(host,p=>p.walkers.length===1&&!get(p,1));
 const again=await peer();again.send({type:'resume',code:h.code,token:g.token});await again.take('denied');
 assert(!again.messages.some(p=>p.type==='plaza-presence'));
 console.log('PASS plaza walkers: only approved entry, exact cardinal steps, broadcast, rehome off pond, explicit exit, revocation and no leaked participant data.');
}finally{for(const s of sockets)s.terminate();await service?.close();await rm(work,{recursive:true,force:true});}
