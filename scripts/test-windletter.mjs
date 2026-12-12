import assert from 'node:assert/strict';
import {start,step,ports,height} from '../src/mini-games/windletter/island.ts';
const p=start();
function walk(i){
  const [x,z]=ports[i];
  for(let j=0;j<1800;j++){
    const m=Math.hypot(x-p.x,z-p.z);
    if(m<3.6&&!p.air)return;
    if(!p.air&&p.energy<30){step(p,0,0,false,false,1/60);continue;}
    step(p,(x-p.x)/m,(p.z-z)/m,j===0,m>10,1/60);
  }
  assert.fail('Cannot reach '+i);
}
for(const i of [0,1,2,3]) walk(i);
assert(p.done && p.mask===7);
const q=start(2);
q.x=4;q.z=1;step(q,0,0,false,false,1/60);
assert(q.swim);q.energy=.01;step(q,0,0,false,false,1/60);
assert(q.mask===2&&q.y>0);
q.x=-23;q.z=10;q.y=height(q.x,q.z);
step(q,0,0,false,false,1/60);
assert(q.wind&&q.air);
console.log('Windletter deliveries, return, rescue and updraft passed');
import {ruins,toggle,pulse,cook,eat,travel,nests} from '../src/mini-games/windletter/island.ts';
const r=start();
r.fruit=2;cook(r);r.hp=2;eat(r);
assert.equal(r.hp,6);assert(r.buff>0);
for(const [i,actions] of [[0,[0,1,2]],[1,[0,2]],[2,[1,2]]]){
  [r.x,r.z]=ruins[i];
  for(const n of actions)toggle(r,i,n);
}
assert.equal(r.seals,7);assert.equal(r.enemies[6].hp,12);
r.power=true;
for(let j=0;j<6;j++){
  const e=r.enemies[6];r.x=e.x;r.z=e.z;r.y=e.y;r.energy=100;
  pulse(r);pulse(r);
  assert.equal(e.hp,10-j*2);
  for(let k=0;k<36;k++)step(r,0,0,false,false,1/60);
}
travel(r,3);assert.equal(r.x,-4);
console.log('Meals, 3 seals, boss, cooldown and travel passed');
import {assist,relays,caches,uncover,rush,brew,full} from '../src/mini-games/windletter/island.ts';
const courier=start();
for(const [i,pos] of caches.entries()){
  [courier.x,courier.z]=pos;
  assert(height(...pos)>0);
  uncover(courier,i);uncover(courier,i);
}
assert.equal(courier.found,63);
assert.equal(courier.ore,6);
cook(courier);
for(const [i,pos] of relays.entries()){
  [courier.x,courier.z]=pos;
  assist(courier,i);assist(courier,i);
}
assert.equal(courier.requests,7);
assert.equal(full(courier),8);
assert.equal(courier.ore,3);
brew(courier);brew(courier);
assert.equal(courier.ore,2);
const foe=courier.enemies[0];
Object.assign(courier,{x:foe.x,y:foe.y,z:foe.z});
foe.timer=1.01;
step(courier,0,0,false,false,.02);
assert.equal(courier.shield,0);
assert.equal(courier.hp,8);
courier.hurt=0;foe.timer=1.01;
rush(courier);step(courier,0,0,false,false,.02);
assert(courier.z<foe.z&&courier.hp===8);
console.log('Parcels, contracts, ward tea and dash passed');
