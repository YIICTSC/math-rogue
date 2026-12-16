import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/museumGeologyData';
export * from './src/mini-games/gakuro-island/museumGeologyActions';`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
let total=0;const counts={angular:0,pebble:0,sand:0};
for(const mode of ['real','play'])for(let i=0;i<10;i++){
 const s=m.createIsland({seed:'geology-'+i,name:'観察島',playerName:'旅人',mode},0),world=m.getIslandForState(s),h=world.entities.find(e=>e.id==='hall');
 const hall=world.tiles.find(p=>m.canWalk(world,p)&&Math.abs(p.x-h.x)+Math.abs(p.z-h.z)===1);
 s.position={x:hall.x,z:hall.z};s.coins=31;s.energy=20;s.inventory.stone=14;
 const desk={x:3,z:2};
 assert.equal(m.donateGeology(s,desk,'angular').code,'no-sample');
 assert.equal(m.sampleGeology(s,'invented').code,'wrong-site');
 assert(!m.geologyWalkable(m.GEOLOGY_DESK));assert(!m.geologyWalkable(m.GEOLOGY_MODEL));
 let result=s;
 for(const id of m.GEOLOGY_IDS){
  const target=world.tiles.find(({x,z})=>m.geologyFieldChoices({...s,position:{x,z}}).includes(id));
  if(!target)continue;
  const position={x:target.x,z:target.z},field={...result,position};
  assert.equal(m.sampleGeology({...field,energy:0},id).code,'energy');
  const a=m.sampleGeology(field,id);
  assert.equal(a.code,'sampled');assert.equal(a.next.energy,result.energy-1);
  assert.deepEqual(a.next.position,position);assert.equal(a.next.geology.specimens[id],'held');
  assert.equal(m.sampleGeology(a.next,id).code,'already');
  const reload=m.readIslandSave(m.writeIslandSave({...a.next,position:s.position}));
  assert(reload);assert.equal(reload.geology.specimens[id],'held');
  assert.equal(m.donateGeology(reload,m.GEOLOGY_ENTRY,id).code,'wrong-site');
  const d=m.donateGeology(reload,desk,id);
  assert.equal(d.code,'donated');assert.equal(d.next.energy,a.next.energy);
  assert.deepEqual(d.next.inventory,s.inventory);assert.equal(d.next.coins,s.coins);
  assert.equal(m.donateGeology(d.next,desk,id).code,'already');
  result=m.readIslandSave(m.writeIslandSave(d.next));assert.equal(result.geology.specimens[id],'displayed');
  total++;counts[id]++;
 }
 const bad=JSON.parse(m.writeIslandSave(result));bad.state.geology.specimens.unlisted='held';
 assert.equal(m.readIslandSave(JSON.stringify(bad)),null);
}
assert(Object.values(counts).every(n=>n>=18));assert(total>=54);
console.log('PASS geology 20 slots: real sample sites, nondebit rejection, energy, separate held/display states, valid museum proximity, saved/reloaded specimens, immutability',counts);
