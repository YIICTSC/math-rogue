import assert from 'node:assert/strict';
import {buildPalette} from '../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import {isEchoRoute,ECHO_TRAIL_ROOMS,ECHO_TRAIL_ROUTES} from '../src/mini-games/re-chronicle/echoTrail.ts';
import {ROOMS,movingPlatformAt} from '../src/mini-games/re-chronicle/world.ts';
import {buildFinalWalkway,drawFinalWalkway,finalWalkwayRoomIds,finalWalkwayRamps} from '../src/mini-games/re-chronicle/renderFinalWalkway.js';
buildPalette({ramps:finalWalkwayRamps});
function trace(id,focus,tick,w,visited=finalWalkwayRoomIds,motion=false,extra={}){
 const calls=[];const api=k=>new Proxy({}, {get:(_,f)=>f==='style'?()=>api(k):(...a)=>calls.push([k,f,a])});
 drawFinalWalkway({batch:api('batch'),fx:api('fx'),addLight:v=>calls.push(['light',null,v])},
  {progress:{room:id,visited,discovered:[],belfryMemory:true,...extra},player:focus,tick,camera:Math.max(0,focus.x-w/2),cameraY:Math.max(0,focus.y-236)},w,motion);
 return calls;
}
const door=(out,x,y)=>out.some(([k,f,a])=>k==='batch'&&f==='poly'&&a[0][0][0]===x-21&&a[0][0][1]===y);
for(const id of finalWalkwayRoomIds){
 const room=ROOMS[id]; const scene=buildFinalWalkway(id,640,360);
 assert.equal(scene.layers.length,5);
 for(const [w,motion] of [[336,false],[640,true]]){
  for(const edge of room.passages){
    if(isEchoRoute(edge.link)){
      // Enabled reflection gates are painted only by drawEchoTrail; their
      // actual positive and locked draw cases are checked in echo-trail-render.
      const ready={daybreak:true,discovered:[...ECHO_TRAIL_ROUTES],echoTrail:{turned:[...ECHO_TRAIL_ROOMS],seal:true}};
      assert(!door(trace(id,edge.at,110,w,[...finalWalkwayRoomIds,...ECHO_TRAIL_ROOMS],motion,ready),edge.at.x,edge.at.y),edge.link+' has exactly one owner');
      continue;
    }
    assert(door(trace(id,edge.at,110,w,finalWalkwayRoomIds,motion),edge.at.x,edge.at.y),edge.link+' art at actual doorway');
    if(edge.requires==='walkwayCircuit')assert(!door(trace(id,edge.at,110,w,[],motion),edge.at.x,edge.at.y),edge.link+' concealed before actual circuit');
  }
  assert(trace(id,room.save,30,w).some(([k])=>k==='light'),id+' local rest lighting');
 }
 for(const p of room.movingPlatforms??[])for(const tick of [0,70,145,260,355,420,475]){
  const [x,y,width]=movingPlatformAt(p,tick);
  assert(trace(id,{x:x+width/2,y},tick,336).some(([k,f,a])=>k==='batch'&&f==='rect'&&a[0]===x&&a[1]===y&&a[2]===width),id+' exact moving platform paint at '+tick);
 }
}
console.log('PASS: seven PixelCore scene bakes, usable doors only, portrait and wide views, exact ferry and lift placement');
