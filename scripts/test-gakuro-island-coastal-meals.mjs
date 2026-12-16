import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/farm';
export * from './src/mini-games/gakuro-island/farmCatalog';
export * from './src/mini-games/gakuro-island/islandKitchenFamilies';
export * from './src/mini-games/gakuro-island/islandCoastalRecipes';`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
assert.equal(m.DISH_IDS.length,250);assert.equal(m.KITCHEN_DISH_IDS.length,219);assert.equal(m.BAKERY_DISH_IDS.length,31);
assert.equal(Object.keys(m.COASTAL_AND_SEASONAL_RECIPES).length,28);
const signatures=new Set(),translations=new Map();
for(const [id,recipe]of Object.entries(m.DISH_CATALOG)){
 assert(m.DISH_GROUPS.includes(recipe.group));
 const sig=JSON.stringify(recipe.ingredients.slice().sort(([a],[b])=>a.localeCompare(b)));
 // Equal ingredients can represent different procedures across old recipes; the new
 // set cannot repeat the same name or recipe within its own families.
 for(const [i,t]of recipe.names.entries()){
  const key=i+':'+t.normalize('NFKC');assert(!translations.has(key),[id,translations.get(key)]);translations.set(key,id);
 }
 if(Object.hasOwn(m.COASTAL_AND_SEASONAL_RECIPES,id)){assert(!signatures.has(sig),id);signatures.add(sig);}
}
for(const mode of ['real','play'])for(let i=0;i<7;i++){
 const s=m.createIsland({seed:'coastal-'+i,name:'浜辺島',playerName:'旅人',mode},0),w=m.getIslandForState(s),hall=w.entities.find(e=>e.id==='hall');
 const p=w.tiles.find(p=>m.canWalk(w,p)&&Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1);
 s.position={x:p.x,z:p.z};s.coins=31;s.energy=30;s.fishLog.aji=7;s.seaLog.manilaClam=8;
 s.fishDonations.aji=true;s.seaDonations.manilaClam=true;
 for(const [id,r]of Object.entries(m.COASTAL_AND_SEASONAL_RECIPES)){
  assert.equal(r.ingredients.length,new Set(r.ingredients.map(([key])=>key)).size);
  assert(r.price>=r.ingredients.reduce((sum,[key,q])=>sum+q*(m.PANTRY_STOCK[key]?.price??m.ISLAND_ITEMS[key].price),0));
  for(const n of m.DISH_BATCHES){
   const s0={...s,inventory:{...s.inventory,...Object.fromEntries(r.ingredients.map(([item])=>[item,12]))}};
   const a=m.cookIslandDish(s0,id,n);assert.equal(a.code,'cooked');assert.equal(a.state.inventory[id],n);
   for(const [item,mult]of r.ingredients)assert.equal(a.state.inventory[item],12-n*mult);
   const reload=m.readIslandSave(m.writeIslandSave(a.state));
   for(const key of ['fishDonations','seaDonations','fishLog','seaLog','energy','coins','position'])assert.deepEqual(reload[key],s[key]);
   assert.equal(reload.inventory[id],n);assert.deepEqual(reload.recipeJournal.made,[id]);
   const again=m.cookIslandDish(a.state,id,1);assert.equal(again.code,'cooked');assert.equal(again.state.recipeJournal,a.state.recipeJournal);
   const old=JSON.parse(m.writeIslandSave(a.state));delete old.state.recipeJournal;assert.equal(m.readIslandSave(JSON.stringify(old)).recipeJournal,undefined);
   const zero={...s0,inventory:{...s0.inventory,[r.ingredients[0][0]]:0}};
   assert.equal(m.cookIslandDish(zero,id,n).code,'no-produce');
  }
 }
}
console.log('PASS 14 islands × 28 new coastal/noodle/seasonal recipes × three batches, 250 unique labels, catch and donation records unchanged and v1 reload.');
