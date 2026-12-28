import assert from 'node:assert/strict';
// Literal outcomes: m mark, x same damage1, X leftmost damage1, e all damage,
// S all stun, k leftmost shield1, q self shield1, h self HP buff1, A all attack buff,
// M move, b leftmost support reduction1, p SP1. Lowercase m is mark, uppercase M is move.
const matrix={
 'HERO_KOHARU_AFTER':['mx','-','mx','-','mx'],
 'HERO_MINATO_AFTER':['Sk','k','Sk','-','S'],
 'HERO_SAKUYA_AFTER':['mX','-','-','mX','mX'],
 'ENEMY_008':['mh','mh','mh','mh','mh'],
 'ENEMY_018':['mA','-','-','mA','mA'],
 'ENEMY_028':['Sq','S','S','Sq','Sq'],
 'ENEMY_038':['Mk','-','M','k','k'],
 'ENEMY_048':['mb','-','-','mb','mb'],
 'ENEMY_058':['ep','-','p','e','ep'],
 'HERO_TSUBASA_VACATION':['me','-','-','me','me'],
};
const layouts=[
 {name:'center odd, left blocked, right free, life9, lead',lane:1,t:1,life:9,sp:4,foe:3,allies:[0]},
 {name:'right even, remote hole, blocked adjacent, life11, tie',lane:2,t:2,life:11,sp:3,foe:3,allies:[1]},
 {name:'center even, both adjacent free, life10, tie',lane:1,t:2,life:10,sp:3,foe:3,allies:[]},
 {name:'left odd full, life11, lead',lane:0,t:1,life:11,sp:4,foe:3,allies:[1,2]},
 {name:'center odd full, life9, lead',lane:1,t:1,life:9,sp:4,foe:3,allies:[0,2]},
];
const legacy=[...Array(9).fill('RUSH'),'THORNS'];
const filler='MTCG_ELEMENTARY_ENEMY_010',otherCard='MTCG_ELEMENTARY_HERO_WARRIOR';
const norm=u=>u&&({uid:u.uid,cardId:u.cardId,health:u.health,shield:u.shield,ready:u.ready,stunned:u.stunned,attack:u.timedAttackBonuses??[],hp:u.timedHealthBonuses??[]});
export function verifyReviewWave45(engine,cards,starters,rules){
 const result=new Map(),observations=[],support=[...cards.values()].find(c=>c.kind==='SUPPORT'&&c.effect==='HEALTH_AURA').id;
 const unit=(uid,atk=0)=>({uid,cardId:filler,health:15,healthBonus:20,attackBonus:atk-cards.get(filler).attack,shield:0,ready:true,stunned:false});
 for(const [index,[short,flagsList]] of Object.entries(matrix).entries()){
  const id='MTCG_MAGIC_'+short,card=cards.get(id),testId='WAVE45_MAGIC_ATTACK_'+short,seed=77001+index;
  const every=['HERO_KOHARU_AFTER','HERO_SAKUYA_AFTER','ENEMY_008','ENEMY_018','ENEMY_048','HERO_TSUBASA_VACATION'].includes(short);
  assert.equal(card.effectProgram.trigger,'ATTACK');assert.equal(card.effectProgram.resetRule,every?'EVERY_TRIGGER':'ONCE_PER_TURN');assert.equal(card.effect,legacy[index]);assert.deepEqual(card.rulesText,rules[id]);
  const blank=()=>{const x=engine.createPlacementBattle(starters.MAGIC,0,seed);x.turn='PLAYER';for(const s of [x.player,x.cpu])Object.assign(s,{lanes:Array.from({length:3},()=>({unit:null,support:null})),hand:[],deck:[],discard:[],sp:0,maxSp:8,life:20});return x;};
  const mk=(o,uid='target')=>{const x=blank();x.turnNumber=o.t;x.player.life=o.life;x.player.sp=o.sp;x.cpu.sp=o.foe;x.player.hand=[filler];x.player.deck=[otherCard,filler,otherCard];for(const j of o.allies)x.player.lanes[j].unit=unit('ally'+j);
   x.player.lanes[o.lane].unit={uid,cardId:id,health:card.health,healthBonus:0,attackBonus:2-card.attack,shield:0,ready:true,stunned:false};
   x.cpu.lanes[o.lane].unit=unit('foe',1);x.cpu.lanes[o.lane].support={uid:'support',cardId:support,durability:1};
   x.cpu.lanes[o.lane===0?2:0].unit=unit('remote');return x;};
  const cases=[];
  const run=(x,o,flags,{blocked=false,absorbed=false}={})=>{
   const old=x.player.lanes[o.lane].unit,stamp=o.t*2,mem=card.effectProgram.memoryKey+':player:'+old.uid,key=mem+':turn',mark=mem+':mark',before=structuredClone(x);
   const r=engine.attackPlacementLane(x,'player',o.lane);assert(r.ok);assert.deepEqual(x,before);const y=r.battle,has=s=>flags.includes(s);
   const own=x.player.lanes.map(l=>l.unit&&structuredClone(l.unit)),enemy=x.cpu.lanes.map(l=>l.unit&&structuredClone(l.unit)),u=own[o.lane],v=enemy[o.lane];
   const attack=engine.getUnitAttack(x.player.lanes[o.lane],o.lane),counter=engine.getUnitAttack(x.cpu.lanes[o.lane],o.lane);
   const hpDamage=Math.max(0,attack-v.shield);v.health-=hpDamage;v.shield=Math.max(0,v.shield-attack);
   u.health-=Math.max(0,counter-u.shield);if(card.effect==='THORNS'&&counter>u.shield)v.health-=2;u.shield=Math.max(0,u.shield-counter);u.ready=false;
   if(has('x')||has('e')||absorbed){const n=1;v.health-=Math.max(0,n-v.shield);v.shield=Math.max(0,v.shield-n);}
   if(has('e'))for(const [j,w] of enemy.entries())if(j!==o.lane&&w){w.health-=Math.max(0,1-w.shield);w.shield=Math.max(0,w.shield-1);}
   if(has('X')){const f=enemy.find(Boolean);f.health-=Math.max(0,1-f.shield);f.shield=Math.max(0,f.shield-1);}
   if(has('S'))for(const f of enemy)if(f){f.stunned=true;f.ready=false;}
   if(has('q'))u.shield+=1;
   if(has('h')){u.health++;(u.timedHealthBonuses??=[]).push({amount:1,expiresAtTurn:o.t+1});}
   if(has('a'))(u.timedAttackBonuses??=[]).push({amount:1,expiresAtTurn:o.t+1});
   if(has('f'))(own.find(Boolean).timedAttackBonuses??=[]).push({amount:1,expiresAtTurn:o.t+1});
   if(has('A'))for(const ally of own)if(ally)(ally.timedAttackBonuses??=[]).push({amount:1,expiresAtTurn:o.t+1});
   if(has('r'))u.health=Math.min(engine.getUnitMaxHealth(x.player.lanes[o.lane],o.lane),u.health+2);
   if(has('M')){const dst=o.lane===1?(own[0]?2:0):1;assert(!own[dst]);own[dst]=u;own[o.lane]=null;u.ready=true;}
   if(has('k'))own.find(Boolean).shield++;
   assert.deepEqual(y.player.lanes.map(l=>norm(l.unit)),own.map(norm),id+' own '+o.name+' '+flags);
   assert.deepEqual(y.cpu.lanes.map(l=>norm(l.unit)),enemy.map(norm),id+' enemy '+o.name+' '+flags);
   assert.equal(y.cpu.lanes[o.lane].support?.durability??0,has('b')?Math.max(0,(x.cpu.lanes[o.lane].support?.durability??0)-(['ENEMY_025','ENEMY_028'].includes(short)?2:1)):(x.cpu.lanes[o.lane].support?.durability??0));
   assert.deepEqual(y.cpu.discard,[...x.cpu.discard,...(has('b')&&(x.cpu.lanes[o.lane].support?.durability??0)<= (['ENEMY_025','ENEMY_028'].includes(short)?2:1)?[support]:[])]);
   assert.deepEqual([y.player.life,y.cpu.life,y.player.sp],[Math.min(20,x.player.life+(has('l')?1:0)),x.cpu.life-(has('i')?1:0),Math.min(8,x.player.sp+(has('p')?1:0))],id+' resources '+o.name);
   const n=has('d')?1:0;assert.deepEqual(y.player.hand,[...x.player.hand,...x.player.deck.slice(0,n)]);assert.deepEqual(y.player.deck,x.player.deck.slice(n));
   assert.equal(y.effectMemory[key]??0,every?0:blocked||flags!=='-'?stamp:0,id+' stamp '+o.name);
   assert.equal(y.effectMemory[mark]??0,(x.effectMemory[mark]??0)+(has('m')?1:0));
   const logs=b=>b.log.filter(l=>l===card.name+'：固有効果').length;assert.equal(logs(y)-logs(x),flags==='-'?0:1,id+' log '+o.name);
   assert.equal(y.effectDepth,0);assert(!Object.keys(y.effectMemory).some(k=>k.endsWith(':resolving')));
   cases.push({name:o.name,flags,own:y.player.lanes.map(l=>norm(l.unit)),enemy:y.cpu.lanes.map(l=>norm(l.unit)),life:y.player.life,enemyLife:y.cpu.life,sp:y.player.sp,hand:y.player.hand,stamp:y.effectMemory[key]??0,mark:y.effectMemory[mark]??0});return y;
  };
  for(const [j,o] of layouts.entries())run(mk(o),o,flagsList[j]);
  const o=layouts[0],first=run(mk(o),o,flagsList[0]);
  const repeat=mk(o);repeat.effectMemory={...first.effectMemory};run(repeat,{...o,name:'same UID, same turn'},every?flagsList[0]:'-',{blocked:true});
  const copy=mk(o,'other-copy');copy.effectMemory={...first.effectMemory};run(copy,{...o,name:'independent copy same turn'},flagsList[0]);
  const next={...o,t:3,name:'next odd turn'},fresh=mk(next);fresh.effectMemory={...first.effectMemory};run(fresh,next,flagsList[0]);
  {const b=structuredClone(first);const lane=short==='ENEMY_038'?2:1;b.player.lanes[lane].unit.ready=true;
   if(lane===2){b.cpu.lanes[2].unit=unit('new-foe',1);b.cpu.lanes[2].support={uid:'new-support',cardId:support,durability:1};}
   run(b,{...o,lane,name:'actual second attack'},every?(short==='ENEMY_048'?'m':flagsList[0]):'-',{blocked:true});
  }
  if(every){
   const late=mk(layouts[1]);late.effectMemory={...first.effectMemory};
   run(late,{...layouts[1],name:'previously marked same UID, condition false or still valid'},short==='ENEMY_008'?'mh':flagsList[0].replace('m',''));
   const unmarked=mk(layouts[1],'different-uid');unmarked.effectMemory={...first.effectMemory};
   run(unmarked,{...layouts[1],name:'new physical copy does not inherit marks'},short==='ENEMY_008'?'mh':'-');
  }
  if(short==='ENEMY_038'){
   const z=mk(layouts[2]);z.turnNumber=1;run(z,{...layouts[2],t:1,name:'both adjacent free; shield after moving to left'},'Mk');
  }
  if(short==='ENEMY_058'){const b=mk({...o,sp:8});run(b,{...o,sp:8,name:'SP cap'},'e');}
  if(short==='HERO_KOHARU_AFTER'){const b=mk(o);b.cpu.lanes[1].unit.shield=9;run(b,{...o,name:'damage absorbed but mark added'},'m',{absorbed:true});}
  if(short==='ENEMY_048'){
   const z=mk(o);z.cpu.lanes[0].support={uid:'remote-s',cardId:support,durability:1};const k=engine.attackPlacementLane(z,'player',1);assert(k.ok);assert.equal(k.battle.cpu.lanes[0].support,null);assert.equal(k.battle.cpu.lanes[1].support.durability,1);
  }
  const killed=mk(o);killed.cpu.lanes[1].unit.health=1;killed.cpu.lanes[0].unit=null;
  const kill=engine.attackPlacementLane(killed,'player',1);assert(kill.ok);assert.equal(kill.battle.cpu.lanes[1].unit,null);assert(kill.battle.cpu.discard.includes(filler));
  assert.equal(kill.battle.log.includes(card.name+'：固有効果'),short!=='ENEMY_008',id+' last enemy killed');
  if(short==='ENEMY_008'){
   const k=card.effectProgram.memoryKey+':player:target:mark';assert.equal(kill.battle.effectMemory[k]??0,0);
   const z=mk(o);z.cpu.lanes[1].unit.health=1;z.cpu.lanes[0].unit=null;z.effectMemory={...first.effectMemory};const again=engine.attackPlacementLane(z,'player',1);assert(again.ok);
   assert.equal(again.battle.effectMemory[k],1);assert.equal(again.battle.player.lanes[1].unit.timedHealthBonuses[0].amount,1);
  }
  if(short==='HERO_KOHARU_AFTER')assert.equal(kill.battle.effectMemory[card.effectProgram.memoryKey+':player:target:mark'],1);
  if(short==='ENEMY_048')assert.equal(kill.battle.cpu.lanes[1].support,null);
  const dead=mk(o);dead.player.lanes[1].unit.health=1;const loss=engine.attackPlacementLane(dead,'player',1);assert(loss.ok);assert.equal(loss.battle.player.lanes[1].unit,null);
  assert(loss.battle.log.includes(card.name+'：固有効果'),id+' posthumous ATTACK');
  if(short==='HERO_MINATO_AFTER')assert.equal(loss.battle.player.lanes[0].unit.shield,1);
  if(short==='ENEMY_018')assert.equal(loss.battle.player.lanes[0].unit.timedAttackBonuses[0].amount,1);
  cases.push({name:'last enemy defeated',life:kill.battle.player.life,sp:kill.battle.player.sp,mark:kill.battle.effectMemory[card.effectProgram.memoryKey+':player:target:mark']??0});
  cases.push({name:'counterattack defeats source',enemy:loss.battle.cpu.lanes.map(l=>norm(l.unit)),sp:loss.battle.player.sp,hand:loss.battle.player.hand});
  const direct=mk(o);direct.cpu.lanes[1].unit=null;const d=engine.attackPlacementLane(direct,'player',1);assert(d.ok);assert(!d.battle.log.includes(card.name+'：固有効果'));assert.equal(d.battle.cpu.life,18);
  if(card.effect==='RUSH'){const z=blank();z.player.sp=8;z.player.hand=[id];const played=engine.playPlacementCard(z,'player',0,1);assert(played.ok);assert(played.battle.player.lanes[1].unit.ready);}
  if(['ENEMY_008','ENEMY_018'].includes(short)){const z=structuredClone(first);z.cpu.lanes.forEach(l=>{l.unit=null;l.support=null;});z.player.hand=[];z.player.deck=[];z.cpu.hand=[];z.cpu.deck=[];const after=engine.runCpuTurn(engine.endPlayerTurn(z));assert.deepEqual(after.player.lanes[1].unit[short==='ENEMY_008'?'timedHealthBonuses':'timedAttackBonuses'],[]);}
  if(['HERO_MINATO_AFTER','ENEMY_028'].includes(short)){const after=engine.endPlayerTurn(first);assert.equal(after.cpu.lanes[0].unit.ready,false);assert.equal(after.cpu.lanes[1].unit.ready,false);}
  result.set(testId,id);observations.push({cardId:id,testId,seed,cases});
 }
 return {result,observations};
}
