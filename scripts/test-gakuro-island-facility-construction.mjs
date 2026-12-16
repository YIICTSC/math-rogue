import assert from 'node:assert/strict';
import {build} from 'esbuild';
const b=await build({stdin:{contents:`
 export * from './src/mini-games/gakuro-island/engine';
 export {DISH_IDS} from './src/mini-games/gakuro-island/farmCatalog';
 export * from './src/mini-games/gakuro-island/islandFacilityConstructionActions';
 export * from './src/mini-games/gakuro-island/islandFacilityConstructionData';
 export * from './src/mini-games/gakuro-island/islandDistrictActions';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const time=new Date(2026,11,5,11).valueOf(),key=({x,z})=>x+','+z;
assert.deepEqual(m.CONSTRUCTION_PARCELS.slice(0,28),[-4,-2,1,3].flatMap(z=>[1,3,5,7,9,11,13].map(x=>({x,z}))));
assert.equal(new Set(m.CONSTRUCTION_PARCELS.map(key)).size,m.CONSTRUCTION_PARCELS.length);
const foundations=['ribbon-river','sunrise-mile','clover-shores','facility-east'];
for(const seed of foundations)for(const mode of ['real','play']){
 const fresh=m.createIslandWithFacilityPlan({seed,mode,name:'Island',playerName:'Tester'},time);
 const w=m.getIslandForState(fresh),orig=m.createIsland({seed,mode,name:'Legacy',playerName:'Tester'},time);
 const legacy=m.readIslandSave(m.writeIslandSave(orig));
 assert.deepEqual(m.getIslandForState(legacy).entities,m.getIslandForState(orig).entities);
 const preEast=JSON.parse(m.writeIslandSave(orig));
 for(const k of ['districtLayout','campusSite','parkSite','windHallSite','retailSite','tailorSite','cinemaSite','weatherLabSite'])delete preEast.state[k];
 preEast.state.bank={version:1,balance:17,revision:1,receipts:[{action:'deposit',amount:17,day:1,minute:600,balance:17}]};
 const upgraded=m.readIslandSave(JSON.stringify(preEast));assert(upgraded);
 assert.deepEqual(upgraded.position,orig.position);
 assert.deepEqual(upgraded.bank,preEast.state.bank);
 assert.deepEqual(upgraded.facilityConstruction,{version:1,revision:0,lots:{},retained:['facility-bank']});
 assert.deepEqual(m.getIslandForState(upgraded).entities.filter(e=>e.kind==='facility').map(e=>e.id),['facility-museum','facility-bank']);
 assert.deepEqual(m.readIslandSave(m.writeIslandSave(upgraded)),upgraded);
 assert.deepEqual(w.entities.filter(p=>p.kind==='facility').map(p=>p.id),['facility-museum']);
 assert(!m.getIslandForState(fresh).entities.some(p=>p.id==='facility-park'));
 assert.deepEqual(m.readIslandSave(m.writeIslandSave(fresh)),fresh);
 const hall=w.entities.find(e=>e.id==='hall');
 const p=w.tiles.find(p=>m.canWalk(w,p)&&Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1);
 const initial={...fresh,position:{x:p.x,z:p.z}};
 assert(m.canPlanFacilities(initial));
 const id='facility-park',lots=m.listConstructionParcels(initial,id),pick=lots[0];
 assert.equal(m.prepareFacilityConstruction(initial,m.constructionChoice(initial,id,pick.lot)).code,'locked');
 const refs=w.entities.filter(e=>e.item).slice(0,6).map(key=>[key.id,1]);
 const first={...initial,gathered:Object.fromEntries(refs.slice(0,3))};
 assert.equal(m.facilityAchievement(first).stage,1);
 const choices=m.listConstructionParcels(first,id).map(({lot})=>m.prepareFacilityConstruction(first,m.constructionChoice(first,id,lot))).filter(x=>'next'in x);
 assert(choices.length>=12);assert(!m.islandFacilityDoor(m.getIslandForState(first),id));
 const high={...initial,gathered:Object.fromEntries(refs),
  fishLog:{carp:1,crucianCarp:1,bitterling:1},insectLog:{commonButterfly:1,grasshopper:1,robustCicada:1},
  recipeJournal:{version:1,made:m.DISH_IDS.slice(0,6)},consultation:{version:1,stamps:['connections','growing','welcome','museum']}};
 assert.equal(m.facilityAchievement(high).stage,4);
 let s=high;
 const ids=m.CONSTRUCTIBLE_FACILITIES;
 const order=mode==='play'?[...ids].reverse():ids;
 for(const id of order){
  const choices=m.listConstructionParcels(s,id).map(({lot})=>m.prepareFacilityConstruction(s,m.constructionChoice(s,id,lot))).filter(x=>'next'in x);
  assert(choices.length>0,seed+' '+mode+' '+id);
  const b=mode==='play'?choices.at(-1):choices[0];
  assert.equal(b.code,'built');assert(b.route.length>1);
  for(let i=1;i<b.route.length;i++)assert(m.canStepIslandSurface(b.next,b.route[i-1],b.route[i]));
  assert.deepEqual(b.next.inventory,s.inventory);assert.equal(b.next.coins,s.coins);assert.equal(b.next.energy,s.energy);
  assert.deepEqual(b.next.position,s.position);s=b.next;
 }
 const raw=m.writeIslandSave(s),round=m.readIslandSave(raw);
 assert(round);assert.deepEqual(round.facilityConstruction,s.facilityConstruction);
 assert.equal(m.getIslandForState(round).entities.filter(e=>e.kind==='facility').length,1+ids.length);
 const bad=JSON.parse(raw);bad.state.facilityConstruction.lots['facility-park']=bad.state.facilityConstruction.lots['facility-cafe'];
 assert.equal(m.readIslandSave(JSON.stringify(bad)),null);
 const parked=choices[0].next,there=m.islandFacilityDoor(m.getIslandForState(parked),id),move=m.listConstructionParcels(parked,id)
  .map(({lot})=>m.prepareFacilityConstruction(parked,m.constructionChoice(parked,id,lot))).find(o=>o.code==='moved');
 assert(move&&key(move.door)!==key(there));
 assert.equal(m.prepareFacilityConstruction(move.next,m.constructionChoice(parked,id,move.next.facilityConstruction.lots[id])).code,'stale');
}
console.log('PASS 8 islands, all '+m.CONSTRUCTIBLE_FACILITIES.length+' optional buildings forward/reverse, exact new placements, safe walks, save policy and legacy intact');
