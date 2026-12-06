import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles:[js]}=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandFacilityConstructionActions';
export * from './src/mini-games/gakuro-island/islandSupermarketData';
export * from './src/mini-games/gakuro-island/islandSupermarketActions';
export {DISH_IDS} from './src/mini-games/gakuro-island/farmCatalog';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const e=await import('data:text/javascript;base64,'+Buffer.from(js.text).toString('base64'));
for(const [i,month] of [3,6,9,11].entries()){
 const time=new Date(2026,month,5,11).valueOf(),site=e.SUPER_SITE,desk={x:1,z:2},scales={x:3,z:2},deck={x:5,z:2};
 const initial=e.createIslandWithFacilityPlan({seed:'ribbon-river',mode:'real',name:'Island',playerName:'Tester'},time);
 const w=e.getIslandForState(initial),hall=w.entities.find(x=>x.id==='hall');
 const {x,z}=w.tiles.find(p=>e.canWalk(w,p)&&Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1);
 const here={...initial,position:{x,z}};
 const lots=e.listConstructionParcels(here,site);assert(lots.length);
 assert.equal(e.prepareFacilityConstruction(here,e.constructionChoice(here,site,lots[0].lot)).code,'locked');
 const high={...here,gathered:Object.fromEntries(w.entities.filter(e=>e.item).slice(0,6).map(e=>[e.id,1])),
  fishLog:{carp:1,crucianCarp:1,bitterling:1},insectLog:{commonButterfly:1,grasshopper:1,robustCicada:1},
  recipeJournal:{version:1,made:e.DISH_IDS.slice(0,6)}};
 assert.equal(e.facilityAchievement(high).stage,4);
 const built=lots.map(({lot})=>e.prepareFacilityConstruction(high,e.constructionChoice(high,site,lot))).find(x=>x.code==='built');
 assert(built&&built.route.length>1);
 const s={...built.next,position:built.door,coins:104};
 const r=e.superRound(s);assert(r.open);
 const cart={islandRice:2,[e.SUPER_SPECIALS[r.season].item]:2,firmTofu:1};
 const q=e.superQuote(s,cart);assert(q);assert.equal(q.lines.find(x=>x.id===e.SUPER_SPECIALS[r.season].item).unit,e.superPrice(e.SUPER_SPECIALS[r.season].item,r.season));
 const apply=(state=s,p=deck,t=q)=>e.purchaseSuper(state,p,t);
 assert.equal(apply(here).code,'unavailable');assert.equal(apply(s,desk).code,'too-far');
 assert.equal(apply({...s,clockMinutes:s.clockMinutes-300}).code,'closed');
 assert.equal(apply(s,deck,{...q,total:0}).code,'stale');
 assert.equal(apply(s,deck,{...q,season:'fake'}).code,'stale');
 assert.equal(apply({...s,coins:s.coins+1}).code,'stale');
 const poor={...s,coins:0};assert.equal(apply(poor,deck,e.superQuote(poor,cart)).code,'poor');
 const full={...s,inventory:{...s.inventory,firmTofu:e.INVENTORY_LIMIT}};assert.equal(apply(full,deck,e.superQuote(full,cart)).code,'full');
 for(const bad of [{},{fake:1},{islandRice:-1},{islandRice:7},{islandRice:2.5},{islandRice:6,firmTofu:6,misoPaste:1}])assert.equal(e.superQuote(s,bad),undefined);
 const result=apply();assert.equal(result.code,'bought');
 const saved=e.readIslandSave(e.writeIslandSave(result.next));assert(saved);
 assert.equal(saved.superReceipt.total,q.total);assert.equal(saved.retailRevision,(s.retailRevision??0)+1);
 assert.equal(saved.coins,s.coins-q.total);assert.equal(saved.energy,s.energy);
 for(const l of q.lines)assert.equal(saved.inventory[l.id],s.inventory[l.id]+l.quantity);
 assert.equal(apply(saved).code,'stale');
 const corrupt=JSON.parse(e.writeIslandSave(saved));corrupt.state.superReceipt.lines[0].quantity+=1;
 assert.equal(e.readIslandSave(JSON.stringify(corrupt)),null);
 const historical={...saved,superReceipt:{...saved.superReceipt,lines:saved.superReceipt.lines.map((l,j)=>j===0?{...l,unit:l.unit+1}:l),
  total:saved.superReceipt.total+saved.superReceipt.lines[0].quantity}};
 assert.equal(e.readIslandSave(e.writeIslandSave(historical)).superReceipt.total,historical.superReceipt.total,'Historical prices remain displayable');
 const later={...saved,retailRevision:saved.retailRevision+1};assert.equal(e.readIslandSave(e.writeIslandSave(later)).superReceipt.total,q.total);
}
console.log('PASS 4 supermarket seasons: prices, exact cart, facility/station/hour/stale/full/poor guards, atomic receipt/replay');
