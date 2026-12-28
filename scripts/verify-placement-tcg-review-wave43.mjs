import assert from 'node:assert/strict';
// Literal outcomes: m move, d draw, x damage2 same lane, X damage2 leftmost,
// b support loss, P SP2, r heal2, A all ally attack buff, s stun same lane, e all enemies damage1, a self attack buff, i enemy Life damage.
const matrix={
 'HERO_DODGEBALL':['md','-','m','d','d'],
 'ENEMY_011':['xm','x','xm','x','x'],
 'ENEMY_022':['Pr','-','r','P','Pr'],
 'ENEMY_025':['bX','b','b','bX','bX'],
 'ENEMY_028':['xb','-','b','x','xb'],
 'ENEMY_048':['Ad','d','Ad','d','Ad'],
 'ENEMY_052':['sb','-','b','s','sb'],
 'ENEMY_063':['ea','-','e','a','ea'],
 'ENEMY_067':['sa','s','s','sa','sa'],
 'ENEMY_071':['mi','-','m','i','i'],
};
const layouts=[
 {name:'center odd, left blocked, right free, life9, lead',lane:1,t:1,life:9,sp:4,foe:3,allies:[0]},
 {name:'right even, remote hole, blocked adjacent, life11, tie',lane:2,t:2,life:11,sp:3,foe:3,allies:[1]},
 {name:'center even, both adjacent free, life10, tie',lane:1,t:2,life:10,sp:3,foe:3,allies:[]},
 {name:'left odd full, life11, lead',lane:0,t:1,life:11,sp:4,foe:3,allies:[1,2]},
 {name:'center odd full, life9, lead',lane:1,t:1,life:9,sp:4,foe:3,allies:[0,2]},
];
const legacy=['REGEN','RUSH','REGEN','KILL_DRAW','DIRECT_HEAL','DIRECT_HEAL','REGEN','THORNS','PIERCE','RUSH'];
const filler='MTCG_ELEMENTARY_ENEMY_010',otherCard='MTCG_ELEMENTARY_HERO_WARRIOR';
const norm=u=>u&&({uid:u.uid,cardId:u.cardId,health:u.health,shield:u.shield,ready:u.ready,stunned:u.stunned,attack:u.timedAttackBonuses??[],hp:u.timedHealthBonuses??[]});
export function verifyReviewWave43(engine,cards,starters,rules){
 const result=new Map(),observations=[],support=[...cards.values()].find(c=>c.kind==='SUPPORT'&&c.effect==='HEALTH_AURA').id;
 const unit=(uid,atk=0)=>({uid,cardId:filler,health:15,healthBonus:20,attackBonus:atk-cards.get(filler).attack,shield:0,ready:true,stunned:false});
 for(const [index,[short,flagsList]] of Object.entries(matrix).entries()){
  const id='MTCG_HIGH_SCHOOL_'+short,card=cards.get(id),testId='WAVE43_HIGH_SCHOOL_ATTACK_'+short,seed=75001+index;
  assert.equal(card.effectProgram.trigger,'ATTACK');assert.equal(card.effectProgram.resetRule,'ONCE_PER_TURN');assert.equal(card.effect,legacy[index]);assert.deepEqual(card.rulesText,rules[id]);
  const blank=()=>{const x=engine.createPlacementBattle(starters.HIGH_SCHOOL,0,seed);x.turn='PLAYER';for(const s of [x.player,x.cpu])Object.assign(s,{lanes:Array.from({length:3},()=>({unit:null,support:null})),hand:[],deck:[],discard:[],sp:0,maxSp:8,life:20});return x;};
  const mk=(o,uid='target')=>{const x=blank();x.turnNumber=o.t;x.player.life=o.life;x.player.sp=o.sp;x.cpu.sp=o.foe;x.player.hand=[filler];x.player.deck=[otherCard,filler,otherCard];for(const j of o.allies)x.player.lanes[j].unit=unit('ally'+j);
   x.player.lanes[o.lane].unit={uid,cardId:id,health:card.health,healthBonus:0,attackBonus:2-card.attack,shield:0,ready:true,stunned:false};
   x.cpu.lanes[o.lane].unit=unit('foe',1);x.cpu.lanes[o.lane].support={uid:'support',cardId:support,durability:1};
   x.cpu.lanes[o.lane===0?2:0].unit=unit('remote');return x;};
  const cases=[];
  const run=(x,o,flags,{blocked=false,absorbed=false}={})=>{
   const old=x.player.lanes[o.lane].unit,stamp=o.t*2,key=card.effectProgram.memoryKey+':player:'+old.uid+':turn',before=structuredClone(x);
   const r=engine.attackPlacementLane(x,'player',o.lane);assert(r.ok);assert.deepEqual(x,before);const y=r.battle,has=s=>flags.includes(s);
   const own=x.player.lanes.map(l=>l.unit&&structuredClone(l.unit)),enemy=x.cpu.lanes.map(l=>l.unit&&structuredClone(l.unit)),u=own[o.lane],v=enemy[o.lane];
   const attack=engine.getUnitAttack(x.player.lanes[o.lane],o.lane),counter=engine.getUnitAttack(x.cpu.lanes[o.lane],o.lane);
   const hpDamage=Math.max(0,attack-v.shield);v.health-=hpDamage;v.shield=Math.max(0,v.shield-attack);
   u.health-=Math.max(0,counter-u.shield);if(card.effect==='THORNS'&&counter>u.shield)v.health-=2;u.shield=Math.max(0,u.shield-counter);u.ready=false;
   if(has('x')||has('e')||absorbed){const n=has('e')?1:2;v.health-=Math.max(0,n-v.shield);v.shield=Math.max(0,v.shield-n);}
   if(has('e'))for(const [j,w] of enemy.entries())if(j!==o.lane&&w){w.health-=Math.max(0,1-w.shield);w.shield=Math.max(0,w.shield-1);}
   if(has('X')){const f=enemy.find(Boolean);f.health-=Math.max(0,2-f.shield);f.shield=Math.max(0,f.shield-2);}
   if(has('s')){v.stunned=true;v.ready=false;}
   if(has('q'))u.shield+=2;
   if(has('h')){u.health++;(u.timedHealthBonuses??=[]).push({amount:1,expiresAtTurn:o.t+1});}
   if(has('a'))(u.timedAttackBonuses??=[]).push({amount:1,expiresAtTurn:o.t+1});
   if(has('A'))for(const ally of own)if(ally)(ally.timedAttackBonuses??=[]).push({amount:1,expiresAtTurn:o.t+1});
   if(has('r'))u.health=Math.min(engine.getUnitMaxHealth(x.player.lanes[o.lane],o.lane),u.health+2);
   if(has('m')){const dst=o.lane===1?(own[0]?2:0):1;assert(!own[dst]);own[dst]=u;own[o.lane]=null;u.ready=true;}
   assert.deepEqual(y.player.lanes.map(l=>norm(l.unit)),own.map(norm),id+' own '+o.name+' '+flags);
   assert.deepEqual(y.cpu.lanes.map(l=>norm(l.unit)),enemy.map(norm),id+' enemy '+o.name+' '+flags);
   assert.equal(y.cpu.lanes[o.lane].support?.durability??0,has('b')?Math.max(0,(x.cpu.lanes[o.lane].support?.durability??0)-(['ENEMY_025','ENEMY_028'].includes(short)?2:1)):(x.cpu.lanes[o.lane].support?.durability??0));
   assert.deepEqual(y.cpu.discard,[...x.cpu.discard,...(has('b')&&(x.cpu.lanes[o.lane].support?.durability??0)<= (['ENEMY_025','ENEMY_028'].includes(short)?2:1)?[support]:[])]);
   assert.deepEqual([y.player.life,y.cpu.life,y.player.sp],[Math.min(20,x.player.life+(has('l')?1:0)),x.cpu.life-(has('i')?1:0),Math.min(8,x.player.sp+(has('P')?2:0))],id+' resources '+o.name);
   const n=has('d')?1:0;assert.deepEqual(y.player.hand,[...x.player.hand,...x.player.deck.slice(0,n)]);assert.deepEqual(y.player.deck,x.player.deck.slice(n));
   assert.equal(y.effectMemory[key]??0,blocked||flags!=='-'?stamp:0,id+' stamp '+o.name);
   const logs=b=>b.log.filter(l=>l===card.name+'：固有効果').length;assert.equal(logs(y)-logs(x),flags==='-'?0:1,id+' log '+o.name);
   assert.equal(y.effectDepth,0);assert(!Object.keys(y.effectMemory).some(k=>k.endsWith(':resolving')));
   cases.push({name:o.name,flags,own:y.player.lanes.map(l=>norm(l.unit)),enemy:y.cpu.lanes.map(l=>norm(l.unit)),life:y.player.life,enemyLife:y.cpu.life,sp:y.player.sp,hand:y.player.hand,stamp:y.effectMemory[key]??0});return y;
  };
  for(const [j,o] of layouts.entries())run(mk(o),o,flagsList[j]);
  const o=layouts[0],first=run(mk(o),o,flagsList[0]);
  const repeat=mk(o);repeat.effectMemory={...first.effectMemory};run(repeat,{...o,name:'same UID, same turn'},'-',{blocked:true});
  const copy=mk(o,'other-copy');copy.effectMemory={...first.effectMemory};run(copy,{...o,name:'independent copy same turn'},flagsList[0]);
  const next={...o,t:3,name:'next odd turn'},fresh=mk(next);fresh.effectMemory={...first.effectMemory};run(fresh,next,flagsList[0]);
  {const b=structuredClone(first);const lane=['HERO_DODGEBALL','ENEMY_011','ENEMY_071'].includes(short)?2:1;b.player.lanes[lane].unit.ready=true;
   if(lane===2){b.cpu.lanes[2].unit=unit('new-foe',1);b.cpu.lanes[2].support={uid:'new-support',cardId:support,durability:1};}
   run(b,{...o,lane,name:lane===2?'actual second after moving':'actual second attack'},'-',{blocked:true});
  }
  if(short==='ENEMY_022'){
   const b=mk({...o,sp:7});run(b,{...o,sp:7,name:'SP partial cap'},'Pr');
   const z=mk({...o,sp:8});run(z,{...o,sp:8,name:'SP cap'},'r');
   const f=mk(o);f.player.lanes[1].unit.shield=9;run(f,{...o,name:'Health already full'},'P');
  }
  if(short==='HERO_DODGEBALL'||short==='ENEMY_048'){
   const b=mk(o);b.player.hand=Array(9).fill(filler);run(b,{...o,name:'hand full'},short==='HERO_DODGEBALL'?'m':'A');
  }
  if(short==='ENEMY_011'||short==='ENEMY_028'){
   const b=mk(o);b.cpu.lanes[1].unit.shield=9;run(b,{...o,name:'extra damage absorbed by shield'},short==='ENEMY_011'?'m':'b',{absorbed:true});
  }
  if(['ENEMY_025','ENEMY_028','ENEMY_052'].includes(short)){
   const b=mk(o);b.cpu.lanes[1].support.durability=3;run(b,{...o,name:'durable support loses exact amount'},flagsList[0]);
   const z=mk(o);z.cpu.lanes[1].support=null;run(z,{...o,name:'no support to destroy'},short==='ENEMY_025'?'X':short==='ENEMY_028'?'x':'s');
  }
  const killed=mk(o);killed.cpu.lanes[1].unit.health=1;killed.cpu.lanes[0].unit=null;
  const kill=engine.attackPlacementLane(killed,'player',1);assert(kill.ok);assert.equal(kill.battle.cpu.lanes[1].unit,null);assert(kill.battle.cpu.discard.includes(filler));
  assert.equal(kill.battle.log.includes(card.name+'：固有効果'),short!=='ENEMY_025',id+' last enemy killed');
  if(short==='ENEMY_025'){
   assert.equal(kill.battle.player.hand.length,2);assert.equal(kill.battle.cpu.lanes[1].support.durability,1);
   const z=mk(o);z.cpu.lanes[1].unit.health=1;const k=engine.attackPlacementLane(z,'player',1);assert(k.ok);assert.equal(k.battle.cpu.lanes[1].support,null);assert.equal(k.battle.cpu.lanes[0].unit.health,13);
   assert.equal(k.battle.player.hand.length,2);
  }
  if(short==='ENEMY_028'||short==='ENEMY_052')assert.equal(kill.battle.cpu.lanes[1].support,null);
  if(short==='ENEMY_067')assert.equal(kill.battle.cpu.life,19);
  if(short==='ENEMY_071')assert.equal(kill.battle.cpu.life,19);
  const dead=mk(o);dead.player.lanes[1].unit.health=1;const loss=engine.attackPlacementLane(dead,'player',1);assert(loss.ok);assert.equal(loss.battle.player.lanes[1].unit,null);
  assert(loss.battle.log.includes(card.name+'：固有効果'),id+' posthumous ATTACK');
  if(short==='ENEMY_022'){assert.equal(loss.battle.player.life,11);assert.equal(loss.battle.player.sp,6);}
  if(short==='ENEMY_048'){assert.equal(loss.battle.player.lanes[0].unit.timedAttackBonuses[0].amount,1);assert.equal(loss.battle.player.hand.length,2);}
  if(short==='ENEMY_071'){
   assert.equal(loss.battle.cpu.life,19);
   const z=mk(o);z.cpu.life=1;const k=engine.attackPlacementLane(z,'player',1);assert(k.ok);assert.equal(k.battle.winner,'player');
  }
  if(short==='ENEMY_048'){
   const z=mk(o);z.player.lanes[0].unit=null;z.player.lanes[1].unit.health=1;const k=engine.attackPlacementLane(z,'player',1);assert(k.ok);assert.equal(k.battle.player.hand.length,1);assert(!k.battle.log.includes(card.name+'：固有効果'));
  }
  cases.push({name:'base strike defeats last enemy',final:kill.battle.player.lanes.map(l=>norm(l.unit)),life:kill.battle.player.life,enemyLife:kill.battle.cpu.life,sp:kill.battle.player.sp,hand:kill.battle.player.hand});
  cases.push({name:'counterstrike defeats attacker, attack program may still resolve',enemy:loss.battle.cpu.lanes.map(l=>norm(l.unit)),life:loss.battle.player.life,sp:loss.battle.player.sp,hand:loss.battle.player.hand});
  const direct=mk(o);direct.cpu.lanes[1].unit=null;const d=engine.attackPlacementLane(direct,'player',1);assert(d.ok);assert(!d.battle.log.includes(card.name+'：固有効果'));
  assert.equal(d.battle.cpu.life,18);assert.equal(d.battle.player.life,card.effect==='DIRECT_HEAL'?10:9);
  if(card.effect==='REGEN'){const z=mk(o);z.player.lanes[1].unit.health=1;assert.equal(engine.endPlayerTurn(z).player.lanes[1].unit.health,2);}
  if(card.effect==='RUSH'){const z=blank();z.player.sp=8;z.player.hand=[id];const played=engine.playPlacementCard(z,'player',0,1);assert(played.ok);assert(played.battle.player.lanes[1].unit.ready);}
  if(card.effect==='KILL_DRAW'){const z=structuredClone(kill.battle);z.player.lanes[1].unit.ready=true;z.cpu.lanes[1].unit=unit('second-victim',0);z.cpu.lanes[1].unit.health=1;const k=engine.attackPlacementLane(z,'player',1);assert(k.ok);assert.equal(k.battle.player.hand.length,2);}
  if(card.effect==='PIERCE'){const z=mk(o);z.player.lanes[1].unit.attackBonus+=5;z.cpu.lanes[1].unit.health=1;const k=engine.attackPlacementLane(z,'player',1);assert(k.ok);assert.equal(k.battle.cpu.life,18);}
  if(['ENEMY_048','ENEMY_063','ENEMY_067'].includes(short)){const z=structuredClone(first);z.cpu.lanes.forEach(l=>{l.unit=null;l.support=null;});z.player.hand=[];z.player.deck=[];z.cpu.hand=[];z.cpu.deck=[];const after=engine.runCpuTurn(engine.endPlayerTurn(z));assert.deepEqual(after.player.lanes[1].unit.timedAttackBonuses,[]);}
  if(['ENEMY_052','ENEMY_067'].includes(short)){const after=engine.endPlayerTurn(first);assert.equal(after.cpu.lanes[1].unit.ready,false);}
  result.set(testId,id);observations.push({cardId:id,testId,seed,cases});
 }
 return {result,observations};
}
