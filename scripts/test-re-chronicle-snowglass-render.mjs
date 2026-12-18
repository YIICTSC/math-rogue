import assert from 'node:assert/strict';
import {buildPalette} from '../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import {SNOWGLASS_GEOMETRY} from '../src/mini-games/re-chronicle/snowglassRooms.ts';
import {ROOMS,movingPlatformAt} from '../src/mini-games/re-chronicle/world.ts';
import {buildSnowglass,drawSnowglass,snowglassRoomIds,snowglassRamps} from '../src/mini-games/re-chronicle/renderSnowglass.js';
buildPalette({ramps:snowglassRamps});
for(const id of snowglassRoomIds){
 const r=ROOMS[id]??SNOWGLASS_GEOMETRY[id],s=buildSnowglass(id,640,360);
 assert.equal(s.layers.length,5);
 for(const [w,motion] of [[336,false],[640,true]]){
  for(const q of [...r.passages.map(d=>d.at),r.save]){
   const calls=[];const chute=k=>new Proxy({}, {get:(_,f)=>f==='style'?()=>chute(k):(...a)=>calls.push([k,f,a])});
   drawSnowglass({batch:chute('batch'),fx:chute('fx'),addLight:(v)=>calls.push(['light',null,v])},{progress:{room:id,starChart:true,belfryMemory:true,visited:['starwindLantern','skywatchLedge'],discovered:[]},tick:120,camera:Math.max(0,q.x-w/2),cameraY:Math.max(0,q.y-200)},w,motion);
   if(q===r.save)assert(calls.some(([k])=>k==='light'));
   else assert(calls.some(([k,f,a])=>k==='batch'&&f==='poly'&&a[0][0][0]===q.x-20&&a[0][0][1]===q.y),id+' visible doorway');
   if(!motion)assert(!calls.some(([k,f])=>k==='fx'&&f==='rect'));
  }
 }
}
for(const tick of [0,68,137,205,274,411,547]){
 const m=SNOWGLASS_GEOMETRY.kiteViaduct.movingPlatforms[0],[x,y,w]=movingPlatformAt(m,tick),calls=[];
 const b=new Proxy({},{get:(_,k)=>k==='style'?()=>b:(...a)=>calls.push([k,a])});
 drawSnowglass({batch:b,fx:b,addLight(){}},{progress:{room:'kiteViaduct'},camera:x-40,cameraY:100,tick},336,false);
 assert(calls.some(([k,a])=>k==='rect'&&a[0]===x&&a[1]===y&&a[2]===w),'deck agrees with real moving support');
}
console.log('PASS: seven original five-layer snowglass bakes, visible route frames, rest lights, reduced motion and seven exact cable phases.');

