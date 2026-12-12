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
import {depart,routes,device} from '../src/mini-games/windletter/island.ts';
const pilot=start();
for(const layer of [1,2]){
  depart(pilot,layer);
  for(const j of layer===1?[1,2,1,3,4,5,7,8]:[1,2,1,3,4,5,6,7,8,9]){
    const [x,z]=routes[layer-1][j];
    for(let f=0;f<170;f++){
      const dist=Math.hypot(x-pilot.x,z-pilot.z);
      if(f===28)device(pilot);
      step(pilot,(x-pilot.x)/Math.max(1,dist),(pilot.z-z)/Math.max(1,dist),f===0,dist>2,1/60);
      if(!pilot.air&&pilot.anchor===j&&dist<1.5)break;
    }
    assert.equal(pilot.anchor,j,'Route '+layer+' pad '+j);
  }
  const before=pilot.ore;
  pilot.y=-11;pilot.air=true;
  step(pilot,0,0,false,false,1/60);
  assert(pilot.rescued);
  step(pilot,0,0,false,false,1/60);
  assert.equal(pilot.ore,before);
}
assert.equal(pilot.post,63);
assert.equal(pilot.ore,12);
pilot.rig=2;pilot.air=true;pilot.x=33;pilot.y=3;device(pilot);
step(pilot,0,0,false,false,1/60);
assert(!pilot.air);
for(let i=0;i<260;i++)step(pilot,0,0,false,false,1/60);
assert(pilot.air);
travel(pilot,3);assert.equal(pilot.layer,0);
console.log('Sky and depths traversal, lift, temporary raft, six letters and return passed');
import {celebrate,readyForFestival} from '../src/mini-games/windletter/island.ts';
const mail=start();
for(const [layer,sequence] of [[3,[1,2,3,4,5,6,7,8,9,10]],[4,[1,2,3,4,5,6,7,8,9,10,11,12]]]){
  depart(mail,layer);
  for(const j of sequence){
    const [x,z]=routes[layer-1][j];
    for(let f=0;f<185;f++){
      const dist=Math.hypot(x-mail.x,z-mail.z);
      if(f===28)device(mail);
      step(mail,(x-mail.x)/Math.max(1,dist),(mail.z-z)/Math.max(1,dist),f===0,dist>2,1/60);
      if(!mail.air&&mail.anchor===j&&dist<1.5)break;
    }
    assert.equal(mail.anchor,j,'Route '+layer+' pad '+j);
  }
}
assert.equal(mail.post,4032);
assert(!readyForFestival(mail));
mail.post|=9;
celebrate(mail,1);assert.equal(mail.festival,0);
travel(mail,3);
const runner=structuredClone(mail);
celebrate(mail,1);celebrate(mail,2);
assert.equal(mail.festival,1);
assert.equal(mail.ore,17);assert.equal(full(mail),8);
celebrate(runner,2);rush(runner);assert(runner.dash>.26);
console.log('Coral and aurora paths, festival gating and exclusive rewards passed');
