import assert from 'node:assert/strict';
import {buildPalette} from '../.agents/skills/pixelcore/assets/engine/pixelcore.js';
import {THEATRE_GEOMETRY as local} from '../src/mini-games/re-chronicle/mirrorTheatreRooms.ts';
import {ROOMS,movingPlatformAt} from '../src/mini-games/re-chronicle/world.ts';
import {buildMirrorTheatre as bake,drawMirrorTheatre as draw,theatreRoomIds as ids,theatreRamps as ramps} from '../src/mini-games/re-chronicle/renderMirrorTheatre.js';
buildPalette({ramps});
const trace=(id,camera,cameraY,w,tick,motion,player,visited=ids)=>{
 const calls=[];const chute=k=>new Proxy({}, {get:(_,f)=>f==='style'?()=>chute(k):(...a)=>calls.push([k,f,a])});
 draw({batch:chute('batch'),fx:chute('fx'),addLight:v=>calls.push(['light',null,v])},{progress:{room:id,visited,discovered:[],belfryMemory:true},player,tick,camera,cameraY},w,motion);return calls;
};
for(const id of ids){const room=ROOMS[id]??local[id],scene=bake(id,640,360);assert.equal(scene.layers.length,5);
 for(const [w,motion] of [[336,false],[640,true]])for(const q of [...room.passages.map(d=>d.at),room.save]){
 const out=trace(id,Math.max(0,q.x-w/2),Math.max(0,q.y-220),w,140,motion,q);
 if(q===room.save)assert(out.some(([k])=>k==='light'),id+' lamp');
 else assert(out.some(([k,f,a])=>k==='batch'&&f==='poly'&&a[0][0][0]===q.x-20&&a[0][0][1]===q.y),id+' open door');
 if(!motion){const again=trace(id,Math.max(0,q.x-w/2),Math.max(0,q.y-220),w,310,false,q);assert.deepEqual(out.filter(([k])=>k==='fx'),again.filter(([k])=>k==='fx'),id+' still light in reduced motion');}
 }}
const liftId='trapdoorCellar',platform=local[liftId].movingPlatforms[0];
for(const tick of [0,42,89,162,216,337,459]){
 const [x,y,v]=movingPlatformAt(platform,tick),out=trace(liftId,x-55,y-150,336,tick,false,{x,y});
 assert(out.some(([k,f,a])=>k==='batch'&&f==='rect'&&a[0]===x&&a[1]===y&&a[2]===v),'synchronized moving deck '+tick);}
const away=trace('goboBridge',1210,130,640,130,true,{x:1231,y:315}),near=trace('goboBridge',1210,130,640,130,true,{x:1460,y:315});
const shows=events=>events.some(([k,f,a])=>k==='batch'&&f==='poly'&&a[0][0][0]===1440);assert(!shows(away)&&shows(near),'concealed curtain resolves at arm’s length');

console.log('PASS: 7 original theatre scene bakes; 5 depth layers each; mobile + wide gate/rest controls, accessibility mode and 7 synchronized lift frames.');

