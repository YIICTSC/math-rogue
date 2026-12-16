import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/flowerGardenData';
export * from './src/mini-games/gakuro-island/flowerGardenActions';
export * from './src/mini-games/gakuro-island/islandFlowerBuds';`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
for(const mode of ['real','play'])for(let i=0;i<5;i++)for(const species of m.GARDEN_KINDS){
 const s=m.createIsland({seed:'flower-'+i,name:'花の島',playerName:'試験',mode},0);
 const world=m.getIslandForState(s),h=world.entities.find(e=>e.id==='hall');
 const q=world.tiles.find(p=>Math.abs(p.x-h.x)+Math.abs(p.z-h.z)===1&&m.canWalk(world,p));
 s.position={x:q.x,z:q.z};s.coins=80;s.energy=27;s.inventory.wateringCan=1;
 const delay=m.GARDEN_GROWTH_DAYS[species];
 const day=m.getConditions(s).day,near=site=>({x:m.FLOWER_POTS[site].x,z:m.FLOWER_POTS[site].z+1});
 let state=s;
 const action=(site,a,expected='done',p=near(site))=>{
  const r=m.workFlowerGarden(state,p,{...a,day:m.getConditions(state).day,site});assert.equal(r.code,expected);
  if(expected==='done'){assert.equal(r.state.energy,27);assert.deepEqual(r.state.position,s.position);state=m.readIslandSave(m.writeIslandSave(r.state));assert(state);}
  else assert.equal(r.state,undefined);
 };
 assert.deepEqual(m.gardenNearby({x:2,z:3}),[3,4]);assert(!m.gardenWalkable(m.FLOWER_POTS[4]));
 action(0,{kind:'plant',species,color:'violet'},'unavailable');
 action(0,{kind:'plant',species,color:'red'},'far',{x:3,z:6});
 for(const [site,color] of [[0,'red'],[2,'yellow'],[6,'red'],[8,'white']]){
  action(site,{kind:'plant',species,color});action(site,{kind:'water'});action(site,{kind:'water'},'wait');
 }
 assert.equal(state.coins,44);
 assert.equal(m.gardenPreview(state.flowerGarden,1,day).length,0);
 state={...state,clockMinutes:state.clockMinutes+delay*1440};
 const recross=(site,child,expected='done')=>{
  const c=m.gardenPreview(state.flowerGarden,site,m.getConditions(state).day).find(c=>c.child===child);
  assert(c);action(site,{kind:'cross',a:c.a,b:c.b,species:c.species,child},expected);
 };
 recross(1,'orange','wait');
 for(const site of [0,2,6,8])action(site,{kind:'water'});
 recross(1,'orange');recross(7,'pink');
 for(const site of [1,7])action(site,{kind:'water'});
 assert.equal(m.gardenPreview(state.flowerGarden,4,day+delay).length,0);
 state={...state,clockMinutes:state.clockMinutes+delay*1440};
 for(const site of [1,7])action(site,{kind:'water'});
 recross(4,'violet');action(4,{kind:'water'});
 assert.equal(state.flowerGarden.plants[4].color,'violet');
 assert(!m.flowerBloomed(state.flowerGarden.plants[4],day+2*delay));
 const rewind={...state,clockMinutes:state.clockMinutes-1440};
 assert.equal(m.workFlowerGarden(rewind,near(4),{kind:'remove',day:day+2*delay-1,site:4}).code,'unavailable');
 state={...state,clockMinutes:state.clockMinutes+delay*1440};
 assert(m.flowerBloomed(state.flowerGarden.plants[4],day+3*delay));
 action(4,{kind:'remove'});assert(state.flowerGarden.discovered.includes(m.gardenKey(species,'violet')));
 const invalid=JSON.parse(m.writeIslandSave(state));invalid.state.flowerGarden.plants[0].firstWater=0;
 assert.equal(m.readIslandSave(JSON.stringify(invalid)),null);
}
console.log('PASS flower garden 10 seeded slots ×',m.GARDEN_KINDS.length,'flower species: real/play saves, species growth, dated water, hybrid chain and discovery.');
const ids=Object.keys(m.ISLAND_NEW_BLOOMS);
assert.equal(ids.length,60);assert.equal(m.GARDEN_KINDS.length,63);
const shapeSignatures=new Set();
for(const id of ids){
 const plan=m.originalBloom(id);
 assert(plan.length>=12&&plan.length<=24);
 assert(plan.every(({x,y,z,width,height,depth})=>Math.abs(x)+width/2<.5&&Math.abs(z)+depth/2<.5&&y-height/2>-.09&&y+height/2<1.15));
 shapeSignatures.add(JSON.stringify(plan.map(({ink,...shape})=>shape)));
 const plant={species:id,color:'yellow',planted:1,firstWater:1,watered:1,parent:false};
 const delay=m.GARDEN_GROWTH_DAYS[id];
 assert(!m.flowerBloomed(plant,delay));assert(m.flowerBloomed(plant,1+delay));
}
assert.equal(shapeSignatures.size,60,'Different geometry, not just pigment');
const discoveries=m.GARDEN_KINDS.flatMap(species=>Object.keys(m.GARDEN_COLORS).map(color=>m.gardenKey(species,color)));
assert.equal(discoveries.length,378);
for(const recorded of [306,258,210,162,114]){
 const old={version:1,maxDay:20,plants:{},discovered:discoveries.slice(0,recorded)};
 assert.equal(m.parseFlowerGarden(old).discovered.length,recorded);
}
assert.equal(m.parseFlowerGarden({version:1,maxDay:20,plants:{},discovered:discoveries.slice(0,66)}).discovered.length,66);
const save={version:1,maxDay:20,plants:{},discovered:discoveries};
assert.equal(m.parseFlowerGarden(save).discovered.length,m.GARDEN_DISCOVERY_COUNT);
assert.equal(m.parseFlowerGarden({...save,discovered:[...discoveries,'lotus:violet']}),undefined);
console.log('PASS distinct bounded 3D flower geometry, geometry-independent pigments, exact flowering day and old 66-/114-/162-/210-/258-/306-entry and full 378-entry journal saves.');

for(const mode of ['real','play']) {
 const time=new Date(2026,2,2,11).valueOf();
 let state=m.createIsland({seed:'ribbon-river',name:'四季の島',playerName:'試験',mode},time);
 const world=m.getIslandForState(state),hall=world.entities.find(e=>e.id==='hall');
 const p=world.tiles.find(t=>m.canWalk(world,t)&&Math.abs(t.x-hall.x)+Math.abs(t.z-hall.z)===1);
 state.position={x:p.x,z:p.z};state.coins=80;state.energy=27;
 const seasons=m.SHRUB_SEASONS,at=()=>m.getConditions(state);
 const work=(site,a,code,p={x:m.FLOWER_POTS[site].x,z:m.FLOWER_POTS[site].z+1})=>{
   const r=m.workFlowerGarden(state,p,{site,day:at().day,...a});
   assert.equal(r.code,code);
   if(r.state){
    const stored=m.readIslandSave(m.writeIslandSave(r.state));
    assert(m.sameFlowerGarden(r.state.flowerGarden,stored.flowerGarden));
    state=stored;
   }else assert(!['done','stamped'].includes(code));
   assert.equal(state.energy,27);
 };
 assert.equal(at().season,'spring');
 for(const [i,species] of m.GARDEN_SHRUB_IDS.entries()){
  work(i,{kind:'plant-shrub',species},'far',{x:3,z:6});
  work(i,{kind:'plant-shrub',species},'done');
  work(i,{kind:'plant',species:'cosmos',color:'red'},'unavailable');
  work(i,{kind:'observe-shrub'},'wait');
  work(i,{kind:'water'},'tool');state.inventory.wateringCan=1;
  work(i,{kind:'water'},'done');work(i,{kind:'water'},'wait');state.inventory.wateringCan=0;
 }
 state.inventory.wateringCan=1;
 assert.equal(state.coins,32);
 for(const [i,season] of seasons.entries()){
  const target=mode==='real'?[new Date(2026,2,4,11),new Date(2026,5,1,11),new Date(2026,8,1,11),new Date(2026,11,1,11)][i].valueOf()/60000:
    (i===0?2:7*i)*1440+660;
  state={...state,clockMinutes:Math.floor(target)};
  assert.equal(at().season,season);
  assert(m.shrubBloomed(state.flowerGarden.shrubs[i],at().day,season));
  work((i+1)%4,{kind:'observe-shrub'},'wait');
  work(i,{kind:'observe-shrub'},'stamped');
  work(i,{kind:'observe-shrub'},'wait');
  assert.deepEqual(state.flowerGarden.stamps,seasons.slice(0,i+1));
 }
 const bad=JSON.parse(m.writeIslandSave(state));
 bad.state.flowerGarden.stamps.push('winter');assert.equal(m.readIslandSave(JSON.stringify(bad)),null);
 work(3,{kind:'remove'},'done');assert(!state.flowerGarden.shrubs[3]);assert.equal(state.flowerGarden.stamps.length,4);
 state={...state,clockMinutes:state.clockMinutes-1440};
 work(0,{kind:'remove'},'unavailable');
}
console.log('PASS four perennial shrub species × real/play seasons, growth, proximity, charges, save parser, replay and rollback');
