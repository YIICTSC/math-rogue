import assert from 'node:assert/strict';
import {createChronicle,interactionAt,neutralInput,stepChronicle} from '../src/mini-games/re-chronicle/simulation.ts';
import {ROOM_IDS,ROUTE_IDS,newChronicleProgress} from '../src/mini-games/re-chronicle/save.ts';
import {ROOMS,canUsePassage,movingPlatformAt} from '../src/mini-games/re-chronicle/world.ts';
import {STARPORT_ROOMS,STARPORT_ROUTES,STARPORT_GEOMETRY,STARPORT_CONNECTORS,canOpenStarportTide} from '../src/mini-games/re-chronicle/lostStarportRooms.ts';

assert(STARPORT_ROOMS.every(id=>ROOM_IDS.includes(id)));
assert(STARPORT_ROUTES.every(id=>ROUTE_IDS.includes(id)));
const footing=(at,room)=>{
 const {x,y}=at;
 if(x<10||x>room.width-10||y<32||y>=(room.height??360))return false;
 const safe=([l,w])=>x>=l+9&&x<=l+w-9;
 return (room.floor===y&&(room.floorSegments??[[0,room.width]]).some(safe))||
  [...room.platforms,...room.oneWayPlatforms??[]].some(([l,top,w])=>top===y&&safe([l,w]));
};
for(const [id,room] of Object.entries(STARPORT_GEOMETRY)){
 assert(footing(room.save,room),id+' safe rest');
 for(const door of room.passages){
  assert(footing(door.at,room),door.link+' feet');
  assert(footing(door.spawn,ROOMS[door.to]),door.link+' arrival');
  assert(ROOMS[door.to].passages.find(p=>p.to===id&&p.link===door.link),door.link+' reciprocal');
  assert(Math.abs(room.save.x-door.at.x)>73||Math.abs(room.save.y-door.at.y)>42,door.link+' rest and portal must not overlap');
 }
}
for(const [id,door] of Object.entries(STARPORT_CONNECTORS)){
 assert(footing(door.at,ROOMS[id]),id+' doorway');
 assert(footing(door.spawn,ROOMS[door.to]),id+' arrival');
}

const setup={...newChronicleProgress()};
for(const [k,v] of Object.entries(setup))if(typeof v==='boolean')setup[k]=true;
Object.assign(setup,{room:'mooringArrival',hero:'ronin',relays:3,forgeValves:3,boundaryMirrors:3,visited:ROOM_IDS.filter(id=>!STARPORT_ROOMS.includes(id)),discovered:ROUTE_IDS.filter(id=>!STARPORT_ROUTES.includes(id))});
const marketEntry=Object.entries(ROOMS).find(([id,room])=>id!=='mooringArrival'&&room.passages.some(p=>p.link==='marketStarportGate'&&p.to==='mooringArrival'));
assert(marketEntry,'a physical market room must enter the starport');
const marketRoom=marketEntry[0],marketGate=marketEntry[1].passages.find(p=>p.link==='marketStarportGate');
assert(footing(marketGate.at,marketEntry[1]),'market entry must have valid standing feet');
assert(!canUsePassage({...setup,belfryMemory:false},marketGate));
assert(!canUsePassage(setup,STARPORT_CONNECTORS.tidalVault));
assert(!canOpenStarportTide(setup));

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

const high=rig({...setup,room:'mooringArrival'},336);
high.door('marketStarportGate',marketRoom);
high.door('marketStarportGate','mooringArrival');
high.door('mooringChart','compassQuay');
high.stairs([[356,416,506],[477,543,462],[625,697,420],[777,840,378],[930,1004,341]]);
high.walk(1339);high.wait(()=>high.g.player.y===355,68,'quay middle shelf');
high.walk(1455);high.wait(()=>high.g.player.y===394,68,'quay lower high shelf');
high.stairs([[1658,1735,348]]);
high.door('quayRigging','halyardSpire');
const lowCam=high.g.cameraY;
high.walk(365);high.wait(()=>high.g.player.y<=237,880,'halyard lift reaches signal deck');
assert(high.g.cameraY<lowCam-730);
high.stairs([[415,503,235],[612,686,220],[756,838,195]]);
high.door('mastChart','chartCabin');
high.walk(9);high.wait(()=>high.g.player.y===430,160,'chart west stair descends safely');
high.door('chartDrydock','severedDrydock');
const cradle=ROOMS.severedDrydock.movingPlatforms[0];
high.walk(704);
high.wait(()=>movingPlatformAt(cradle,high.g.tick)[0]===cradle.from.x,570,'cradle at the west dry dock');
high.walk(730);high.wait(()=>high.g.player.x>=1328,485,'cradle crossing');
high.stairs([[1357,1404,547],[1460,1514,500],[1577,1647,444]]);
assert(canOpenStarportTide(high.g.progress));
high.door('tidalAstrolabeReturn','tidalVault');
high.door('tidalAstrolabeReturn','severedDrydock');
high.walk(1537);high.wait(()=>high.g.player.y===500,105,'tidal return to side ladder');
high.walk(1645);high.wait(()=>high.g.player.y===610,120,'rail floor under the catwalk');
high.door('drydockWake','starwakeExchange');
high.door('starportFinalGate','atriumCrossing');
high.door('starportFinalGate','starwakeExchange');

const low=rig({...setup,room:'mooringArrival',hero:'akari'});
low.door('mooringChart','compassQuay');
low.walk(580);
const tug=ROOMS.compassQuay.movingPlatforms[0];
low.wait(()=>movingPlatformAt(tug,low.g.tick)[0]===tug.from.x,560,'tug comes to the west berth');
low.walk(615);low.wait(()=>low.g.player.x>=1244,480,'tug crossing');
low.door('quayDive','ballastHold');
low.door('ballastCrane','severedDrydock');
assert(!canOpenStarportTide(low.g.progress),'cannot enter old vault via ballast until the chart room is visited');
low.door('chartDrydock','chartCabin');

const fallback=rig({...setup,room:'compassQuay',hero:'ren'});
fallback.walk(578);fallback.wait(()=>movingPlatformAt(tug,fallback.g.tick)[0]>781,545,'wait until the tug leaves to check recovery');
fallback.walk(634);fallback.wait(()=>fallback.g.player.y===581,180,'basin recovery without resetting');
fallback.stairs([[735,793,560],[854,921,529],[992,1057,506],[1112,1176,483]]);
fallback.walk(1285);fallback.wait(()=>fallback.g.player.y===550,135,'recover on right quay floor');
fallback.door('quayDive','ballastHold');

const through=new Set([...high.g.progress.visited,...low.g.progress.visited,...fallback.g.progress.visited]);
for(const id of STARPORT_ROOMS)assert(through.has(id),id+' actually entered');
console.log('PASS: 7 real Starport rooms, three heroes, held ships/lifts, fall recovery, locked/open tidal loop and reciprocal end route.');
