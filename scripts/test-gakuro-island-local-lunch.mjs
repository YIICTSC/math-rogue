import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{contents:['engine','farm','farmCatalog','islandTomisatoRecipes','islandLunchMenu','islandLunchActions','islandKitchenFamilies','islandPantryActions'].map(f=>`export * from './src/mini-games/gakuro-island/${f}';`).join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const time=new Date(2026,11,5,11).valueOf(),reload=s=>m.readIslandSave(m.writeIslandSave(s));
const newDishes=Object.entries(m.TOMISATO_LUNCH_RECIPES);
assert.equal(newDishes.length,16);assert.equal(m.DISH_IDS.length,250);assert.equal(m.KITCHEN_DISH_IDS.length,219);assert.equal(m.BAKERY_DISH_IDS.length,31);
assert.equal(m.ISLAND_LUNCH_MENUS.length,4);assert.equal(m.PANTRY_IDS.length,13);
assert.deepEqual(m.LOCAL_MENU_INDEXES,[4,5]);
const keys=new Set(newDishes.map(([id])=>id)),sig=r=>r.group+':'+JSON.stringify(r.ingredients.slice().sort(([a],[b])=>a.localeCompare(b)));
const combos=new Set(Object.entries(m.DISH_CATALOG).filter(([id])=>!keys.has(id)).map(([,r])=>sig(r)));
for(const [id,row] of newDishes){
 assert.equal(row.chapter,'local');assert.equal(new Set(row.ingredients.map(x=>x[0])).size,row.ingredients.length);
 assert(row.ingredients.every(([i,n])=>Object.hasOwn(m.ISLAND_ITEMS,i)&&n>0));
 assert(!combos.has(sig(row)),id);combos.add(sig(row));
}
const seeds=['ribbon-river','sunrise-mile','clover-shores',...Array.from({length:9},(_,i)=>'local-lunch-'+i)];
let rounds=0,prepared=0;
const front=(w,id)=>{
 const e=w.entities.find(e=>e.id===id);
 const q=w.tiles.find(p=>m.canWalk(w,p)&&Math.abs(p.x-e.x)+Math.abs(p.z-e.z)===1);
 return {x:q.x,z:q.z};
};
for(const seed of seeds)for(const mode of ['real','play']){
 const s=m.createIsland({seed,mode,name:'Island lunch',playerName:'Cook'},time);
 if(mode==='play')s.clockMinutes=11*60;
 const w=m.getIslandForState(s),hall=front(w,'hall'),shop=front(w,'shop'),door=m.islandFacilityDoor(w,'facility-lunch');
 s.position=shop;s.coins=400;
 for(const id of ['chickenThigh','gingerSoyGlaze','kinako']){
  const preview={item:id,quantity:5,coins:400,stock:0,revision:0};
  const r=m.buyPantrySupply(s,preview);assert.equal(r.code,'bought');assert.equal(r.next.inventory[id],5);
  assert.equal(r.next.coins,400-5*m.PANTRY_STOCK[id].price);assert.equal(m.buyPantrySupply(r.next,preview).code,'stale');
 }
 for(const [id,recipe] of newDishes)for(const n of m.DISH_BATCHES){
  const tester={...s,position:hall,inventory:{...s.inventory,...Object.fromEntries(recipe.ingredients.map(([key])=>[key,15]))}};
  const r=m.cookIslandDish(tester,id,n);assert.equal(r.code,'cooked');
  const loaded=reload(r.state);assert.ok(loaded);assert.equal(loaded.inventory[id],n);
  for(const [i,amount] of recipe.ingredients)assert.equal(loaded.inventory[i],15-amount*n);
  assert.deepEqual(loaded.recipeJournal.made,[id]);prepared++;
 }
 const opening={...s,position:door,energy:11};
 const former=((m.getConditions(opening).day-1+[...seed].reduce((n,c)=>(n+c.codePointAt(0))%4,0))%4);
 assert.equal(m.lunchMenu(opening).index,former);
 for(const index of m.LOCAL_MENU_INDEXES){
  const opt=m.lunchMenu(opening,index),{tray,extra,guests}=opt.menu;
  const ready={...opening,inventory:{...opening.inventory,[tray]:guests+1,[extra]:guests+1}};
  assert.equal(m.reviewIslandLunch({...ready,position:hall},{x:3,z:2},index).code,'too-far');
  assert.equal(m.reviewIslandLunch({...ready,clockMinutes:ready.clockMinutes+11*60},{x:3,z:2},index).code,'closed');
  assert.equal(m.reviewIslandLunch(ready,{x:3,z:5},index).code,'too-far');
  assert.equal(m.reviewIslandLunch(opening,{x:3,z:2},index).code,'stock');
  const review=m.reviewIslandLunch(ready,{x:3,z:2},index);assert.equal(review.ticket.menu,index);
  assert.equal(m.serveIslandLunch({...ready,coins:ready.coins+1},{x:3,z:2},review.ticket).code,'stale');
  const served=m.serveIslandLunch(ready,{x:3,z:2},review.ticket);assert.equal(served.code,'served');
  const next=reload(served.next);assert.ok(next);assert.equal(m.lunchMenu(next).index,index);
  assert.equal(next.inventory[tray],1);assert.equal(next.inventory[extra],1);assert.equal(next.coins,ready.coins+opt.reward);
  assert.equal(next.energy,11);assert.deepEqual(next.position,door);
  assert.equal(m.reviewIslandLunch(next,{x:3,z:2},index===4?5:4).code,'already');
  assert.equal(m.serveIslandLunch(next,{x:3,z:2},review.ticket).code,'stale');
  const tomorrow={...next,clockMinutes:next.clockMinutes+1440};assert.equal(m.lunchMenu(tomorrow).served,false);assert(m.lunchMenu(tomorrow).index<4);
  rounds++;
 }
}
console.log('PASS',prepared,'new recipe/batch saves;',rounds,'optional menu/receipt scenarios; existing daily rotation, all pantry purchases, stock, duplicate and replay protections.');
