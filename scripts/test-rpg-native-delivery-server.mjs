import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {build} from 'esbuild';
import {WebSocket} from 'ws';
const js=await build({stdin:{contents:"export {findWalkingRoute} from './src/rpg/walking.ts';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node',define:{'import.meta.env':'{}'}});
const {findWalkingRoute}=await import('data:text/javascript;base64,'+Buffer.from(js.outputFiles[0].text).toString('base64'));
const ep='127.0.0.1:10148';
const proc=spawn(process.execPath,['server/dist/index.mjs'],{env:{...process.env,PORT:'10148'},stdio:['ignore','ignore','pipe']}),connections=[];
let stderr='';proc.stderr.on('data',b=>stderr+=b);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function wait(f,label,max=10000){const end=Date.now()+max;while(!await f()){
 if(Date.now()>end)throw Error(label+' '+stderr.slice(-600));await sleep(35);
}}
async function enter(packet){
 const ws=new WebSocket('ws://'+ep+'/online'),messages=[];
 connections.push(ws);ws.on('message',raw=>messages.push(JSON.parse(raw)));
 await new Promise((r,j)=>{ws.once('open',r);ws.once('error',j);});
 ws.send(JSON.stringify({type:'connect',protocol:1,...packet}));
 await wait(()=>messages.some(m=>m.type==='init'||m.type==='error'),'admission');
 assert(!messages.some(m=>m.type==='error'),JSON.stringify(messages.find(m=>m.type==='error')));
 const info=messages.find(m=>m.type==='connected'),initial=messages.find(m=>m.type==='init').world;
 return {...info,initial,state:()=>messages.filter(m=>m.type==='state').at(-1)?.state??initial,
  send:action=>ws.send(JSON.stringify({type:'action',action}))};
}
try{
 await wait(async()=>fetch('http://'+ep+'/health').then(r=>r.ok,()=>false),'server startup');
 const host=await enter({create:true,name:'Host',minutes:0,setup:{visualTheme:'high-school',mode:'MULTIPLICATION',answerMode:'CHOICE',difficultyLevel:1}}),guest=await enter({code:host.code,name:'Guest'});
 const profile={hp:70,maxHp:70,gold:30,character:'WARRIOR',image:'',deckSize:0,deck:[],mutationRevision:0};
 host.send({type:'native-profile',profile});guest.send({type:'native-profile',profile});host.send({type:'rpg-start'});
 await wait(()=>guest.state().started&&host.state().players[guest.id]?.profile,'start');
 const world={...guest.state(),tiles:guest.initial.tiles.split(',')},p=world.players[guest.id];
 const choices=world.sites.filter(s=>s.kind==='guardian'&&!s.dimension&&!s.subsurface).flatMap(site=>{
  const route=findWalkingRoute(world,p.x,p.y,site.x,site.y);
  const last=route.at(-1);
  if(!last||Math.abs(last.x-site.x)+Math.abs(last.y-site.y)>2)return [];
  return [{site,route}];
 }).sort((a,b)=>a.route.length-b.route.length);
 assert(choices.length,'a guardian should be reachable from town');
 const {site,route}=choices[0];let x=p.x,y=p.y;
 // Move with the production action at ordinary rate, avoiding cooldown bursts.
 for(const point of route.slice(0,-1)){
  if(Math.abs(x-site.x)+Math.abs(y-site.y)<=2)break;
  guest.send({type:'move',dx:point.x-x,dy:point.y-y});x=point.x;y=point.y;await sleep(104);
 }
 await wait(()=>{const q=guest.state().players[guest.id];return Math.abs(q.x-site.x)+Math.abs(q.y-site.y)<=2;},'arrive');
 guest.send({type:'native-enter',siteId:site.id});
 await wait(()=>guest.state().players[guest.id].nativeScene,'enter');
 const token=guest.state().players[guest.id].nativeScene.token;
 assert(!host.state().players[host.id].nativeScene);
 for(let i=0;i<38;i++)guest.send({type:'move',dx:0,dy:0});
 guest.send({type:'native-ready',token,maxHp:80});
 await wait(()=>guest.state().sites.find(s=>s.id===site.id).nativeInitialized,'ready must not be starved by movement limits');
 const target=guest.state().sites.find(s=>s.id===site.id);
 guest.send({type:'native-damage',token,total:target.hp,sequence:1});
 guest.send({type:'native-finish',token,outcome:'victory',profile});
 const original=guest.state().players[guest.id].completedBattles||0;
 await wait(()=>!guest.state().players[guest.id].nativeScene,'finish');
 assert.equal(guest.state().players[guest.id].completedBattles,original+1);
 assert(!host.state().players[host.id].nativeScene);
 await sleep(1050);
 const before=guest.state().players[guest.id].moveCount;
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])guest.send({type:'move',dx,dy});
 await wait(()=>guest.state().players[guest.id].moveCount>before,'post battle movement');
 console.log('PASS actual WebSocket host and guest, native battle control under input bursts, victory once, and post-battle movement');
}finally{connections.forEach(ws=>ws.close());proc.kill('SIGTERM');}
