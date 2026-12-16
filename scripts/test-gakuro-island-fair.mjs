import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles:[js]}=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandFacilityConstructionActions';
export * from './src/mini-games/gakuro-island/islandFairData';
export * from './src/mini-games/gakuro-island/islandFairActions';
export {DISH_IDS} from './src/mini-games/gakuro-island/farmCatalog';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const e=await import('data:text/javascript;base64,'+Buffer.from(js.text).toString('base64'));
let album;
for(const [i,month] of [3,6,9,11].entries()){
 const time=new Date(2026,month,5,11).valueOf(),site=e.FAIR_SITE,desk={x:1,z:2},scales={x:3,z:2},deck={x:5,z:2};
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
 const s={...built.next,position:built.door,fairAlbum:album};
 const r=e.fairRound(s),apply=(state=s,p=deck,k=r.key,pattern=r.pattern,station=2)=>e.checkFair(state,p,k,pattern,station);
 assert.deepEqual(r.pattern,e.FAIR_PATTERNS[e.FAIR_SEASONS[i]]);
 assert.equal(apply(here).code,'unavailable');assert.equal(apply(s,desk).code,'too-far');
 assert.equal(apply(s,deck,'invalid').code,'stale');assert.equal(apply(s,deck,r.key,['moon','moon','moon']).code,'wrong-pattern');
 assert.equal(apply(s,deck,r.key,['star','star','forged']).code,'wrong-pattern');
 assert.equal(apply(s,deck,r.key,['star']).code,'wrong-pattern');
 assert.equal(apply({...s,clockMinutes:s.clockMinutes-120}).code,'closed');
 assert.equal(apply(s,desk,r.key,[],0).code,'ready');assert.equal(apply(s,scales,r.key,r.pattern,1).code,'ready');
 const result=apply();assert.equal(result.code,'recorded');
 const saved=e.readIslandSave(e.writeIslandSave(result.next));assert(saved);assert.deepEqual(saved.fairAlbum.badges,e.FAIR_SEASONS.slice(0,i+1));
 for(const k of ['coins','energy','inventory','position','facilityConstruction','airPassport','parkLedger'])assert.deepEqual(saved[k],s[k],k);
 assert.equal(apply(saved).code,'duplicate');
 const corrupt=JSON.parse(e.writeIslandSave(saved));corrupt.state.fairAlbum.badges.push('fake');
 assert.equal(e.readIslandSave(JSON.stringify(corrupt)),null);
 album=saved.fairAlbum;
}
console.log('PASS 4 fair seasons: ticket and ordered lanterns, valid repeat shapes, station/hour/save guards, one badge per season, unchanged resources');
