import assert from 'node:assert/strict';
import {build} from 'esbuild';
const bundle=await build({stdin:{contents:`
  export * from './src/mini-games/gakuro-island/engine';
  export * from './src/mini-games/gakuro-island/farm';
  export * from './src/mini-games/gakuro-island/farmCatalog';
  export * from './src/mini-games/gakuro-island/fossils';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const dirs=[[1,0],[-1,0],[0,1],[0,-1]],key=p=>p.x+','+p.z;
for(let i=0;i<20;i++){
 const fresh=m.createIsland({seed:'farm-'+i,name:'とみさと島',playerName:'みずき',mode:'play'});
 const world=m.getIsland(fresh.seed),plots=m.farmPlots(fresh);
 const entity=id=>world.entities.find(e=>e.id===id);
 const neighbors=p=>dirs.map(([dx,dz])=>({x:p.x+dx,z:p.z+dz}));
 const hall=neighbors(entity('hall')).find(p=>m.canWalk(world,p));
 const shop=neighbors(entity('shop')).find(p=>m.canWalk(world,p));
 const reach=new Set([key(world.spawn)]),queue=[world.spawn];
 for(let i=0;i<queue.length;i++)for(const p of neighbors(queue[i]))if(m.canWalk(world,p)&&!reach.has(key(p))){reach.add(key(p));queue.push(p);}
 assert.equal(plots.length,6);
 assert(m.fossilSites(fresh).every(s=>!plots.some(p=>key(p)===key(s))),'Garden plots and dig sites never overlap');
 const legacyDugPlot=plots[0],today=m.getConditions(fresh).day;
 assert.equal(m.fossilSites({...fresh,fossilDays:{[key(legacyDugPlot)]:today}}).filter(s=>s.available).length,2,'A relocated legacy dig still counts toward the daily limit');
 for(const p of plots){
   assert(reach.has(key(p))&&m.canWalk(world,p));
   assert.equal(m.getTile(world,p.x,p.z).terrain,'grass');
   assert(!world.entities.some(o=>key(o)===key(p)));
 }
 const reject=(state,act,code)=>{const r=act(state);assert.equal(r.state,state);assert.equal(r.code,code);};
 const started={...fresh,position:hall,inventory:{...fresh.inventory,wood:1,stone:1}};
 reject({...started,position:{x:0,z:0}},m.claimFarmStarter,'need-hall');
 const starter=m.claimFarmStarter(started);
 assert.equal(starter.code,'starter');assert.equal(starter.state.energy,fresh.energy);
 reject(m.readIslandSave(m.writeIslandSave(starter.state)),m.claimFarmStarter,'already-starter');
 const crafted=m.craftItem(starter.state,'wateringCan');
 assert.equal(crafted.code,'crafted');
 let prepared=m.readIslandSave(m.writeIslandSave(crafted.state));
 for(const [index,crop] of m.STARTER_CROP_IDS.entries()){
   const spot=plots[index],config=m.CROP_CATALOG[crop],position={x:spot.x,z:spot.z};
   const atPlot={...prepared,position};
   const seed=config.seedItem;
   assert.equal(atPlot.inventory[seed],1);
   reject(atPlot,s=>m.harvestCrop(s,spot.id),'empty');
   const planted=m.sowCrop(atPlot,spot.id,crop);
   assert.equal(planted.code,'sown');assert.equal(planted.state.inventory[seed],0);
   reject(planted.state,s=>m.sowCrop(s,spot.id,crop),'occupied');
   reject(planted.state,s=>m.harvestCrop(s,spot.id),'not-ripe');
   reject({...planted.state,inventory:{...planted.state.inventory,wateringCan:0}},s=>m.waterCrop(s,spot.id),'need-watering-can');
   let state=planted.state;
   for(let day=0;day<config.wateringDays;day++){
     if(day)state={...state,clockMinutes:state.clockMinutes+1440};
     let watered=m.waterCrop(state,spot.id);
     assert.equal(watered.code,'watered');
     assert.equal(watered.state.energy,state.energy);
     state=m.readIslandSave(m.writeIslandSave(watered.state));
     const plot=m.farmPlots(state).find(p=>p.id===spot.id);
     assert.equal(plot.waterings,day+1);
     assert(plot.wet&&plot.wateredToday);
     assert.equal(plot.stage,day+1===config.wateringDays?'ripe':'sprout');
     if(day+1<config.wateringDays)reject(state,s=>m.waterCrop(s,spot.id),'already-watered');
   }
   reject({...state,clockMinutes:state.clockMinutes-1440},s=>m.harvestCrop(s,spot.id),'clock-rollback');
   const harvest=m.harvestCrop(state,spot.id);
   assert.equal(harvest.code,'harvested');assert.equal(harvest.state.inventory[crop],1);
   reject(harvest.state,s=>m.harvestCrop(s,spot.id),'empty');
   const buy=m.buyCropSeed({...harvest.state,position:shop,coins:100},crop);
   assert.equal(buy.code,'bought');assert.equal(buy.state.coins,100-config.seedPrice);
   const replanted=m.sowCrop({...buy.state,position},spot.id,crop);
   reject(replanted.state,s=>m.waterCrop(s,spot.id),'already-watered');
   const dish=m.DISH_IDS.find(id=>m.DISH_CATALOG[id].ingredients.length===1&&m.DISH_CATALOG[id].ingredients[0][0]===crop&&m.DISH_CATALOG[id].ingredients[0][1]===1);
   const cooked=m.cookIslandDish({...replanted.state,position:hall},dish);
   assert.equal(cooked.code,'cooked');assert.equal(cooked.state.inventory[dish],1);assert.equal(cooked.state.inventory[crop],0);
   assert.equal(cooked.state.energy,fresh.energy);
   const sold=m.sellItem({...cooked.state,position:shop},dish);
   assert.equal(sold.code,'sold');
   prepared=sold.state;
 }
 const raw=m.writeIslandSave(prepared),bad=JSON.parse(raw),old=JSON.parse(m.writeIslandSave(fresh));
 for(const field of ['farmStarterClaimed','farmPlants','farmDay','farmWatered'])delete old.state[field];
 for(const id of [...m.CROP_IDS,...m.CROP_IDS.map(id=>m.CROP_CATALOG[id].seedItem),...m.DISH_IDS,'wateringCan'])delete old.state.inventory[id];
 assert.deepEqual(m.readIslandSave(JSON.stringify(old)),fresh);
 bad.state.farmPlants={invalid:{crop:'tomato',plantedDay:1,waterings:2,lastWaterDay:2},[plots[0].id]:{crop:'tomato',plantedDay:2,waterings:2,lastWaterDay:2}};
 assert.deepEqual(m.readIslandSave(JSON.stringify(bad)).farmPlants,{});
 assert.deepEqual(m.readIslandSaveWithBackup('bad',raw),prepared);
}
console.log('PASS 20 islands: six reachable plots, starter, seed shop, original starter crops and recipes, day guard, backup/migration');

// All nine crops can be harvested across all four seasons, including old saves.
const preferred={tomato:'summer',carrot:'autumn',tomisatoWatermelon:'summer',potato:'spring',pumpkin:'autumn',
 sweetCorn:'summer',cabbage:'winter',strawberry:'spring',eggplant:'summer'};
const seasonStarts={spring:3,summer:8,autumn:15,winter:22};
for(const crop of m.CROP_IDS)for(const [season,day] of Object.entries(seasonStarts)){
 const fresh=m.createIsland({seed:'ribbon-river',name:'とみさと島',playerName:'みずき',mode:'play'});
 const {id,x,z}=m.farmPlots(fresh)[0],expected=season===preferred[crop]?2:1;
 const state=m.readIslandSave(m.writeIslandSave({...fresh,position:{x,z},clockMinutes:(day-1)*1440+660,farmDay:day,
  farmPlants:{[id]:{crop,plantedDay:day-m.CROP_CATALOG[crop].wateringDays+1,waterings:m.CROP_CATALOG[crop].wateringDays,lastWaterDay:day}},farmWatered:{[id]:day}}));
 assert.equal(m.getConditions(state).season,season);
 const result=m.harvestCrop(state,id);
 assert.equal(result.harvestCount,expected);
 const saved=m.readIslandSave(m.writeIslandSave(result.state));
 assert.equal(saved.inventory[crop],expected);
 assert.equal(m.harvestCrop(saved,id).code,'empty');
 const nearFull={...state,inventory:{...state.inventory,[crop]:998}};
 assert.equal(m.harvestCrop(nearFull,id).state.inventory[crop],999);
 const full={...nearFull,inventory:{...nearFull.inventory,[crop]:999}};
 assert.equal(m.harvestCrop(full,id).state,full);
 const rolled={...state,clockMinutes:state.clockMinutes-1440};
 if(day>1)assert.equal(m.harvestCrop(rolled,id).state,rolled);
}
console.log('PASS 36 crop/season combinations, seasonal yield, inventory cap, no duplicate and save round trip');
