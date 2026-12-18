import assert from 'node:assert/strict';
import {createChronicle,interactionAt,neutralInput,stepChronicle} from '../src/mini-games/re-chronicle/simulation.ts';
import {ROOM_IDS,ROUTE_IDS,newChronicleProgress} from '../src/mini-games/re-chronicle/save.ts';
import {ROOMS,canUsePassage,movingPlatformAt} from '../src/mini-games/re-chronicle/world.ts';
import {CRAFT_ROOMS,CRAFT_ROUTES,CRAFT_GEOMETRY,CRAFT_CONNECTORS,canOpenCraftShortcut} from '../src/mini-games/re-chronicle/reverseCraftRooms.ts';

assert(CRAFT_ROOMS.every(id=>ROOM_IDS.includes(id)));
assert(CRAFT_ROUTES.every(id=>ROUTE_IDS.includes(id)));
const footing=(at,room)=>{
 const {x,y}=at;
 if(x<10||x>room.width-10||y<32||y>=(room.height??360))return false;
 const safe=([l,w])=>x>=l+9&&x<=l+w-9;
 return (room.floor===y&&(room.floorSegments??[[0,room.width]]).some(safe))||
  [...room.platforms,...room.oneWayPlatforms??[]].some(([l,top,w])=>top===y&&safe([l,w]));
};
for(const [id,room] of Object.entries(CRAFT_GEOMETRY)){
 assert(footing(room.save,room),id+' safe rest');
 for(const door of room.passages){
  assert(footing(door.at,room),door.link+' feet');
  assert(footing(door.spawn,ROOMS[door.to]),door.link+' arrival');
  assert(ROOMS[door.to].passages.find(p=>p.to===id&&p.link===door.link),door.link+' reciprocal');
  assert(Math.abs(room.save.x-door.at.x)>73||Math.abs(room.save.y-door.at.y)>42,door.link+' rest and portal must not overlap');
 }
}
for(const [id,door] of Object.entries(CRAFT_CONNECTORS)){
 assert(footing(door.at,ROOMS[id]),id+' doorway');
 assert(footing(door.spawn,ROOMS[door.to]),id+' arrival');
}

const setup={...newChronicleProgress()};
for(const [k,v] of Object.entries(setup))if(typeof v==='boolean')setup[k]=true;
Object.assign(setup,{room:'afterimageStage',hero:'ronin',relays:3,forgeValves:3,boundaryMirrors:3,visited:ROOM_IDS.filter(id=>!CRAFT_ROOMS.includes(id)),discovered:ROUTE_IDS.filter(id=>!CRAFT_ROUTES.includes(id))});
assert(!canUsePassage({...setup,belfryMemory:false},CRAFT_CONNECTORS.afterimageStage));
assert(!canUsePassage(setup,CRAFT_CONNECTORS.clocktower));
assert(!canOpenCraftShortcut(setup,'craftLibrarySeal'));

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

const upper=rig(setup,336);
upper.door('workshopEntry','backstageFoundry');
upper.door('workbenchPass','papercutRun');
upper.stairs([[351,402,435],[494,551,390],[642,705,350],[769,841,335]]);
upper.walk(1035);
upper.stairs([[1111,1169,309],[1270,1335,272]]);
upper.walk(1730);upper.wait(()=>upper.g.player.y===306,75,'suspended papercut landing');
upper.walk(1837);upper.wait(()=>upper.g.player.y===339,75,'descending papercut landing');
upper.stairs([[1868,1933,302],[1984,2043,265]]);
upper.door('curtainLoom','weftShaft');
upper.walk(370);
const yBefore=upper.g.cameraY;
upper.wait(()=>upper.g.player.y<=280,725,'weft cage should rise to the gallery');
assert(upper.g.cameraY<yBefore-480);
upper.stairs([[422,482,278],[611,685,249],[739,790,223]]);
upper.door('textileGallery','enamelArchive');
upper.walk(9);upper.wait(()=>upper.g.player.y===580,230,'archive western landing has a safe fallback');
upper.walk(1553);upper.step({interact:true});assert.equal(upper.g.progress.room,'enamelArchive','the library gate does not skip the press');
upper.door('pressSouth','diePressHall');
upper.walk(1814);upper.wait(()=>upper.g.player.y===510,150,'die press east aisle');
upper.door('kilnFeed','shadowKiln');
upper.door('craftBookReturn','duskBindery');
upper.door('craftBookReturn','shadowKiln');
upper.stairs([[1225,1189,454,true]]);
upper.door('craftClockReturn','clocktower');
upper.door('craftClockReturn','shadowKiln');
upper.walk(945);upper.wait(()=>upper.g.player.y===520,155,'kiln south aisle');
upper.door('glazeBend','enamelArchive');
upper.walk(1642);upper.wait(()=>upper.g.player.y===580,130,'archive eastern landing safe');
upper.door('craftLibraryReturn','library');
upper.door('craftLibraryReturn','enamelArchive');
assert(CRAFT_ROOMS.every(id=>upper.g.progress.visited.includes(id)));

// A different hero reaches the kiln from the lower route before ever seeing the loom.
const low=rig({...setup,hero:'ren'});
low.door('workshopEntry','backstageFoundry');
low.door('workbenchPass','papercutRun');
low.door('offcutTrench','diePressHall');
low.walk(512);
const lift=ROOMS.diePressHall.movingPlatforms[0];
low.wait(()=>movingPlatformAt(lift,low.g.tick)[0]===lift.from.x,550,'find carriage at west dock');
low.walk(547);
low.wait(()=>low.g.player.x>1170,410,'carriage transports hero across the trench');
low.door('kilnFeed','shadowKiln');
assert(!canOpenCraftShortcut(low.g.progress,'craftClockSeal'));
low.door('craftBookReturn','duskBindery');

// Loom cage is a way to climb, not a character check. Akari may take all the fixed shelves.
const manual=rig({...setup,hero:'akari',room:'weftShaft'});
manual.stairs([[527,577,804],[658,726,758],[763,813,711],[745,680,664],[611,540,617],
 [598,672,569],[753,817,523],[754,679,477],[606,539,430],[596,678,384],
 [750,823,337],[748,673,290],[630,567,278],[625,682,249],[746,798,223]]);
manual.door('textileGallery','enamelArchive');
console.log('PASS: six genuine workshop rooms; high and low routes, controls across all three heroes, real lift and press, safe falls, gated library/clock tower shortcuts and book-stack return.');
