import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {build} from 'esbuild';
import {WebSocket} from 'ws';

const {outputFiles:[file]}=await build({stdin:{contents:`
 export * from './server/islandVisitLoopback';
 export * from './src/mini-games/gakuro-island/islandVisitBrowserAdapter';
 export * from './src/mini-games/gakuro-island/islandVisitPreview';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',platform:'node',external:['ws']});
const bundle={exports:{}};
new Function('require','module','exports',file.text)(createRequire(import.meta.url),bundle,bundle.exports);
const {startIslandVisitLoopback,createIslandVisitBrowserAdapter,createIslandVisitPreview}=bundle.exports;
const origin='http://127.0.0.1:39210';
const start=Date.now();
const server=await startIslandVisitLoopback({enabled:true,origin,now:()=>start});
const sockets=[];
const map=createIslandVisitPreview({width:1,height:2,tiles:[{x:0,z:0,terrain:'river'},{x:0,z:1,terrain:'bridge'}]});
const client=()=>createIslandVisitBrowserAdapter({now:()=>start,project:()=>map,createSocket:()=>{
 const s=new WebSocket(server.url,{origin});sockets.push(s);return s;
}});
function until(adapter,match){
 if(match(adapter.getSnapshot()))return Promise.resolve(adapter.getSnapshot());
 return new Promise((resolve,reject)=>{
  const off=adapter.subscribe(()=>{
   const snapshot=adapter.getSnapshot();
   if(match(snapshot)){clearTimeout(timer);off();resolve(snapshot);}
  });
  const timer=setTimeout(()=>{off();reject(new Error('did not reach requested state; phase '+adapter.getSnapshot().phase));},4000);
 });
}
const phase=(a,p)=>until(a,s=>s.phase===p);
const host=client(),guest=client();
try{
 host.open({confirmed:true});
 const owner=await phase(host,'hosting');
 guest.request(owner.code);await phase(guest,'waiting');
 const s=await until(host,x=>x.phase==='hosting'&&x.guests.length===1);
 assert.equal(s.guests[0].approved,false);
 assert(!('map' in guest.getSnapshot())&&!('guests' in guest.getSnapshot())&&!('token' in guest.getSnapshot()));
 host.decide('approve',s.guests[0].seat);
 const view=await phase(guest,'viewing');assert.deepEqual(view.map,map);
 sockets[0].terminate();await phase(host,'paused');await phase(guest,'paused');
 assert(!('map' in guest.getSnapshot()));
 host.resume();await phase(host,'hosting');
 assert.deepEqual((await phase(guest,'viewing')).map,map);
 const h=await until(host,x=>x.phase==='hosting'&&x.guests.length===1);
 host.decide('revoke',h.guests[0].seat);await phase(guest,'ended');
 assert(!('map' in guest.getSnapshot()));
 host.clear();guest.clear();assert.equal(host.getSnapshot().phase,'idle');
 console.log('PASS composed browser adapter and independent loopback server with two synthetic sockets: consent-first terrain, pause+resume, revocation, and no private data.');
}finally{
 for(const socket of sockets) socket.terminate();
 await server.close();
}
