import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles:[js]}=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandFacilityConstructionActions';
export * from './src/mini-games/gakuro-island/islandSalonData';
export * from './src/mini-games/gakuro-island/islandSalonActions';
export {DISH_IDS} from './src/mini-games/gakuro-island/farmCatalog';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const e=await import('data:text/javascript;base64,'+Buffer.from(js.text).toString('base64'));


for(const month of [3,6,9,11]){
 const time=new Date(2026,month,5,11).valueOf(),site=e.SALON,mirror={x:3,z:2};
 const s0=e.createIslandWithFacilityPlan({seed:'ribbon-river',mode:'real',name:'Island',playerName:'Tester',avatar:'magic-minato'},time);
 const w=e.getIslandForState(s0),hall=w.entities.find(v=>v.id==='hall');
 const {x,z}=w.tiles.find(p=>e.canWalk(w,p)&&Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1);
 const start={...s0,position:{x,z},coins:100,wardrobe:{version:1,revision:1,owned:['petal'],wear:'petal'},clothesWardrobe:{version:1,revision:1,owned:['satchel'],wear:'satchel'}};
 const plots=e.listConstructionParcels(start,site);
 assert.equal(e.prepareFacilityConstruction(start,e.constructionChoice(start,site,plots[0].lot)).code,'locked');
 const ready={...start,gathered:Object.fromEntries(w.entities.filter(v=>v.item).slice(0,6).map(v=>[v.id,1])),recipeJournal:{version:1,made:e.DISH_IDS.slice(0,6)}};
 assert.equal(e.facilityAchievement(ready).stage,3);
 const built=plots.map(({lot})=>e.prepareFacilityConstruction(ready,e.constructionChoice(ready,site,lot))).find(v=>v.code==='built');
 assert(built&&built.route.length>1);
 let s={...built.next,position:built.door};
 const r=e.salonRound(s),event=e.SALON_EVENTS[r.season];assert(event);
 assert(e.HAIR_TONE_IDS.includes(event.tone));
 assert.equal(e.confirmSalon(start,mirror,r.key,{shape:'clip',tone:'mint'}).code,'unavailable');
 assert.equal(e.confirmSalon(s,{x:1,z:5},r.key,{shape:'clip',tone:'mint'}).code,'too-far');
 assert.equal(e.confirmSalon({...s,clockMinutes:s.clockMinutes+600},mirror,r.key,{shape:'clip',tone:'mint'}).code,'closed');
 assert.equal(e.confirmSalon(s,mirror,'previous',{shape:'clip',tone:'mint'}).code,'stale');
 assert.equal(e.confirmSalon(s,mirror,r.key,{shape:'clip',tone:'cyan'}).code,'unavailable');
 assert.equal(e.confirmSalon(s,mirror,r.key,undefined).code,'unchanged');
 let choices=0;
 for(const shape of e.HAIR_SHAPE_IDS)for(const tone of e.HAIR_TONE_IDS){
  if(shape==='none'&&tone==='original')continue;
  choices++;

  const look={shape,tone},before=s,key=e.salonRound(s).key;
  const result=e.confirmSalon(s,mirror,key,look);assert.equal(result.code,'styled');
  s=e.readIslandSave(e.writeIslandSave(result.next));assert(s);
  assert.deepEqual(s.salonStyle.look,look);
  assert.equal(e.confirmSalon(s,mirror,key,look).code,'stale');
  assert.equal(e.confirmSalon(s,mirror,e.salonRound(s).key,look).code,'unchanged');
  for(const k of ['coins','energy','avatar','wardrobe','clothesWardrobe','clockMinutes','inventory','position','facilityConstruction'])assert.deepEqual(s[k],before[k],k);
 }
 const old=s;
 const look={shape:'none',tone:'chestnut',style:'bob',makeup:'rose'};
 const next=e.confirmSalon(s,mirror,e.salonRound(s).key,look);
 assert.equal(next.code,'styled');
 s=e.readIslandSave(e.writeIslandSave(next.next));
 assert.deepEqual(s.salonStyle,{version:1,revision:choices+1,look});
 for(const property of ['coins','avatar','clothesWardrobe','wardrobe','energy','inventory'])assert.deepEqual(s[property],old[property],property);
 assert.equal(e.confirmSalon(s,mirror,e.salonRound(s).key,look).code,'unchanged');
 assert.equal(e.confirmSalon(s,mirror,e.salonRound(s).key,{...look,makeup:'bogus'}).code,'unavailable');
 assert.equal(e.salonReplacesHair?.({shape:'clip',tone:'mint'}),false);
 const removed=e.confirmSalon(s,mirror,e.salonRound(s).key,undefined);assert.equal(removed.code,'removed');
 assert.deepEqual(e.readIslandSave(e.writeIslandSave(removed.next)).salonStyle,{version:1,revision:choices+2});
 const corrupt=JSON.parse(e.writeIslandSave(s));corrupt.state.salonStyle.look.tone='cyan';
 assert.equal(e.readIslandSave(JSON.stringify(corrupt)),null);
}
console.log('PASS four seasons, accessory/color combinations, hair and makeup save/restore, legacy compatibility, no spending, stale prevention and removal.');
