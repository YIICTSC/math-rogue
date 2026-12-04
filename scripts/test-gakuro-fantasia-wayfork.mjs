import assert from 'node:assert/strict';
import {createServer} from 'vite';
const vite=await createServer({configFile:false,logLevel:'error',cacheDir:'qa-wayfork/vite-pure',optimizeDeps:{noDiscovery:true,entries:[]},
 server:{middlewareMode:true,hmr:false,watch:null},appType:'custom'});
try{
 const load=f=>vite.ssrLoadModule('/src/mini-games/gakuro-fantasia/'+f+'.ts');
 const [{WAYFORK_REQUEST_ID:id,WAYFORK_RESIDENT:npc,WAYFORK_LANDMARK:fork,nearbyWayforkTarget:near,advanceWayforkRequest:advance,normalizeWayforkRequest:normalize},
 {FANTASIA_ROADS,roadDistance,terrainHeight,fantasiaBlocked},{parseFantasiaSave,writeOwnedFantasiaSave,FANTASIA_SAVE_KEY}]=
 await Promise.all([load('fantasiaWayforkRequest'),load('fantasiaEngine'),load('fantasiaSave')]);
 const pose=(point,grounded=true,moving=false)=>({position:{...point,yaw:0,pitch:0},grounded,moving});
 const n='wayfork-resident',f='wayfork-landmark';
 assert(FANTASIA_ROADS.filter(road=>road.some(([x,z])=>x===fork.x&&z===fork.z)).length===2,'Existing genuine fork, not a new invented destination');
 for(const point of [npc,fork])assert.equal(fantasiaBlocked(point.x,point.z,terrainHeight(point.x,point.z)),false);
 for(let z=fork.z;z<=npc.z;z+=.2){assert(roadDistance(0,z)<.65);assert(!fantasiaBlocked(0,z,terrainHeight(0,z)));}
 assert.equal(near('offered',pose(fork)),null);
 assert.equal(near('accepted',pose(fork)),f);
 assert.equal(near('accepted',pose(fork,false)),null);
 assert.equal(near('accepted',pose(fork,true,true)),null);
 assert.equal(near('offered',pose(npc,false)),null);
 assert.equal(near('offered',pose({x:npc.x+.8,z:npc.z+.8})),n);
 assert.equal(near('offered',pose({x:npc.x+1.66,z:npc.z})),null);
 assert.equal(advance('offered',n,'accept',pose(npc)),'accepted');
 assert.equal(advance('accepted',n,'report',pose(npc)),'accepted');
 assert.equal(advance('accepted',f,'observe',pose(npc)),'accepted');
 assert.equal(advance('accepted',f,'observe',pose(fork)),'observed');
 assert.equal(advance('observed',n,'report',pose(fork)),'observed');
 assert.equal(advance('observed',n,'report',pose(npc)),'completed');
 assert.equal(advance('completed',n,'report',pose(npc)),'completed');
 assert.equal(advance('completed',n,'abandon',pose(npc)),'completed');
 for(const stage of ['accepted','observed'])assert.equal(advance(stage,n,'abandon',pose(npc)),'offered');
 for(const bad of [null,[],true,'observed',{id:'unknown',stage:'completed'},{id,stage:'offered'},{id,stage:null}])assert.equal(normalize(bad),undefined);
 for(const stage of ['accepted','observed','completed'])assert.deepEqual(normalize({id,stage,unsafe:'discarded'}),{id,stage});
 const v1={version:1,position:pose(npc).position,view:'third',worldMinute:625,hero:'magic-akari',villageRequest:'inspected',discoveries:['inscription','lookout']};
 const raw=JSON.stringify(v1),old=parseFantasiaSave(raw);assert.equal(old.wayforkRequest,undefined);
 assert.deepEqual(parseFantasiaSave(JSON.stringify({...v1,wayforkRequest:{id:'forged',stage:'completed'}})),old);
 let store=raw,fail=false;
 const original=globalThis.localStorage;
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:key=>{assert.equal(key,FANTASIA_SAVE_KEY);return store;},
  setItem:(key,value)=>{assert.equal(key,FANTASIA_SAVE_KEY);if(fail)throw Error('quota');store=value;},
 }});
 try{
  const saved=writeOwnedFantasiaSave({...old,wayforkRequest:{id,stage:'observed'}},raw);assert.equal(saved.status,'saved');
  assert.deepEqual(parseFantasiaSave(store),{...old,wayforkRequest:{id,stage:'observed'}});
  assert.equal(writeOwnedFantasiaSave({...old,wayforkRequest:{id,stage:'completed'}},raw).status,'foreign');
  fail=true;
  assert.equal(writeOwnedFantasiaSave({...old,wayforkRequest:{id,stage:'completed'}},store).status,'failed');
  assert.equal(parseFantasiaSave(store).wayforkRequest.stage,'observed');
 }finally{Object.defineProperty(globalThis,'localStorage',{configurable:true,value:original});}
 console.log('PASS existing fork, movement/range/ground gates, ordered optional request, abandon, strict v1 normalization, original fields, quota and foreign protection');
}finally{await vite.close();}
