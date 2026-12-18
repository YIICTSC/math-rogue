import assert from 'node:assert/strict';
import {CHRONICLE_SAVE_KEY,ROOM_IDS,ROUTE_IDS,newChronicleProgress,readChronicleSave,writeChronicleSave} from '../src/mini-games/re-chronicle/save.ts';
import {ROOMS} from '../src/mini-games/re-chronicle/world.ts';
import {createChronicle,stepChronicle,neutralInput,interactionAt} from '../src/mini-games/re-chronicle/simulation.ts';
import {EXTRACTION_REACH_ROOMS as rooms,EXTRACTION_REACH_ROUTES as routes,isReachRoom,reachMessages,reachGoal} from '../src/mini-games/re-chronicle/phase40Registry.ts';
import {atlasLayout} from '../src/mini-games/re-chronicle/atlasGeometry.ts';
import {traceDiscoveredRoute} from '../src/mini-games/re-chronicle/mapRoute.ts';
const storage=new Map();
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}});
const read=save=>{storage.set(CHRONICLE_SAVE_KEY,JSON.stringify(save));return readChronicleSave();};
assert.equal(ROOM_IDS.length,40);
assert.deepEqual(Object.keys(ROOMS).sort(),[...ROOM_IDS].sort());
assert.equal(new Set(ROUTE_IDS).size,ROUTE_IDS.length,'ferry must have one ID');
assert.equal(rooms.length,10);assert.equal(routes.length,15);
const edges=routes.map(id=>{
 const exits=ROOM_IDS.flatMap(from=>ROOMS[from].passages.filter(p=>p.link===id).map(p=>({from,to:p.to})));
 assert.equal(exits.length,2,id);assert.equal(exits[0].from,exits[1].to,id);assert.equal(exits[0].to,exits[1].from,id);
 return {id,...exits[0]};
});
const map=atlasLayout(ROOM_IDS,ROOM_IDS,edges);
for(const {id,from,to} of edges){
 const path=map.paths.get(id);assert.ok(path?.length>=2,id);
 assert.deepEqual(path[0],map.places.get(from));assert.deepEqual(path.at(-1),map.places.get(to));
}
for(const id of rooms)for(const key of [id,reachGoal(id)])assert(reachMessages[key].length===3&&reachMessages[key].every(x=>x.trim()));
const old=newChronicleProgress();
for(const k in old)if(typeof old[k]==='boolean')old[k]=true;
Object.assign(old,{room:'oreWeir',hero:'ren',relays:3,forgeValves:3,boundaryMirrors:3,visited:ROOM_IDS.filter(id=>!isReachRoom(id)),discovered:ROUTE_IDS.filter(id=>!routes.includes(id))});
old.fieldGear.owned=['folioVest'];old.fieldGear.equipped.armor='folioVest';
assert.deepEqual(read({...old,version:20}),old);
assert.equal(traceDiscoveredRoute(old,'saltglassBasin'),null,'no route before it is found');
const game=createChronicle(readChronicleSave(),336);
function advance(input={}){stepChronicle(game,{...neutralInput,...input});}
const end=ROOMS.oreWeir.passages.find(p=>p.link==='saltpanEscape');
for(let t=0;t<180&&game.player.x<end.at.x-7;t++)advance({direction:1});
assert.equal(interactionAt(game),'passage');
advance({interact:true});assert.equal(game.progress.room,'saltglassBasin');
assert(writeChronicleSave(game.progress));const result=readChronicleSave();
assert.deepEqual(result,game.progress);assert.equal(result.hero,'ren');assert.equal(result.fieldGear.equipped.armor,'folioVest');
const reload=createChronicle(result,640);assert.equal(reload.progress.room,'saltglassBasin');assert.equal(reload.player.y,ROOMS.saltglassBasin.save.y);
assert(traceDiscoveredRoute(result,'oreWeir').some(p=>p.link==='saltpanEscape'));
assert.equal(traceDiscoveredRoute(result,'canopyExchange'),null);
const complete={...result,room:'canopyExchange',visited:[...ROOM_IDS],discovered:[...ROUTE_IDS]};
assert.deepEqual(read({...complete,version:21}),complete,'a fully explored loop and equipment can be restored');
assert.equal(read({...complete,version:20}),null);
assert.equal(read({...complete,version:21,discovered:old.discovered}),null);
assert.equal(read({...complete,belfryMemory:false,version:21}),null);
assert.equal(read({...old,version:21,discovered:[...old.discovered,'saltglassFerry']}),null);
console.log('PASS: 40 authored chambers, 15 reciprocal reach connections, three locales, safe v20→21 frontier, 40-room cycle save; fog, gear, original ending retained.');
