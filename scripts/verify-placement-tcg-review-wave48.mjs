import assert from 'node:assert/strict';
// m mark, A team attack buff (1 or 2 for 2 own turns), c discard last, h self HP1/turn,
// H team HP2/2 turns, Q team shield1 or2, q self shield2, k leftmost shield1,
// p SP1, e remaining enemy area damage2, M move adjacent. Source is an actual lethal strike.
const matrix={
 'HERO_TSUBASA_AFTER':['Ac','-','c','A','Ac'],
 'HERO_SERA_AFTER':['mh','mh','mh','mh','mh'],
 'HERO_YAMATO_AFTER':['mQ','-','-','mQ','mQ'],
 'ENEMY_002':['Qp','-','p','Q','Qp'],
 'ENEMY_012':['mk','-','-','mk','mk'],
 'ENEMY_022':['qk','q','qk','q','qk'],
 'ENEMY_032':['eQ','Q','eQ','-','e'],
 'ENEMY_042':['mA','-','-','mA','mA'],
 'ENEMY_052':['m','-','m','-','m'],
 'ENEMY_062':['Mc','c','Mc','c','c'],
 'HERO_ELLIOT_VACATION':['mQ','-','-','mQ','mQ'],
 'HERO_TSUBASA_VACATION_AFTER':['mA','-','-','mA','mA'],
 'HERO_SERA_VACATION_AFTER':['mH','-','mH','-','mH'],
 'HERO_YAMATO_VACATION_AFTER':['me','-','-','me','me'],
};
const layouts=[
 {name:'center odd, left ally, low Life9, lead',lane:1,t:1,life:9,sp:4,foe:3,allies:[0]},
 {name:'right even, other ally, Life11, tie',lane:2,t:2,life:11,sp:3,foe:3,allies:[1]},
 {name:'center even, sole unit, Life10, tie',lane:1,t:2,life:10,sp:3,foe:3,allies:[]},
 {name:'left odd full, Life11, lead',lane:0,t:1,life:11,sp:4,foe:3,allies:[1,2]},
 {name:'center odd full, Life9, lead',lane:1,t:1,life:9,sp:4,foe:3,allies:[0,2]},
];
const filler='MTCG_ELEMENTARY_ENEMY_010',other='MTCG_ELEMENTARY_HERO_WARRIOR',thorns='MTCG_ELEMENTARY_ENEMY_002';
const norm=u=>u&&({uid:u.uid,cardId:u.cardId,health:u.health,shield:u.shield,ready:u.ready,stunned:u.stunned,attack:u.timedAttackBonuses??[],hp:u.timedHealthBonuses??[]});
export function verifyReviewWave48(engine,cards,starters,rules){
 const result=new Map(),observations=[];
 const unit=(uid,atk=0)=>({uid,cardId:filler,health:15,healthBonus:20,attackBonus:atk-cards.get(filler).attack,shield:0,ready:true,stunned:false});
 for(const [index,[short,flagsList]] of Object.entries(matrix).entries()){
  const id='MTCG_MAGIC_'+short,card=cards.get(id),testId='WAVE48_MAGIC_DEFEAT_'+short,seed=80001+index;
  const every=['HERO_SERA_AFTER','HERO_YAMATO_AFTER','ENEMY_012','ENEMY_042','ENEMY_052','HERO_SERA_VACATION_AFTER','HERO_YAMATO_VACATION_AFTER'].includes(short),legacy=short==='HERO_TSUBASA_VACATION_AFTER'||short==='HERO_YAMATO_VACATION_AFTER'?'DEPLOY_DAMAGE':'KILL_DRAW';
  assert.equal(card.effectProgram.trigger,'DEFEAT');assert.equal(card.effectProgram.resetRule,every?'EVERY_TRIGGER':'ONCE_PER_TURN');assert.equal(card.effect,legacy);assert.deepEqual(card.rulesText,rules[id]);
  const blank=()=>{const x=engine.createPlacementBattle(starters.MAGIC,0,seed);x.turn='PLAYER';for(const s of [x.player,x.cpu])Object.assign(s,{lanes:Array.from({length:3},()=>({unit:null,support:null})),hand:[],deck:[],discard:[],sp:0,maxSp:8,life:20});return x;};
  const mk=(o,uid='target')=>{const x=blank();x.turnNumber=o.t;x.player.life=o.life;x.player.sp=o.sp;x.cpu.sp=o.foe;x.player.hand=[filler];x.player.deck=[other,filler,other,filler,other];for(const j of o.allies)x.player.lanes[j].unit=unit('ally'+j);
   x.player.lanes[o.lane].unit={uid,cardId:id,health:Math.max(3,card.health-1),healthBonus:0,attackBonus:2-card.attack,shield:0,ready:true,stunned:false};
   x.cpu.lanes[o.lane].unit={...unit('victim',1),health:1};x.cpu.lanes[o.lane===0?2:0].unit=unit('remote');return x;};
  const cases=[];
  const run=(x,o,flags,{blocked=false,enemyTurn=false}={})=>{
   const old=x.player.lanes[o.lane].unit,stamp=o.t*2+(enemyTurn?1:0),mem=card.effectProgram.memoryKey+':player:'+old.uid,key=mem+':turn',mark=mem+':mark',legacyKey='legacy:kill-draw:'+old.uid+':turn',before=structuredClone(x),r=engine.attackPlacementLane(x,enemyTurn?'cpu':'player',o.lane);
   assert(r.ok);assert.deepEqual(x,before);const y=r.battle,has=s=>flags.includes(s);
   const own=x.player.lanes.map(l=>l.unit&&structuredClone(l.unit)),u=own[o.lane],enemy=x.cpu.lanes.map(l=>l.unit&&structuredClone(l.unit));enemy[o.lane]=null;
   const counter=engine.getUnitAttack(x.cpu.lanes[o.lane],o.lane);if(!enemyTurn)u.ready=false;
   const applyCounter=()=>{u.health-=Math.max(0,counter-u.shield);u.shield=Math.max(0,u.shield-counter);};
   if(enemyTurn)applyCounter();
   if(has('h')){u.health++;(u.timedHealthBonuses??=[]).push({amount:1,expiresAtTurn:o.t+1+(enemyTurn?1:0)});}
   if(has('H'))for(const v of own)if(v){v.health+=2;(v.timedHealthBonuses??=[]).push({amount:2,expiresAtTurn:o.t+2+(enemyTurn?1:0)});}
   if(has('A'))for(const v of own)if(v)(v.timedAttackBonuses??=[]).push({amount:short==='HERO_TSUBASA_VACATION_AFTER'?2:1,expiresAtTurn:o.t+2+(enemyTurn?1:0)});
   if(has('q'))u.shield+=2;
   if(has('k'))own.find(Boolean).shield++;
   if(has('Q'))for(const v of own)if(v)v.shield+=short==='ENEMY_002'?2:1;
   if(has('e'))for(const v of enemy)if(v){v.health-=Math.max(0,2-v.shield);v.shield=Math.max(0,v.shield-2);}
   if(has('M')){const dst=o.lane===1?(own[0]?2:0):1;assert(!own[dst]);own[dst]=u;own[o.lane]=null;u.ready=true;}
   if(!enemyTurn&&!has('M'))applyCounter();
   assert.deepEqual(y.player.lanes.map(l=>norm(l.unit)),own.map(norm),id+' own '+o.name+' '+flags);
   assert.deepEqual(y.cpu.lanes.map(l=>norm(l.unit)),enemy.map(norm),id+' enemy '+o.name);
   assert.deepEqual(y.cpu.discard,[...x.cpu.discard,filler]);
   const ld=legacy==='KILL_DRAW'&&!blocked&&x.player.hand.length<9&&x.player.deck.length?1:0;
   const hand=[...x.player.hand,...x.player.deck.slice(0,ld)],discard=[...x.player.discard];
   if(has('c'))discard.push(hand.pop());
   assert.deepEqual(y.player.hand,hand,id+' hand '+o.name);assert.deepEqual(y.player.discard,discard);assert.deepEqual(y.player.deck,x.player.deck.slice(ld));
   assert.deepEqual([y.player.life,y.cpu.life,y.player.sp],[x.player.life,x.cpu.life,Math.min(8,x.player.sp+(has('p')?1:0))],id+' resources '+o.name);
   assert.equal(y.effectMemory[key]??0,every?0:blocked?(x.effectMemory[key]??0):flags==='-'?(x.effectMemory[key]??0):stamp,id+' stamp '+o.name);
   assert.equal(y.effectMemory[mark]??0,(x.effectMemory[mark]??0)+(has('m')?1:0),id+' mark '+o.name);
   assert.equal(y.effectMemory[legacyKey]??0,legacy==='KILL_DRAW'?stamp:0);
   const logs=b=>b.log.filter(l=>l===card.name+'：固有効果').length;assert.equal(logs(y)-logs(x),flags==='-'?0:1,id+' log '+o.name);
   assert.equal(y.effectDepth,0);assert(!Object.keys(y.effectMemory).some(k=>k.endsWith(':resolving')));
   cases.push({name:o.name,flags,own:y.player.lanes.map(l=>norm(l.unit)),enemy:y.cpu.lanes.map(l=>norm(l.unit)),sp:y.player.sp,hand:y.player.hand,mark:y.effectMemory[mark]??0,stamp:y.effectMemory[key]??0});return y;
  };
  for(const [j,o] of layouts.entries())run(mk(o),o,flagsList[j]);
  const o=layouts[0],first=run(mk(o),o,flagsList[0]);
  const repeat=mk(o);repeat.effectMemory={...first.effectMemory};run(repeat,{...o,name:'same UID same turn'},every?flagsList[0]:'-',{blocked:true});
  const copy=mk(o,'copy');copy.effectMemory={...first.effectMemory};run(copy,{...o,name:'different physical copy'},flagsList[0]);
  const next={...o,t:3,name:'next odd turn'},fresh=mk(next);fresh.effectMemory={...first.effectMemory};run(fresh,next,flagsList[0]);
  {const actual=structuredClone(first),lane=short==='ENEMY_062'?2:1;actual.player.lanes[lane].unit.ready=true;actual.cpu.lanes[lane].unit={...unit('new-victim'),health:1};run(actual,{...o,lane,name:'actual second kill same turn'},every?flagsList[0]:'-',{blocked:true});}
  if(flagsList[0].includes('m')){
   const z=mk(layouts[1]);z.effectMemory={...first.effectMemory};
   run(z,{...layouts[1],name:'marked, even healthy off-center at tie'},short==='HERO_SERA_AFTER'?'mh':short==='ENEMY_052'?'-':flagsList[0].replace('m',''));
   const z2=mk(layouts[1],'different');z2.effectMemory={...first.effectMemory};
   run(z2,{...layouts[1],name:'unmarked new UID'},short==='HERO_SERA_AFTER'?'mh':'-');
  }
  const defensive=mk(o);defensive.turn='CPU';const defense=run(defensive,{...o,name:'enemy-turn counter defeat'},flagsList[0],{enemyTurn:true});
  if(['HERO_TSUBASA_AFTER','HERO_SERA_AFTER','ENEMY_042','HERO_TSUBASA_VACATION_AFTER','HERO_SERA_VACATION_AFTER'].includes(short)){
   const z=structuredClone(defense);z.cpu.lanes.forEach(l=>{l.unit=null;l.support=null;});z.player.hand=[];z.player.deck=[];z.cpu.hand=[];z.cpu.deck=[];
   const field=['HERO_SERA_AFTER','HERO_SERA_VACATION_AFTER'].includes(short)?'timedHealthBonuses':'timedAttackBonuses',duration=short==='HERO_SERA_AFTER'?1:2;
   let a=engine.runCpuTurn(z);assert.deepEqual(a.player.lanes[1].unit[field],defense.player.lanes[1].unit[field]);
   for(let j=0;j<duration;j++){a=engine.runCpuTurn(engine.endPlayerTurn(a));assert.equal((a.player.lanes[1].unit[field]??[]).length,j===duration-1?0:1);}
  }
  // No DEFEAT for nonlethal, full shield, direct attack, or source killed first by Thorns.
  for(const shield of [0,9]){const z=mk(o);z.cpu.lanes[1].unit.health=15;z.cpu.lanes[1].unit.shield=shield;const k=engine.attackPlacementLane(z,'player',1);assert(k.ok);assert(k.battle.cpu.lanes[1].unit);assert(!k.battle.log.includes(card.name+'：固有効果'));assert.equal(k.battle.player.hand.length,1);}
  const d=mk(o);d.cpu.lanes[1].unit=null;const direct=engine.attackPlacementLane(d,'player',1);assert(direct.ok);assert(!direct.battle.log.includes(card.name+'：固有効果'));
  const simultaneous=mk(o);simultaneous.player.lanes[1].unit.health=1;simultaneous.cpu.lanes[1].unit={...unit('thorn-victim'),cardId:thorns,attackBonus:-cards.get(thorns).attack,health:1};const mutual=engine.attackPlacementLane(simultaneous,'player',1);assert(mutual.ok);assert.equal(mutual.battle.player.lanes[1].unit,null);assert.equal(mutual.battle.cpu.lanes[1].unit,null);assert(!mutual.battle.log.includes(card.name+'：固有効果'));assert.equal(mutual.battle.player.hand.length,1);
  const lethal=mk(o);lethal.player.lanes[1].unit.health=1;lethal.cpu.lanes[1].unit.attackBonus=card.health+9-cards.get(filler).attack;const l=engine.attackPlacementLane(lethal,'player',1);assert(l.ok);assert.equal(l.battle.player.lanes[1].unit,null);assert(l.battle.log.includes(card.name+'：固有効果'));
  if(short==='ENEMY_062'){assert.equal(l.battle.player.lanes[2].unit.uid,'target');assert.equal(l.battle.player.lanes[2].unit.health,1);}
  if(short==='HERO_SERA_AFTER'){
   const z=mk(o);z.cpu.lanes[0].unit=null;const k=engine.attackPlacementLane(z,'player',1);assert(k.ok);assert(!k.battle.log.includes(card.name+'：固有効果'));
   z.effectMemory={...first.effectMemory};const q=engine.attackPlacementLane(z,'player',1);assert(q.ok);assert(q.battle.log.includes(card.name+'：固有効果'));assert.equal(q.battle.player.lanes[1].unit.timedHealthBonuses[0].amount,1);
  }
  if(short==='ENEMY_052'){
   assert.equal(first.cpu.lanes[0].unit.health,15);assert.equal(first.effectMemory[card.effectProgram.memoryKey+':player:target:mark'],1);
   const z=mk(layouts[1]);z.effectMemory={...first.effectMemory};const k=engine.attackPlacementLane(z,'player',2);assert(k.ok);assert(!k.battle.log.includes(card.name+'：固有効果'));assert.equal(k.battle.cpu.lanes[0].unit.health,15);
  }
  if(short==='ENEMY_002'){const z=mk({...o,sp:8});run(z,{...o,sp:8,name:'SP cap'},'Q');}
  if(short==='ENEMY_062'||short==='HERO_TSUBASA_AFTER'){const z=mk(o);z.player.hand=Array(9).fill(filler);run(z,{...o,name:'legacy draw blocked at full hand, discard still processes'},flagsList[0]);}
  if(legacy==='DEPLOY_DAMAGE'){
   const z=blank();z.player.sp=8;z.cpu.sp=1;z.player.hand=[id];z.cpu.lanes[1].unit={...unit('deploy-victim'),health:1};z.cpu.lanes[0].unit=unit('remote');
   const k=engine.playPlacementCard(z,'player',0,1);assert(k.ok);assert.equal(k.battle.cpu.lanes[1].unit,null);assert(k.battle.log.includes(card.name+'：固有効果'));
   if(short==='HERO_TSUBASA_VACATION_AFTER')assert.equal(k.battle.player.lanes[1].unit.timedAttackBonuses[0].amount,2);else assert.equal(k.battle.cpu.lanes[0].unit.health,13);
  }
  if(short==='HERO_YAMATO_VACATION_AFTER'||short==='ENEMY_032'){
   const z=mk(o);z.cpu.lanes[0].unit.health=2;z.cpu.lanes[2].unit={...unit('third'),health:3};
   const k=engine.attackPlacementLane(z,'player',1);assert(k.ok);assert.equal(k.battle.cpu.lanes[0].unit,null);
   if(short==='ENEMY_032'){assert.equal(k.battle.cpu.lanes[2].unit.health,1);assert.equal(k.battle.player.hand.length,2);}
   else{assert.equal(k.battle.cpu.lanes[2].unit,null);assert.equal(k.battle.effectMemory[card.effectProgram.memoryKey+':player:target:mark'],3);}
   assert.equal(k.battle.effectDepth,0);assert(!Object.keys(k.battle.effectMemory).some(k=>k.endsWith(':resolving')));
  }
  result.set(testId,id);observations.push({cardId:id,testId,seed,cases});
 }
 return {result,observations};
}
