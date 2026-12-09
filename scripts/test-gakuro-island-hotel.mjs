import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles:[js]}=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandFacilityConstructionActions';
export * from './src/mini-games/gakuro-island/islandHotelData';
export * from './src/mini-games/gakuro-island/islandHotelActions';
export * from './src/mini-games/gakuro-island/islandHotelCare';
export * from './src/mini-games/gakuro-island/islandHotelParkTour';
export {DISH_IDS} from './src/mini-games/gakuro-island/farmCatalog';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const e=await import('data:text/javascript;base64,'+Buffer.from(js.text).toString('base64'));
const initial=e.createIslandWithFacilityPlan({seed:'ribbon-river',mode:'real',name:'Island',playerName:'Tester'},new Date(2026,11,5,11).valueOf());
const world=e.getIslandForState(initial),hall=world.entities.find(x=>x.id==='hall'),site='facility-resort';
const {x,z}=world.tiles.find(p=>e.canWalk(world,p)&&Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1);
const here={...initial,position:{x,z},inventory:{...initial.inventory,wood:8,stone:6,shell:3},coins:104,
 gathered:Object.fromEntries(world.entities.filter(e=>e.item).slice(0,6).map(e=>[e.id,1])),
 fishLog:{carp:1,crucianCarp:1,bitterling:1},insectLog:{commonButterfly:1,grasshopper:1,robustCicada:1},
 recipeJournal:{version:1,made:e.DISH_IDS.slice(0,6)}};
const built=e.listConstructionParcels(here,site).map(({lot})=>e.prepareFacilityConstruction(here,e.constructionChoice(here,site,lot))).find(p=>p.code==='built');
assert(built);
let s={...built.next,position:built.door};
const cmd=(a,state=s,key=e.hotelRound(state).key)=>e.applyIslandHotel(state,key,a);
const next=(a)=>{const result=cmd(a);assert.equal(result.code,'done');s=e.readIslandSave(e.writeIslandSave(result.next));assert(s);};
assert.equal(cmd({kind:'host',guest:0,room:0},here).code,'unavailable');
assert.equal(cmd({kind:'host',guest:0,room:0},{...s,clockMinutes:s.clockMinutes-5*60}).code,'closed');
assert.equal(cmd({kind:'host',guest:0,room:0},s,'bad').code,'stale');
assert.equal(cmd({kind:'ship',item:'shell'}).code,'requirements');
assert.equal(cmd({kind:'expand'}).code,'requirements');
const opening=s;
next({kind:'staff',staff:'porter'});
next({kind:'host',guest:0,room:0});
assert.equal(s.hotel.stars,4);assert.equal(s.coins,opening.coins+54);
assert.equal(cmd({kind:'host',guest:0,room:0}).code,'duplicate');
assert.equal(cmd({kind:'theme',room:0,theme:'star'}).code,'occupied');
let care;
const access={day:1,open:true,bookings:s.hotel.stays};
const careCmd=(a,p={})=>e.applyHotelCare(care,e.hotelCareRound(care,1).key,a,{...access,...p});
assert.equal(careCmd({kind:'welcome',guest:0,staff:'guide'}).code,'unavailable');
care=careCmd({kind:'welcome',guest:0,staff:'guide'},{spokenWith:0}).next;assert(care);
assert.equal(careCmd({kind:'complete',guest:0,station:'bay'},{nearStation:'bay'}).code,'not-ready');
care=careCmd({kind:'prepare',guest:0,staff:'guide'},{staffDesk:true}).next;assert(care);
assert.equal(careCmd({kind:'complete',guest:0,station:'bay'},{nearStation:'reef'}).code,'wrong-station');
care=careCmd({kind:'complete',guest:0,station:'bay'},{nearStation:'bay'}).next;assert(care);
assert.equal(care.bonus,1);assert.equal(care.visits,1);
assert.equal(careCmd({kind:'complete',guest:0,station:'bay'},{nearStation:'bay'}).code,'duplicate');
s=e.readIslandSave(e.writeIslandSave({...s,hotel:{...s.hotel,care}}));assert(s);
assert.equal(e.islandHotelRating(s.hotel),5);
assert.equal(s.coins,opening.coins+54);assert.equal(s.hotel.stays[0].reward,54);
assert.equal(e.planHotelParkEscort(s,0,built.door),undefined);
const parked=e.listConstructionParcels({...s,position:{x,z}},'facility-park').map(({lot})=>e.prepareFacilityConstruction({...s,position:{x,z}},e.constructionChoice({...s,position:{x,z}},'facility-park',lot))).find(p=>p.code==='built');
assert(parked,'existence of actual public park');
const withPark={...parked.next,position:built.door};
const escort=e.planHotelParkEscort(withPark,0,built.door);assert(escort);
assert.equal(e.enterHotelParkEscort({...withPark,position:parked.door},escort),false);
assert.equal(e.finishHotelParkEscort({...withPark,position:parked.door},escort,e.HOTEL_PARK_MEETING).code,'unavailable');
assert(e.sampleHotelParkEscort(withPark,escort,built.door,0));
let timing=0;
for(const pos of escort.route){
 for(let i=0;i<14;i++){timing+=60;e.sampleHotelParkEscort(withPark,escort,pos,timing);}
}
const atPark={...withPark,position:parked.door};
assert(e.enterHotelParkEscort(atPark,escort));
escort.inside=true;
assert.equal(e.finishHotelParkEscort(atPark,escort,{x:4,z:5}).code,'incomplete');
const visited=e.finishHotelParkEscort(atPark,escort,e.HOTEL_PARK_MEETING);
assert.equal(visited.code,'done');
assert.equal(visited.next.hotel.park.visits,1);
assert.equal(visited.next.hotel.park.bonus,0);
assert.equal(visited.next.coins,withPark.coins);
assert.deepEqual(visited.next.inventory,withPark.inventory);
assert.equal(e.finishHotelParkEscort(visited.next,escort,e.HOTEL_PARK_MEETING).code,'duplicate');
assert.equal(e.readIslandSave(e.writeIslandSave(visited.next)).hotel.park.guest,0);

next({kind:'ship',item:'shell'});assert.equal(s.inventory.shell,2);
assert.equal(cmd({kind:'ship',item:'shell'}).code,'duplicate');
s={...s,clockMinutes:s.clockMinutes+24*60};
next({kind:'theme',room:0,theme:'wood'});
next({kind:'host',guest:1,room:0});
assert.equal(s.hotel.stars,9);
const before=s;next({kind:'expand'});assert.equal(s.hotel.rooms.length,2);
assert.equal(s.coins,before.coins-130);assert.equal(s.inventory.wood,4);assert.equal(s.inventory.stone,3);
assert.equal(e.readIslandSave(e.writeIslandSave(opening)).hotel,undefined);
console.log('PASS hotel economy, localized data, two-day saves, exact satisfaction and guarded terrace activity.');
