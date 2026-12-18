import {isCrownRoom,isCrownRoute} from '../src/mini-games/re-chronicle/frostCrownRegistry.ts';
import assert from 'node:assert/strict';
import { createChronicle, interactionAt, neutralInput, stepChronicle } from '../src/mini-games/re-chronicle/simulation.ts';
import { CHRONICLE_SAVE_KEY, ROOM_IDS, ROUTE_IDS, newChronicleProgress, readChronicleSave, writeChronicleSave } from '../src/mini-games/re-chronicle/save.ts';
import { ROOMS, canUsePassage } from '../src/mini-games/re-chronicle/world.ts';

import { isReachRoom, EXTRACTION_REACH_ROUTES } from '../src/mini-games/re-chronicle/phase40Registry.ts';
import { TIDE_ANNEX_ROOMS, TIDE_ANNEX_ROUTES } from '../src/mini-games/re-chronicle/tideAnnexRooms.ts';
const annex=['resonanceWalk','resonanceShaft','resonanceCistern','resonanceGallery'];
const links=['resonanceGate','resonanceRise','resonanceDrain','resonanceUpper','resonanceLower','resonanceReturn'];
assert(ROOMS.resonanceWalk.width>=3*640,'the promenade really spans multiple camera frames');
assert(ROOMS.resonanceShaft.height>=2.5*360,'the shaft really spans multiple vertical viewports');
assert.equal(ROOM_IDS.filter(id=>!isCrownRoom(id)&&!isReachRoom(id)&&!TIDE_ANNEX_ROOMS.includes(id)).length,26);
assert.deepEqual(Object.keys(ROOMS).sort(),[...ROOM_IDS].sort());
assert(annex.every(id=>ROOM_IDS.includes(id)));
assert(links.every(link=>ROUTE_IDS.includes(link)));

const validPoint=(p,room)=>p.x>=9&&p.x<=room.width-9&&p.y>31&&p.y<(room.height??360);
function hasFooting(p,room){
  if(p.y===room.floor&&(room.floorSegments??[[0,room.width]]).some(([x,w])=>p.x>=x+8&&p.x<=x+w-8))return true;
  return [...room.platforms,...room.oneWayPlatforms??[]].some(([x,y,w])=>p.y===y&&p.x>=x+8&&p.x<=x+w-8);
}
for(const link of links){
  const ends=Object.entries(ROOMS).flatMap(([id,room])=>room.passages.map(p=>({id,room,p})).filter(e=>e.p.link===link));
  assert.equal(ends.length,2,link);
  for(const e of ends){
    assert(ends.some(other=>other.id===e.p.to&&other.p.to===e.id),link+' reciprocal');
    assert(validPoint(e.p.at,e.room)&&hasFooting(e.p.at,e.room),link+' doorway must be supported');
    assert(validPoint(e.p.spawn,ROOMS[e.p.to])&&hasFooting(e.p.spawn,ROOMS[e.p.to]),link+' destination must be supported');
    assert(Math.abs(e.room.save.x-e.p.at.x)>72||Math.abs(e.room.save.y-e.p.at.y)>52,link+' rest cannot shadow door');
  }
}

const seeded={...newChronicleProgress()};
for(const [k,v] of Object.entries(seeded))if(typeof v==='boolean')seeded[k]=true;
Object.assign(seeded,{room:'echoBelfry',hero:'ronin',relays:3,forgeValves:3,boundaryMirrors:3,
  visited:ROOM_IDS.filter(id=>!isCrownRoom(id)&&!isReachRoom(id)&&!annex.includes(id)&&!TIDE_ANNEX_ROOMS.includes(id)),
  discovered:ROUTE_IDS.filter(id=>!isCrownRoute(id)&&!EXTRACTION_REACH_ROUTES.includes(id)&&!links.includes(id)&&!TIDE_ANNEX_ROUTES.includes(id))});
const preClear={...seeded,belfryMemory:false};
assert(!canUsePassage(preClear,ROOMS.echoBelfry.passages.find(p=>p.link==='resonanceGate')));
assert(!canUsePassage(seeded,ROOMS.rememberedClassroom.passages.find(p=>p.link==='resonanceReturn')));

function routeGame(initial,framing) {
  const game=createChronicle(initial,framing);
  const step=(input={})=>stepChronicle(game,{...neutralInput,...input});
  const walk=(x,n=1800)=>{
    for(let i=0;i<n&&Math.abs(game.player.x-x)>4;i++)step({direction:Math.sign(x-game.player.x)});
    assert(Math.abs(game.player.x-x)<=4,`walk to ${x} in ${game.progress.room}; was (${game.player.x},${game.player.y})`);
    for(let i=0;i<6;i++)step();
  };
  const jumpTo=(x,y,{double=false,max=78}={})=>{
    let direction=Math.sign(x-game.player.x);
    step({jump:true,heldJump:true,direction});
    for(let i=0;i<max;i++){
      direction=Math.abs(x-game.player.x)>4?Math.sign(x-game.player.x):0;
      step({direction,jump:double&&i===15,heldJump:i<30});
      if(Math.abs(game.player.x-x)<12&&game.player.y===y&&game.player.grounded)return;
    }
    assert.fail(`jump to (${x},${y}) in ${game.progress.room}; was (${game.player.x},${game.player.y})`);
  };
  const door=(link,to)=>{
    const {at}=ROOMS[game.progress.room].passages.find(p=>p.link===link);
    walk(at.x);
    assert(Math.abs(game.player.y-at.y)<27,`position at ${link}: ${game.player.y} vs ${at.y}`);
    assert.equal(interactionAt(game),'passage',link);
    step({interact:true});
    assert.equal(game.progress.room,to,link);
  };
  return {game,step,walk,jumpTo,door};
}

// Closed routes must not register as discovered or actually move a player.
const lockedBelfry=routeGame(preClear,640);
lockedBelfry.walk(1176);
lockedBelfry.step({interact:true});
assert.equal(lockedBelfry.game.progress.room,'echoBelfry');
assert(!lockedBelfry.game.progress.discovered.includes('resonanceGate'));
const lockedClassroom=routeGame({...seeded,room:'rememberedClassroom'},640);
lockedClassroom.door('classroomGate','memoryEnd');
const localLock=routeGame({...seeded,room:'rememberedClassroom',visited:[...seeded.visited]},640);
Object.assign(localLock.game.player,{x:1390,y:ROOMS.rememberedClassroom.floor});
localLock.step({interact:true});
assert.equal(localLock.game.progress.room,'rememberedClassroom');
assert(!localLock.game.progress.discovered.includes('resonanceReturn'));

// Real controller steps for the lower passage, including both directions across the pits.
const lower=routeGame(seeded,336);
lower.door('resonanceGate','resonanceWalk');
lower.door('resonanceDrain','resonanceCistern');
for(const [start,x,y,double] of [[351,424,332,false],[468,552,366,false],[790,893,305,true],[909,1020,366,false]]){
  lower.walk(start);lower.jumpTo(x,y,{double});
}
lower.door('resonanceLower','resonanceGallery');
lower.door('resonanceReturn','rememberedClassroom');
lower.door('resonanceReturn','resonanceGallery');
lower.door('resonanceLower','resonanceCistern');
for(const [start,x,y,double] of [[1010,903,305,true],[859,780,366,false],[538,474,332,false],[419,349,366,false]]){
  lower.walk(start);lower.jumpTo(x,y,{double});
}
lower.door('resonanceDrain','resonanceWalk');
lower.door('resonanceGate','echoBelfry');
assert(lower.game.progress.daybreak&&lower.game.progress.belfryMemory);

// Long optional route: leave the promenade, cross its upper organ balcony, walk off
// into the lower aisle, then reach the eastern exit without using any debug movement.
const overlook=routeGame(seeded,640);
overlook.door('resonanceGate','resonanceWalk');
overlook.walk(965);overlook.jumpTo(1035,302);
for(const [edge,x,y] of [[1094,1166,260],[1242,1310,218],[1380,1452,172]]){
  overlook.walk(edge);overlook.jumpTo(x,y);
}
overlook.walk(1685);
assert(overlook.game.camera>1100,'balcony camera reached the middle of the long room');
overlook.walk(2205);
for(let i=0;i<70;i++)overlook.step();
assert.equal(overlook.game.player.y,344,'a missed balcony step must land on the safe lower aisle');
overlook.door('resonanceDrain','resonanceCistern');

// Upper passage: reach the raised doorway, board an actual moving platform, then cross the catwalk.
const upper=routeGame(seeded,640);
upper.door('resonanceGate','resonanceWalk');
upper.walk(284);
upper.jumpTo(330,311);
upper.walk(387);upper.jumpTo(454,286);
upper.walk(507);upper.jumpTo(568,256);
upper.door('resonanceRise','resonanceShaft');
const bottomCamera=upper.game.cameraY;assert(bottomCamera>570,'camera reaches the base of the shaft');
upper.walk(357);
for(let f=0;f<650&&upper.game.player.y>181;f++)upper.step();
assert(upper.game.player.y<=181,`moving lift did not carry hero; y=${upper.game.player.y}`);
assert(upper.game.cameraY<bottomCamera-500,'camera follows the ascent');
upper.walk(393);upper.jumpTo(482,218);
upper.walk(502);upper.jumpTo(571,178);
upper.walk(630);upper.jumpTo(706,143);
upper.door('resonanceUpper','resonanceGallery');
upper.door('resonanceUpper','resonanceShaft');
assert(upper.game.progress.visited.includes('resonanceShaft'));
// A missed tower landing is recoverable: walk past its east rim and descend
// to a real lower walkway or the shaft floor, not a respawn or a stuck state.
upper.walk(870);
for(let i=0;i<210;i++)upper.step();
assert.equal(upper.game.player.y,ROOMS.resonanceShaft.floor);
assert(upper.game.cameraY>570);
upper.walk(357);
for(let f=0;f<800&&upper.game.player.y>181;f++)upper.step();
assert(upper.game.player.y<=181,'lift remains reachable after a fall');

const memory=new Map();
Object.defineProperty(globalThis,'localStorage',{value:{
  getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k),
},configurable:true});
assert(writeChronicleSave(lower.game.progress));
const read=readChronicleSave();
assert(read?.belfryMemory&&read.daybreak&&links.slice(0,1).every(link=>read.discovered.includes(link)));
assert(read.visited.includes('resonanceGallery')&&read.discovered.includes('resonanceReturn'));
assert(writeChronicleSave(upper.game.progress));
assert.equal(readChronicleSave()?.room,'resonanceShaft');
assert.equal(createChronicle(readChronicleSave()).player.y,ROOMS.resonanceShaft.save.y);
const recorded=JSON.parse(memory.get(CHRONICLE_SAVE_KEY));
memory.set(CHRONICLE_SAVE_KEY,JSON.stringify({...recorded,belfryMemory:false}));
assert.equal(readChronicleSave(),null);
console.log('PASS: original 26 floors; reciprocal belfry, lower and upper circuits; actual lift, safe return and postgame save.');
