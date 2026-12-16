import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const modules=['engine','islandFieldToolCatalog','islandFieldWorksWaveEight','islandItemModel3d','islandOutdoorEdit','farm','farmCatalog','islandPreparedMeals','islandSeedShopActions','islandSeedShopData','islandFacilityConstructionActions','IslandFieldReadingsWaveEight','IslandFieldToolPanel'];
const {outputFiles:[file]}=await build({stdin:{contents:[
 ...modules.map(n=>`export * from './src/mini-games/gakuro-island/${n}'`),
 "export {createElement} from 'react';export {renderToStaticMarkup} from 'react-dom/server';export {Box3} from 'three';",
].join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',platform:'node',jsx:'automatic'});
// Use Node SSR instead of the browser server renderer, which can leave a
// MessageChannel alive after assertions on Node 24.
const dir=await mkdtemp(join(tmpdir(),'island-field-tools-wave8-'));
const path=join(dir,'fixture.cjs');
let m;
try{
 await writeFile(path,file.contents);
 m=createRequire(import.meta.url)(path);
}finally{
 await rm(dir,{recursive:true,force:true});
}
const ids=Object.keys(m.FIELD_TOOL_WAVE_EIGHT),old=m.FIELD_TOOL_IDS.slice(0,41);
assert.equal(ids.length,9);
assert.deepEqual(m.FIELD_TOOL_IDS,[...old,...ids]);
assert.equal(createHash('sha256').update(JSON.stringify(old.map(id=>[id,m.FIELD_TOOLS[id]]))).digest('hex'),
 'eef8dcf927ffa79e2836a596cf77282694c85b10bfb3d3728b26463db1a1fc85','all old catalogue strings, resource costs, unit values and ordering match 84a0386');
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

const xy=(x,z)=>({x,z});
const near=p=>[xy(p.x-1,p.z),xy(p.x+1,p.z),xy(p.x,p.z-1),xy(p.x,p.z+1)];
const bed=m.farmPlots(state)[0],foot=near(bed).find(p=>m.canWalk(world,p));
const sow=m.sowCrop({...state,position:foot,inventory:{...state.inventory,tomatoSeed:1,wateringCan:1}},bed.id,'tomato');
assert.equal(sow.code,'sown');assert(m.fieldGardenBeds(sow.state).some(p=>p.id===bed.id));
assert.equal(m.fieldGardenWork({...sow.state,inventory:{...sow.state.inventory,fieldGardenBasket:0}},bed.id,'water').code,'too-far');
assert.equal(m.fieldGardenWork({...sow.state,inventory:{...sow.state.inventory,wateringCan:0}},bed.id,'water').code,'need-watering-can');
let watered=sow.state;
for(let day=0;day<m.CROP_CATALOG.tomato.wateringDays;day++){
 const r=m.fieldGardenWork({...watered,clockMinutes:sow.state.clockMinutes+day*1440},bed.id,'water');
 assert.equal(r.code,'watered');watered=resume(r.state);
}
assert.equal(m.fieldGardenWork(watered,bed.id,'harvest').code,'harvested');
let lamp;
for(const p of world.tiles){
 const stand=near(p).find(q=>m.canWalk(world,q));if(!stand)continue;
 const source={...state,position:stand},side=p.x>stand.x?'E':p.x<stand.x?'W':p.z>stand.z?'S':'N';
 const before=m.writeIslandSave(source),survey=m.fieldBuildPreview(source,'outdoor-lantern',side);
 if(survey.code!=='placed')continue;
 assert.equal(m.writeIslandSave(source),before);
 const real=m.applyIslandOutdoorEdit(source,{kind:'place',fixture:'outdoor-lantern',point:survey.point});
 assert.equal(real.code,'placed');assert.equal(m.fieldLampChoices(real.state).length,1);
 const lit=m.applyIslandOutdoorEdit(real.state,{kind:'toggle-light',point:survey.point});
 assert.equal(lit.code,'lit');assert.equal(lit.state.energy,real.state.energy);lamp=resume(lit.state);break;
}
assert(lamp?.outdoorFixtures?.[0].lit);
const shop=world.entities.find(e=>e.id==='shop'),shopFoot=near(shop).find(p=>m.canWalk(world,p));
const merchant={...state,position:shopFoot,inventory:{...state.inventory,wood:9}};
const reading=m.fieldSale(merchant,world,'wood',5);assert.equal(reading.code,'sold');
assert.equal(m.fieldSale(merchant,world,'fieldSalePurse',1).code,'invalid');
assert.equal(m.fieldSale(merchant,world,'wood',6).code,'invalid');
assert.equal(m.fieldSale({...merchant,coins:m.MAX_COINS},world,'wood',1).code,'full');
assert.equal(m.acceptFieldSale({...merchant,coins:merchant.coins-1},reading.quote),undefined);
assert.equal(m.acceptFieldSale({...merchant,inventory:{...merchant.inventory,fieldSalePurse:0}},reading.quote),undefined);
assert.equal(m.acceptFieldSale({...merchant,position:xy(0,0)},reading.quote).code,'need-shop');
const sale=m.acceptFieldSale(merchant,reading.quote);assert.equal(sale.code,'sold');
const sold=resume(sale.state);assert.equal(sold.inventory.wood,4);assert.equal(sold.coins,merchant.coins+reading.quote.earned);
assert.equal(m.acceptFieldSale(sold,reading.quote),undefined);
const preNursery=m.createIslandWithFacilityPlan({seed:'ribbon-river',name:'Nursery',playerName:'Tester',mode:'play'},0);
const nurseryWorld=m.getIslandForState(preNursery),nurseryHall=nurseryWorld.entities.find(e=>e.id==='hall');
const nurseryFoot=near(nurseryHall).find(p=>m.canWalk(nurseryWorld,p));
const prepared={...preNursery,position:nurseryFoot,coins:999,clockMinutes:600,
 gathered:Object.fromEntries(nurseryWorld.entities.filter(e=>e.item).slice(0,6).map(e=>[e.id,1])),
 recipeJournal:{version:1,made:m.DISH_IDS.slice(0,6)},
 consultation:{version:1,stamps:['connections','growing','welcome','museum']}};
const built=m.listConstructionParcels(prepared,m.SEED_SHOP)
 .map(({lot})=>m.prepareFacilityConstruction(prepared,m.constructionChoice(prepared,m.SEED_SHOP,lot))).find(r=>r.code==='built');
assert(built,'the test nursery must be built via the regular hall construction');
const seeds=resume(built.next);
assert(m.fieldSeedWallet(seeds,m.getIslandForState(seeds),'tomato',3).door);
assert.deepEqual(m.fieldSeedWallet(seeds,world,'tomato',3).quote,m.seedQuote(seeds,{crop:'tomato',quantity:3}));
assert.equal(m.fieldSeedWallet({...seeds,coins:0},world,'tomato',3).affordable,false);
assert.equal(m.fieldSeedWallet({...seeds,inventory:{...seeds.inventory,tomatoSeed:999}},world,'tomato',3).room,false);
const meal={...state,inventory:{...state.inventory,tomatoSalad:2}};
assert.equal(m.fieldMealCheck(meal,'tomatoSalad').energy,m.MEAL_ENERGY);assert.equal(m.fieldMealCheck(meal,'wood'),null);
const startMap={...state,position:world.spawn};
const sea=m.fieldFootRoute(startMap,'sea'),river=m.fieldFootRoute(startMap,'river');assert(sea&&river);
for(const [kind,r] of [['sea',sea],['river',river]]){
 assert.equal(m.getTile(world,r.water.x,r.water.z).terrain,kind);
 assert.equal(r.steps,r.path.length-1);assert.deepEqual(r.path.at(-1),r.p);
 for(let i=1;i<r.path.length;i++)assert(m.canStepIslandSurface(startMap,r.path[i-1],r.path[i]));
}
assert.equal(m.fieldFootRoute(startMap,river.p).steps,river.steps);
assert.equal(m.fieldFootRoute(startMap,river.p,p=>p.x===river.p.x&&p.z===river.p.z),null);
assert.equal(m.fieldFootRoute(startMap,'pond'),null);
for(const [id,sample] of Object.entries({fieldGardenBasket:watered,fieldLampKey:lamp,fieldSalePurse:merchant,fieldReturnPeg:startMap,
 fieldSitePegs:state,fieldSeedWallet:seeds,fieldMealBand:meal,fieldPavingRoller:startMap,fieldShoreRope:startMap})){
 const snapshot=m.writeIslandSave(sample);
 for(const lang of [0,1,2]){
  const html=render(m.IslandFieldReadingsWaveEight,{id,state:sample,world:m.getIslandForState(sample),lang,itemName,controls:{pin:river.p,onPin(){},onWork(){}}});
  assert(html.length>75&&html.includes('<button')&&!html.includes('NaN')&&!html.includes('undefined'),id);
 }
 assert.equal(m.writeIslandSave(sample),snapshot);
 const r=m.sellItem({...state,position:shopFoot},id);assert.equal(r.code,'sold');assert.equal(r.state.coins,state.coins+m.FIELD_TOOLS[id].price);
}
console.log('PASS 41→50: old economy hash, actual craft/sale/save, nine distinct Three models, live garden/lamp/sale, reachable return/shore, quotes, localized interactivity');
