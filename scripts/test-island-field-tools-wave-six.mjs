import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const modules=['engine','islandFieldToolCatalog','islandFieldSurveyWaveSix','islandItemModel3d','islandPaths','greenhouseActions','islandGreenhouseData','farmCatalog','fossils','fossilCatalog','museum','islandFacilityConstructionActions','islandFacilityConstructionData','islandProduceShipping','islandBankActions','islandBankData','IslandFieldReadingsWaveSix','IslandFieldToolPanel'];
const {outputFiles:[file]}=await build({stdin:{contents:[
 ...modules.map(n=>`export * from './src/mini-games/gakuro-island/${n}'`),
 "export {createElement} from 'react';export {renderToStaticMarkup} from 'react-dom/server';export {Box3} from 'three';",
].join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',platform:'node',jsx:'automatic'});
// Use Node SSR instead of the browser server renderer, which can leave a
// MessageChannel alive after assertions on Node 24.
const dir=await mkdtemp(join(tmpdir(),'island-field-tools-wave6-'));
const path=join(dir,'fixture.cjs');
let m;
try{
 await writeFile(path,file.contents);
 m=createRequire(import.meta.url)(path);
}finally{
 await rm(dir,{recursive:true,force:true});
}
const ids=Object.keys(m.FIELD_TOOL_WAVE_SIX),old=m.FIELD_TOOL_IDS.slice(0,29);
assert.equal(ids.length,6);
assert.deepEqual(m.FIELD_TOOL_IDS.slice(0,old.length+ids.length),[...old,...ids]);
const resume=s=>{const r=m.readIslandSave(m.writeIslandSave(s));assert(r);return r;};
const start=m.createIsland({seed:'bridge-save-6',name:'Test island',playerName:'Tester',mode:'play'},0);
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

// Actual paving (including a My Design) and removal; no synthetic displayed slots.
let pavement;
for(const p of world.tiles){
 if(!m.canWalk(world,p))continue;
 const near={...state,position:{x:p.x,z:p.z}};
 const r=m.placeIslandPath(near,near.position,'stone',false,'1'.repeat(64)+'.'.repeat(960));
 if(r.code==='placed'){pavement=resume(r.state);break;}
}
assert(pavement);
const paving=m.readPavingSwatches(pavement);
assert.equal(paving.here?.style,'stone');
assert.equal(paving.here?.inlay,true);
assert.equal(paving.nearby.length,1);
assert.equal(paving.styles.find(r=>r.style==='stone')?.tiles,1);
assert.equal(paving.inlays,1);
const removed=m.removeIslandPath(pavement,pavement.position);
assert.equal(removed.code,'removed');
assert.equal(m.readPavingSwatches(resume(removed.state)).inlays,0);

// Greenhouse built from the workshop, planted and watered through the same action as the indoor HUD.
assert.equal(m.readGreenhouseRack(state).built,false);
const house=m.buildIslandGreenhouse({...state,inventory:{...state.inventory,wateringCan:1,tomatoSeed:1}});
assert.equal(house.code,'greenhouse-built');
assert.equal(m.readGreenhouseRack(house.state).empty,m.GREENHOUSE_BEDS.length);
const bed=m.GREENHOUSE_BEDS[0],stand=[[-1,0],[1,0],[0,-1],[0,1]].map(([dx,dz])=>({x:bed.x+dx,z:bed.z+dz}))
 .find(p=>m.greenhouseWalkable(p)&&m.greenhouseNearby(p).some(b=>b.id===bed.id));
assert(stand);
const sow=m.useGreenhouseBed(house.state,stand,bed.id,{kind:'sow',crop:'tomato'});assert.equal(sow.code,'sown');
assert.equal(m.readGreenhouseRack(sow.state).dry,1);
let watered=sow.state;
for(let count=0;count<m.CROP_CATALOG.tomato.wateringDays;count++){
 watered={...watered,clockMinutes:sow.state.clockMinutes+count*1440};
 const water=m.useGreenhouseBed(watered,stand,bed.id,{kind:'water'});assert.equal(water.code,'watered');
 watered=resume(water.state);
}
assert.equal(m.readGreenhouseRack(watered).ripe,1);
assert.equal(m.readGreenhouseRack(watered).dry,0);
assert.equal(m.readGreenhouseRack(m.useGreenhouseBed(watered,stand,bed.id,{kind:'harvest'}).state).empty,m.GREENHOUSE_BEDS.length);

// Fossils remain unlabelled until an actual dig/appraisal. Donation consumes inventory and updates the register.
let dug;
const digReady=m.craftItem(state,"shovel");assert.equal(digReady.code,"crafted");
for(const spot of m.fossilSites(state)){
 const near=world.tiles.find(p=>m.canWalk(world,p)&&Math.abs(p.x-spot.x)+Math.abs(p.z-spot.z)<=1);
 if(near){const result=m.digFossil({...digReady.state,position:near},spot.id);if(result.code==='dug'){dug=resume(result.state);break;}}
}
assert(dug);
let caseView=m.readFossilCase(dug);
assert.equal(caseView.pending,1);
assert.deepEqual(caseView.candidates,[]);
assert(Object.values(caseView).every(v=>v!==dug.fossilQueue));
const assessed=m.identifyFossil({...dug,position:state.position});assert.equal(assessed.code,'identified');
caseView=m.readFossilCase(resume(assessed.state));
assert.equal(caseView.pending,0);assert.equal(caseView.known,1);
assert.deepEqual(caseView.candidates,[{id:assessed.fossil,quantity:1}]);
const gift=m.donateFossil(assessed.state,assessed.fossil);assert.equal(gift.code,'donated');
assert.equal(m.readFossilCase(resume(gift.state)).donated,1);
assert.deepEqual(m.readFossilCase(gift.state).candidates,[]);

// The permit mirrors actual facility/rules and does not construct by being read.
const fresh=m.createIslandWithFacilityPlan({seed:'permit-field-tool',name:'新しい島',playerName:'Tester',mode:'play',guidedConstruction:true},0);
const district=m.getIslandForState(fresh),playHall=district.entities.find(x=>x.id==='hall');
const stepTo=district.tiles.find(p=>m.canWalk(district,p)&&Math.abs(p.x-playHall.x)+Math.abs(p.z-playHall.z)===1);
assert(stepTo);
const empty={...fresh,position:stepTo};
const facility=m.CONSTRUCTIBLE_FACILITIES.find(id=>m.facilityTier(id)===1);
assert(facility);
assert.equal(m.readConstructionPermit(empty,district,facility).status,'locked');
const gathered=Object.fromEntries(district.entities.filter(e=>e.item).slice(0,3).map(e=>[e.id,1]));
const eligible={...empty,gathered};
const before=m.readConstructionPermit(eligible,district,facility);
assert.equal(before.status,m.facilityConstructionLock(eligible,facility)??'ready');
assert.equal(before.score,3);
assert.equal(before.status,'tutorial');assert.equal(before.tutorial.status,'offered');
const resident=m.getResidents(eligible).find(n=>n.id===before.tutorial.resident);
assert(resident);
const accepted=m.acceptConstructionTutorial({...eligible,position:{x:resident.x,z:resident.z}},resident.id,before.tutorial.step);
assert(accepted);
const planner={...accepted,position:eligible.position};
assert.equal(m.readConstructionPermit(planner,district,facility).status,'ready');
assert.equal(m.readConstructionPermit(planner,district,facility).tutorial.status,'accepted');
const prepared=m.listConstructionParcels(planner,facility)
 .map(({lot})=>m.prepareFacilityConstruction(planner,m.constructionChoice(planner,facility,lot))).find(r=>r.code==='built');
assert(prepared);
const realBuilt=resume(prepared.next);
const builtPermit=m.readConstructionPermit(realBuilt,m.getIslandForState(realBuilt),facility);
assert.equal(builtPermit.status,'built');
assert.deepEqual(builtPermit.entrance,prepared.door);
assert.equal(before.canOpenPlanner,m.canPlanFacilities(eligible));
const oldmap=m.readConstructionPermit(state,world,facility);
assert.equal(oldmap.status,'built');assert.deepEqual(oldmap.entrance,m.islandFacilityDoor(world,facility));
assert.equal(m.readConstructionPermit(empty,district,'fake').id,m.CONSTRUCTIBLE_FACILITIES[0]);
assert.equal(empty.facilityConstruction.revision,0);

// Same-day pending, next day ready and payment cap; original merchant claim only.
const shop=world.entities.find(x=>x.id==='shop');
const shopFoot=world.tiles.find(p=>m.canWalk(world,p)&&Math.abs(p.x-shop.x)+Math.abs(p.z-shop.z)===1);
const shopState={...state,position:shopFoot,inventory:{...state.inventory,tomato:1}};
for(const id of ids){
 const sale=m.sellItem(shopState,id);
 assert.equal(sale.code,'sold',id+' uses the existing merchant inventory');
 assert.equal(sale.state.coins,shopState.coins+m.FIELD_TOOLS[id].price);
 assert.equal(sale.state.inventory[id],0);
}
const sent=m.prepareProduceShipping(shopState,m.inspectProduceShipping(shopState).ticket,{kind:'ship',crop:'tomato'});
assert.equal(sent.code,'shipped');assert.equal(m.readShippingSlip(resume(sent.state)).status,'pending');
const next={...sent.state,clockMinutes:sent.state.clockMinutes+1440};
assert.equal(m.readShippingSlip(next).status,'ready');
assert.equal(m.readShippingSlip({...next,coins:m.MAX_COINS}).coinRoom,false);
assert.equal(m.readShippingSlip({...next,position:{x:0,z:0}}).atShop,false);
const quote=m.readShippingSlip(next).amount;
const paid=m.prepareProduceShipping(next,m.inspectProduceShipping(next).ticket,{kind:'collect'});
assert.equal(paid.code,'collected');assert.equal(paid.state.coins,next.coins+quote);
assert.equal(m.readShippingSlip(resume(paid.state)).status,'paid');
assert.equal(m.readShippingSlip({...paid.state,clockMinutes:sent.state.clockMinutes}).status,'rollback');
assert.equal(m.prepareProduceShipping(paid.state,m.inspectProduceShipping(paid.state).ticket,{kind:'collect'}).code,'not-ready');

// A real in-game counter transaction, timings, balances, movement and save.
const during={...state,clockMinutes:610};
const offer=m.prepareIslandBankTransfer(during,'deposit',19);
assert(offer.ticket);
const deposit=m.applyIslandBankTransfer(during,offer.ticket);assert(deposit.state);
const pass=m.readBankPassbook(resume(deposit.state));
assert.equal(pass.open,true);assert.equal(pass.atCounter,true);assert.equal(pass.balance,19);
assert.equal(pass.wallet,state.coins-19);assert.equal(pass.withdrawLimit,19);
assert.equal(pass.receipt.action,'deposit');assert.equal(pass.receipt.amount,19);
assert.equal(m.readBankPassbook({...deposit.state,clockMinutes:1300}).open,false);
assert.equal(m.readBankPassbook({...deposit.state,position:{x:0,z:0}}).atCounter,false);
assert.equal(m.readBankPassbook({...deposit.state,coins:m.MAX_COINS}).withdrawLimit,0);

for(const [id,sample] of Object.entries({
 fieldPavingSwatches:pavement,fieldGreenhouseRack:watered,fieldFossilCase:assessed.state,fieldConstructionPermit:empty,
 fieldShippingSlip:next,fieldBankPassbook:deposit.state,
})){
 const frozen=m.writeIslandSave(sample);
 for(const lang of [0,1,2]){
  const markup=render(m.IslandFieldReadingsWaveSix,{id,state:sample,world:m.getIslandForState(sample),lang,itemName});
  assert(markup.length>45&&!markup.includes('undefined')&&!markup.includes('NaN'),id+' is a localized live reading');
  if(id==='fieldConstructionPermit')assert(markup.includes('<select'),id+' native facility lookup');
 }
 assert.equal(m.writeIslandSave(sample),frozen,id+' field readouts cannot mutate gameplay');
}
console.log('PASS 6 game-state-driven tools, 35 catalogue variants, real crafting and save, six unique Three models, prior tool retention, native readouts in three languages');
