import assert from 'node:assert/strict';
import {createChronicle,interactionAt,neutralInput,stepChronicle} from '../src/mini-games/re-chronicle/simulation.ts';
import {CHRONICLE_SAVE_KEY,newChronicleProgress,readChronicleSave,ROOM_IDS,ROUTE_IDS,writeChronicleSave} from '../src/mini-games/re-chronicle/save.ts';
import {canUsePassage,ROOMS,movingPlatformAt} from '../src/mini-games/re-chronicle/world.ts';
import {FINAL_WALKWAY_GEOMETRY,FINAL_WALKWAY_CONNECTORS,FINAL_WALKWAY_ROOMS,FINAL_WALKWAY_ROUTES,canOpenWalkwayCircuit,validFinalWalkwaySave} from '../src/mini-games/re-chronicle/finalWalkwayRooms.ts';

const feetSafe=(r,p)=>p.x>10&&p.x<r.width-10&&p.y<(r.height??360)&&(
 ((r.floorSegments??[[0,r.width]]).some(([x,w])=>p.y===r.floor&&p.x>=x+9&&p.x<=x+w-9))||
 ([...r.platforms,...r.oneWayPlatforms??[]].some(([x,y,w])=>p.y===y&&p.x>=x+9&&p.x<=x+w-9)));
assert(FINAL_WALKWAY_ROOMS.every(id=>ROOM_IDS.includes(id)));
assert(FINAL_WALKWAY_ROUTES.every(id=>ROUTE_IDS.includes(id)));
for(const [id,room] of Object.entries(FINAL_WALKWAY_GEOMETRY)){
 assert(feetSafe(room,room.save),id+' dry rest');
 for(const p of room.passages){
   assert(ROOMS[p.to],p.to+' external route is wired');
   assert(feetSafe(room,p.at)&&feetSafe(ROOMS[p.to],p.spawn),p.link+' supported portal and spawn');
   assert(ROOMS[p.to].passages.some(b=>b.link===p.link&&b.to===id),p.link+' reciprocal');
   assert(Math.abs(p.at.x-room.save.x)>76||Math.abs(p.at.y-room.save.y)>64,p.link+' not masked by rest');
 }
}

const v=newChronicleProgress();
for(const k of Object.keys(v))if(typeof v[k]==='boolean')v[k]=true;
Object.assign(v,{room:'atriumCrossing',relays:3,forgeValves:3,boundaryMirrors:3,
 visited:ROOM_IDS.slice(0,ROOM_IDS.indexOf('atriumCrossing')+1),discovered:ROUTE_IDS.slice(0,ROUTE_IDS.indexOf('atriumArc'))});
assert(!canOpenWalkwayCircuit(v));
assert(!validFinalWalkwaySave(23,['starwakeExchange','atriumCrossing'],['starportFinalGate'],true));
assert(!validFinalWalkwaySave(24,['hall','arcMinute'],['atriumArc'],true));
assert(!canUsePassage(v,FINAL_WALKWAY_CONNECTORS.hall));
assert(!canUsePassage({...v,belfryMemory:false,visited:[...v.visited,...FINAL_WALKWAY_ROOMS]},FINAL_WALKWAY_CONNECTORS.oreWeir));
const wait=(fn,msg,max=900)=>{for(let i=0;!fn()&&i<max;i++)tick();assert(fn(),msg+' '+JSON.stringify([g.progress.room,p().x,p().y,g.tick]));};
const g=createChronicle(v,336);
const p=()=>g.player;
const tick=(input={})=>stepChronicle(g,{...neutralInput,...input});
const walk=(x)=>{
 for(let i=0;Math.abs(p().x-x)>4&&i<670;i++)tick({direction:Math.sign(x-p().x)});
 assert(Math.abs(p().x-x)<5,g.progress.room+' walking to '+x);
 for(let i=0;i<7;i++)tick();
};
const jump=(x,y)=>{
 tick({jump:true,heldJump:true,direction:Math.sign(x-p().x)});
 for(let i=0;i<95;i++){
  tick({heldJump:i<30,direction:Math.abs(p().x-x)>3?Math.sign(x-p().x):0});
  if(Math.abs(p().x-x)<10&&p().grounded&&p().y===y)return;
 }
 assert.fail([g.progress.room,'jump to',x,y,'got',p().x,p().y]);
};
const portal=(link,to)=>{
 const room=ROOMS[g.progress.room],goal=room.passages.find(p=>p.link===link);
 assert(goal,g.progress.room+' has '+link);walk(goal.at.x);
 assert(Math.abs(p().y-goal.at.y)<25,link+' vertical level');
 assert.equal(interactionAt(g),'passage',link+' actual E prompt');
 tick({interact:true});assert.equal(g.progress.room,to,link+' actual transition');
};
// Walk the low district first, verifying that reaching the landing alone doesn't open either shortcut.
portal('atriumPennants','canopyPennants');
portal('pennantLantern','lampwaterChannel');
portal('drainArchive','crossingArchive');
portal('archiveLanding','bellHomeLanding');
walk(1172);assert(!canOpenWalkwayCircuit(g.progress));assert.notEqual(interactionAt(g),'passage');
assert(!g.progress.discovered.includes('walkwayHome'));
portal('archiveLanding','crossingArchive');
portal('drainArchive','lampwaterChannel');portal('atriumDrain','atriumCrossing');
portal('atriumArc','arcMinute');
walk(477);jump(505,513);walk(555);jump(610,468);walk(689);jump(735,424);walk(801);jump(847,380);
walk(942);walk(1021);wait(()=>p().grounded&&p().y===423,'catch far staircase',120);
walk(1137);wait(()=>p().grounded&&p().y===468,'catch east stairs',120);
walk(1270);wait(()=>p().grounded&&p().y===513,'catch last step',120);
portal('arcLift','turntableLoft');
const cameraLow=g.cameraY;
walk(382);wait(()=>p().grounded&&p().y<=233,'turntable carried the player to the gallery',850);
assert(g.cameraY<cameraLow-500);
assert(p().y===228||p().y===movingPlatformAt(ROOMS.turntableLoft.movingPlatforms[0],g.tick)[1]);
walk(477);jump(520,202);walk(850);walk(942);wait(()=>p().grounded&&p().y===218,'safe east deck',150);
portal('loftArchive','crossingArchive');
assert(canOpenWalkwayCircuit(g.progress));
portal('walkwayWeirReturn','oreWeir');portal('walkwayWeirReturn','crossingArchive');
portal('archiveLanding','bellHomeLanding');portal('walkwayHome','hall');
assert(FINAL_WALKWAY_ROOMS.every(id=>g.progress.visited.includes(id)));
assert.equal(g.progress.daybreak,true);
assert.equal(g.progress.endEcho,true);
const mem=new Map();
Object.defineProperty(globalThis,'localStorage',{value:{getItem:key=>mem.get(key)??null,setItem:(k,x)=>mem.set(k,x)}});
assert(writeChronicleSave(g.progress));
const revived=readChronicleSave();
assert.equal(revived?.room,'hall');assert(revived.daybreak&&canOpenWalkwayCircuit(revived));
assert(revived.discovered.includes('walkwayHome')&&revived.discovered.includes('walkwayWeirReturn'));
const impossible={...JSON.parse(mem.get(CHRONICLE_SAVE_KEY)),visited:revived.visited.filter(id=>id!=='turntableLoft')};
mem.set(CHRONICLE_SAVE_KEY,JSON.stringify(impossible));
assert.equal(readChronicleSave(),null,'unearned old-campaign shortcut must not persist');
console.log('PASS: seven final rooms via real upper/lower movement, early gate hidden, both return doors, preserved ending, saved side circuit');
