import { isEchoRoom } from '../src/mini-games/re-chronicle/echoTrail.ts';
import assert from 'node:assert/strict';
import {ROOMS,canUsePassage} from '../src/mini-games/re-chronicle/world.ts';
import {newChronicleProgress,ROOM_IDS,ROUTE_IDS,CHRONICLE_SAVE_KEY,readChronicleSave,writeChronicleSave} from '../src/mini-games/re-chronicle/save.ts';
import {createChronicle,stepChronicle,neutralInput,interactionAt} from '../src/mini-games/re-chronicle/simulation.ts';
import {DESTINATION_ROOMS,DESTINATION_ROUTES,destinationMessages,destinationGoal,verifyDestinationTrail} from '../src/mini-games/re-chronicle/finalDistrictRegistry.ts';
import {traceDiscoveredRoute} from '../src/mini-games/re-chronicle/mapRoute.ts';
import {atEighty} from './re-chronicle-era-fixtures.mjs';
import {atlasLayout} from '../src/mini-games/re-chronicle/atlasGeometry.ts';
const files=new Map();globalThis.localStorage={getItem:k=>files.get(k)??null,setItem:(k,v)=>files.set(k,v)};
const load=(p,v)=>{localStorage.setItem(CHRONICLE_SAVE_KEY,JSON.stringify({...p,version:v}));return readChronicleSave();};
assert.equal(ROOM_IDS.length,100);assert.equal(new Set(ROOM_IDS).size,100);assert.equal(Object.keys(ROOMS).filter(id=>!isEchoRoom(id)).length,100);assert.equal(DESTINATION_ROOMS.length,20);assert.equal(new Set(ROUTE_IDS).size,ROUTE_IDS.length);
const graph=ROUTE_IDS.map(id=>{
 const gates=ROOM_IDS.flatMap(from=>ROOMS[from].passages.filter(d=>d.link===id).map(d=>({from,...d})));
 if(id==='gravityReturn'){assert.equal(gates.length,1);}else{assert.equal(gates.length,2,id);assert.equal(gates[0].to,gates[1].from,id);assert.equal(gates[1].to,gates[0].from,id);}
 return {id,from:gates[0].from,to:gates[0].to};
});
const atlas=atlasLayout(ROOM_IDS,ROOM_IDS,graph);assert.equal(atlas.places.size,100);assert.equal(new Set([...atlas.places.values()].map(p=>p.x+'/'+p.y)).size,100);assert.equal(atlas.paths.size,ROUTE_IDS.length);
for(const id of DESTINATION_ROOMS){assert(districtText(id));assert(districtText(destinationGoal(id)));}
function districtText(k){return destinationMessages[k]?.length===3&&destinationMessages[k].every(s=>s.trim());}
// A v23 player can come from an old sky district, not only from the newly explored dusk shelves.
const old=newChronicleProgress();for(const k of Object.keys(old))if(typeof old[k]==='boolean')old[k]=true;
Object.assign(old,{hero:'ren',room:'observatory',relays:3,forgeValves:3,boundaryMirrors:3,visited:ROOM_IDS.slice(0,26),discovered:ROUTE_IDS.slice(0,ROUTE_IDS.indexOf('tideMarkGate'))});
assert.deepEqual(load(old,23),old);
let g=createChronicle(readChronicleSave(),390);function tick(input={}){stepChronicle(g,{...neutralInput,...input});}
function walk(x){for(let i=0;i<1000&&Math.abs(g.player.x-x)>3;i++)tick({direction:Math.sign(x-g.player.x)});assert(Math.abs(g.player.x-x)<7,'walk to '+x+' from '+g.player.x);for(let f=0;f<7;f++)tick();}
function use(link,to){const d=ROOMS[g.progress.room].passages.find(p=>p.link===link);walk(d.at.x);assert.equal(interactionAt(g),'passage',link);tick({interact:true});assert.equal(g.progress.room,to,link);}
use('marketSkyReturn','teaLanternCourt');assert(writeChronicleSave(g.progress));assert.deepEqual(readChronicleSave(),g.progress);walk(737);assert.equal(interactionAt(g),'readMarketStall');tick({interact:true});assert.equal(g.notice,'teaLanternCourtMarketLore');use('marketSkyReturn','observatory');
// Real late-game shortcuts allow genuinely new old-room visits from the back: do not forge historical flags.
const side=structuredClone(old);
function record(id){const d=ROOMS[side.room].passages.find(g=>g.link===id);assert(d,side.room+' '+id);assert(canUsePassage(side,d),id);side.discovered=[...new Set([...side.discovered,id])];side.room=d.to;side.visited=[...new Set([...side.visited,side.room])];assert.deepEqual(load(side,24),side,'first-visit restore: '+side.room+' via '+id);}
for(const k of ['marketSkyReturn','cisternParcel','marketSpout','duskMarketGate','duskMarketGate','marketSpout','cisternParcel','teaDawnGate','marketWalkwayGate','pennantLantern','drainArchive','loftArchive','loftArchive','archiveLanding','archiveLanding','walkwayWeirReturn']){record(k);}
assert(!side.visited.includes('tideMarkFlume'));assert.equal(side.room,'oreWeir');const deep=ROOMS.oreWeir.passages.find(p=>p.to==='bellmouthDrain'||p.to==='saltglassBasin');assert(deep);record(deep.link);
const fully={...old,room:'bellHomeLanding',visited:ROOM_IDS,discovered:ROUTE_IDS};assert.deepEqual(load(fully,24),fully);assert.equal(load(fully,23),null);assert(ROOM_IDS.every(r=>traceDiscoveredRoute(fully,r)));
const cold={...old,room:'hall',belfryMemory:false};for(const p of ['hall','oreWeir','tidalVault'].flatMap(id=>ROOMS[id].passages.filter(d=>['walkwayHome','walkwayWeirReturn','tidalAstrolabeReturn'].includes(d.link))))assert(!canUsePassage(cold,p),p.link);
// The return to the school must not create its own entry by virtue of the school being visited.
assert(!verifyDestinationTrail(24,[...old.visited,'turntableLoft','lampwaterChannel','crossingArchive','bellHomeLanding'],['walkwayHome','loftArchive','drainArchive','archiveLanding'],true));
assert(!verifyDestinationTrail(24,[...old.visited,'severedDrydock','chartCabin'],['tidalAstrolabeReturn','chartDrydock'],true));
const allOld={...old,room:'vesperIndex',visited:atEighty.rooms,discovered:atEighty.routes};assert.deepEqual(load(allOld,23),allOld);

// Revisit the school from the hundredth room without pre-crediting the door.
const homecoming=createChronicle({...fully,discovered:ROUTE_IDS.filter(id=>id!=='walkwayHome')},640);
for(let frame=0;frame<500&&homecoming.player.x<1166;frame++){
  stepChronicle(homecoming,{...neutralInput,direction:1});
}
stepChronicle(homecoming,{...neutralInput,interact:true});
assert.equal(homecoming.progress.room,'hall');
assert(homecoming.progress.discovered.includes('walkwayHome'));
assert(homecoming.progress.daybreak);
assert.deepEqual(load(homecoming.progress,24),homecoming.progress);
console.log('PASS 100 distinct authored rooms; '+ROUTE_IDS.length+' tracked corridors, 100 mapped places, v23 sky→market→sky via actual controls, preservation of old ending + accessible new milestone, two unearned shortcut cycles rejected.');
