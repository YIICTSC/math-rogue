import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtemp,readdir,readFile,writeFile,rm} from 'node:fs/promises';
import {build} from 'esbuild';
import {WebSocket} from 'ws';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';

const work=await mkdtemp(join(process.cwd(),'.island-survey-test-')),origin='http://127.0.0.1:4188';
const sockets=[];let service,url,failSave=false,t=Date.now();
try{
 await build({entryPoints:['server/islandVisitDevelopment.ts','server/islandGardenDevStore.ts'],outdir:work,outExtension:{'.js':'.mjs'},bundle:true,format:'esm',platform:'node',packages:'external'});
 const {createIslandVisitDevService}=await import(pathToFileURL(join(work,'islandVisitDevelopment.mjs')).href);
 const {createIslandGardenDevStore}=await import(pathToFileURL(join(work,'islandGardenDevStore.mjs')).href);
 const records=join(work,'records');
 async function start(){
  const store=createIslandGardenDevStore(records);
  service=createIslandVisitDevService(origin,{now:()=>t,gardenStore:{...store,commitSurvey(...args){return !failSave&&store.commitSurvey(...args);}}});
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
 const view=(p,rev)=>p.take('survey',x=>x.board.rev===rev).then(x=>x.board);
 const act=(p,rev,action,spot,id=randomUUID())=>{t+=1001;p.send({type:'survey-act',command:{id,rev,action,spot}});return id;};
 const outcome=(p,result)=>p.take('survey-result',x=>x.result===result);
 const map={version:1,access:'view-only',width:2,height:1,terrain:['grass','sea']};
 await start();
 const host=await peer();host.send({type:'open',confirmed:true,sharedGarden:true,map});
 const session=await host.take('session');
 assert.deepEqual(await view(host,0),{rev:0,route:0,spots:Array(4).fill('unknown')});
 const peers=[host];
 for(let id=1;id<=3;id++){
  const g=await peer();g.send({type:'request',code:session.code});await g.take('session');await g.take('waiting');
  act(g,0,'inspect',0);await outcome(g,'unavailable');assert(!g.messages.some(p=>p.type==='survey'));
  host.send({type:'approve',id});await g.take('view');await view(g,0);peers.push(g);
 }
 // Old garden/supper record has no survey field; reading it must not invalidate the room.
 const path=join(records,(await readdir(records))[0]);
 const old=JSON.parse(await readFile(path,'utf8'));delete old.survey;await writeFile(path,JSON.stringify(old));
 const guest=peers[1];
 act(guest,0,'next');await outcome(guest,'invalid');
 act(guest,0,'net',0);await outcome(guest,'invalid');
 const inspect=act(host,0,'inspect',0);await outcome(host,'accepted');
 assert.equal((await view(guest,1)).spots[0],'wings');
 act(host,0,'inspect',0,inspect);await outcome(host,'duplicate');
 act(guest,1,'dig',0);await outcome(guest,'wrong-tool');
 assert(!guest.messages.some(p=>p.type==='survey'&&p.board.rev>1));
 failSave=true;
 const retry=act(guest,1,'net',0);await outcome(guest,'storage');
 const saved=JSON.parse(await readFile(path,'utf8'));assert.equal(saved.survey.rev,1);
 assert(!peers.some(g=>g.messages.some(p=>p.type==='survey'&&p.board.rev>1)));
 failSave=false;
 for(let i=0;i<peers.length;i++)act(peers[i],1,'net',0,i===1?retry:randomUUID());
 const results=await Promise.all(peers.map(p=>p.take('survey-result')));
 assert.equal(results.filter(x=>x.result==='accepted').length,1);
 assert.equal(results.filter(x=>x.result==='stale').length,3);
 const views=await Promise.all(peers.map(p=>view(p,2)));
 assert(views.every(v=>JSON.stringify(v)===JSON.stringify(views[0])&&v.spots[0]==='butterfly'&&!('ops' in v)));
 let rev=2;
 async function step(p,action,spot){
  act(p,rev,action,spot);await outcome(p,'accepted');return view(host,++rev);
 }
 await step(guest,'inspect',1);
 await step(host,'inspect',2);await step(guest,'net',2);
 await step(guest,'inspect',3);const route1=await step(host,'dig',3);
 assert.deepEqual(route1.spots,['butterfly','empty','beetle','shell']);
 assert.equal((await step(host,'next')).route,1);
 for(const [round,picks] of [[1,['net','net','dig',null]],[2,[null,'net','net','dig']]]){
  for(const [i,pick] of picks.entries()){await step(peers[(i+round)%4],'inspect',i);if(pick)await step(peers[(i+round+1)%4],pick,i);}
  if(round===1)assert.equal((await step(guest,'next')).route,2);
 }
 assert.equal(rev,23);
 act(host,rev,'next');await outcome(host,'invalid');
 await service.close();service=null;await start();
 const owner=await peer();owner.send({type:'restore-garden',confirmed:true,proof:session.recovery});
 assert.notEqual((await owner.take('session')).code,session.code);
 assert.deepEqual(await view(owner,23),{rev:23,route:2,spots:['empty','dragonfly','firefly','bottle']});
 console.log('PASS approved cooperative nature survey: hidden discoveries, wrong tool is free, retry safe, 4 clients converge, all three routes and server-restart persistence.');
}finally{for(const s of sockets)s.terminate();await service?.close();await rm(work,{recursive:true,force:true});}
