import {atSixty} from './re-chronicle-era-fixtures.mjs';
import assert from 'node:assert/strict';
import {createChronicle,interactionAt,neutralInput,stepChronicle} from '../src/mini-games/re-chronicle/simulation.ts';
import {newChronicleProgress,CHRONICLE_SAVE_KEY,readChronicleSave,writeChronicleSave,ROOM_IDS,ROUTE_IDS} from '../src/mini-games/re-chronicle/save.ts';
import {ROOMS,canUsePassage,movingPlatformAt} from '../src/mini-games/re-chronicle/world.ts';
import {GREENHOUSE_ROOMS as ids,GREENHOUSE_ROUTES as routes,GREENHOUSE_WATERWHEEL as valve} from '../src/mini-games/re-chronicle/cloudGreenhouseRooms.ts';
import {FROST_CROWN_ROOMS,FROST_CROWN_ROUTES,isCrownRoom,isCrownRoute,crownMessages,crownGoal} from '../src/mini-games/re-chronicle/frostCrownRegistry.ts';
import {atlasLayout} from '../src/mini-games/re-chronicle/atlasGeometry.ts';
const init=newChronicleProgress();
for(const k in init)if(typeof init[k]==='boolean')init[k]=true;
Object.assign(init,{room:'thawMarket',relays:3,forgeValves:3,boundaryMirrors:3,visited:atSixty.rooms.filter(id=>!isCrownRoom(id)||['summitRelay','thawMarket'].includes(id)),discovered:atSixty.routes.filter(id=>!isCrownRoute(id)||['sightlineWindow','sunHeliograph'].includes(id))});
assert.equal(atSixty.rooms.length,60);assert(atSixty.rooms.every(id=>!!ROOMS[id]));assert.equal(new Set(ROUTE_IDS).size,ROUTE_IDS.length);assert.equal(FROST_CROWN_ROUTES.length,28);
const floor=(p,r)=>[...(r.floorSegments??[[0,r.width]]).map(([x,w])=>[x,r.floor,w]),...r.platforms,...r.oneWayPlatforms??[]].some(([x,y,w])=>y===p.y&&p.x>=x+8&&p.x<=x+w-8);
const edges=[];
for(const id of FROST_CROWN_ROUTES){
 const d=ROOM_IDS.flatMap(from=>ROOMS[from].passages.filter(p=>p.link===id).map(p=>({from,...p})));
 assert.equal(d.length,2,id);assert.equal(d[0].from,d[1].to);assert.equal(d[1].from,d[0].to);
 for(const p of d){assert(floor(p.at,ROOMS[p.from]),p.from+' supported door '+id);assert(floor(p.spawn,ROOMS[p.to]),id+' safe landing');}
 edges.push({id,from:d[0].from,to:d[0].to});
}
const map=atlasLayout(ROOM_IDS,ROOM_IDS,edges);
assert.equal(map.paths.size,28,'28 new corridors routed around occupied rooms');
for(const id of FROST_CROWN_ROOMS)for(const k of [id,crownGoal(id)])assert(crownMessages[k].length===3&&crownMessages[k].every(t=>t.trim()));
for(const id of ids)assert(floor(ROOMS[id].save,ROOMS[id]),id+' rest on solid footing');
const storage=new Map();Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)}});
const old={...init,room:'observatory',visited:atSixty.rooms.filter(id=>!isCrownRoom(id)),discovered:atSixty.routes.filter(id=>!isCrownRoute(id))};
storage.set(CHRONICLE_SAVE_KEY,JSON.stringify({...old,version:21}));assert.deepEqual(readChronicleSave(),old);
function rig(p=init){
 const g=createChronicle(p,414);
 const tick=(i={})=>stepChronicle(g,{...neutralInput,...i});
 const pos=()=>g.progress.room+' '+Math.round(g.player.x)+','+Math.round(g.player.y);
 const walk=(x,n=900)=>{for(let j=0;j<n&&Math.abs(g.player.x-x)>3;j++)tick({direction:Math.sign(x-g.player.x),attack:j%34===0});assert(Math.abs(g.player.x-x)<8,'walk '+x+' @'+pos());for(let j=0;j<8;j++)tick();};
 const hop=(x,y)=>{tick({jump:true,heldJump:true,direction:Math.sign(x-g.player.x)});for(let j=0;j<96;j++){tick({heldJump:j<30,direction:Math.abs(g.player.x-x)>3?Math.sign(x-g.player.x):0});if(Math.abs(g.player.x-x)<10&&g.player.grounded&&g.player.y===y)return;}throw Error('hop '+x+','+y+' @'+pos());};
 const door=(id,to)=>{const d=ROOMS[g.progress.room].passages.find(x=>x.link===id);walk(d.at.x);assert.equal(interactionAt(g),'passage',id+' @'+pos());tick({interact:true});assert.equal(g.progress.room,to);};
 return {g,tick,walk,hop,door};
}
const a=rig();a.door('frostGardenGate','cloudseedPorch');
a.walk(690);assert.notEqual(interactionAt(a.g),'passage');assert(!a.g.progress.discovered.includes('seedReturn'));
a.door('fernLens','fogglassFernery');
a.walk(704);for(let n=0;n<100&&!a.g.player.grounded;n++)a.tick();assert.equal(a.g.player.y,600,'ferns below fog have safe ground');
a.walk(1052);a.hop(1070,551);a.walk(1134);a.hop(1157,506);a.walk(1210);a.hop(1240,463);a.walk(1229);a.hop(1316,422);
a.door('dewPipe','cisternCanopy');
a.walk(1431);assert.equal(interactionAt(a.g),'seedWheelClosed');a.tick({interact:true});assert.equal(a.g.notice,'seedWheelClosed');assert(!a.g.progress.discovered.includes('sapwheelLatch'));
a.walk(valve.x);assert.equal(interactionAt(a.g),'turnSeedValve');a.tick({interact:true});assert.equal(a.g.notice,'seedWheelOpen');assert(writeChronicleSave(a.g.progress));assert.deepEqual(readChronicleSave(),a.g.progress,'valve persists when used before crossing');
const b=rig(readChronicleSave());b.door('sapwheelLatch','blossomGantry');
b.walk(754);for(let i=0;i<100&&!b.g.player.grounded;i++)b.tick();if(b.g.player.y===565){b.walk(953);b.hop(960,520);b.walk(1008);b.hop(1040,477);b.walk(1032);b.hop(1117,432);}
b.door('pollenRun','sunwheelBed');
for(const [start,x,y] of [[312,361,539],[437,509,496],[578,667,454],[716,780,410],[859,950,365],[1003,1080,321],[1146,1230,278]]){b.walk(start);b.hop(x,y);}
b.door('sunwellRamp','windseedLoft');b.door('seedReturn','cloudseedPorch');
for(const [start,x,y] of [[307,375,426],[442,528,382],[570,660,338],[692,803,294],[847,942,250]]){b.walk(start);b.hop(x,y);}
b.door('trellisClasp','trellisChimney');b.walk(392);for(let i=0;i<970&&!(b.g.player.y>260&&b.g.player.y<275&&b.g.tick%480>220&&b.g.tick%480<267);i++)b.tick();
assert(b.g.player.y<286,'climb using the elevator: '+b.g.player.y);
b.walk(488);b.hop(574,273);b.walk(651);b.hop(722,228);
b.door('crownPipe','cisternCanopy');b.door('crownPipe','trellisChimney');
const entire={...b.g.progress,visited:atSixty.rooms,discovered:atSixty.routes,room:'skywatchLedge'};assert(writeChronicleSave(entire));assert.deepEqual(readChronicleSave(),entire);
storage.set(CHRONICLE_SAVE_KEY,JSON.stringify({...entire,version:21}));assert.equal(readChronicleSave(),null);
const noGoal={...b.g.progress,room:'cisternCanopy',visited:['hall','cisternCanopy'],discovered:['sapwheelLatch']};assert(writeChronicleSave(noGoal));assert.equal(readChronicleSave(),null,'disconnected future region cannot be restored');
console.log('PASS: 60 physical rooms, 28 reciprocal new corridors and localized map; routes via planting trench/trellis lift, waterworks lock and dry recovery, v21→22, no early shortcut.');
