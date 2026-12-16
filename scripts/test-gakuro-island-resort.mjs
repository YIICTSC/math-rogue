import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles:[js]}=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandFacilityConstructionActions';
export * from './src/mini-games/gakuro-island/islandResortData';
export * from './src/mini-games/gakuro-island/islandResortActions';
export {DISH_IDS} from './src/mini-games/gakuro-island/farmCatalog';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const e=await import('data:text/javascript;base64,'+Buffer.from(js.text).toString('base64'));
let album;
for(const [i,month] of [3,6,9,11].entries()){
 const time=new Date(2026,month,5,11).valueOf(),site=e.RESORT_SITE,desk={x:1,z:2},scales={x:3,z:2},deck={x:5,z:2};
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
 const s={...built.next,position:built.door,resortAlbum:album};
 const r=e.resortRound(s);assert(r.open);
 const apply=(state=s,p=deck,key=r.key,view='lantern',mood='night')=>e.recordResort(state,p,key,view,mood);
 assert.equal(apply(here).code,'unavailable');
 assert.equal(apply(s,desk).code,'too-far');
 assert.equal(apply(s,deck,'wrong').code,'stale');
 assert.equal(apply(s,deck,r.key,'unknown','night').code,'unavailable');
 assert.equal(apply(s,deck,r.key,'lantern','unknown').code,'unavailable');
 assert.equal(apply({...s,clockMinutes:s.clockMinutes-300}).code,'closed');
 const result=apply();assert.equal(result.code,'recorded');
 const saved=e.readIslandSave(e.writeIslandSave(result.next));assert(saved);assert.equal(saved.resortAlbum.cards.length,i+1);
 assert.equal(apply(saved).code,'duplicate');
 for(const k of ['coins','energy','clockMinutes','inventory','position','facilityConstruction','airPassport','fairAlbum'])assert.deepEqual(saved[k],s[k],k);
 const newer=apply(saved,desk,r.key,'bay','dusk');assert.equal(newer.code,'updated');assert.equal(newer.next.resortAlbum.cards.length,i+1);
 assert.deepEqual(newer.next.resortAlbum.cards.at(-1),{season:r.season,view:'bay',mood:'dusk'});
 const corrupt=JSON.parse(e.writeIslandSave(saved));corrupt.state.resortAlbum.cards.push(corrupt.state.resortAlbum.cards[0]);
 assert.equal(e.readIslandSave(JSON.stringify(corrupt)),null);
 album=saved.resortAlbum;
}
console.log('PASS 4 seasons: site and 3 viewpoints, guarded postcard insert/replace/no duplicate, save and untouched resources/clock');
