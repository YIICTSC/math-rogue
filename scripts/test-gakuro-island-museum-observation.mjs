import assert from 'node:assert/strict';
import {build} from 'esbuild';
const b=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/museum';
export * from './src/mini-games/gakuro-island/museumObservationCard';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
for(let i=0;i<24;i++){
 const n=m.createIsland({seed:'observation-'+i,mode:i%2?'real':'play',name:'観察島',playerName:'プレイヤー'},0);
 const w=m.getIsland(n.seed),hall=w.entities.find(e=>e.id==='hall');
 const near=[[0,1],[1,0],[0,-1],[-1,0]].map(([dx,dz])=>({x:hall.x+dx,z:hall.z+dz})).find(p=>m.canWalk(w,p));
 assert(near);
 const base={...n,position:near,energy:0,coins:17,inventory:{...n.inventory,seaStar:1},seaLog:{seaStar:3}};
 assert.strictEqual(m.recordSeaStarObservation(base,'center'),base,'having a sea star is not a donation');
 const donated={...base,seaDonations:{seaStar:true}};
 const old=m.writeIslandSave(donated);const v1=JSON.parse(old);assert.equal(v1.version,1);
 assert(!Object.hasOwn(v1.state,'museumSeaStarObservation'));assert.deepEqual(m.readIslandSave(old),donated);
 const remote={...donated,position:{x:0,z:0}};
 assert.strictEqual(m.recordSeaStarObservation(remote,'gaps'),remote);
 for(const other of ['__proto__','toString',{},42,false,null])assert.strictEqual(m.recordSeaStarObservation(donated,other),donated);
 for(const part of m.SEA_STAR_OBSERVATION_CHOICES){
  const observed=m.recordSeaStarObservation(donated,part);assert.deepEqual(observed,{...donated,museumSeaStarObservation:part});
  for(const other of m.SEA_STAR_OBSERVATION_CHOICES)assert.strictEqual(m.recordSeaStarObservation(observed,other),observed);
  const saved=m.writeIslandSave(observed);assert.deepEqual(m.readIslandSave(saved),observed);
  const invalid=JSON.parse(saved);invalid.state.museumSeaStarObservation='constructor';
  assert.deepEqual(m.readIslandSave(JSON.stringify(invalid)),donated);
  const withoutDonation=JSON.parse(saved);delete withoutDonation.state.seaDonations;
  assert.deepEqual(m.readIslandSave(JSON.stringify(withoutDonation)),base);
  assert.equal(m.writeIslandSave({...base,museumSeaStarObservation:part}),m.writeIslandSave(base));
 }
}
console.log('PASS 24 islands: all choices, donation/proximity, immutable repeat, v1 round-trip, zero cost, legacy/hostile saves');
