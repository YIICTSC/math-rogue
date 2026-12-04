import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/flowerGardenData';
export * from './src/mini-games/gakuro-island/flowerGardenActions';`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
for(const mode of ['real','play'])for(let i=0;i<5;i++)for(const species of m.GARDEN_KINDS){
 const s=m.createIsland({seed:'flower-'+i,name:'花の島',playerName:'試験',mode},0);
 const world=m.getIslandForState(s),h=world.entities.find(e=>e.id==='hall');
 const q=world.tiles.find(p=>Math.abs(p.x-h.x)+Math.abs(p.z-h.z)===1&&m.canWalk(world,p));
 s.position={x:q.x,z:q.z};s.coins=80;s.energy=27;s.inventory.wateringCan=1;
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
 state={...state,clockMinutes:state.clockMinutes+1440};
 const recross=(site,child,expected='done')=>{
  const c=m.gardenPreview(state.flowerGarden,site,m.getConditions(state).day).find(c=>c.child===child);
  assert(c);action(site,{kind:'cross',a:c.a,b:c.b,species:c.species,child},expected);
 };
 recross(1,'orange','wait');
 for(const site of [0,2,6,8])action(site,{kind:'water'});
 recross(1,'orange');recross(7,'pink');
 for(const site of [1,7])action(site,{kind:'water'});
 assert.equal(m.gardenPreview(state.flowerGarden,4,day+1).length,0);
 state={...state,clockMinutes:state.clockMinutes+1440};
 for(const site of [1,7])action(site,{kind:'water'});
 recross(4,'violet');action(4,{kind:'water'});
 assert.equal(state.flowerGarden.plants[4].color,'violet');
 assert(!m.flowerBloomed(state.flowerGarden.plants[4],day+2));
 const rewind={...state,clockMinutes:state.clockMinutes-1440};
 assert.equal(m.workFlowerGarden(rewind,near(4),{kind:'remove',day:day+1,site:4}).code,'unavailable');
 state={...state,clockMinutes:state.clockMinutes+1440};
 assert(m.flowerBloomed(state.flowerGarden.plants[4],day+3));
 action(4,{kind:'remove'});assert(state.flowerGarden.discovered.includes(m.gardenKey(species,'violet')));
 const invalid=JSON.parse(m.writeIslandSave(state));invalid.state.flowerGarden.plants[0].firstWater=0;
 assert.equal(m.readIslandSave(JSON.stringify(invalid)),null);
}
console.log('PASS flower garden 10 seeded slots × 3 species: real/play saves, growth, dated water, orange/pink/violet chain, colored discoveries and old data compatibility.');
