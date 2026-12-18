import assert from 'node:assert/strict';
import {createChronicle,interactionAt,neutralInput,stepChronicle} from '../src/mini-games/re-chronicle/simulation.ts';
import {ROOM_IDS,ROUTE_IDS,newChronicleProgress} from '../src/mini-games/re-chronicle/save.ts';
import {ROOMS,canUsePassage} from '../src/mini-games/re-chronicle/world.ts';
import {STARWIND_ROOMS,STARWIND_ROUTES,STARWIND_GEOMETRY,STARWIND_CONNECTORS,canOpenStarwind} from '../src/mini-games/re-chronicle/starwindLighthouseRooms.ts';

assert(STARWIND_ROOMS.every(id=>ROOM_IDS.includes(id)));
assert(STARWIND_ROUTES.every(id=>ROUTE_IDS.includes(id)));
const footing=(at,room)=>{
 const {x,y}=at;
 if(x<10||x>room.width-10||y<32||y>=(room.height??360))return false;
 const safe=([l,w])=>x>=l+9&&x<=l+w-9;
 return (room.floor===y&&(room.floorSegments??[[0,room.width]]).some(safe))||
  [...room.platforms,...room.oneWayPlatforms??[]].some(([l,top,w])=>top===y&&safe([l,w]));
};
for(const [id,room] of Object.entries(STARWIND_GEOMETRY)){
 assert(footing(room.save,room),id+' safe rest');
 for(const door of room.passages){
  assert(footing(door.at,room),door.link+' feet');
  assert(footing(door.spawn,ROOMS[door.to]),door.link+' arrival');
  assert(ROOMS[door.to].passages.find(p=>p.to===id&&p.link===door.link),door.link+' reciprocal');
  assert(Math.abs(room.save.x-door.at.x)>73||Math.abs(room.save.y-door.at.y)>42,door.link+' rest and portal must not overlap');
 }
}
for(const [id,door] of Object.entries(STARWIND_CONNECTORS)){
 assert(footing(door.at,ROOMS[id]),id+' doorway');
 assert(footing(door.spawn,ROOMS[door.to]),id+' arrival');
}

const setup={...newChronicleProgress()};
for(const [k,v] of Object.entries(setup))if(typeof v==='boolean')setup[k]=true;
Object.assign(setup,{room:'windseedLoft',hero:'ronin',relays:3,forgeValves:3,boundaryMirrors:3,visited:ROOM_IDS.filter(id=>!STARWIND_ROOMS.includes(id)),discovered:ROUTE_IDS.filter(id=>!STARWIND_ROUTES.includes(id))});
assert(!canUsePassage({...setup,belfryMemory:false},STARWIND_CONNECTORS.windseedLoft));
assert(!canUsePassage(setup,STARWIND_CONNECTORS.summitRelay));
assert(!canOpenStarwind(setup,'starwindCharge'));

function rig(progress,width=640){
 const g=createChronicle(progress,width);
 const step=(input={})=>stepChronicle(g,{...neutralInput,...input});
 const walk=(x,n=650)=>{
  for(let i=0;i<n&&Math.abs(g.player.x-x)>4;i++)step({direction:Math.sign(x-g.player.x)});
  assert(Math.abs(g.player.x-x)<7,`${g.progress.room}: walk ${x} from ${g.player.x},${g.player.y}`);
  for(let i=0;i<6;i++)step();
 };
 const jump=(x,y,double=false)=>{
  step({jump:true,heldJump:true,direction:Math.sign(x-g.player.x)});
  for(let i=0;i<80;i++){
   step({direction:Math.abs(g.player.x-x)>4?Math.sign(x-g.player.x):0,heldJump:i<32,jump:double&&i===15});
   if(Math.abs(g.player.x-x)<=12&&g.player.y===y&&g.player.grounded)return;
  }
  throw new Error(`${g.progress.room}: failed jump to ${x},${y}, got ${g.player.x},${g.player.y}`);
 };
 const stairs=steps=>{for(const [start,x,y,double] of steps){walk(start);jump(x,y,double);}};
 const door=(id,to)=>{
  const {at}=ROOMS[g.progress.room].passages.find(p=>p.link===id);
  walk(at.x);
  assert(Math.abs(g.player.y-at.y)<27,`${id}: y=${g.player.y} vs ${at.y}`);
  assert.equal(interactionAt(g),'passage',id);
  step({interact:true});assert.equal(g.progress.room,to,id);
 };
 const wait=(predicate,n,label)=>{
  for(let i=0;i<n&&!predicate();i++)step();
  assert(predicate(),label);
 };
 return {g,step,walk,jump,stairs,door,wait};
}

const route=rig(setup,336);
route.stairs([[539,590,463],[663,726,419],[791,852,375],[919,981,331],[1059,1138,289],[1193,1270,250]]);
route.door('greenhouseBeaconGate','starwindApron');
route.stairs([[1211,1281,372],[1330,1410,332],[1474,1543,288]]);
route.door('lensCauseway','lensGarden');
route.stairs([[1540,1602,493],[1651,1700,449],[1679,1633,371,true],[1700,1760,326],[1782,1840,304]]);
route.door('bellwellStair','gustBellwell');
route.walk(368);
route.wait(()=>route.g.player.y<=265,570,'Windbell cage rising');
route.stairs([[421,474,263],[573,633,239],[704,752,216]]);
route.door('lighthouseRise','starwindLantern');
const lowCamera=route.g.cameraY;
route.walk(382);
route.wait(()=>route.g.player.y<=279,850,'the very high starwind lift should reach the catwalk');
assert(route.g.cameraY<lowCamera-750,'camera tracks a true large ascent');
route.stairs([[439,521,278],[600,671,245],[748,813,213]]);
route.door('skywatchBridge','skywatchLedge');
route.stairs([[297,345,475],[426,495,431],[577,640,389],[721,789,344],[857,921,316]]);
route.walk(1193);
route.wait(()=>route.g.player.y===354,65,'middle resting ledge');
route.walk(1320);
route.wait(()=>route.g.player.y===393,65,'middle descending ledge');
route.stairs([[1391,1444,348],[1518,1587,306],[1630,1705,280]]);
assert(canOpenStarwind(route.g.progress,'starwindSummit'));
route.door('summitBeaconReturn','summitRelay');
route.door('summitBeaconReturn','skywatchLedge');

// A long missed landing reaches a real safety floor and never soft-locks.
route.walk(1815);route.wait(()=>route.g.player.y===520,190,'skywatch fallback floor');
route.door('skywatchBridge','starwindLantern');
route.walk(1037);route.wait(()=>route.g.player.y===1249,240,'failed lighthouse jumps return to the service floor');
route.walk(207);assert.equal(interactionAt(route.g),'rest');route.step({interact:true});assert(route.g.saveNeeded);
route.door('batteryBypass','signalBattery');
route.door('maintenanceSill','starwindApron');
assert(STARWIND_ROOMS.every(id=>route.g.progress.visited.includes(id)));

const battery=rig({...setup,room:'signalBattery'});
battery.stairs([[920,978,493],[1037,1100,450],[1158,1224,406],[1262,1328,360]]);
battery.walk(1326);battery.step({interact:true});
assert.equal(battery.g.progress.room,'signalBattery','backup signal blocked when Windbell not visited');
battery.walk(1410);battery.wait(()=>battery.g.player.y===538,100,'battery service floor');
battery.door('batteryTrench','lensGarden');
battery.door('batteryTrench','signalBattery');
console.log('PASS: six lighthouse rooms, nine reciprocal links with real greenhouse/summit anchors; climbs, lifts, falls, checkpoint, locked and unlocked circuit.');
