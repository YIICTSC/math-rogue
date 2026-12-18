import assert from 'node:assert/strict';
import {createChronicle,stepChronicle,neutralInput,interactionAt} from '../src/mini-games/re-chronicle/simulation.ts';
import {newChronicleProgress,ROOM_IDS,ROUTE_IDS} from '../src/mini-games/re-chronicle/save.ts';
import {ROOMS,movingPlatformAt,canUsePassage} from '../src/mini-games/re-chronicle/world.ts';
import {FLUME_REACH_ROOMS,FLUME_REACH_ROUTES,FLUME_REACH_GEOMETRY,FLUME_REACH_CONNECTORS,LOCK_CAISSON,flumePassagesAt,flumeWaterSurface,isFlumeWater} from '../src/mini-games/re-chronicle/flumeReachRooms.ts';
for(const id of FLUME_REACH_ROOMS)assert(ROOM_IDS.includes(id));
for(const id of FLUME_REACH_ROUTES)assert(ROUTE_IDS.includes(id));
const supports=(room,{x,y})=> ((room.floorSegments??[[0,room.width]]).some(([a,w])=>y===room.floor&&x>=a+9&&x<=a+w-9)||
 [...room.platforms,...room.oneWayPlatforms??[]].some(([a,b,w])=>y===b&&x>=a+9&&x<=a+w-9));
for(const [id,r] of Object.entries(FLUME_REACH_GEOMETRY)){
 assert(supports(r,r.save)&&!isFlumeWater(id,r.save,0),id+' dry checkpoint');
 for(const p of r.passages){
  assert(supports(r,p.at),p.link+' base exit');
  assert(supports(ROOMS[p.to],p.spawn),p.link+' base arrival');
  assert(ROOMS[p.to].passages.some(back=>back.to===id&&back.link===p.link),p.link+' return');
 }
}
for(const [id,p] of Object.entries(FLUME_REACH_CONNECTORS)){
 assert(ROOMS[id].passages.some(a=>a.link===p.link));
 assert(supports(ROOMS[id],p.at)&&supports(ROOMS[p.to],p.spawn));
}
for(let tick=0;tick<960;tick++){
 const y=movingPlatformAt(LOCK_CAISSON,tick)[1];
 assert.equal(flumeWaterSurface('countertideLock',tick).y,y);
 const gate=flumePassagesAt('countertideLock',ROOMS.countertideLock.passages,tick).find(p=>p.link==='floatingSluice');
 const back=flumePassagesAt('spillwayCistern',ROOMS.spillwayCistern.passages,tick).find(p=>p.link==='floatingSluice');
 assert.equal(gate.at.y,y);assert.equal(back.spawn.y,y);
}
function game(room,view){
 const save=newChronicleProgress();
 for(const k of Object.keys(save))if(typeof save[k]==='boolean')save[k]=true;
 Object.assign(save,{hero:'ronin',room,visited:ROOM_IDS.filter(id=>!FLUME_REACH_ROOMS.includes(id)),relays:3,forgeValves:3,boundaryMirrors:3});
 const g=createChronicle(save,view),p=()=>g.player;
 const tick=(keys={})=>stepChronicle(g,{...neutralInput,...keys});
 const where=()=>JSON.stringify([g.progress.room,p().x,p().y,g.tick]);
 const wait=(fn,limit=600,keys={})=>{for(let i=0;i<limit&&!fn();i++)tick(keys);assert(fn(),where()+' wait');};
 const walk=(x,keys={})=>{for(let i=0;i<1100&&Math.abs(x-p().x)>=4;i++)tick({direction:Math.sign(x-p().x),...keys});assert(Math.abs(x-p().x)<4,where()+' walk to '+x);for(let i=0;i<6;i++)tick(keys);};
 const jump=(x,y)=>{tick({jump:true,heldJump:true,direction:Math.sign(x-p().x)});for(let i=0;i<120;i++){
  tick({heldJump:i<28,direction:Math.abs(x-p().x)>3?Math.sign(x-p().x):0});
  if(Math.abs(x-p().x)<12&&p().grounded&&p().y===y)return;
 }assert.fail(where()+' jump '+x+','+y);};
 const door=(link,to,keys={})=>{
  const exit=flumePassagesAt(g.progress.room,ROOMS[g.progress.room].passages,g.tick).find(d=>d.link===link);
  walk(exit.at.x,keys);
  assert.equal(interactionAt(g),'passage',where()+' '+link);
  tick({interact:true,...keys});assert.equal(g.progress.room,to,where()+' '+link);
 };
 return {g,tick,wait,walk,jump,door,p,where};
}
// A student arriving from the old weir reaches the lower mudflat, then surfaces at the east bank.
const t=game('oreWeir',336);
t.door('saltpanEscape','saltglassBasin');assert.equal(t.p().y,580);
t.walk(1055,{dive:true});t.wait(()=>t.p().swimming,120,{dive:true});
t.wait(()=>t.p().y<536,140,{heldJump:true});t.jump(1119,490);
t.door('spillwayGarden','spillwayCistern');
t.walk(150);t.jump(167,472);t.jump(204,422);t.jump(150,372);t.jump(122,323);t.jump(109,272);
t.door('floatingSluice','countertideLock');
// On returning the actor is on the caisson, not snapped to a static high/low marker.
assert.equal(t.p().y,movingPlatformAt(LOCK_CAISSON,t.g.tick)[1]);
t.wait(()=>t.p().y===322,550);assert(t.g.cameraY<360);
t.door('floatingSluice','spillwayCistern');
t.door('floatingSluice','countertideLock');
t.wait(()=>t.p().y===582,550);t.door('caissonApproach','rainGaugeDock');
// Travel into the submerged branch, keeping the lower route physically different from the dry wharf.
t.walk(883);t.walk(686,{dive:true});t.wait(()=>t.p().y===560,140,{dive:true});
assert(t.p().swimming);const air=t.p().air;
for(let i=0;i<90;i++)t.tick({dive:true});
assert.equal(t.p().air,air,'existing Tide Breath protects the optional submerged route');
t.door('siltSiphon','bellmouthDrain',{dive:true});t.walk(95);assert.equal(interactionAt(t.g),'rest');
t.tick({interact:true});assert(t.g.saveNeeded);
// Traverse dry switchbacks from the lower drain into the middle of the spillway;
// timing is not required because each ledge stays solid, even as the drain fills.
for(const [approach,x,y] of [[115,160,875],[214,250,829],[280,318,783],[389,426,735],[462,498,688],
 [489,459,640],[431,394,596],[320,286,549],[238,198,501],[271,310,454],[372,412,408],
 [420,466,362],[404,369,316],[302,267,270],[195,150,224]]){
 t.walk(approach);t.jump(x,y);
}
t.door('cisternOverflow','spillwayCistern');assert.equal(t.p().y,386);
t.door('cisternOverflow','bellmouthDrain');
t.walk(777);t.wait(()=>t.p().y===920,240);
t.door('siltSiphon','rainGaugeDock');
t.walk(529,{dive:true});t.wait(()=>t.p().y<=505,180,{heldJump:true});
t.walk(493,{heldJump:true});t.wait(()=>t.p().grounded&&t.p().y===510,150);
t.jump(433,458);t.door('tideStaffGate','tideMarkFlume');
t.door('tideStaffGate','rainGaugeDock');
assert(FLUME_REACH_ROOMS.every(id=>t.g.progress.visited.includes(id)));
// The dry upper wharf is an alternative to getting wet. Traverse without using double jump, dash or magic.
const u=game('rainGaugeDock',640);
u.walk(404);u.jump(452,412);u.walk(536);u.jump(593,382);u.walk(754);u.walk(905);u.walk(968);
u.wait(()=>u.p().y===458,120);u.door('caissonApproach','countertideLock');
assert(!u.p().swimming);
assert(!canUsePassage({...u.g.progress,tideBreath:false},FLUME_REACH_CONNECTORS.oreWeir));
console.log('PASS: five real flume rooms, two old annex gateways, caisson return at current tide, underwater and dry land routes, full drain ascent, dry rest and backtracking.');
