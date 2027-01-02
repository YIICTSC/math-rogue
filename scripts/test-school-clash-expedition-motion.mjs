import assert from 'node:assert/strict';
import {createMatch,step,ROSTER,directionTapTracker,noteDirectionTap,takeDirectionTap} from '../src/mini-games/school-clash/engine.ts';
import {createStory,createRogueStory,advanceStory,chooseRogueRoute,chooseRogueReward,stepStory,storyGates,stageLength,waveCount} from '../src/mini-games/school-clash/storyEngine.ts';
import {emptyCareer,routeOptions,rank} from '../src/mini-games/school-clash/rogueEngine.ts';
import {readRogueCheckpoint} from '../src/mini-games/school-clash/rogueSave.ts';
const c=emptyCareer();
function duel(hero=0){const s=createMatch([hero,(hero+1)%6],[2,3],1,true);for(let i=0;i<90;i++)step(s);return {s,p:s.fighters[0],e:s.fighters[1],tick:i=>step(s,i)};}
function story(hero=0){const s=createRogueStory(hero,(hero+1)%6,0,519,'move-'+hero,c);advanceStory(s);chooseRogueRoute(s,'street');return{s,p:s.player,tick:i=>stepStory(s,i)};}
const repeat=(f,n,i={})=>{for(let j=0;j<n;j++)f.tick(i);};
for(const factory of [duel,story])for(let hero=0;hero<12;hero++){
 const f=factory(hero);let p=f.p;
 repeat(f,4,{right:true});assert.equal(!!p.dashActive,false);repeat(f,4);const before=p.x;
 repeat(f,5,{right:true});assert.equal(!!p.dashActive,true);
 const sprint=p.x-before;f.tick({});assert.equal(!!p.dashActive,false);assert.ok(p.dashBrake>=0);
 const walk=factory(hero),base=walk.p.x;repeat(walk,5,{right:true});const ordinary=walk.p.x-base;assert.ok(sprint>ordinary*1.6,{sprint,ordinary});
 repeat(f,4,{right:true});f.tick({left:true});assert.equal(!!p.dashActive,false);
 const long=factory(hero);repeat(long,13,{right:true});repeat(long,4);repeat(long,5,{right:true});assert.equal(!!long.p.dashActive,false);
 const spaced=factory(hero);repeat(spaced,3,{right:true});repeat(spaced,18);repeat(spaced,5,{right:true});assert.equal(!!spaced.p.dashActive,false);
 const stop=factory(hero);repeat(stop,3,{right:true});repeat(stop,3);repeat(stop,2,{right:true});assert.ok(stop.p.dashActive);stop.tick({right:true,guard:true});assert.equal(!!stop.p.dashActive,false);
 const interrupt=factory(hero);repeat(interrupt,3,{right:true});repeat(interrupt,3);repeat(interrupt,2,{right:true});assert.ok(interrupt.p.dashActive);interrupt.tick({right:true,light:true});assert.equal(!!interrupt.p.dashActive,false);
 console.log('DASH',factory.name,ROSTER[hero].name,'walk',ordinary.toFixed(3),'sprint',sprint.toFixed(3));
}
const physical=directionTapTracker();noteDirectionTap(physical,1,0,10);noteDirectionTap(physical,0,0,50);noteDirectionTap(physical,1,0,95);assert.equal(takeDirectionTap(physical),5);
const stretched=directionTapTracker();noteDirectionTap(stretched,1,0,10);noteDirectionTap(stretched,0,0,240);noteDirectionTap(stretched,1,0,260);assert.equal(takeDirectionTap(stretched),0);
const late=directionTapTracker();noteDirectionTap(late,1,0,10);noteDirectionTap(late,0,0,50);noteDirectionTap(late,1,0,400);assert.equal(takeDirectionTap(late),0);
const conflict=directionTapTracker();noteDirectionTap(conflict,1,0,10);noteDirectionTap(conflict,0,0,35,false);noteDirectionTap(conflict,1,0,50);assert.equal(takeDirectionTap(conflict),0);
// Physical event tap is authoritative when a rendering frame missed the release;
// conversely an explicitly unverified browser input cannot auto-trigger via simulation.
const lag=duel();step(lag.s,{right:true},0);step(lag.s,{right:true},5);assert.ok(lag.p.dashActive);step(lag.s,{},0);assert.ok(!lag.p.dashActive);
const noGhost=duel();for(let i=0;i<3;i++)step(noGhost.s,{right:true},0);for(let i=0;i<3;i++)step(noGhost.s,{},0);step(noGhost.s,{right:true},0);assert.ok(!noGhost.p.dashActive);
const diag=story();repeat(diag,4,{right:true,down:true});repeat(diag,3);const z0=diag.p.z,x0=diag.p.x;repeat(diag,5,{right:true,down:true});assert.ok(diag.p.dashActive&&diag.p.z>z0&&diag.p.x>x0);diag.tick({left:true,down:true});assert.equal(!!diag.p.dashActive,false);
for(let hero=0;hero<12;hero++){
 const f=duel(hero);f.p.x=-.31;f.e.x=.31;const before=f.e.hp;f.tick({throw:true});
 repeat(f,5);assert.ok(f.e.grabbed&&f.p.throwing&&f.e.y>0);const held=f.e.x;
 for(let i=0;i<20&&!f.e.throwVelocity;i++)f.tick({});assert.ok(f.e.throwVelocity&&f.e.hp<before&&!f.e.grabbed);let travel=false;
 for(let i=0;i<50;i++){f.tick({});if(f.e.x>held+.6)travel=true;}assert.ok(travel);assert.equal(f.e.throwVelocity,0);assert.equal(f.e.y,0);console.log('DUEL THROW',hero,before,'->',f.e.hp,'landed',f.e.x.toFixed(2));
}
function fixture(hero=0){
 const f=story(hero);for(let i=0;i<140&&!f.s.lock;i++)f.tick({right:true});assert.ok(f.s.lock);const p=f.p;p.z=.18;
 const seed=f.s.foes[0],mk=(id,x,z,hp=1000,kind=0)=>({...seed,id,x:p.x+x,z,kind,hp,maxHp:hp,pose:'idle',cooldown:999,stun:0,dead:0,elite:false});
 const target=mk(200,48,p.z),second=mk(201,105,p.z),third=mk(202,145,p.z+.02),remote=mk(203,650,.9),corpse=mk(204,25,p.z,0),boss=mk(205,620,.65,1000,2);f.s.foes=[target,second,third,remote,corpse,boss];return{...f,target,second,third,remote,corpse,boss,mk};
}
for(let hero=0;hero<12;hero++){
 const f=fixture(hero);f.tick({throw:true});repeat(f,5);assert.equal(f.p.grabId,f.target.id);assert.ok(f.target.grabbed&&f.target.height>0);assert.equal(f.corpse.grabbed,undefined);
 for(let i=0;i<20&&!f.target.flight;i++)f.tick({});assert.ok(f.target.flight&&!f.target.grabbed&&f.target.hp<1000);
 let ids=[];for(let i=0;i<120;i++){f.tick({});if(f.target.flight)ids=[...f.target.flight.hitIds];else if(i>10)break;}
 assert.ok(ids.includes(f.second.id)&&ids.includes(f.third.id),JSON.stringify({ids,hero,second:f.second,third:f.third}));assert.equal(ids.length,new Set(ids).size);assert.equal(f.second.hp,1000-Math.round(13*ROSTER[hero].power));assert.equal(f.third.hp,1000-Math.round(13*ROSTER[hero].power));assert.equal(f.remote.hp,1000);assert.equal(f.boss.hp,1000);assert.equal(f.target.height,0);assert.ok(!f.target.flight);
 console.log('BELT THROW',hero,'captured and flung',f.target.id,'unique collateral',ids,'HPs',f.target.hp,f.second.hp,f.third.hp);
}
const onlyBoss=fixture();onlyBoss.s.foes=[onlyBoss.boss];onlyBoss.boss.x=onlyBoss.p.x+40;onlyBoss.boss.z=onlyBoss.p.z;repeat(onlyBoss,1,{throw:true});repeat(onlyBoss,50);assert.ok(!onlyBoss.boss.grabbed&&!onlyBoss.boss.flight);assert.equal(onlyBoss.boss.hp,1000);
const whiff=fixture();whiff.s.foes=[whiff.remote];repeat(whiff,1,{throw:true});repeat(whiff,50);assert.ok(!whiff.remote.grabbed&&!whiff.remote.flight);assert.equal(whiff.remote.hp,1000);
const interrupt=fixture();interrupt.s.foes=[interrupt.target,interrupt.second];interrupt.second.x=interrupt.p.x+65;interrupt.second.z=interrupt.p.z;interrupt.second.pose='wind';interrupt.second.age=12;interrupt.second.kind=0;repeat(interrupt,1,{throw:true});repeat(interrupt,16);assert.equal(interrupt.p.grabId,undefined);assert.ok(!interrupt.target.grabbed&&!interrupt.target.flight);assert.equal(interrupt.target.hp,1000);

// A real hit during a sprint cancels it; a lethal throw remains an active
// projectile until landing rather than jumping straight into the next modal.
const struck=fixture();struck.s.foes=[struck.target];struck.target.x=struck.p.x+60;struck.target.z=struck.p.z;struck.target.pose='wind';struck.target.kind=0;struck.target.age=18;struck.p.dashInput=5;struck.p.dashActive=true;struck.p.dashAge=5;const priorHp=struck.p.hp;struck.tick({right:true});assert.ok(struck.p.hp<priorHp);assert.equal(!!struck.p.dashActive,false);
const lethal=fixture();lethal.s.foes=[lethal.target];lethal.target.hp=1;lethal.tick({throw:true});for(let i=0;i<35&&!lethal.target.flight;i++)lethal.tick({});assert.ok(lethal.target.flight&&lethal.target.hp===0&&lethal.s.lock);assert.equal(lethal.s.wave,0);
for(let i=0;i<80&&lethal.s.lock;i++)lethal.tick({});assert.ok(!lethal.target.flight);assert.equal(lethal.s.wave,1);
const charge=fixture();charge.s.foes=[charge.target];charge.target.elite=true;charge.target.kind=1;charge.target.pose='wind';charge.target.age=16;charge.target.x=charge.p.x+120;charge.target.z=charge.p.z;const chargeX=charge.target.x;charge.tick({});assert.ok(charge.target.x<chargeX-5);assert.equal(charge.target.pose,'wind');

function play(cadence){const s=createRogueStory(0,1,0,12831,'volume-'+String(cadence),c);if(cadence)s.rogue.cadence=cadence;else delete s.rogue.cadence;advanceStory(s);const bosses=new Set(),elites=new Set(),waves=new Set(),maxX=[0,0,0],clears=[],restorePhases=new Set(),intervals=[];let choices=0,rewards=0,n=0,lastReward=0;
 for(;n<60000&&!['win','lose'].includes(s.phase);n++){
  if(s.phase==='route'){const cp=readRogueCheckpoint(JSON.stringify(s),c);assert.ok(cp,'route old/new restore');restorePhases.add(s.phase);choices++;assert.ok(chooseRogueRoute(s,'street'));continue;}
  if(s.phase==='reward'){const cp=readRogueCheckpoint(JSON.stringify(s),c);assert.ok(cp,'reward old/new restore');restorePhases.add(s.phase);rewards++;intervals.push(s.tick-lastReward);lastReward=s.tick;assert.ok(chooseRogueReward(s,s.rogue.offers.find(id=>['drive','recovery','heart','armor','special'].includes(id))||s.rogue.offers[0]));continue;}
  if(s.phase==='clear'||s.phase==='intro'){const cp=readRogueCheckpoint(JSON.stringify(s),c);assert.ok(cp);restorePhases.add(s.phase);advanceStory(s);continue;}
  const p=s.player,foes=s.foes.filter(e=>e.hp>0);if(foes.length)waves.add(s.stage+'-'+s.wave);if(foes.some(e=>e.kind===2))bosses.add(s.stage);if(foes.some(e=>e.elite))elites.add(s.stage);maxX[s.stage]=Math.max(maxX[s.stage],p.x);
  const e=foes.sort((a,b)=>Math.abs(a.x-p.x)+Math.abs(a.z-p.z)*170-(Math.abs(b.x-p.x)+Math.abs(b.z-p.z)*170))[0],dir=e?.x<p.x?{left:true}:{right:true};
  const i=!e?{right:true}:p.move||p.stun>0?{}:Math.abs(e.z-p.z)>.105?{...(Math.abs(e.x-p.x)>75?dir:{}),[e.z>p.z?'down':'up']:true}:Math.abs(e.x-p.x)>73||Math.sign(e.x-p.x)!==p.face?dir:p.meter>=40&&foes.length>1?{skill:true}:{light:true};
  const prev=s.wave;stepStory(s,i);if(s.wave>prev){clears.push([s.stage,s.wave]);if(s.phase==='play'){restorePhases.add('play');assert.ok(readRogueCheckpoint(JSON.stringify(s),c),'safe transit');}}
 }
 assert.equal(s.phase,'win');assert.equal(bosses.size,3);assert.equal(choices,cadence?3:9);assert.equal(rewards,cadence?6:9);assert.equal(clears.length,cadence==='expedition'?18:9);assert.equal(waves.size,clears.length);assert.equal(elites.size,cadence==='expedition'?3:0);
 if(cadence==='expedition'){assert.ok(maxX.every(x=>x>=2800));assert.equal(waveCount(s),6);assert.equal(stageLength(s),3260);assert.ok(restorePhases.has('play'));}
 console.log('CAMPAIGN',cadence||'v10',n,choices,rewards,clears.length,'gates',maxX,'bosses',bosses.size,'elites',elites.size,'restores',[...restorePhases],'active intervals',intervals);return{ticks:n,dist:maxX.reduce((a,b)=>a+b,0)};
}
const expanded=play('expedition'),prior=play('chapter');play(undefined);assert.ok(expanded.dist>prior.dist*1.7,{expanded,prior});assert.ok(expanded.ticks>prior.ticks*1.45,{expanded,prior});
console.log('PASS real new 18 battles, v11/v10 9 preserved, 6 elites/bosses, dash and real multi-rival throw with exact one-time collision damage');
