import assert from 'node:assert/strict';
import {ROOMS,canUsePassage} from '../src/mini-games/re-chronicle/world.ts';
import {newChronicleProgress,ALL_ROOM_IDS,ROOM_IDS,ROUTE_IDS,CHRONICLE_SAVE_KEY,readChronicleSave,writeChronicleSave} from '../src/mini-games/re-chronicle/save.ts';
import {createChronicle,interactionAt,stepChronicle,neutralInput} from '../src/mini-games/re-chronicle/simulation.ts';
import {SPINE_ROOMS,SPINE_ROUTES,SPINE_PORTALS,spineMessages,spineGoal} from '../src/mini-games/re-chronicle/backstageSpineRegistry.ts';
import {atlasLayout} from '../src/mini-games/re-chronicle/atlasGeometry.ts';
import {traceDiscoveredRoute} from '../src/mini-games/re-chronicle/mapRoute.ts';
import {atSixty,atEighty} from './re-chronicle-era-fixtures.mjs';
const encode=new Map();Object.defineProperty(globalThis,'localStorage',{value:{getItem:k=>encode.get(k)??null,setItem:(k,v)=>encode.set(k,v)}});
const load=(p,v)=>{encode.set(CHRONICLE_SAVE_KEY,JSON.stringify({...p,version:v}));return readChronicleSave();};
assert.equal(atEighty.rooms.length,80);assert(atEighty.rooms.every(id=>ROOMS[id]));
assert.deepEqual(ALL_ROOM_IDS,Object.keys(ROOMS).sort((a,b)=>ALL_ROOM_IDS.indexOf(a)-ALL_ROOM_IDS.indexOf(b)));
assert.equal(new Set(ROOM_IDS).size,ROOM_IDS.length);assert.equal(SPINE_ROUTES.length,35);assert.equal(SPINE_ROOMS.length,20);
const graph=ROUTE_IDS.map(id=>{
 const gates=ROOM_IDS.flatMap(from=>ROOMS[from].passages.filter(d=>d.link===id).map(d=>({from,...d})));
 if(id==='gravityReturn'){assert.equal(gates.length,1);assert.equal(gates[0].from,'gravityGallery');assert.equal(gates[0].to,'observatory');}else{assert.equal(gates.length,2,id+' needs both physical ends');assert.equal(gates[0].to,gates[1].from);assert.equal(gates[1].to,gates[0].from);}
 return {id,from:gates[0].from,to:gates[0].to};
});
const layout=atlasLayout(ROOM_IDS,ROOM_IDS,graph);
assert.equal(layout.paths.size,ROUTE_IDS.length);assert.equal(layout.places.size,ROOM_IDS.length);
const all=newChronicleProgress();for(const k in all)if(typeof all[k]==='boolean')all[k]=true;
Object.assign(all,{room:'library',hero:'ren',forgeValves:3,relays:3,boundaryMirrors:3,visited:[...atSixty.rooms],discovered:[...atSixty.routes]});
assert.deepEqual(load(all,22),all);assert.equal(traceDiscoveredRoute(all,'duskBindery'),null);
for(const id of SPINE_ROOMS)for(const key of [id,spineGoal(id)])assert(spineMessages[key].length===3&&spineMessages[key].every(s=>s.trim()));
// Real library checkpoint on the old save: choose the theatre, walk back through its door.
const g=createChronicle(readChronicleSave(),390);
const tick=(i={})=>stepChronicle(g,{...neutralInput,...i});
const walk=(x)=>{for(let i=0;i<850&&Math.abs(g.player.x-x)>3;i++)tick({direction:Math.sign(x-g.player.x)});assert(Math.abs(g.player.x-x)<7);for(let i=0;i<8;i++)tick();};
const enter=(room,link)=>{const d=ROOMS[g.progress.room].passages.find(a=>a.link===link);walk(d.at.x);assert.equal(interactionAt(g),'passage');tick({interact:true});assert.equal(g.progress.room,room);};
enter('mirrorFoyer','playbillStair');assert(writeChronicleSave(g.progress));assert.deepEqual(readChronicleSave(),g.progress);enter('library','playbillStair');
enter('duskBindery','duskFlyleaf');enter('shadowKiln','craftBookReturn');assert(writeChronicleSave(g.progress));assert.deepEqual(readChronicleSave(),g.progress,'a first visit to the workshop from a book-stack lateral exit is legitimate');
assert.equal(g.progress.visited.filter(id=>SPINE_ROOMS.includes(id)).length,3);
const last={...g.progress,room:'vesperIndex',visited:atEighty.rooms,discovered:atEighty.routes};assert.deepEqual(load(last,23),{...last,roomLesson:all.roomLesson},'v23 ignores a learning state belonging to the newer version');assert.equal(load(last,22),null);assert.equal(load({...last,belfryMemory:false},23),null);
for(const room of ['mirrorFoyer','backstageFoundry','vesperIndex'])assert.equal(load({...all,room,visited:[...all.visited,room]},23),null);
for(const doors of Object.values(SPINE_PORTALS))for(const d of doors){const unready={...all,belfryMemory:false};assert(!canUsePassage(unready,d),d.link+' early disclosure');}
const reaches=new Set(atEighty.rooms);for(const r of atEighty.rooms)if(!traceDiscoveredRoute(last,r))reaches.delete(r);assert.equal(reaches.size,80,'every game room navigable from last stacks with complete save');
console.log('PASS: 80 actual rooms, 35 new reciprocal corridors plus original one-way gravity shortcut, full geospatial atlas, 3-sector first entry from v22 save incl. a lateral gate, v23 and spoiler protection.');
