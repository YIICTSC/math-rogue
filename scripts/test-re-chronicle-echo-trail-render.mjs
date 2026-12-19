import assert from 'node:assert/strict';
import {buildPalette} from '../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import {buildEchoTrail,drawEchoTrail,echoTrailRamps} from '../src/mini-games/re-chronicle/renderEchoTrail.js';
import {ECHO_TRAIL_ROOMS,ECHO_TRAIL_ROUTES,ECHO_TRAIL_MIRRORS,ECHO_TRAIL_CONNECTIONS,echoTrailDecks} from '../src/mini-games/re-chronicle/echoTrail.ts';
buildPalette({ramps:echoTrailRamps});
function draw(probe,progress,motion=false,width=640){
 const calls=[],lane=k=>new Proxy({}, {get:(_p,key)=>key==='style'?()=>lane(k):(...a)=>calls.push([k,key,a])});
 drawEchoTrail({batch:lane('batch'),fx:lane('fx'),addLight:v=>calls.push(['light','add',v])},
  {progress,camera:Math.max(0,probe.x-width/2),cameraY:Math.max(0,probe.y-155),tick:50},width,motion);
 return calls;
}
const core=['bellHomeLanding','turntableLoft','lampwaterChannel','crossingArchive'];
for(const room of ECHO_TRAIL_ROOMS){
 const scene=buildEchoTrail(room,640,360);assert.equal(scene.layers.length,5);
 const p={room,daybreak:true,belfryMemory:true,visited:[...core,room],discovered:[]},m=ECHO_TRAIL_MIRRORS[room];
 for(const active of [true,false]){
  const progress={...p,echoTrail:{turned:active?[room]:[]}};
  const [x,y,width,h]=echoTrailDecks(progress)[0];
  const geometry=draw({x:x+width/2,y},progress,false,336);
  assert(geometry.some(([k,f,a])=>k==='batch'&&f==='rect'&&a[0]===x&&a[1]===y&&a[2]===width&&a[3]===h),'real supporting deck rendered');
  const mirror=draw(m,progress);
  assert(mirror.some(([k,f,a])=>k==='light'&&a.x===m.x),'mirror remains visible in both faces');
  if(active)assert(draw(m,progress,true).filter(([k,f])=>k==='fx'&&f==='rect').length>mirror.filter(([k,f])=>k==='fx'&&f==='rect').length,'ambient flecks obey motion preference');
 }
}
const door=ECHO_TRAIL_CONNECTIONS.bellHomeLanding.at;
const base={room:'bellHomeLanding',daybreak:true,belfryMemory:true,visited:core,discovered:[]};
const hasDoor=(out,at=door)=>out.some(([k,f,a])=>k==='batch'&&f==='poly'&&a[0][0][0]===at.x-21&&a[0][0][1]===at.y);
assert(!hasDoor(draw(door,{...base,daybreak:false})));assert(hasDoor(draw(door,base)));
const archive=ECHO_TRAIL_CONNECTIONS.crossingArchive.at;
const returned={...base,room:'crossingArchive',visited:[...core,...ECHO_TRAIL_ROOMS],discovered:[...ECHO_TRAIL_ROUTES]};
assert(!hasDoor(draw(archive,returned),archive),'seal-free side door hidden');
assert(hasDoor(draw(archive,{...returned,echoTrail:{turned:[...ECHO_TRAIL_ROOMS],seal:true}}),archive),'sealed side door painted');
console.log('PASS E14 renderer: all three five-layer bakes, matching front/back support, mirror lights, reduced motion and closed-start visibility.');
