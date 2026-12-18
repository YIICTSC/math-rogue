import assert from 'node:assert/strict';
import { buildPalette } from '../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import { ROOMS,movingPlatformAt } from '../src/mini-games/re-chronicle/world.ts';
import { ROOFTOP_MARKET_ROOMS as ids,ROOFTOP_MARKET_GEOMETRY as local,ROOFTOP_MARKET_STALLS as stalls } from '../src/mini-games/re-chronicle/rooftopMarketRooms.ts';
import { buildRooftopMarket as bake,drawRooftopMarket as draw,rooftopMarketRamps as ramps } from '../src/mini-games/re-chronicle/renderRooftopMarket.js';
buildPalette({ramps});
function trace(id,point,w,tick,motion){
 const calls=[],context=k=>new Proxy({}, {get:(_,f)=>f==='style'?()=>context(k):(...a)=>calls.push([k,f,a])});
 draw({batch:context('batch'),fx:context('fx'),addLight:v=>calls.push(['light',null,v])},
  {progress:{room:id,belfryMemory:true},player:point,tick,camera:Math.max(0,point.x-w/2),cameraY:Math.max(0,point.y-200)},w,motion);
 return calls;
}
for(const id of ids){
 const room=ROOMS[id]??local[id],scene=bake(id,640,360);
 assert.equal(scene.layers.length,5);
 for(const [w,motion] of [[336,false],[640,true]])for(const q of [...room.passages.map(d=>d.at),room.save,...stalls[id]]){
  const out=trace(id,q,w,140,motion);
  if(q===room.save)assert(out.some(([k,f,a])=>k==='light'&&a.x===q.x&&a.y===q.y-22),id+' save beacon');
  else if(stalls[id].includes(q))assert(out.some(([k,f,a])=>k==='light'&&a.x===q.x&&a.y===q.y-46),id+' stall marker');
  else assert(out.some(([k,f,a])=>k==='batch'&&f==='poly'&&a[0][0][0]===q.x-21&&a[0][0][1]===q.y),id+' door marker');
  if(!motion)assert(!out.some(([k,f])=>k==='fx'&&f==='rect'));
 }
}
const id='clothSailRoof',ferry=local[id].movingPlatforms[0];
for(const tick of [0,39,74,131,213,376,474]){
 const [x,y,w]=movingPlatformAt(ferry,tick);
 assert(trace(id,{x:x+w/2,y},336,tick,false).some(([k,f,a])=>k==='batch'&&f==='rect'&&a[0]===x&&a[1]===y&&a[2]===w),'physical sail ferry alignment '+tick);
}
console.log('PASS: 6 original five-layer dawn-market bakes, mobile and wide markers, reduced motion and seven aligned ferry frames.');
