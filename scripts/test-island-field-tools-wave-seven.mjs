import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const modules=['engine','islandFieldToolCatalog','islandFieldSurveyWaveSeven','islandItemModel3d','islandOutdoorEdit','home','islandWeatherLabData','islandWeatherLabActions','islandCafeActions','islandCampData','islandCampActions','islandAirportData','islandAirportActions','islandFacilityConstructionActions','farmCatalog','fishCatalog','IslandFieldReadingsWaveSeven','IslandFieldToolPanel'];
const {outputFiles:[file]}=await build({stdin:{contents:[
 ...modules.map(n=>`export * from './src/mini-games/gakuro-island/${n}'`),
 "export {createElement} from 'react';export {renderToStaticMarkup} from 'react-dom/server';export {Box3} from 'three';",
].join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',platform:'node',jsx:'automatic'});
// Use Node SSR instead of the browser server renderer, which can leave a
// MessageChannel alive after assertions on Node 24.
const dir=await mkdtemp(join(tmpdir(),'island-field-tools-wave7-'));
const path=join(dir,'fixture.cjs');
let m;
try{
 await writeFile(path,file.contents);
 m=createRequire(import.meta.url)(path);
}finally{
 await rm(dir,{recursive:true,force:true});
}
const ids=Object.keys(m.FIELD_TOOL_WAVE_SEVEN),old=m.FIELD_TOOL_IDS.slice(0,35);
assert.equal(ids.length,6);
assert.deepEqual(m.FIELD_TOOL_IDS.slice(0,old.length+ids.length),[...old,...ids]);
assert.equal(createHash('sha256').update(JSON.stringify(old.map(id=>[id,m.FIELD_TOOLS[id]]))).digest('hex'),
 '70f3606388b5a36729934b984caf336d44fdaa68af907b15da746bd0b60573cb','all old catalogue strings, resource costs, unit values and ordering match 83985d8');
const resume=s=>{const r=m.readIslandSave(m.writeIslandSave(s));assert(r);return r;};
const start=m.createIsland({seed:'ribbon-river',name:'Test island',playerName:'Tester',mode:'play'},0);
const world=m.getIslandForState(start),hall=world.entities.find(e=>e.id==='hall');
const hallTile=world.tiles.find(t=>m.canWalk(world,t)&&Math.abs(t.x-hall.x)+Math.abs(t.z-hall.z)===1);
assert(hallTile);
const render=(View,props)=>m.renderToStaticMarkup(m.createElement(View,props));
const itemName=id=>'【'+(m.ISLAND_ITEMS[id]?.name??id)+'】';
assert.equal(render(m.IslandFieldToolPanel,{state:start,world,lang:0,marker:null,setMarker(){},itemName}),'');
const hallState={...start,position:{x:hallTile.x,z:hallTile.z}};
const raw=JSON.parse(m.writeIslandSave(hallState));
for(const id of ids)delete raw.state.inventory[id];
old.forEach((id,i)=>{raw.state.inventory[id]=i+1;});
const legacy=m.readIslandSave(JSON.stringify(raw));assert(legacy);
old.forEach((id,i)=>assert.equal(legacy.inventory[id],i+1,id));
assert(ids.every(id=>legacy.inventory[id]===0));
let state={...legacy,inventory:{...legacy.inventory,wood:70,stone:70,shell:70},energy:70,coins:999};
const shape=model=>JSON.stringify(model.children.map(o=>[o.geometry.type,o.geometry.parameters,o.position.toArray(),o.quaternion.toArray()]));
const known=new Set(old.map(id=>shape(m.createIslandItemModel(id))));
for(const id of ids){
 const before=state,cost=m.FIELD_TOOLS[id].cost;
 assert.equal(m.craftItem(start,id).code,'need-hall');
 assert.equal(m.craftItem(hallState,id).code,'not-enough-materials');
 assert.equal(m.craftItem({...before,inventory:{...before.inventory,[id]:999}},id).code,'full');
 const crafted=m.craftItem(before,id);assert.equal(crafted.code,'crafted',id);
 state=resume(crafted.state);
 assert.equal(state.inventory[id],1);assert.equal(state.coins,before.coins);
 for(const [stock,n] of Object.entries(cost))assert.equal(state.inventory[stock],before.inventory[stock]-n,id);
 const model=m.createIslandItemModel(id);
 assert(model.children.length>=7,id);
 const signature=shape(model);assert(!known.has(signature),id);known.add(signature);
 const bounds=new m.Box3().setFromObject(model);
 assert(bounds.min.y>=-.03&&bounds.max.y<1.20,id+' grounded preview');
 assert(Math.max(Math.abs(bounds.min.x),Math.abs(bounds.max.x),Math.abs(bounds.min.z),Math.abs(bounds.max.z))<.50,id+' tool footprint');
}
const panel=render(m.IslandFieldToolPanel,{state,world,lang:0,marker:null,setMarker(){},itemName});
assert(ids.every(id=>panel.includes(`data-field-tool="${id}"`)));
assert(old.every(id=>panel.includes(`data-field-tool="${id}"`)));

const coords=(x,z)=>({x,z});
const around=({x,z})=>[coords(x-1,z),coords(x+1,z),coords(x,z-1),coords(x,z+1)];
const readAway={...state,bambooExpedition:{...state.bambooExpedition,active:true}};
assert.equal(m.readLanternPatrol(readAway).away,true);
assert.equal(m.readCafeOrderPad(readAway,world).available,false);

// Actual placement and manual lit/off state. Never treats similar decorative lanterns as light switches.
let lamp;
for(const point of world.tiles.filter(p=>p.terrain==='grass'||p.terrain==='sand')){
 const foot=around(point).find(p=>m.canWalk(world,p));
 if(!foot)continue;
 const result=m.applyIslandOutdoorEdit({...state,position:foot},{kind:'place',point:coords(point.x,point.z),fixture:'outdoor-lantern'});
 if(result.code==='placed'){lamp={point:coords(point.x,point.z),state:resume(result.state)};break;}
}
assert(lamp);
assert.equal(m.readLanternPatrol(lamp.state).total,1);
assert.equal(m.readLanternPatrol(lamp.state).lit,0);
const luminous=m.applyIslandOutdoorEdit(lamp.state,{kind:'toggle-light',point:lamp.point});
assert.equal(luminous.code,'lit');
const lampSave=resume(luminous.state),patrol=m.readLanternPatrol(lampSave);
assert.equal(patrol.lit,1);
assert.deepEqual(patrol.nearby,[{...lamp.point,lit:true,distance:1}]);
assert.deepEqual(m.readLanternPatrol({...lampSave,position:coords(0,0)}).nearby,[]);
assert.equal(m.readLanternPatrol(m.applyIslandOutdoorEdit(lampSave,{kind:'toggle-light',point:lamp.point}).state).lit,0);

// Actual room session with a two-cell piece and a rotated footprint.
const outside=m.homeEntrance(state);
const house={...state,position:outside,inventory:{...state.inventory,bench:1}};
const room=m.enterHome(house);assert(room);
const bench=m.placeHomeFurniture(house,room,'bench',1,2,0);assert.equal(bench.code,'placed');
assert.equal(m.readRoomGrid(bench.state).occupied,2);
assert.deepEqual(m.readRoomGrid(bench.state).pieces[0].tiles,[coords(1,2),coords(2,2)]);
const rotated=m.rotateHomeFurniture(bench.state,room,1,2);assert.equal(rotated.code,'rotated');
const roomSave=resume(rotated.state),grid=m.readRoomGrid(roomSave);
assert.equal(grid.pieces[0].degrees,90);
assert.deepEqual(grid.pieces[0].tiles,[coords(1,2),coords(1,3)]);
assert.equal(grid.free,47);assert.equal(grid.issue,null);
assert.equal(m.readRoomGrid(m.homeUpgrade(state).state).room.width,9);

// Real weather-lab records only, not a solution to today's live quiz.
const weatherDoor=m.islandFacilityDoor(world,m.LAB);
assert(weatherDoor);
const weatherState={...state,position:weatherDoor,clockMinutes:660};
assert.equal(m.readLabArchive(weatherState,world).recent.length,0);
let observed=weatherState;
for(const day of [1,2]){
 const current={...observed,clockMinutes:660+(day-1)*1440},sample=m.liveLabSample(current);
 const answer=m.checkLabReport(current,{x:3,z:2},m.labSampleKey(sample),{sky:sample.weather,wind:sample.wind,rain:sample.rain});
 assert.equal(answer.code,'recorded');
 observed=resume(answer.next);
}
assert.deepEqual(m.readLabArchive(observed,world).recent.map(r=>r.day),[2,1]);

// Café legitimate delivery, exact hand count/currency and per-day rollover.
const clock={...state,clockMinutes:660};
const first=m.readCafeOrderPad(clock,world).rows[0];
assert(first.missing>0);assert(!first.done);
const ready={...clock,inventory:{...clock.inventory,[first.dish]:first.servings}};
const serving=m.prepareCafeServing(ready,coords(3,2),0);assert(serving.ticket);
const sold=m.applyCafeServing(ready,coords(3,2),serving.ticket);assert(sold.state);
const cafeSave=resume(sold.state);
assert.equal(cafeSave.coins,ready.coins+first.coins);
assert.equal(m.readCafeOrderPad(cafeSave,world).rows[0].done,true);
assert(m.readCafeOrderPad({...cafeSave,clockMinutes:cafeSave.clockMinutes+1440},world).rows.every(r=>!r.done));
assert.equal(m.readCafeOrderPad({...cafeSave,clockMinutes:0},world).open,false);

// Build the two seasonal venues through the original placement engine, then earn their records at the true activity stations.
const free=m.createIslandWithFacilityPlan({seed:'ribbon-river',name:'Island',playerName:'Tester',mode:'play'},0);
const publicMap=m.getIslandForState(free),guide=publicMap.entities.find(e=>e.id==='hall');
const approach=around(guide).find(p=>m.canWalk(publicMap,p));assert(approach);
let sites={...free,position:approach,clockMinutes:660,
 gathered:Object.fromEntries(publicMap.entities.filter(e=>e.item).slice(0,6).map(e=>[e.id,1])),
 fishLog:Object.fromEntries(m.FISH_IDS.slice(0,6).map(id=>[id,1])),
 recipeJournal:{version:1,made:m.DISH_IDS.slice(0,6)}};
assert.equal(m.readCampStampRoll(sites,publicMap).built,false);
assert.equal(m.readAirPostcardCase(sites,publicMap).built,false);
for(const id of [m.CAMP_SITE,m.AIR_SITE]){
 const built=m.listConstructionParcels(sites,id).map(({lot})=>m.prepareFacilityConstruction(sites,m.constructionChoice(sites,id,lot))).find(r=>r.code==='built');
 assert(built,id);
 sites=resume(built.next);
}
const siteMap=m.getIslandForState(sites);
const campsite={...sites,position:m.islandFacilityDoor(siteMap,m.CAMP_SITE)};
const camp=m.campRound(campsite);
const placed=m.finishCamp(campsite,coords(5,2),camp.key,{tent:'flat',light:'lantern',watch:String(m.CAMP_WATCH[camp.season].count)});
assert.equal(placed.code,'recorded');
const campSave=resume(placed.next);
const campMarkers=m.readCampStampRoll(campSave,siteMap);
assert(campMarkers.built);assert.deepEqual(campMarkers.marks.filter(x=>x.earned).map(x=>x.season),[camp.season]);
for(const key of ['target','route','key','watch','answers'])assert(!Object.hasOwn(campMarkers,key),'camp tool does not reveal exercise answers');
const airfield={...campSave,position:m.islandFacilityDoor(siteMap,m.AIR_SITE)};
const flight=m.airRound(airfield),cargo=[['mail','camera'],['mail','blanket'],['camera','blanket']].find(x=>m.airWeight(x)===flight.target);
assert(cargo);
const landed=m.checkAirRoute(airfield,coords(5,2),flight.key,flight.route,cargo,2);assert.equal(landed.code,'recorded');
const airSave=resume(landed.next),postcards=m.readAirPostcardCase(airSave,siteMap);
assert(postcards.built);assert.deepEqual(postcards.marks.filter(x=>x.earned).map(x=>x.season),[flight.season]);
for(const key of ['target','route','key','cargo','answers'])assert(!Object.hasOwn(postcards,key),'air tool does not reveal exercise answers');

const shop=world.entities.find(x=>x.id==='shop'),shopFoot=around(shop).find(p=>m.canWalk(world,p));
for(const id of ids){
 const sale=m.sellItem({...state,position:shopFoot},id);
 assert.equal(sale.code,'sold');
 assert.equal(sale.state.coins,state.coins+m.FIELD_TOOLS[id].price);
 assert.equal(sale.state.inventory[id],0);
}
for(const [id,sample] of Object.entries({
 fieldLanternPatrol:lampSave,fieldRoomGrid:roomSave,fieldLabArchive:observed,fieldCafeOrderPad:cafeSave,
 fieldCampStampRoll:campSave,fieldAirPostcardCase:airSave,
})){
 const snapshot=m.writeIslandSave(sample);
 for(const lang of [0,1,2]){
  const markup=render(m.IslandFieldReadingsWaveSeven,{id,state:sample,world:m.getIslandForState(sample),lang,itemName});
  assert(markup.length>100&&!markup.includes('undefined')&&!markup.includes('NaN'),id);
  if(id==='fieldRoomGrid')assert(markup.includes('role="img"')&&markup.includes('90°'));
 }
 assert.equal(m.writeIslandSave(sample),snapshot,id+' never mutates the game by opening');
}
console.log('PASS 35→41 original tools: old economy hash, craft/sale/save, distinct native 3D, localized readouts and actual lamp/room/weather/café/camp/airfield state changes');
