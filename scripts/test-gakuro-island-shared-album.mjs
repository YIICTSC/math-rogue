import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtemp,readdir,readFile,writeFile,rm} from 'node:fs/promises';
import {build} from 'esbuild';
import {WebSocket} from 'ws';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';

const work=await mkdtemp(join(process.cwd(),'.island-album-test-')),origin='http://127.0.0.1:4188';
const sockets=[];let service,url,failSave=false,t=Date.now();
try{
 await build({entryPoints:['server/islandVisitDevelopment.ts','server/islandGardenDevStore.ts'],outdir:work,outExtension:{'.js':'.mjs'},bundle:true,format:'esm',platform:'node',packages:'external'});
 const {createIslandVisitDevService}=await import(pathToFileURL(join(work,'islandVisitDevelopment.mjs')).href);
 const {createIslandGardenDevStore}=await import(pathToFileURL(join(work,'islandGardenDevStore.mjs')).href);
 const records=join(work,'records');
 async function start(){
  const store=createIslandGardenDevStore(records);
  service=createIslandVisitDevService(origin,{now:()=>t,gardenStore:{...store,commitAlbum(...args){return !failSave&&store.commitAlbum(...args);}}});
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

 const view=(p,rev)=>p.take('album',x=>x.album.rev===rev).then(x=>x.album);
 const act=(p,rev,action,args,id=randomUUID())=>{t+=1001;p.send({type:'album-act',command:{id,rev,action,...args}});return id;};
 const result=(p,value)=>p.take('album-result',x=>x.result===value);
 const map={version:1,access:'view-only',width:2,height:2,terrain:['grass','sea','plaza','sand']};
 const frame={x:0,z:1,tone:'sunset'};
 await start();
 const host=await peer();host.send({type:'open',confirmed:true,sharedGarden:true,map});
 const room=await host.take('session');assert.deepEqual((await host.take('album-map')).map,map);
 await view(host,0);
 const all=[host];
 for(let id=1;id<=3;id++){
  const g=await peer();g.send({type:'request',code:room.code});await g.take('session');await g.take('waiting');
  act(g,0,'take',{frame});await result(g,'unavailable');assert(!g.messages.some(p=>p.type==='album'));
  host.send({type:'approve',id});await g.take('view');await view(g,0);all.push(g);
 }
 const path=join(records,(await readdir(records))[0]);
 const old=JSON.parse(await readFile(path,'utf8'));delete old.album;await writeFile(path,JSON.stringify(old));
 const guest=all[1];
 act(guest,0,'take',{frame:{...frame,x:2}});await result(guest,'invalid');
 act(guest,0,'take',{frame:{...frame,raster:'private photo'}});await result(guest,'invalid');
 const first=act(guest,0,'take',{frame});await result(guest,'accepted');
 assert.deepEqual((await view(host,1)).photos,[{...frame,id:1}]);
 act(guest,0,'take',{frame},first);await result(guest,'duplicate');
 act(guest,1,'remove',{photo:1});await result(guest,'forbidden');
 failSave=true;
 act(host,1,'remove',{photo:1});await result(host,'storage');assert.equal(JSON.parse(await readFile(path,'utf8')).album.rev,1);
 failSave=false;
 let rev=1;
 while(rev<5){
  act(host,rev,'take',{frame});await result(host,'accepted');await view(host,++rev);
 }
 for (const g of all)act(g,rev,'take',{frame});
 const results=await Promise.all(all.map(g=>g.take('album-result')));
 assert.equal(results.filter(x=>x.result==='accepted').length,1);
 assert.equal(results.filter(x=>x.result==='stale').length,3);
 const completed=await Promise.all(all.map(g=>view(g,6)));
 assert(completed.every(a=>a.photos.length===6&&JSON.stringify(a)===JSON.stringify(completed[0])&&!('ops' in a)));
 act(host,6,'take',{frame});await result(host,'full');
 act(host,6,'remove',{photo:1});await result(host,'accepted');await view(host,7);
 await service.close();service=null;await start();
 const reopen=await peer();reopen.send({type:'restore-garden',confirmed:true,proof:room.recovery});
 assert.notEqual((await reopen.take('session')).code,room.code);
 const album=await view(reopen,7);assert.equal(album.photos.length,5);assert(!album.photos.some(p=>p.id===1));
 console.log('PASS island album: approval, terrain framing only, host removal, failed save, one winner for last slot, cap, durable deletion/reopen.');
}finally{for(const s of sockets)s.terminate();await service?.close();await rm(work,{recursive:true,force:true});}
