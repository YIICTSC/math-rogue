import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles:[code]}=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandDistrictActions';
export * from './src/mini-games/gakuro-island/islandFacilityConstructionActions';
export * from './src/mini-games/gakuro-island/islandFacilityConstructionData';
export * from './src/mini-games/gakuro-island/islandSeedShopActions';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const e=await import('data:text/javascript;base64,'+Buffer.from(code.text).toString('base64'));
const date=new Date(2026,11,5,11).valueOf(),nursery='facility-seed-shop';
const buildings=s=>e.getIslandForState(s).entities.filter(x=>x.kind==='facility');
const round=s=>e.readIslandSave(e.writeIslandSave(s));
const pos=({x,z})=>({x,z});
const key=({x,z})=>[x,z].join(',');
const legacyKeeps=(a,b,id=nursery)=>assert.deepEqual(buildings(b).filter(x=>x.id!==id),buildings(a).filter(x=>x.id!==id));
let total=0,protectedPaths=0,oldMoves=0;
for(const seed of ['ribbon-river','sunrise-mile','clover-shores','facility-east'])for(const mode of ['real','play']){
 let s=e.createIsland({seed,mode,name:'Legacy island',playerName:'Tester'},date);
 const old=e.getIslandForState(s),hall=old.entities.find(x=>x.id==='hall'),ctx=e.districtRoutes(s);
 const side=old.tiles.find(p=>Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1&&ctx.reachable.has(key(p)));
 s={...s,coins:104,position:pos(side),bank:{version:1,balance:17,revision:1,receipts:[{action:'deposit',amount:17,day:1,minute:600,balance:17}]},gathered:Object.fromEntries(old.entities.filter(e=>e.item).slice(0,3).map(e=>[e.id,1]))};
 // Actual original relocation path, including old stored district coordinates.
 const history=e.newDistrictHistory();
 const oldMove=(state,h)=>['facility-weather-lab','facility-park','facility-library'].flatMap(id=>e.availableDistrictLots(state,id).map(to=>
  e.prepareDistrictMove(state,h,e.districtChoice(state,'move',{id,from:e.districtDestination(state,id),to})))).find(r=>r.code==='moved');
 const relocated=oldMove(s,history);
 if(relocated){s=relocated.next;oldMoves++;}
 const oldSaved=round(s);assert(oldSaved&&!oldSaved.facilityConstruction);legacyKeeps(s,oldSaved);
 assert(e.canPlanFacilities(oldSaved));
 const lots=e.listConstructionParcels(oldSaved,nursery);
 assert(lots.length);
 const buildAt=(state,lot)=>e.prepareFacilityConstruction(state,e.constructionChoice(state,nursery,lot));
 const occupied=lots.find(p=>buildings(oldSaved).some(f=>key(f)===key(p)));
 if(occupied)assert.equal(buildAt(oldSaved,occupied.lot).code,'occupied');
 const options=lots.filter(p=>buildAt(oldSaved,p.lot).code==='built');
 assert(options.length>=2,seed+' '+mode);
 const [protectedLot,safeLot]=options;
 const withPath={...oldSaved,customPaths:{...oldSaved.customPaths,[key(protectedLot)]:'stone'}};
 const baseline=round(withPath);assert(baseline);
 assert.equal(baseline.customPaths[key(protectedLot)],'stone');
 assert.equal(buildAt(baseline,protectedLot.lot).code,'occupied');protectedPaths++;
 assert.equal(e.prepareFacilityConstruction(baseline,e.constructionChoice(baseline,'facility-bank',safeLot.lot)).code,'existing');
 const pick=e.constructionChoice(baseline,nursery,safeLot.lot);
 const r=e.prepareFacilityConstruction(baseline,pick);assert.equal(r.code,'built');
 assert(r.route.length>1);
 for(let i=1;i<r.route.length;i++)assert(e.canStepIslandSurface(r.next,r.route[i-1],r.route[i]));
 assert.deepEqual(r.next.facilityConstruction,{version:1,revision:1,lots:{[nursery]:safeLot.lot},legacy:true});
 legacyKeeps(baseline,r.next);assert.equal(buildings(r.next).length,buildings(baseline).length+1);
 const loaded=round(r.next);assert(loaded);
 for(const k of ['position','districtLayout','customPaths','facilityConstruction','inventory','bank'])assert.deepEqual(loaded[k],r.next[k],k);
 legacyKeeps(baseline,loaded);
 assert.equal(e.prepareFacilityConstruction(loaded,pick).code,'stale');
 const forged=JSON.parse(e.writeIslandSave(loaded));
 forged.state.facilityConstruction.revision++;
 forged.state.facilityConstruction.lots['facility-bank']=protectedLot.lot;
 assert.equal(e.readIslandSave(JSON.stringify(forged)),null);
 const canStillRelocate=oldMove(loaded,history);assert(canStillRelocate);
 assert.deepEqual(e.islandFacilityDoor(e.getIslandForState(canStillRelocate.next),nursery),r.door);
 const a={...loaded,position:r.door};
 const q=e.seedQuote(a,{crop:'cabbage',quantity:3});
 const buy=e.buyIslandSeeds(a,{x:3,z:2},q);
 assert.equal(buy.code,'bought');const shopped=round(buy.next);assert(shopped);
 assert.equal(shopped.inventory.cabbageSeed,a.inventory.cabbageSeed+3);
 assert.equal(shopped.coins,a.coins-q.total);legacyKeeps(baseline,shopped);
 const moved=options.map(p=>buildAt(loaded,p.lot)).find(o=>o.code==='moved');
 // The first good vacant tile was reserved by our new path; choose from the rest.
 const movedFurther=moved??lots.map(p=>buildAt(loaded,p.lot)).find(o=>o.code==='moved');
 assert(movedFurther&&round(movedFurther.next));legacyKeeps(baseline,movedFurther.next);
 total++;
}
assert.equal(total,8);assert.equal(oldMoves,8);assert.equal(protectedPaths,8);
console.log('PASS 8 legacy saves with prior relocations; exact old coordinates and paths; additive construction, same entry route, ordinary purchase, replay and invalid save protection');
