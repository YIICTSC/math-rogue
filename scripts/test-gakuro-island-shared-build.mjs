import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtemp,readdir,readFile,writeFile,rm} from 'node:fs/promises';
import {build} from 'esbuild';
import {WebSocket} from 'ws';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';

const work=await mkdtemp(join(process.cwd(),'.island-build-test-')),origin='http://127.0.0.1:4188';
const sockets=[];let service,url,failSave=false,t=Date.now();
try{
 await build({entryPoints:['server/islandVisitDevelopment.ts','server/islandGardenDevStore.ts'],outdir:work,outExtension:{'.js':'.mjs'},bundle:true,format:'esm',platform:'node',packages:'external'});
 const {createIslandVisitDevService}=await import(pathToFileURL(join(work,'islandVisitDevelopment.mjs')).href);
 const {createIslandGardenDevStore}=await import(pathToFileURL(join(work,'islandGardenDevStore.mjs')).href);
 const records=join(work,'records');
 async function start(){
  const store=createIslandGardenDevStore(records);
  service=createIslandVisitDevService(origin,{now:()=>t,gardenStore:{...store,commitBuild(...args){return !failSave&&store.commitBuild(...args);}}});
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


 const view=(p,rev,edit)=>p.take('build-board',x=>x.board.rev===rev&&x.editable===edit).then(x=>x.board);
 const act=(p,rev,action,args={},id=randomUUID())=>{t+=1001;p.send({type:'build-act',command:{id,rev,action,...args}});return id;};
 const result=(p,value)=>p.take('build-result',x=>x.result===value);
 const map={version:1,access:'view-only',width:2,height:2,terrain:['grass','sea','plaza','sand']};
 await start();
 const host=await peer();host.send({type:'open',confirmed:true,sharedGarden:true,map});
 const room=await host.take('session');await view(host,0,true);
 const all=[host];
 for(let id=1;id<=3;id++){
  const g=await peer();g.send({type:'request',code:room.code});await g.take('session');await g.take('waiting');
  act(g,0,'place',{i:0,kit:'path'});await result(g,'unavailable');
  assert(!g.messages.some(p=>p.type==='build-board'));
  host.send({type:'approve',id});await g.take('view');await view(g,0,false);all.push(g);
 }
 const path=join(records,(await readdir(records))[0]);
 const old=JSON.parse(await readFile(path,'utf8'));delete old.build;await writeFile(path,JSON.stringify(old));
 const guest=all[1];
 act(guest,0,'place',{i:0,kit:'path'});await result(guest,'forbidden');
 for(let id=1;id<=3;id++){host.send({type:'build-access',id,allow:true});await view(all[id],0,true);}
 act(guest,0,'open');await result(guest,'forbidden');
 act(host,0,'open');await result(host,'not-ready');
 act(host,0,'place',{i:36,kit:'museum'});await result(host,'invalid');
 failSave=true;
 const retry=act(guest,0,'place',{i:30,kit:'path'});await result(guest,'storage');
 assert(!all.some(g=>g.messages.some(p=>p.type==='build-board'&&p.board.rev>0)));
 assert.equal(JSON.parse(await readFile(path,'utf8')).build,undefined);
 failSave=false;
 for(let i=0;i<all.length;i++)act(all[i],0,'place',{i:30,kit:'path'},i===1?retry:randomUUID());
 const results=await Promise.all(all.map(g=>g.take('build-result')));
 assert.equal(results.filter(x=>x.result==='accepted').length,1);
 assert.equal(results.filter(x=>x.result==='stale').length,3);
 const shared=await Promise.all(all.map(g=>view(g,1,true)));
 assert(shared.every(a=>a.patches.length===1&&JSON.stringify(a)===JSON.stringify(shared[0])&&!('ops' in a)));
 host.send({type:'build-access',id:2,allow:false});await view(all[2],1,false);
 act(all[2],1,'place',{i:31,kit:'path'});await result(all[2],'forbidden');
 let rev=1;
 for(const [i,kit] of [[24,'path'],[18,'path'],[12,'path'],[6,'path'],[0,'path'],[1,'path'],[2,'path'],[3,'path'],
  [4,'path'],[5,'path'],[25,'bench'],[19,'lamp'],[7,'museum'],[35,'pond'],[34,'hill']]){
  const p=rev%2?host:guest;act(p,rev,'place',{i,kit});await result(p,'accepted');await view(host,++rev,true);
 }
 act(host,rev,'open');await result(host,'accepted');assert.equal((await view(guest,++rev,true)).opened,true);
 act(guest,rev,'place',{i:4,kit:'pond'});await result(guest,'invalid');
 await service.close();service=null;await start();
 const owner=await peer();owner.send({type:'restore-garden',confirmed:true,proof:room.recovery});
 const reopened=await owner.take('session');assert.notEqual(reopened.code,room.code);
 assert.equal((await view(owner,rev,true)).opened,true);
 const newGuest=await peer();newGuest.send({type:'request',code:reopened.code});await newGuest.take('session');
 await newGuest.take('waiting');owner.send({type:'approve',id:1});await view(newGuest,rev,false);
 act(owner,rev,'reopen');await result(owner,'accepted');assert.equal((await view(newGuest,++rev,false)).opened,false);
 console.log('PASS shared plaza: viewing and editing grants distinct, storage retry, 4-way same edit, terrain and facilities, opening event, durable plan and fresh permissions.');
}finally{for(const s of sockets)s.terminate();await service?.close();await rm(work,{recursive:true,force:true});}
