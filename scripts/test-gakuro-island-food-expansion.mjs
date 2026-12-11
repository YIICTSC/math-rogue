import assert from 'node:assert/strict';
import {build} from 'esbuild';
const bundle=await build({stdin:{contents:`
 export * from './src/mini-games/gakuro-island/engine';
 export * from './src/mini-games/gakuro-island/farm';
 export * from './src/mini-games/gakuro-island/farmCatalog';
 export * from './src/mini-games/gakuro-island/orchardData';
 export * from './src/mini-games/gakuro-island/islandKitchenFamilies';
 export * from './src/mini-games/gakuro-island/islandCoastalRecipes';
 export * from './src/mini-games/gakuro-island/islandCookbookChapters';
 export * from './src/mini-games/gakuro-island/islandTomisatoRecipes';
 export * from './src/mini-games/gakuro-island/islandTableRecipes';
 export * from './src/mini-games/gakuro-island/islandKitchenFinalRecipes';
 export * from './src/mini-games/gakuro-island/islandFarmModels3d';
 export * from './src/mini-games/gakuro-island/islandKitchenDish3d';
 export {Box3} from 'three';`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node',define:{'import.meta.env':'{}'}});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const dirs=[[1,0],[0,1],[-1,0],[0,-1]];
const owns=(s,key)=>s.inventory[key];
assert.equal(m.CROP_IDS.length,9);assert.equal(m.DISH_IDS.length,250);assert.equal(m.KITCHEN_DISH_IDS.length,219);
const legacyKitchen=m.KITCHEN_DISH_IDS.filter(id=>!Object.hasOwn(m.KITCHEN_FAMILY_RECIPES,id)&&!Object.hasOwn(m.COASTAL_AND_SEASONAL_RECIPES,id)&&!Object.hasOwn(m.ISLAND_CHAPTER_RECIPES,id)&&!Object.hasOwn(m.TOMISATO_LUNCH_RECIPES,id)&&!Object.hasOwn(m.ISLAND_TABLE_RECIPES,id)&&!Object.hasOwn(m.ISLAND_KITCHEN_FINAL_RECIPES,id));assert.equal(legacyKitchen.length,35);
const ingredientsAvailable=[...m.CROP_IDS,...m.FRUITS];
assert.deepEqual(m.STARTER_CROP_IDS,['tomato','carrot','tomisatoWatermelon']);
const legacyCost={tomatoSalad:40,carrotSoup:34,watermelonSorbet:68};
for(const [id,v] of Object.entries(legacyCost)){
 assert.equal(m.DISH_CATALOG[id].price,v);assert.equal(m.DISH_CATALOG[id].ingredients.length,1);
}
for(let i=0;i<12;i++){
 const start=m.createIsland({seed:'food-phase4-'+i,name:'料理島',playerName:'試作',mode:'play'},0);
 const world=m.getIslandForState(start);
 const neighbor=id=>{
  const e=world.entities.find(e=>e.id===id);
  return dirs.map(([dx,dz])=>({x:e.x+dx,z:e.z+dz})).find(p=>m.canWalk(world,p));
 };
 const hall=neighbor('hall'),shop=neighbor('shop'),plot=m.farmPlots(start)[i%6],pos={x:plot.x,z:plot.z};
 const given=m.claimFarmStarter({...start,position:hall});
 for(const crop of m.CROP_IDS){
  const info=m.CROP_CATALOG[crop],cropSeed=info.seedItem;
  assert.equal(owns(given.state,cropSeed),m.STARTER_CROP_IDS.includes(crop)?1:0);
  const bought=m.buyCropSeed({...start,position:shop,coins:100,inventory:{...start.inventory,wateringCan:1}},crop);
  assert.equal(bought.code,'bought');assert.equal(owns(bought.state,cropSeed),1);assert.equal(bought.state.coins,100-info.seedPrice);
  let current=m.sowCrop({...bought.state,position:pos},plot.id,crop).state;
  assert.equal(current.farmPlants[plot.id].crop,crop);assert.equal(owns(current,cropSeed),0);
  for(let d=0;d<info.wateringDays;d++){
   if(d)current={...current,clockMinutes:current.clockMinutes+1440};
   const step=m.waterCrop(current,plot.id);assert.equal(step.code,'watered');current=m.readIslandSave(m.writeIslandSave(step.state));
  }
  assert.equal(m.farmPlots(current).find(p=>p.id===plot.id).stage,'ripe');
  // All fixtures start in spring and ripen in under seven days. The seasonal yield changed, not the unit price.
  assert.equal(m.getConditions(current).season,'spring');
  const expectedYield=['potato','strawberry'].includes(crop)?2:1;
  const harvest=m.harvestCrop(current,plot.id);assert.equal(harvest.code,'harvested');assert.equal(owns(harvest.state,crop),expectedYield);
  const sold=m.sellItem({...harvest.state,position:shop},crop);
  assert.equal(sold.code,'sold');assert.equal(sold.state.coins,100-info.seedPrice+info.price);assert.equal(owns(sold.state,crop),expectedYield-1);
 }
 const pantry={...start,position:hall,inventory:{...start.inventory,...Object.fromEntries(ingredientsAvailable.map(x=>[x,12]))}};
 for(const id of legacyKitchen){
  const recipe=m.DISH_CATALOG[id],{ingredients}=recipe;
  assert(m.DISH_GROUPS.includes(recipe.group));
  assert.equal(new Set(ingredients.map(([crop])=>crop)).size,ingredients.length);
  assert(recipe.price>=ingredients.reduce((sum,[x,n])=>sum+(m.CROP_CATALOG[x]??m.FRUIT[x]).price*n,0));
  for(const n of m.DISH_BATCHES){
   const cooked=m.cookIslandDish(pantry,id,n);
   assert.equal(cooked.code,'cooked');assert.equal(cooked.state.inventory[id],n);assert.equal(cooked.state.energy,start.energy);
   for(const crop of ingredientsAvailable)assert.equal(cooked.state.inventory[crop],12-(ingredients.find(([x])=>x===crop)?.[1]??0)*n);
   const saved=m.readIslandSave(m.writeIslandSave(cooked.state));assert.equal(saved.inventory[id],n);
   const sold=m.sellItem({...saved,position:shop},id,n);assert.equal(sold.state.coins,recipe.price*n);
  }
  const scarce={...pantry,inventory:{...pantry.inventory,[ingredients.at(-1)[0]]:0}};
  const full={...pantry,inventory:{...pantry.inventory,[id]:998}};
  assert.strictEqual(m.cookIslandDish(scarce,id,3).state,scarce);
  assert.equal(m.cookIslandDish(scarce,id,3).code,'no-produce');
  assert.strictEqual(m.cookIslandDish(full,id,3).state,full);
  assert.equal(m.cookIslandDish(full,id,3).code,'full');
  for(const bad of [0,2,99,-1,NaN,0.1])assert.strictEqual(m.cookIslandDish(pantry,id,bad).state,pantry);
 }
 const old=JSON.parse(m.writeIslandSave(pantry));old.state.inventory.wood=6;old.state.inventory.tomato=2;old.state.inventory.tomatoSalad=3;
 for(const crop of m.CROP_IDS.filter(x=>!m.STARTER_CROP_IDS.includes(x))){delete old.state.inventory[crop];delete old.state.inventory[m.CROP_CATALOG[crop].seedItem];}
 for(const dish of m.DISH_IDS.filter(x=>!Object.hasOwn(legacyCost,x)))delete old.state.inventory[dish];
 const loaded=m.readIslandSave(JSON.stringify(old));
 assert.equal(loaded.inventory.wood,6);assert.equal(loaded.inventory.tomatoSalad,3);
 assert.equal(loaded.inventory.pumpkinSeed,0);assert.equal(loaded.inventory.harvestSkewers,0);
}
const geometries=[],materials=[];
const factory=m.createFarmMarkerFactory(g=>{geometries.push(g);return g;},v=>{materials.push(v);return v;},false);
const solids=new Set();
for(const crop of m.CROP_IDS){
 const marker=factory.create({x:0,z:0,id:'qa',stage:'ripe',crop}).marker;
 const bounds=new m.Box3().setFromObject(marker,true);
 assert(bounds.max.y>.25&&bounds.max.y<.75&&bounds.min.x>-.5&&bounds.max.x<.5&&bounds.min.z>-.5&&bounds.max.z<.5);
 const signature=[];marker.traverse(o=>{if(o.isMesh)signature.push([o.position.toArray(),o.scale.toArray(),o.material.color.getHex()]);});
 solids.add(JSON.stringify(signature));
}
assert.equal(solids.size,9,'unique fallback produce geometry, colors and positions');
for(const id of m.DISH_IDS.filter(x=>!Object.hasOwn(legacyCost,x))){
 const food=m.makeIslandKitchenDish(id),dims=new m.Box3().setFromObject(food,true);
 assert(dims.max.y>.15&&dims.max.x<=.37&&dims.max.z<=.37);
 const mats=new Set();food.traverse(o=>{if(o.isMesh){o.geometry.dispose();mats.add(o.material);}});
 for(const mat of mats)mat.dispose();
}
factory.dispose();for(const g of geometries)g.dispose();for(const material of materials)material.dispose();
console.log('PASS 12 islands × 9 crops; unchanged starter and v1 IDs; 35 dishes × three serving sizes, sale, atomic bounds, unique ripe meshes and procedural plates.');
