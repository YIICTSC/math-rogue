import assert from 'node:assert/strict';
import {createMatch,createSoloMatch,step} from '../src/mini-games/school-clash/engine.ts';
import {PAIR_ASSISTS,pairProfile,pairPaths,pairSubtitle,pairFrame,pairReach,PAIR_COOLDOWN} from '../src/mini-games/school-clash/pairAssist.ts';
import {createStory,createRogueStory,stepStory} from '../src/mini-games/school-clash/storyEngine.ts';
import {readCareer} from '../src/mini-games/school-clash/rogueEngine.ts';
import {createRunRpg,battleFocus} from '../src/mini-games/school-clash/schoolRpgBattle.ts';
import {readClassicCheckpoint} from '../src/mini-games/school-clash/rogueSave.ts';
const ids=new Set(),paths=new Set(),profiles=new Set(),results=[];
const sample=(s,p)=>{const f=s.fighters[0];return {age:f.age,frame:pairFrame(f.age),hp:s.fighters[1].hp,move:f.move,meter:f.meter};};
for(const p of PAIR_ASSISTS){
 assert.ok(!ids.has(p.id));ids.add(p.id);assert.equal(pairProfile(...p.members),p);assert.equal(pairProfile(p.members[1],p.members[0]),p);assert.equal(p.lines.length,2);assert.ok(p.lines.every(x=>x.length>3));for(const l of [0,1]){assert.equal(pairSubtitle(p,l,0),p.lines[l]);assert.match(pairSubtitle(p,l,1),/[A-Za-z]/);assert.doesNotMatch(pairSubtitle(p,l,1),/[\u3000-\u9fff]|Choose Option/);assert.match(pairSubtitle(p,l,2),/[\u3041-\u30ff]/);assert.doesNotMatch(pairSubtitle(p,l,2),/[\u3400-\u9fff]/);}
 for(const path of Object.values(pairPaths(p))){assert.ok(!paths.has(path));paths.add(path);}
 const key=JSON.stringify(p.strikes);assert.ok(!profiles.has(key));profiles.add(key);
 for(const [hero,ally] of [p.members,[p.members[1],p.members[0]]]){
  const enemy=(hero+1)%6,s=createMatch([hero,ally],[enemy,(enemy+1)%6],1,true);s.phase='fight';const a=s.fighters[0],b=s.fighters[1];a.x=-.8;b.x=.7;a.meter=100;
  step(s,{assist:true});assert.equal(a.move,'assist');assert.equal(a.meter,65);assert.equal(a.pairCooldown,p.duration+PAIR_COOLDOWN);const frames=new Set(),damage=[];let prev=b.hp,starts=1;
  for(let n=0;n<360;n++){const old=a.move;step(s,{assist:true});if(a.move==='assist'){frames.add(pairFrame(a.age,p));if(old!=='assist')starts++;}if(b.hp<prev)damage.push(prev-b.hp);prev=b.hp;}
  assert.equal(starts,1,p.id+' held reactivation');assert.equal(frames.size,8,p.id+' frames '+[...frames]);assert.ok(damage.length>=2,p.id+' real duel strikes '+damage);assert.ok(damage.reduce((x,y)=>x+y,0)>=20);assert.ok(a.meter<=100);
  step(s,{});a.meter=100;step(s,{assist:true});assert.equal(a.move,'assist',p.id+' reactivation after release');assert.equal(a.meter,65);
  // Source and target separations are actual model coordinates, not an auto-hit.
  const far=createMatch([hero,ally],[enemy,(enemy+1)%6],1,true);far.phase='fight';far.fighters[0].meter=100;far.fighters[0].x=-4.8;far.fighters[1].x=4.8;for(let t=0;t<280;t++)step(far,{assist:t===0});assert.equal(far.fighters[1].hp,100,p.id+' distant miss');
  const solo=createSoloMatch(hero,enemy,1,0);solo.training=true;solo.phase='fight';for(let t=0;t<170;t++)step(solo,{assist:true});assert.notEqual(solo.fighters[0].move,'assist');assert.equal(solo.fighters[0].meter,50);
  const rich=createStory(hero,ally,1,true);createRunRpg(rich);rich.phase='play';rich.lock=true;rich.gate=220;rich.player.x=250;rich.player.z=.5;rich.player.meter=battleFocus(rich);
  rich.foes=[{id:900,kind:2,hp:300,maxHp:300,x:340,z:.5,face:-1,pose:'idle',age:0,cooldown:999,stun:0,dead:0}];
  const old=rich.foes[0].hp;stepStory(rich,{assist:true});assert.equal(rich.player.move,'assist');assert.equal(rich.player.meter,battleFocus(rich)-35);const rf=new Set();for(let n=0;n<300;n++){stepStory(rich,{assist:true});if(rich.player.move==='assist')rf.add(pairFrame(rich.player.age,p));}assert.equal(rf.size,8);assert.ok(rich.foes[0].hp<old-15,p.id+' story damage');
  const rogue=createRogueStory(hero,ally,0,333,'test-'+p.id+'-'+hero,readCareer(null),true);rogue.phase='play';rogue.lock=true;rogue.gate=220;rogue.player.x=300;rogue.player.z=.5;rogue.player.meter=100;rogue.rogue.ranks.partner=3;
  rogue.foes=[{id:901,kind:2,hp:500,maxHp:500,x:390,z:.5,face:-1,pose:'idle',age:0,cooldown:999,stun:0,dead:0}];
  stepStory(rogue,{assist:true});assert.equal(rogue.player.meter,80);for(let n=0;n<300;n++)stepStory(rogue,{assist:true});assert.ok(rogue.foes[0].hp<470,p.id+' rogue perk damage');
  results.push({id:p.id,hero,duelHits:damage.length,duelDamage:damage.reduce((x,y)=>x+y,0),storyDamage:old-rich.foes[0].hp,rogueDamage:500-rogue.foes[0].hp});
 }
}
assert.equal(ids.size,66);assert.equal(paths.size,264);assert.equal(profiles.size,66);assert.equal(pairProfile(0,0),null);assert.equal(pairProfile(-1,2),null);
console.log(JSON.stringify({pairs:ids.size,ordered:results.length,duelReal:true,storyRpgReal:true,roguePerkReal:true,soloAssistRejected:true,assets:paths.size,results}));
const p=PAIR_ASSISTS[0],poor=createMatch([0,1],[2,3],0,true);poor.phase='fight';poor.fighters[0].meter=34;
step(poor,{assist:true});assert.notEqual(poor.fighters[0].move,'assist');for(let n=0;n<35;n++)step(poor,{assist:true});assert.notEqual(poor.fighters[0].move,'assist','held insufficient request never repeats');
const interrupted=createMatch([0,1],[2,3],0,true);interrupted.phase='fight';interrupted.fighters[0].x=-.35;interrupted.fighters[1].x=.35;interrupted.fighters[0].meter=100;interrupted.fighters[1].move='heavy';interrupted.fighters[1].age=14;
step(interrupted,{assist:true});for(let n=0;n<50;n++)step(interrupted);assert.notEqual(interrupted.fighters[0].move,'assist');assert.equal(interrupted.fighters[1].hp,100);assert.ok(interrupted.fighters[0].pairCooldown>0);interrupted.fighters[0].meter=100;step(interrupted,{assist:true});assert.notEqual(interrupted.fighters[0].move,'assist','interruption cannot refund/reattempt within cooldown');
const classic=createStory(0,1,1,true);classic.phase='intro';classic.player.pairCooldown=80;const raw=JSON.stringify(classic);assert.deepEqual(readClassicCheckpoint(raw),classic);classic.player.pairCooldown=999;assert.equal(readClassicCheckpoint(JSON.stringify(classic)),null);
console.log('Insufficient meter, interruption, cooldown, old checkpoint shape and malformed new cooldown PASS');
const shield=createStory(0,2,1);shield.phase='play';shield.lock=true;shield.gate=220;shield.player.x=250;shield.player.z=.55;shield.player.meter=100;
const guardFoe={id:902,kind:0,hp:500,maxHp:500,x:310,z:.55,face:-1,pose:'wind',age:18,cooldown:0,stun:0,dead:0};shield.foes=[guardFoe];
stepStory(shield,{assist:true});assert.equal(shield.player.move,'assist');assert.equal(shield.player.pairCover,1);assert.ok(shield.player.hp<100&&shield.player.hp>90);
shield.freeze=0;shield.player.invuln=0;guardFoe.pose='wind';guardFoe.age=18;stepStory(shield,{});assert.equal(shield.player.pairCover,0);assert.equal(shield.player.move,'assist');
shield.player.invuln=0;guardFoe.pose='wind';guardFoe.age=18;stepStory(shield,{});assert.notEqual(shield.player.move,'assist');assert.ok(shield.player.pairCooldown>0);
console.log('Belt-scroll partner cover: two real reduced incoming hits, third interrupts, no infinite guard PASS');
