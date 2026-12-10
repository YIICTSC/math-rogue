import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const names=['engine','home','islandFieldToolCatalog','islandFieldSurveyWaveFour','islandItemModel3d','residentMail','flowerGardenData','flowerGardenActions','islandFestivalEvents','orchardActions','orchardData','islandLibraryActions','IslandFieldReadingsWaveFour'];
const {outputFiles:[file]}=await build({stdin:{contents:[
 ...names.map(n=>`export * from './src/mini-games/gakuro-island/${n}'`),
 "export {createElement} from 'react';export {renderToStaticMarkup} from 'react-dom/server';",
].join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',platform:'node',jsx:'automatic'});
// Keep this test runnable after the next catalog wave and on Node 24.
const dir=await mkdtemp(join(tmpdir(),'island-field-tools-wave4-'));
const path=join(dir,'fixture.cjs');
let m;
try{
 await writeFile(path,file.contents);
 m=createRequire(import.meta.url)(path);
}finally{
 await rm(dir,{recursive:true,force:true});
}
const travel=(s,days)=>({...s,clockMinutes:s.clockMinutes+days*1440}),day=s=>m.getConditions(s).day;
const resume=s=>{const saved=m.readIslandSave(m.writeIslandSave(s));assert(saved);return saved;};
let state=m.createIsland({seed:'ribbon-river',name:'Island',playerName:'Tester',mode:'real'},new Date(2026,11,5,11).valueOf());
const world=m.getIslandForState(state),hall=world.entities.find(e=>e.id==='hall');
const hallTile=world.tiles.find(t=>m.canWalk(world,t)&&Math.abs(t.x-hall.x)+Math.abs(t.z-hall.z)===1);
assert(hallTile);
const ids=Object.keys(m.FIELD_TOOL_WAVE_FOUR),old=m.FIELD_TOOL_IDS.slice(0,17);
assert.equal(ids.length,6); assert.deepEqual(m.FIELD_TOOL_IDS.slice(0,old.length+ids.length),[...old,...ids]);
assert.equal(m.craftItem(state,ids[0]).code,'need-hall');
state={...state,position:{x:hallTile.x,z:hallTile.z}};
assert.equal(m.craftItem(state,ids[0]).code,'not-enough-materials');
const legacy=JSON.parse(m.writeIslandSave(state));
for(const id of ids)delete legacy.state.inventory[id];
old.forEach((id,i)=>{legacy.state.inventory[id]=i+1;});
const legacyState=m.readIslandSave(JSON.stringify(legacy));assert(legacyState);
old.forEach((id,i)=>assert.equal(legacyState.inventory[id],i+1));
ids.forEach(id=>assert.equal(legacyState.inventory[id],0));
const modelSig=model=>JSON.stringify(model.children.map(o=>[o.geometry.type,o.geometry.parameters,o.position.toArray(),o.quaternion.toArray()]));
const signatures=new Set(old.map(id=>modelSig(m.createIslandItemModel(id))));
state={...legacyState,coins:199,inventory:{...legacyState.inventory,wood:40,stone:40,shell:40,wateringCan:1,appleSapling:1}};
for(const id of ids){
 const prev=state, made=m.craftItem(state,id);assert.equal(made.code,'crafted',id);
 state=resume(made.state);assert.equal(state.inventory[id],1);
 for(const [material,q] of Object.entries(m.FIELD_TOOLS[id].cost))assert.equal(state.inventory[material],prev.inventory[material]-q,id);
 const model=m.createIslandItemModel(id);assert(model.children.length>=7,id);
 const signature=modelSig(model);assert(!signatures.has(signature),id);signatures.add(signature);
 assert.equal(m.craftItem({...state,inventory:{...state.inventory,[id]:999}},id).code,'full',id);
}
const viaMailbox={...state,position:m.homeEntrance(state)};
const sent=m.sendResidentMail(viaMailbox,'komugi',m.MAIL_TEMPLATE_IDS[0]);assert.equal(sent.code,'sent');
assert.deepEqual(m.readMailFlag(resume(sent.state)),{newReplies:0,nextReplyDay:day(viaMailbox)+1,postOpen:true});
const arrived=resume(travel(sent.state,1));assert.equal(m.readMailFlag(arrived).newReplies,1);
const read=m.readResidentReply(arrived,'komugi',day(viaMailbox));assert.equal(read.code,'read');
assert.equal(m.readMailFlag(resume(read.state)).newReplies,0);
const festive=m.readFestivalDial(state);assert.equal(festive.month,12);
assert(festive.events.some(e=>e.event.id==='winter-festival'&&!e.stamped));
const stamped=resume({...state,festivalJournal:{version:1,stamps:['winter-festival']}});
assert(m.readFestivalDial(stamped).events.some(e=>e.event.id==='winter-festival'&&e.stamped));
assert(!m.readFestivalDial(travel(stamped,50)).events.some(e=>e.event.id==='winter-festival'));
const seasonDate=day(state),pot={x:1,z:2};
const plant=m.workFlowerGarden(state,pot,{kind:'plant',species:'cosmos',color:'red',site:0,day:seasonDate});assert.equal(plant.code,'done');
assert.equal(m.readBloomClock(plant.state).pots[0].stage,'water');
const watered=m.workFlowerGarden(plant.state,pot,{kind:'water',site:0,day:seasonDate});assert.equal(watered.code,'done');
assert.equal(m.readBloomClock(resume(watered.state)).pots[0].days,m.GARDEN_GROWTH_DAYS.cosmos);
assert.equal(m.readBloomClock(resume(travel(watered.state,m.GARDEN_GROWTH_DAYS.cosmos))).pots[0].stage,'bloomed');
const tree=m.tendOrchard(state,pot,{kind:'plant',fruit:'apple',site:0,day:seasonDate});assert.equal(tree.code,'done');
assert(m.readFruitGauge(tree.state).trees[0].waterToday);
const first=m.tendOrchard(tree.state,pot,{kind:'water',site:0,day:seasonDate});assert.equal(first.code,'done');
assert(!m.readFruitGauge(first.state).trees[0].waterToday);
const second=m.tendOrchard(travel(first.state,1),pot,{kind:'water',site:0,day:seasonDate+1});assert.equal(second.code,'done');
assert.equal(m.readFruitGauge(second.state).trees[0].days,1);
const ripe=resume(travel(second.state,1));assert.equal(m.readFruitGauge(ripe).trees[0].stage,'ripe');
const harvest=m.tendOrchard(ripe,pot,{kind:'harvest',site:0,day:seasonDate+2});assert.equal(harvest.code,'done');
assert.equal(m.readFruitGauge(resume(harvest.state)).trees[0].days,2);
const library={...state,position:m.islandFacilityDoor(world,'facility-library')};
const loan=m.useIslandLibrary(library,{x:3,z:2},{kind:'borrow',id:'tideMap',day:day(library),serial:0});assert.equal(loan.code,'borrowed');
const overdue=resume(travel(loan.next,4));assert(m.libraryView(overdue).loans[0].overdue);
assert.deepEqual(m.readPocketGauge({...state,inventory:{...state.inventory,wood:998}},'wood'),{count:998,remaining:1,limit:999});
for(const [i,s] of [arrived,stamped,watered.state,ripe,overdue,state].entries()){
 const saved=m.writeIslandSave(s);
 const strings=new Set();
 for(const lang of [0,1,2]){
  const markup=m.renderToStaticMarkup(m.createElement(m.IslandFieldReadingsWaveFour,{id:ids[i],state:s,lang,itemName:id=>id}));
  assert(markup.length>50,ids[i]); strings.add(markup);
 }
 assert.equal(strings.size,3,ids[i]); assert.equal(m.writeIslandSave(s),saved);
}
console.log('PASS 17→23 tools: old save, 6 unique model shapes and legitimate hall craft/save/resume; real mail, festival, flower, fruit, library and pocket readings (JA/EN/easy JA).');
