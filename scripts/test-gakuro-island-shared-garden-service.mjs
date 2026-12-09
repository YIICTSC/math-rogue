import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtemp,readdir,readFile,rm,writeFile} from 'node:fs/promises';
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
  service=createIslandVisitDevService(origin,{gardenStore:{...store,commit(...args){return !storageFault&&store.commit(...args);},commitSupper(...args){return !storageFault&&store.commitSupper(...args);}}});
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
 const cookAct=(p,rev,action,id=randomUUID())=>{p.send({type:'supper-act',command:{id,rev,action}});return id;};
 const cookBoard=(p,rev)=>p.some('supper',x=>x.board.rev===rev).then(x=>x.board);
 const cookResult=(p,value)=>p.some('supper-result',x=>x.result===value);
 await start();
 const host=await connect();
 host.send({type:'open',confirmed:true,sharedGarden:true,map});
 const h=await host.some('session');assert.match(h.recovery,/^[a-f0-9]{32}\.[A-Za-z0-9_-]{43}$/);
 assert.equal((await board(host,0)).harvest,0);
 const guest=await connect();guest.send({type:'request',code:h.code});
 const g=await guest.some('session');assert.equal(g.recovery,undefined);
 await guest.some('waiting');act(guest,0,'plant');await result(guest,'unavailable');assert.equal(guest.seen.some(x=>x.type==='garden'),false);
 cookAct(guest,0,'cast-river');await cookResult(guest,'unavailable');assert.equal(guest.seen.some(x=>x.type==='supper'),false);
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
 const recordPath=join(data,file[0]);
 const raw=await readFile(recordPath,'utf8');assert(!raw.includes(h.recovery));assert(!raw.includes(h.token));assert(!raw.includes(g.token));
 // Restore a record written before the shared kitchen existed.
 const legacy=JSON.parse(raw);delete legacy.supper;await writeFile(recordPath,JSON.stringify(legacy));
 await new Promise(r=>setTimeout(r,1050));
 const snapshots=await Promise.all(team.map(p=>cookBoard(p,0)));assert(snapshots.every(s=>s.bowls===0));
 cookAct(guest,0,'cook');await cookResult(guest,'invalid');
 cookAct(guest,0,'land-river');await cookResult(guest,'invalid');
 const cast=cookAct(host,0,'cast-river');await cookResult(host,'accepted');
 cookAct(host,0,'cast-river',cast);await cookResult(host,'duplicate');
 assert.equal((await cookBoard(guest,1)).riverLine,true);
 cookAct(guest,1,'land-river');await cookResult(guest,'accepted');
 assert.equal((await cookBoard(host,2)).riverFish,1);
 cookAct(guest,2,'cast-sea');await cookResult(guest,'accepted');
 cookAct(host,3,'land-sea');await cookResult(host,'accepted');
 const stocked=await cookBoard(guest,4);assert.equal(stocked.riverFish,1);assert.equal(stocked.seaFish,1);
 // The failed commit must not burn ingredients, broadcast state, or consume the action ID.
 storageFault=true;
 const retry=cookAct(guest,4,'cook');await cookResult(guest,'storage');
 assert(!team.some(p=>p.seen.some(x=>x.type==='supper'&&x.board.rev===5)));
 assert.deepEqual(JSON.parse(await readFile(recordPath,'utf8')).supper.ops.length,4);
 storageFault=false;
 for(let i=0;i<team.length;i++)cookAct(team[i],4,'cook',i===1?retry:randomUUID());
 const allCookResults=await Promise.all(team.map(p=>p.some('supper-result')));
 assert.equal(allCookResults.filter(x=>x.result==='accepted').length,1);
 assert.equal(allCookResults.filter(x=>x.result==='stale').length,3);
 const allCookBoards=await Promise.all(team.map(p=>cookBoard(p,5)));
 assert(allCookBoards.every(v=>v.riverFish===0&&v.seaFish===0&&v.bowls===1&&!('ops' in v)));
 // Visit and garden writes share the same persisted record and must not overwrite supper.
 const freePlot=teamViews[0].plots.findIndex(p=>p==='empty');assert(freePlot>=0);
 act(host,4,'plant',randomUUID(),freePlot);await result(host,'accepted');
 const concurrent=await connect();concurrent.send({type:'restore-garden',confirmed:true,proof:h.recovery});await concurrent.some('denied');
 await service.close();service=null;await start();
 const restarted=await connect();restarted.send({type:'request',code:h.code});await restarted.some('denied');
 restarted.send({type:'restore-garden',confirmed:true,proof:h.recovery});const r=await restarted.some('session');
 assert.notEqual(r.code,h.code);assert.equal((await board(restarted,5)).harvest,1);
 assert.deepEqual(await cookBoard(restarted,5),allCookBoards[0]);
 console.log('PASS shared fishing/kitchen: legacy restore, preapproval denial, invalid and duplicate actions, failed save, four-way cook race, durable result independent of gardening.');
 console.log('PASS approved cooperative plot, no preapproval writes, stale/duplicate handling, failed commit without mutation, four clients converge after simultaneous writes, persisted restart, new invitation and host-only recovery.');
}finally{for(const socket of sockets)socket.terminate();await service?.close();await rm(work,{recursive:true,force:true});}
