import assert from 'node:assert/strict';
import {ROSTER,SPECIALS,createMatch,step} from '../src/mini-games/school-clash/engine.ts';
function match(hero,distance=1,training=true){const s=createMatch([hero,(hero+1)%6],[(hero+2)%6,(hero+3)%6],0,training);for(let i=0;i<90;i++)step(s);s.fighters[0].x=-distance/2;s.fighters[1].x=distance/2;s.fighters[0].meter=100;s.cpuWait=10000;return s;}
const hits=[];
for(let i=0;i<6;i++){
 const profile=SPECIALS[i],s=match(i),p=s.fighters[0],c=s.fighters[1];step(s,{skill:true});assert.equal(s.event.kind,'super');assert.ok(s.freeze>=10);assert.equal(p.meter,60);
 const start=s.event.id,events=[];let last=start;
 for(let t=0;t<300;t++){step(s);if(s.event.id!==last){last=s.event.id;if(s.event.kind==='skill')events.push({tick:s.ticks,hp:c.hp});}if(p.move===null)break;}
 assert.equal(events.length,profile.strikes.length,`${ROSTER[i].id}: ${JSON.stringify(events)}`);assert.equal(p.skillHitMask,(1<<profile.strikes.length)-1);assert.ok(c.hp<85&&c.hp>30);assert.equal(p.combo,events.length);assert.ok(events.every((e,n)=>n===0||e.hp<events[n-1].hp));hits.push({hero:i,style:profile.style,hits:events.length,remaining:c.hp});
 const noGauge=match(i,1,false);noGauge.fighters[0].meter=39;step(noGauge,{skill:true});assert.notEqual(noGauge.fighters[0].move,'skill');assert.equal(noGauge.fighters[0].meter,39);
 const out=match(i,9);step(out,{skill:true});for(let t=0;t<150;t++)step(out);assert.equal(out.fighters[1].hp,100);
}
for(const hero of [2,5]){const s=match(hero,3.0);step(s,{skill:true});for(let t=0;t<130;t++)step(s);assert.ok(s.fighters[1].hp<100,`ranged ${hero}`);const d=match(hero,3.0);d.fighters[1].z=1;step(d,{skill:true});assert.equal(d.fighters[1].hp,100);}
assert.equal(new Set(SPECIALS.map(p=>p.style)).size,6);
console.log('Six unique supers, true HP-changing strikes, charge cost, out-of-range and wave reach:',JSON.stringify(hits));
