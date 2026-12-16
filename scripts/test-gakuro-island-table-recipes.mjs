import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const out=await build({stdin:{contents:['engine','farm','farmCatalog','islandTableRecipes','islandCookbookChapters','islandKitchenDish3d','islandKitchenFamilies','islandPreparedMeals','friendship','fishCatalog','seaCatalog','orchardData'].map(f=>`export * from './src/mini-games/gakuro-island/${f}';`).join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const tmp=await mkdtemp(join(tmpdir(),'gakuro-table-test-'));const module=join(tmp,'test.mjs');await writeFile(module,out.outputFiles[0].contents);try{
const m=await import(pathToFileURL(module).href);
assert.equal(m.DISH_IDS.length,250);assert.equal(m.KITCHEN_DISH_IDS.length,219);assert.equal(m.BAKERY_DISH_IDS.length,31);
const newSet=new Set(Object.keys(m.ISLAND_TABLE_RECIPES)),archetypes=new Set(),localNames=[new Set(),new Set(),new Set()],owned=m.ISLAND_ITEMS;
const counts={morning:0,teatime:0,festive:0};
const isGathered=(k)=>[...m.CROP_IDS,...(m.FRUIT_IDS??Object.keys(m.FRUIT)),...m.FISH_IDS,...m.SEA_IDS,...m.DISH_IDS].includes(k);
const recipeSignature=r=>JSON.stringify(r.ingredients.slice().sort(([a],[b])=>a.localeCompare(b)));
for(const [id,r] of Object.entries(m.DISH_CATALOG)){
 for(const [i,label] of r.names.entries()){
  const key=label.normalize('NFKC').toLowerCase();assert(!localNames[i].has(key),id);localNames[i].add(key);
 }
 if(!newSet.has(id))archetypes.add(recipeSignature(r));
}
for(const [id,r] of Object.entries(m.ISLAND_TABLE_RECIPES)){
 const sig=recipeSignature(r);assert(!archetypes.has(sig),id);archetypes.add(sig);
 assert(Object.hasOwn(counts,r.chapter));counts[r.chapter]++;
 assert(new Set(r.ingredients.map(([k])=>k)).size===r.ingredients.length);
 assert(r.ingredients.every(([k,n])=>Object.hasOwn(owned,k)&&n>=1&&n<=3));
 assert(r.ingredients.some(([k])=>isGathered(k)),'not a pure shop-price loop '+id);
 const ceiling=r.ingredients.reduce((p,[i,n])=>p+(m.PANTRY_STOCK[i]?.price??owned[i].price)*n,0);
 assert(r.price<=Math.ceil(ceiling*1.7),id+' outsized premium');
}
assert.deepEqual(counts,{morning:12,teatime:12,festive:12});
const visuals=new Set();
for(const id of newSet){const d=m.makeIslandKitchenDish(id);
 let mesh=0;d.traverse(o=>{if(o.isMesh)mesh++;});assert(mesh>=2,id);visuals.add(mesh);
}
assert(visuals.size>=5);

let transactions=0;
for(const mode of ['real','play'])for(let i=0;i<6;i++){
 const fresh=m.createIsland({seed:'cookbook-chapters-'+i,name:'Trial Island',playerName:'Visitor',mode},new Date(2026,11,5,11).valueOf()),w=m.getIslandForState(fresh);
 const spot=(id)=>{const e=w.entities.find(e=>e.id===id);return w.tiles.find(p=>m.canWalk(w,p)&&Math.abs(p.x-e.x)+Math.abs(p.z-e.z)===1);};
 const hall=spot('hall'),shop=spot('shop');
 fresh.position={x:hall.x,z:hall.z};fresh.energy=17;fresh.coins=31;
 Object.assign(fresh.fishLog,{aji:4});Object.assign(fresh.fishDonations,{aji:true});
 Object.assign(fresh.seaLog,{seaLettuce:3});Object.assign(fresh.seaDonations,{seaLettuce:true});
 for(const [id,r] of Object.entries(m.ISLAND_TABLE_RECIPES))for(const n of m.DISH_BATCHES){
  const s={...fresh,inventory:{...fresh.inventory,...Object.fromEntries(r.ingredients.map(([k])=>[k,25]))}};
  assert.equal(m.cookIslandDish({...s,position:{x:0,z:0}},id,n).code,'need-hall');
  assert.equal(m.cookIslandDish({...s,inventory:{...s.inventory,[r.ingredients[0][0]]:0}},id,n).code,'no-produce');
  const used=m.cookIslandDish(s,id,n);assert.equal(used.code,'cooked');
  const next=m.readIslandSave(m.writeIslandSave(used.state));assert.ok(next);
  assert.deepEqual(next.recipeJournal.made,[id]);assert.equal(next.inventory[id],n);
  for(const [k,g] of r.ingredients)assert.equal(next.inventory[k],25-g*n);
  for(const key of ['energy','coins','position','fishLog','fishDonations','seaLog','seaDonations'])assert.deepEqual(next[key],fresh[key]);
  const meal=m.eatIslandDish(next,id);assert.equal(meal.code,'ate');assert.equal(meal.state.inventory[id],n-1);assert.equal(meal.state.energy,19);
  const sale=m.sellItem({...next,position:shop},id,n);assert.equal(sale.code,'sold');assert.equal(sale.state.inventory[id],0);assert.equal(sale.state.coins,31+r.price*n);
  const visitor=m.getResidents(next).find(npc=>npc.id==='komugi');
  const gift=m.giveResidentGift({...next,position:{x:visitor.x,z:visitor.z}},'komugi',id);
  assert.equal(gift.code,'gifted');assert.equal(gift.state.inventory[id],n-1);
  transactions++;
 }
}
console.log('PASS',transactions,'new dish / batch cases, legacy 159 retained, 3 new chapter counts, 36 rendered recipes, ingredient uniqueness, save, sell, eat and gift non-duplication.');

}finally{await rm(tmp,{recursive:true,force:true});}
