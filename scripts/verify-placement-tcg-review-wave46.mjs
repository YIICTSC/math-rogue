import assert from 'node:assert/strict';
// m mark, M move, x damage2 same lane, Q shield2 all allies, P SP2,
// R heal2 all allies, A attack2 all allies, S stun all enemies.
const matrix={
 'HERO_KOHARU_VACATION':['mM','m','mM','-','-'],
 'HERO_YAMATO_VACATION':['mx','mx','mx','mx','mx'],
 'HERO_SHIZUKU_VACATION_AFTER':['mQ','-','mQ','-','mQ'],
 'HERO_REI_VACATION_AFTER':['mP','-','mP','-','mP'],
 'HERO_KOHARU_VACATION_AFTER':['mx','mx','mx','-','-'],
 'HERO_REN_VACATION_AFTER':['mQ','mQ','mQ','mQ','mQ'],
 'HERO_MINATO_VACATION_AFTER':['mR','-','mR','-','mR'],
 'HERO_LEON_VACATION_AFTER':['mA','mA','mA','mA','mA'],
 'HERO_SAKUYA_VACATION_AFTER':['mS','mS','mS','mS','mS'],
};
const layouts=[
 {name:'center odd, left blocked, right free, life9, lead',lane:1,t:1,life:9,sp:4,foe:3,allies:[0]},
 {name:'right even, remote hole, blocked adjacent, life11, tie',lane:2,t:2,life:11,sp:3,foe:3,allies:[1]},
 {name:'center even, both adjacent free, life10, tie',lane:1,t:2,life:10,sp:3,foe:3,allies:[]},
 {name:'left odd full, life11, lead',lane:0,t:1,life:11,sp:4,foe:3,allies:[1,2]},
 {name:'center odd full, life9, lead',lane:1,t:1,life:9,sp:4,foe:3,allies:[0,2]},
];
const legacy=['SUPPORT_BOND','THORNS','DIRECT_HEAL','RUSH','THORNS','SUPPORT_BOND','DIRECT_HEAL','RUSH','THORNS'];
const filler='MTCG_ELEMENTARY_ENEMY_010',otherCard='MTCG_ELEMENTARY_HERO_WARRIOR';
const norm=u=>u&&({uid:u.uid,cardId:u.cardId,health:u.health,shield:u.shield,ready:u.ready,stunned:u.stunned,attack:u.timedAttackBonuses??[],hp:u.timedHealthBonuses??[]});
export function verifyReviewWave46(engine,cards,starters,rules){
 const result=new Map(),observations=[],support=[...cards.values()].find(c=>c.kind==='SUPPORT'&&c.effect==='HEALTH_AURA').id;
 const unit=(uid,atk=0)=>({uid,cardId:filler,health:15,healthBonus:20,attackBonus:atk-cards.get(filler).attack,shield:0,ready:true,stunned:false});
 for(const [index,[short,flagsList]] of Object.entries(matrix).entries()){
  const id='MTCG_MAGIC_'+short,card=cards.get(id),testId='WAVE46_MAGIC_ATTACK_'+short,seed=78001+index;
  const every=['HERO_SHIZUKU_VACATION_AFTER','HERO_REI_VACATION_AFTER','HERO_KOHARU_VACATION_AFTER','HERO_LEON_VACATION_AFTER','HERO_SAKUYA_VACATION_AFTER'].includes(short);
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
   if(has('x')||has('e')||absorbed){const n=2;v.health-=Math.max(0,n-v.shield);v.shield=Math.max(0,v.shield-n);}
   if(has('e'))for(const [j,w] of enemy.entries())if(j!==o.lane&&w){w.health-=Math.max(0,1-w.shield);w.shield=Math.max(0,w.shield-1);}
   if(has('X')){const f=enemy.find(Boolean);f.health-=Math.max(0,1-f.shield);f.shield=Math.max(0,f.shield-1);}
   if(has('S'))for(const f of enemy)if(f){f.stunned=true;f.ready=false;}
   if(has('Q'))for(const ally of own)if(ally)ally.shield+=2;
   if(has('h')){u.health++;(u.timedHealthBonuses??=[]).push({amount:1,expiresAtTurn:o.t+1});}
   if(has('a'))(u.timedAttackBonuses??=[]).push({amount:1,expiresAtTurn:o.t+1});
   if(has('f'))(own.find(Boolean).timedAttackBonuses??=[]).push({amount:1,expiresAtTurn:o.t+1});
   if(has('A'))for(const ally of own)if(ally)(ally.timedAttackBonuses??=[]).push({amount:2,expiresAtTurn:o.t+1});
   if(has('R'))for(const [j,ally] of own.entries())if(ally)ally.health=Math.min(engine.getUnitMaxHealth(x.player.lanes[j],j),ally.health+2);
   if(has('r'))u.health=Math.min(engine.getUnitMaxHealth(x.player.lanes[o.lane],o.lane),u.health+2);
   if(has('M')){const dst=o.lane===1?(own[0]?2:0):1;assert(!own[dst]);own[dst]=u;own[o.lane]=null;u.ready=true;}
   if(has('k'))own.find(Boolean).shield++;
   assert.deepEqual(y.player.lanes.map(l=>norm(l.unit)),own.map(norm),id+' own '+o.name+' '+flags);
   assert.deepEqual(y.cpu.lanes.map(l=>norm(l.unit)),enemy.map(norm),id+' enemy '+o.name+' '+flags);
   assert.equal(y.cpu.lanes[o.lane].support?.durability??0,has('b')?Math.max(0,(x.cpu.lanes[o.lane].support?.durability??0)-(['ENEMY_025','ENEMY_028'].includes(short)?2:1)):(x.cpu.lanes[o.lane].support?.durability??0));
   assert.deepEqual(y.cpu.discard,[...x.cpu.discard,...(has('b')&&(x.cpu.lanes[o.lane].support?.durability??0)<= (['ENEMY_025','ENEMY_028'].includes(short)?2:1)?[support]:[])]);
   assert.deepEqual([y.player.life,y.cpu.life,y.player.sp],[Math.min(20,x.player.life+(has('l')?1:0)),x.cpu.life-(has('i')?1:0),Math.min(8,x.player.sp+(has('P')?2:0))],id+' resources '+o.name);
   const n=has('d')?1:0;assert.deepEqual(y.player.hand,[...x.player.hand,...x.player.deck.slice(0,n)]);assert.deepEqual(y.player.deck,x.player.deck.slice(n));
   assert.equal(y.effectMemory[key]??0,every?0:blocked||flags!=='-'?stamp:(x.effectMemory[key]??0),id+' stamp '+o.name);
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
  {const b=structuredClone(first);const lane=short==='HERO_KOHARU_VACATION'?2:1;b.player.lanes[lane].unit.ready=true;
   if(lane===2){b.cpu.lanes[2].unit=unit('new-foe',1);b.cpu.lanes[2].support={uid:'new-support',cardId:support,durability:1};}
   run(b,{...o,lane,name:'actual second attack'},every?flagsList[0]:'-',{blocked:true});
  }
  // Marked copies retain marks across turns, while new UIDs do not inherit them.
  const markLayout={...layouts[1],t:2,life:11,allies:[0,1]};
  const retained={'HERO_KOHARU_VACATION':'-','HERO_YAMATO_VACATION':'mx','HERO_SHIZUKU_VACATION_AFTER':'Q','HERO_REI_VACATION_AFTER':'P','HERO_KOHARU_VACATION_AFTER':'x','HERO_REN_VACATION_AFTER':'mQ','HERO_MINATO_VACATION_AFTER':'R','HERO_LEON_VACATION_AFTER':'mA','HERO_SAKUYA_VACATION_AFTER':'mS'};
  const newFlags={'HERO_KOHARU_VACATION':'-','HERO_YAMATO_VACATION':'mx','HERO_SHIZUKU_VACATION_AFTER':'-','HERO_REI_VACATION_AFTER':'-','HERO_KOHARU_VACATION_AFTER':'-','HERO_REN_VACATION_AFTER':'mQ','HERO_MINATO_VACATION_AFTER':'-','HERO_LEON_VACATION_AFTER':'mA','HERO_SAKUYA_VACATION_AFTER':'mS'};
  const late=mk(markLayout);late.effectMemory={...first.effectMemory};run(late,{...markLayout,name:'same UID on even healthy full board'},retained[short],{noChangeMark:short==='HERO_KOHARU_VACATION'});
  const unmarked=mk(markLayout,'different-uid');unmarked.effectMemory={...first.effectMemory};run(unmarked,{...markLayout,name:'different UID same full board'},newFlags[short]);
  if(short==='HERO_REI_VACATION_AFTER'){
   const b=mk({...o,sp:7});run(b,{...o,sp:7,name:'SP partial cap'},'mP');
   const z=mk({...o,sp:8});run(z,{...o,sp:8,name:'SP already at cap'},'m');
  }
  if(short==='HERO_YAMATO_VACATION'||short==='HERO_KOHARU_VACATION_AFTER'){
   const b=mk(o);b.cpu.lanes[1].unit.shield=9;run(b,{...o,name:'marked extra damage fully shielded'},'m',{absorbed:true});
  }
  if(short==='HERO_MINATO_VACATION_AFTER'){
   const b=mk(o);b.player.lanes[0].unit.health=engine.getUnitMaxHealth(b.player.lanes[0],0);b.player.lanes[1].unit.shield=9;run(b,{...o,name:'both allies already at max Health'},'m');
  }
  const killed=mk(o);killed.cpu.lanes[1].unit.health=1;killed.cpu.lanes[0].unit=null;
  const kill=engine.attackPlacementLane(killed,'player',1);assert(kill.ok);assert.equal(kill.battle.cpu.lanes[1].unit,null);assert(kill.battle.cpu.discard.includes(filler));
  const needsEnemy=['HERO_YAMATO_VACATION','HERO_REN_VACATION_AFTER','HERO_SAKUYA_VACATION_AFTER'].includes(short);
  assert.equal(kill.battle.log.includes(card.name+'：固有効果'),!needsEnemy,id+' last enemy killed');
  if(needsEnemy){
   const key=card.effectProgram.memoryKey+':player:target:mark';assert.equal(kill.battle.effectMemory[key]??0,0);
   const z=mk({...o,t:3});z.cpu.lanes[1].unit.health=1;z.cpu.lanes[0].unit=null;z.effectMemory={...first.effectMemory};const again=engine.attackPlacementLane(z,'player',1);assert(again.ok);assert.equal(again.battle.effectMemory[key],1);
   assert.equal(again.battle.log.includes(card.name+'：固有効果'),short==='HERO_REN_VACATION_AFTER');
   if(short==='HERO_REN_VACATION_AFTER')assert.equal(again.battle.player.lanes[1].unit.shield,2);
  }
  const dead=mk(o);dead.player.lanes[1].unit.health=1;const loss=engine.attackPlacementLane(dead,'player',1);assert(loss.ok);assert.equal(loss.battle.player.lanes[1].unit,null);
  assert(loss.battle.log.includes(card.name+'：固有効果'),id+' posthumous ATTACK');
  if(short==='HERO_REI_VACATION_AFTER')assert.equal(loss.battle.player.sp,6);
  if(short==='HERO_SHIZUKU_VACATION_AFTER'||short==='HERO_REN_VACATION_AFTER')assert.equal(loss.battle.player.lanes[0].unit.shield,2);
  if(short==='HERO_LEON_VACATION_AFTER')assert.equal(loss.battle.player.lanes[0].unit.timedAttackBonuses[0].amount,2);
  cases.push({name:'last enemy defeated',life:kill.battle.player.life,sp:kill.battle.player.sp,mark:kill.battle.effectMemory[card.effectProgram.memoryKey+':player:target:mark']??0});
  cases.push({name:'counterattack defeats source',enemy:loss.battle.cpu.lanes.map(l=>norm(l.unit)),sp:loss.battle.player.sp,hand:loss.battle.player.hand});
  const direct=mk(o);direct.cpu.lanes[1].unit=null;const d=engine.attackPlacementLane(direct,'player',1);assert(d.ok);assert(!d.battle.log.includes(card.name+'：固有効果'));assert.equal(d.battle.cpu.life,18);assert.equal(d.battle.player.life,card.effect==='DIRECT_HEAL'?10:9);
  if(card.effect==='RUSH'){const z=blank();z.player.sp=8;z.player.hand=[id];const played=engine.playPlacementCard(z,'player',0,1);assert(played.ok);assert(played.battle.player.lanes[1].unit.ready);}
  if(card.effect==='SUPPORT_BOND'){const z=mk(o);z.player.lanes[1].support={uid:'ownS',cardId:support,durability:2};assert.equal(engine.getUnitAttack(z.player.lanes[1],1),3);}
  if(short==='HERO_LEON_VACATION_AFTER'){const z=structuredClone(first);z.cpu.lanes.forEach(l=>{l.unit=null;l.support=null;});z.player.hand=[];z.player.deck=[];z.cpu.hand=[];z.cpu.deck=[];const after=engine.runCpuTurn(engine.endPlayerTurn(z));assert.deepEqual(after.player.lanes[1].unit.timedAttackBonuses,[]);}
  if(short==='HERO_SAKUYA_VACATION_AFTER'){const after=engine.endPlayerTurn(first);assert.equal(after.cpu.lanes[0].unit.ready,false);assert.equal(after.cpu.lanes[1].unit.ready,false);}
  result.set(testId,id);observations.push({cardId:id,testId,seed,cases});
 }
 return {result,observations};
}
