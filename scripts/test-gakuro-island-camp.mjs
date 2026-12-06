import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles:[js]}=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandFacilityConstructionActions';
export * from './src/mini-games/gakuro-island/islandCampData';
export * from './src/mini-games/gakuro-island/islandCampActions';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const e=await import('data:text/javascript;base64,'+Buffer.from(js.text).toString('base64'));
const date=m=>new Date(2026,m,5,11).valueOf(),id=e.CAMP_SITE,tent={x:1,z:2},light={x:3,z:2},view={x:5,z:2};
let previousJournal;
for(const [month,season] of [[3,'spring'],[6,'summer'],[9,'autumn'],[11,'winter']]){
 const raw=e.createIslandWithFacilityPlan({seed:'ribbon-river',mode:'real',name:'Island',playerName:'Tester'},date(month)),w=e.getIslandForState(raw),hall=w.entities.find(e=>e.id==='hall');
 const p=w.tiles.find(p=>e.canWalk(w,p)&&Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1);
 const s={...raw,position:{x:p.x,z:p.z},coins:105};
 const lots=e.listConstructionParcels(s,id);assert(lots.length);
 assert.equal(e.prepareFacilityConstruction(s,e.constructionChoice(s,id,lots[0].lot)).code,'locked');
 const ready={...s,gathered:Object.fromEntries(w.entities.filter(e=>e.item).slice(0,6).map(e=>[e.id,1])),
  fishLog:{carp:1,crucianCarp:1,bitterling:1},insectLog:{commonButterfly:1,grasshopper:1,robustCicada:1}};
 const build=lots.map(({lot})=>e.prepareFacilityConstruction(ready,e.constructionChoice(ready,id,lot))).find(x=>x.code==='built');
 assert(build&&build.route.length);
 const there={...build.next,position:build.door,...(previousJournal?{campJournal:previousJournal}:{})},r=e.campRound(there);assert.equal(r.season,season);assert(r.open);
 assert.equal(e.checkCampStep(ready,tent,r.key,'tent','flat',{}),'unavailable');
 assert.equal(e.checkCampStep(there,{x:3,z:5},r.key,'tent','flat',{}),'too-far');
 assert.equal(e.checkCampStep(there,tent,'old','tent','flat',{}),'stale');
 assert.equal(e.checkCampStep({...there,clockMinutes:there.clockMinutes-480},tent,r.key,'tent','flat',{}),'closed');
 assert.equal(e.checkCampStep(there,tent,r.key,'tent','puddle',{}),'wrong');
 assert.equal(e.checkCampStep(there,light,r.key,'light','lantern',{}),'not-yet');
 assert.equal(e.checkCampStep(there,tent,r.key,'tent','flat',{}),'prepared');
 const started={tent:'flat'};
 assert.equal(e.checkCampStep(there,light,r.key,'light','lantern',started),'prepared');
 const lit={...started,light:'lantern'};
 assert.equal(e.finishCamp(there,view,r.key,lit).code,'not-yet');
 const full={...lit,watch:String(e.CAMP_WATCH[season].count)};
 assert.equal(e.checkCampStep(there,view,r.key,'watch',full.watch,lit),'prepared');
 assert.equal(e.finishCamp(there,tent,r.key,full).code,'too-far');
 const a=e.finishCamp(there,view,r.key,full);assert.equal(a.code,'recorded');
 const saved=e.readIslandSave(e.writeIslandSave(a.next));
 assert.deepEqual(saved.campJournal,{version:1,seasons:[...(previousJournal?.seasons??[]),season]});
 previousJournal=saved.campJournal;
 for(const k of ['coins','energy','inventory','position','facilityConstruction'])assert.deepEqual(saved[k],there[k]);
 assert.equal(e.finishCamp(saved,view,r.key,full).code,'already');
 const corrupted=JSON.parse(e.writeIslandSave(saved));corrupted.state.campJournal.seasons.push(season);
 assert.equal(e.readIslandSave(JSON.stringify(corrupted)),null);
}
assert.deepEqual(previousJournal.seasons,e.CAMP_SEASONS);
console.log('PASS spring through winter: facility lock, correct stations/order, proximity, closed, date, wrong observations, single stamp, exact save/reload and unaffected resources');
