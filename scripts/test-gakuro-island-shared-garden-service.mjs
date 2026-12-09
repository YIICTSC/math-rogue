import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtemp,readdir,readFile,rm} from 'node:fs/promises';
import {build} from 'esbuild';
import {WebSocket} from 'ws';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
const work=await mkdtemp(join(process.cwd(),'.island-garden-test-'));
const sockets=[],origin='http://127.0.0.1:4188';
let service,url;
try{
 await build({entryPoints:['server/islandVisitDevelopment.ts','server/islandGardenDevStore.ts'],outdir:work,outExtension:{'.js':'.mjs'},bundle:true,format:'esm',platform:'node',packages:'external'});
 const {createIslandVisitDevService}=await import(pathToFileURL(join(work,'islandVisitDevelopment.mjs')).href);
 const {createIslandGardenDevStore}=await import(pathToFileURL(join(work,'islandGardenDevStore.mjs')).href);
 let storageFault=false;
 const data=join(work,'garden-records');
 async function start(){
  const store=createIslandGardenDevStore(data);
  service=createIslandVisitDevService(origin,{gardenStore:{...store,commit(...args){return !storageFault&&store.commit(...args);}}});
  url='ws://127.0.0.1:'+await service.listen()+'/island-visit-dev';
 }
 async function connect(){
  const s=new WebSocket(url,{origin});sockets.push(s);const q=[];
  s.on('message',r=>q.push(JSON.parse(r.toString())));
  await new Promise((ok,no)=>{s.once('open',ok);s.once('error',no);});
  return {send:x=>s.send(JSON.stringify(x)),seen:q,
   async some(type,f=()=>true){const end=Date.now()+2500;while(Date.now()<end){
    const i=q.findIndex(x=>x.type===type&&f(x));if(i>=0)return q.splice(i,1)[0];await new Promise(r=>setTimeout(r,8));
   }throw Error('No '+type+' in '+JSON.stringify(q.map(x=>x.type)));}};
 }
 const map={version:1,access:'view-only',width:2,height:1,terrain:['grass','sea']};
 const act=(p,rev,action,id=randomUUID(),plot=0)=>{p.send({type:'garden-act',command:{id,rev,action,plot}});return id;};
 const board=(p,rev)=>p.some('garden',x=>x.board.rev===rev).then(x=>x.board);
 const result=(p,value)=>p.some('garden-result',x=>x.result===value);
 await start();
 const host=await connect();
 host.send({type:'open',confirmed:true,sharedGarden:true,map});
 const h=await host.some('session');assert.match(h.recovery,/^[a-f0-9]{32}\.[A-Za-z0-9_-]{43}$/);
 assert.equal((await board(host,0)).harvest,0);
 const guest=await connect();guest.send({type:'request',code:h.code});
 const g=await guest.some('session');assert.equal(g.recovery,undefined);
 await guest.some('waiting');act(guest,0,'plant');await result(guest,'unavailable');assert.equal(guest.seen.some(x=>x.type==='garden'),false);
 host.send({type:'approve',id:1});
 await guest.some('view');await board(guest,0);
 const first=act(host,0,'plant');await result(host,'accepted');
 assert.equal((await board(guest,1)).plots[0],'planted');
 act(host,0,'plant',first);await result(host,'duplicate');
 act(guest,0,'water');await result(guest,'stale');
 act(guest,1,'harvest');await result(guest,'invalid');
 storageFault=true;
 const second=act(guest,1,'water');await result(guest,'storage');
 assert.equal(guest.seen.some(x=>x.type==='garden'&&x.board.rev===2),false);
 storageFault=false;
 act(guest,1,'water',second);await result(guest,'accepted');
 assert.equal((await board(host,2)).plots[0],'watered');
 act(host,2,'harvest');await result(host,'accepted');
 assert.equal((await board(guest,3)).harvest,1);
 const extra=[];
 for(const id of [2,3]){
  const p=await connect();p.send({type:'request',code:h.code});await p.some('session');await p.some('waiting');
  await host.some('roster',v=>v.guests.some(x=>x.id===id));host.send({type:'approve',id});
  await p.some('view');await board(p,3);extra.push(p);
 }
 const team=[host,guest,...extra];
 for(let i=0;i<team.length;i++)act(team[i],3,'plant',randomUUID(),i);
 const responses=await Promise.all(team.map(p=>p.some('garden-result')));
 // Status queues were consumed; exactly one action wins a simultaneous revision.
 assert.equal(responses.filter(x=>x.result==='accepted').length,1);
 assert.equal(responses.filter(x=>x.result==='stale').length,3);
 const teamViews=await Promise.all(team.map(p=>board(p,4)));
 assert(teamViews.every(v=>JSON.stringify(v)===JSON.stringify(teamViews[0])));
 const file=(await readdir(data)).filter(n=>n.endsWith('.json'));assert.equal(file.length,1);
 const raw=await readFile(join(data,file[0]),'utf8');assert(!raw.includes(h.recovery));assert(!raw.includes(h.token));assert(!raw.includes(g.token));
 const concurrent=await connect();concurrent.send({type:'restore-garden',confirmed:true,proof:h.recovery});await concurrent.some('denied');
 await service.close();service=null;await start();
 const restarted=await connect();restarted.send({type:'request',code:h.code});await restarted.some('denied');
 restarted.send({type:'restore-garden',confirmed:true,proof:h.recovery});const r=await restarted.some('session');
 assert.notEqual(r.code,h.code);assert.equal((await board(restarted,4)).harvest,1);
 console.log('PASS approved cooperative plot, no preapproval writes, stale/duplicate handling, failed commit without mutation, four clients converge after simultaneous writes, persisted restart, new invitation and host-only recovery.');
}finally{for(const socket of sockets)socket.terminate();await service?.close();await rm(work,{recursive:true,force:true});}
