import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles:[js]}=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandFacilityConstructionActions';
export * from './src/mini-games/gakuro-island/islandDesignStudio.ts';
export * from './src/mini-games/gakuro-island/islandVacationVillas';
export {DISH_IDS} from './src/mini-games/gakuro-island/farmCatalog';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(js.text).toString('base64'));
const clock=Date.parse('2026-12-09T11:00:00+09:00');
const labels=Object.keys(m.VACATION_VILLAS);
const store=()=>{const db=new Map();return {getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};};
for(const seed of ['ribbon-river','sunrise-mile','clover-shores']){
 const old=m.createIsland({seed,mode:'real',name:'Legacy',playerName:'Legacy'},clock);
 const state=m.createIslandWithFacilityPlan({seed,mode:'real',name:'Island',playerName:'Tester'},clock),w=m.getIslandForState(state);
 const hall=w.entities.find(e=>e.id==='hall'),p=w.tiles.find(p=>m.canWalk(w,p)&&Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1);
 let s={...state,position:{x:p.x,z:p.z},gathered:Object.fromEntries(w.entities.filter(e=>e.item).slice(0,6).map(e=>[e.id,1])),recipeJournal:{version:1,made:m.DISH_IDS.slice(0,6)}};
 for(const id of labels){
  const villa=m.VACATION_VILLAS[id],job=villa.job,db=store();
  assert.equal(m.vacationVillaForJob(job),id);
  assert.equal(m.islandFacilityDoor(m.getIslandForState(old),id),undefined,'no forced building on old saves');
  assert(m.emptyVacationVilla(id).finished);assert.equal(m.publishedStudio(s,job,db),null);
  const [first,second]=m.STUDIO_JOBS[job].items;
  let plan=m.newStudio();plan=m.studioPlace(plan,first,16);plan=m.studioPlace(plan,second,7);plan={...plan,finished:true};
  const published=m.saveStudio(s,job,null,plan,db);assert(published);
  const draft={...plan,finished:false,options:{...plan.options,wall:2},pieces:{[second]:7}};
  const raw=m.saveStudio(s,job,published,draft,db);assert(raw);
  assert.equal(m.readStudio(s,job,db).plan.finished,false);assert.deepEqual(m.publishedStudio(s,job,db),plan);
  assert.equal(m.publishedStudio({...s,mode:'play'},job,db),null);
  const invalid=JSON.parse(raw);invalid.published.pieces={[second]:7};
  db.setItem(m.studioKey(s,job),JSON.stringify(invalid));
  assert.equal(m.publishedStudio(s,job,db),null);db.setItem(m.studioKey(s,job),raw);
  const updated={...draft,pieces:{...plan.pieces},finished:true};
  assert(m.saveStudio(s,job,raw,updated,db));assert.deepEqual(m.publishedStudio(s,job,db),updated);
  const build=m.listConstructionParcels(s,id).map(p=>m.prepareFacilityConstruction(s,m.constructionChoice(s,id,p.lot))).find(r=>r.code==='built');
  assert(build&&build.route.length>1,seed+': '+id);
  for(let i=1;i<build.route.length;i++)assert(m.canStepIslandSurface(build.next,build.route[i-1],build.route[i]));
  const read=m.readIslandSave(m.writeIslandSave(build.next));assert(read);
  assert.equal(m.islandFacilityAt(m.getIslandForState(read),build.door),id);
  for(const k of ['coins','energy','inventory','position'])assert.deepEqual(read[k],s[k],k);
  s=read;
 }
}
console.log('PASS vacation villas: nine safe physical builds, exact visit IDs, island/save isolation, and completed furnishings preserved during remodel.');
