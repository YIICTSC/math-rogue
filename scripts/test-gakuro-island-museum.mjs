import assert from 'node:assert/strict';
import {build} from 'esbuild';

const bundle=await build({stdin:{contents:`
  export * from './src/mini-games/gakuro-island/engine';
  export * from './src/mini-games/gakuro-island/fossilCatalog';
  export * from './src/mini-games/gakuro-island/museum';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
for(let i=0;i<12;i++){
  const fresh=m.createIsland({seed:'museum-'+i,name:'化石島',playerName:'みずき',mode:'play'});
  const world=m.getIsland(fresh.seed),hall=world.entities.find(e=>e.id==='hall');
  const pos=[[0,1],[1,0],[0,-1],[-1,0]].map(([dx,dz])=>({x:hall.x+dx,z:hall.z+dz})).find(p=>m.canWalk(world,p));
  assert(pos);
  const [a,b]=m.FOSSIL_IDS,state={...fresh,position:pos,inventory:{...fresh.inventory,[a]:2}};
  const ordered=m.FOSSIL_IDS.map(id=>({id,donated:false}));
  assert.deepEqual(m.museumExhibits(fresh),ordered);
  const reject=(current,id,code)=>assert.deepEqual(m.donateFossil(current,id),{state:current,code});
  reject({...state,position:{x:-1,z:-1}},a,'need-hall');
  reject({...state,position:{x:hall.x,z:hall.z}},a,'need-hall');
  reject(state,'__proto__','unknown-fossil');
  reject(state,m.UNASSESSED_FOSSIL,'unknown-fossil');
  reject(state,b,'no-item');
  const result=m.donateFossil(state,a),next=result.state;
  assert.equal(result.code,'donated');
  assert.equal(result.fossil,a);
  assert.equal(next.inventory[a],1);
  assert.equal(state.inventory[a],2);
  assert.equal(next.energy,state.energy);
  assert.equal(next.fossilLog,state.fossilLog);
  assert.equal(next.fossilQueue,state.fossilQueue);
  reject(next,a,'already-donated');
  assert.deepEqual(m.museumExhibits(next),ordered.map(e=>({...e,donated:e.id===a})));
  assert.deepEqual(m.readIslandSave(m.writeIslandSave(next)),next);
  const backup=m.writeIslandSave(next),prior=JSON.parse(backup);
  delete prior.state.fossilDonations;
  assert.deepEqual(m.readIslandSave(JSON.stringify(prior)).fossilDonations,{});
  prior.state.fossilDonations={[a]:true,[b]:'true','fossil-unknown':true};
  const sanitized=m.readIslandSave(JSON.stringify(prior));
  assert.deepEqual(sanitized.fossilDonations,{[a]:true});
  assert.deepEqual(sanitized.inventory,next.inventory);
  assert.deepEqual(m.readIslandSaveWithBackup('invalid',backup),next);
}
console.log('PASS collection slots, hall validation, single-copy donation, energy neutrality, v1 save/backup migration');
