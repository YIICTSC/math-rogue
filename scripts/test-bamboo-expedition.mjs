import assert from 'node:assert/strict';
import * as m from '../src/mini-games/gakuro-island/islandBambooExpedition.ts';
const id=p=>p.x+','+p.z;
const neighbors=p=>[[1,0],[-1,0],[0,1],[0,-1]].map(([x,z])=>({x:x+p.x,z:z+p.z}));
const route=(map,src,dst)=>{
 const todo=[{p:src,path:[]}],known=new Set([id(src)]);
 for(const node of todo){
  if(id(node.p)===id(dst))return node.path;
  for(const point of neighbors(node.p))if(!known.has(id(point))&&m.canWalkBamboo(map,point)){
   known.add(id(point));todo.push({p:point,path:[...node.path,point]});
  }
 }
 return null;
};
const layouts=new Set();
for(let i=0;i<120;i++){
 let t=m.beginBambooTrip('survey-'+i,i);assert(t);const map=m.bambooMap(t.key);
 assert.deepEqual(m.bambooMap(t.key),map);assert.equal(id(t.position),id(map.dock));
 layouts.add(map.harvests.map(x=>x.id).sort().join(','));
 assert.equal(map.harvests.length,5);
 assert.strictEqual(m.moveOnBambooTrip(t,{x:7,z:10}),t);
 assert.strictEqual(m.moveOnBambooTrip(t,{x:7.2,z:9}),t);
 const original=t;
 for(const s of map.harvests){
  assert.strictEqual(m.gatherOnBambooTrip(t,'bad'),t);
  assert.strictEqual(m.gatherOnBambooTrip(t,s.id),t);
  const path=route(map,t.position,s.approach);assert(path?.length);
  for(const point of path)t=m.moveOnBambooTrip(t,point);
  assert.equal(id(t.position),id(s.approach));
  assert.strictEqual(m.moveOnBambooTrip(t,s.at),t,'no walking through solid bamboo');
  t=m.gatherOnBambooTrip(t,s.id);
  assert.strictEqual(m.gatherOnBambooTrip(t,s.id),t,'cannot gather same plant twice');
  assert.strictEqual(m.finishBambooTrip(t),t,'return only at landing');
 }
 assert.equal(t.picked.length,5);assert.deepEqual(original.picked,[]);
 for(const point of route(map,t.position,map.dock))t=m.moveOnBambooTrip(t,point);
 let end=m.finishBambooTrip(t);
 assert.equal(end.phase,'returned');assert.deepEqual(end.picked,t.picked);
 assert.strictEqual(m.finishBambooTrip(end),end);
 assert.strictEqual(m.moveOnBambooTrip(end,{x:7,z:8}),end);
}
assert(layouts.size>10,'varied sparse layouts');
assert(m.beginBambooTrip('a',-1)===null);
console.log('PASS 120 expedition seeds: coherent landing, every bamboo site reachable, one harvest per site, no movement outside or after return.');
