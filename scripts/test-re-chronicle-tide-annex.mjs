import {isCrownRoom,isCrownRoute} from '../src/mini-games/re-chronicle/frostCrownRegistry.ts';
import assert from 'node:assert/strict';
import { createChronicle, interactionAt, neutralInput, stepChronicle } from '../src/mini-games/re-chronicle/simulation.ts';
import { ROOM_IDS, ROUTE_IDS, CHRONICLE_SAVE_KEY, readChronicleSave, writeChronicleSave, newChronicleProgress } from '../src/mini-games/re-chronicle/save.ts';
import { ROOMS, canUsePassage, movingPlatformAt } from '../src/mini-games/re-chronicle/world.ts';
import { isReachRoom, EXTRACTION_REACH_ROUTES } from '../src/mini-games/re-chronicle/phase40Registry.ts';
import { TIDE_ANNEX_CONNECTORS, TIDE_ANNEX_GEOMETRY, TIDE_ANNEX_ROOMS, TIDE_ANNEX_ROUTES, canOpenTideAnnexShortcut } from '../src/mini-games/re-chronicle/tideAnnexRooms.ts';

// This regression runs on an integrated candidate, against real controls, collision and moving platforms.
assert(TIDE_ANNEX_ROOMS.every(id=>ROOM_IDS.includes(id)));
assert(TIDE_ANNEX_ROUTES.every(id=>ROUTE_IDS.includes(id)));
const feetSafe=(p,room)=>p.x>10&&p.x<room.width-10&&p.y>32&&p.y<(room.height??360)&&
  (p.y===room.floor&&(room.floorSegments??[[0,room.width]]).some(([x,w])=>p.x>=x+9&&p.x<=x+w-9)||
  [...room.platforms,...room.oneWayPlatforms??[]].some(([x,y,w])=>p.y===y&&p.x>=x+9&&p.x<=x+w-9));

for(const [id, room] of Object.entries(TIDE_ANNEX_GEOMETRY)){
  assert(feetSafe(room.save,room),id+' checkpoint');
  for(const link of room.passages){
    assert(feetSafe(link.at,room),link.link+' doorway');
    assert(feetSafe(link.spawn,ROOMS[link.to]),link.link+' spawn');
    assert(ROOMS[link.to].passages.some(p=>p.link===link.link&&p.to===id),link.link+' reciprocal');
    assert(Math.abs(link.at.x-room.save.x)>74||Math.abs(link.at.y-room.save.y)>42,link.link+' not shadowed by checkpoint');
  }
}
for(const [id,link] of Object.entries(TIDE_ANNEX_CONNECTORS)){
  assert(ROOMS[id].passages.some(p=>p.link===link.link));
  assert(feetSafe(link.at,ROOMS[id]),link.link+' annex entry');
  assert(feetSafe(link.spawn,ROOMS[link.to]),link.link+' annex landing');
}

const seeded={...newChronicleProgress()};
for(const [key,value] of Object.entries(seeded))if(typeof value==='boolean')seeded[key]=true;
Object.assign(seeded,{room:'resonanceGallery',hero:'ronin',relays:3,forgeValves:3,boundaryMirrors:3,
  visited:ROOM_IDS.filter(id=>!isCrownRoom(id)&&!isReachRoom(id)&&!TIDE_ANNEX_ROOMS.includes(id)),
  discovered:ROUTE_IDS.filter(id=>!isCrownRoute(id)&&!EXTRACTION_REACH_ROUTES.includes(id)&&!TIDE_ANNEX_ROUTES.includes(id))});
assert(!canUsePassage({...seeded,belfryMemory:false},TIDE_ANNEX_CONNECTORS.resonanceGallery));
for(const omit of TIDE_ANNEX_ROOMS){
  assert(!canOpenTideAnnexShortcut({...seeded,visited:TIDE_ANNEX_ROOMS.filter(id=>id!==omit)}),omit+' is required for the loop');
}

function gameFrom(initial,width=640){
  const game=createChronicle(initial,width);
  const step=(input={})=>stepChronicle(game,{...neutralInput,...input});
  const walk=(x,limit=480)=>{
    for(let i=0;i<limit&&Math.abs(game.player.x-x)>4;i++)step({direction:Math.sign(x-game.player.x)});
    assert(Math.abs(game.player.x-x)<5,`${game.progress.room} walk toward ${x}, got (${game.player.x},${game.player.y})`);
    for(let i=0;i<6;i++)step();
  };
  const jump=(x,y,double=false)=>{
    step({jump:true,heldJump:true,direction:Math.sign(x-game.player.x)});
    for(let f=0;f<83;f++){
      step({direction:Math.abs(game.player.x-x)>4?Math.sign(x-game.player.x):0,jump:double&&f===15,heldJump:f<30});
      if(Math.abs(game.player.x-x)<10&&game.player.grounded&&game.player.y===y)return;
    }
    assert.fail(`${game.progress.room} jump toward ${x},${y}, got ${game.player.x},${game.player.y}`);
  };
  const door=(id,to)=>{
    const {at}=ROOMS[game.progress.room].passages.find(p=>p.link===id);
    walk(at.x);
    assert(Math.abs(game.player.y-at.y)<27,`${id}: y ${game.player.y} vs ${at.y}`);
    assert.equal(interactionAt(game),'passage',id);
    step({interact:true});
    assert.equal(game.progress.room,to,id);
  };
  const wait=(predicate,limit,message)=>{
    for(let i=0;i<limit&&!predicate();i++)step();
    assert(predicate(),message);
  };
  return {game,step,walk,jump,door,wait};
}

const tour=gameFrom(seeded,336);
tour.door('tideMarkGate','tideMarkFlume');
tour.walk(359);tour.jump(389,388);
for(const [start,x,y] of [[439,495,347],[550,611,308],[684,747,270],[815,883,240],[975,1012,240],[1182,1243,219],[1291,1359,219]]){
  tour.walk(start);
  if(y===240&&x===1012||y===219&&x===1359)tour.walk(x);else tour.jump(x,y);
}
tour.door('siltLift','siltShaft');
const before=tour.game.cameraY;
tour.walk(374);
tour.wait(()=>tour.game.player.y<261,690,'the freight lift fails to carry the player');
assert(tour.game.cameraY<before-450,'the real vertical camera follows the freight lift');
tour.walk(421);tour.jump(477,256);
tour.walk(593);tour.jump(661,224);
tour.walk(719);tour.jump(773,202);
tour.door('mineHead','lanternMine');
tour.walk(9);tour.wait(()=>tour.game.player.y===518,140,'the west mine has a safe drop to the rail');
tour.walk(1010);assert.equal(interactionAt(tour.game),'rest');
tour.step({interact:true});assert(tour.game.saveNeeded);
tour.door('mineTail','oreWeir');
assert(TIDE_ANNEX_ROOMS.every(id=>tour.game.progress.visited.includes(id)));
assert(canUsePassage(tour.game.progress,TIDE_ANNEX_CONNECTORS.tidalVault));
tour.walk(866);tour.wait(()=>tour.game.player.y===376,35,'upper path to middle sluice shelf');
tour.walk(727);tour.wait(()=>tour.game.player.y===421,35,'middle shelf approach');
tour.walk(650);tour.wait(()=>tour.game.player.y===466,35,'shortcut ledge');
tour.door('oreWeirReturn','tidalVault');
tour.door('oreWeirReturn','oreWeir');

const lower=gameFrom(seeded);
lower.door('tideMarkGate','tideMarkFlume');
lower.walk(634);
const westFloatX=game=>movingPlatformAt(TIDE_ANNEX_GEOMETRY.tideMarkFlume.movingPlatforms[0],game.tick)[0];
lower.wait(()=>westFloatX(lower.game)>792,495,'without boarding: west dock stays safe');
lower.walk(690);lower.wait(()=>lower.game.player.y===529,125,'missed ferry recovers on a silt basin landing');
lower.walk(754);lower.jump(809,489);lower.walk(843);lower.jump(871,483);
lower.walk(906);lower.jump(950,454);lower.walk(963);lower.jump(1013,430);
lower.door('flumeSluice','oreWeir');
assert(!canOpenTideAnnexShortcut(lower.game.progress));
lower.walk(451);lower.jump(492,507);lower.walk(540);lower.jump(598,466);lower.walk(663);
const beforeShortcut=lower.game.progress.room;
lower.step({interact:true});
assert.equal(lower.game.progress.room,beforeShortcut,'visited only via sluice: shortcut must stay closed');

const ferry=gameFrom(seeded);
ferry.door('tideMarkGate','tideMarkFlume');
ferry.walk(636);
ferry.wait(()=>westFloatX(ferry.game)===565,470,'wait for float dock');
ferry.walk(669);
ferry.wait(()=>ferry.game.player.x>=1000,400,'boarded float moves the player over channel');
assert(ferry.game.player.y===430);
ferry.door('flumeSluice','oreWeir');
ferry.door('flumeSluice','tideMarkFlume');
// A vault player who has only cleared the original story must see neither prompt nor map edge.
const oldVault = gameFrom({...seeded, room:'tidalVault'});
Object.assign(oldVault.game.player,TIDE_ANNEX_CONNECTORS.tidalVault.at);
oldVault.step({interact:true});
assert.equal(oldVault.game.progress.room,'tidalVault');
assert(!oldVault.game.progress.discovered.includes('oreWeirReturn'));
assert.notEqual(interactionAt(oldVault.game),'passage');
assert(!lower.game.progress.discovered.includes('oreWeirReturn'));
assert.equal(ROOM_IDS.filter(id=>!isCrownRoom(id)&&!isReachRoom(id)).length,30);
assert.deepEqual(Object.keys(ROOMS).sort(),[...ROOM_IDS].sort());
const memory=new Map();
Object.defineProperty(globalThis,'localStorage',{value:{
  getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)},configurable:true});
const decode=(save)=>{memory.set(CHRONICLE_SAVE_KEY, JSON.stringify(save));return readChronicleSave();};
for (const version of [18,19]){
  assert.deepEqual(decode({...seeded,version}),seeded,'old completed progression reads at version '+version);
  assert.equal(decode({...tour.game.progress,version}),null,'older saves cannot forge future rooms');
}
for(const g of [tour.game,lower.game,ferry.game]){
  assert(writeChronicleSave(g.progress));
  const restored=readChronicleSave();
  assert.deepEqual(restored,g.progress);
  const checkpoint=createChronicle(restored);
  assert.equal(checkpoint.progress.room,g.progress.room);
  assert.equal(checkpoint.player.y,ROOMS[g.progress.room].save.y);
}
assert.equal(decode({...seeded,version:20,discovered:[...seeded.discovered,'oreWeirReturn']}),null);
assert.equal(decode({...tour.game.progress,version:20,visited:tour.game.progress.visited.filter(id=>id!=='siltShaft')}),null);
console.log('PASS: four physical tide/mine rooms, 12 reciprocal doors, two complete routes, ferry, lift, dry recovery, reintegrated shortcut, checkpoint.');
