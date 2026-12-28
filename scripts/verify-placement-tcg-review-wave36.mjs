import assert from 'node:assert/strict';
// Each literal row specifies expected reactive outcomes after an actual CPU attack.
// d enemy same lane -1, q/Q shield +1/+2, a attack+1, r draw, M move,
// R reorder, h leftmost ally heal1, H self health+1, m mark, s own heal, p SP+1.
const cardsToCheck={
 ENEMY_003:['dq','d','dq','d','dq'],
 ENEMY_009:['ar','a','ar','a','ar'],
 ENEMY_012:['QM','Q','QM','Q','Q'],
 ENEMY_016:['Rr','R','Rr','R','Rr'],
 ENEMY_018:['hq','hq','hq','hq','hq'],
 ENEMY_020:['mH','-','mH','-','mH'],
 ENEMY_022:['rH','-','r','H','rH'],
 ENEMY_033:['sM','-','sM','-','s'],
 ENEMY_038:['ph','-','h','p','ph'],
 ENEMY_045:['aq','a','a','aq','aq'],
};
const setups=[
 {name:'center lead low left blocked',lane:1,t:1,life:10,sp:4,foeSp:3,allies:[0]},
 {name:'right tie healthy remote empty',lane:2,t:2,life:11,sp:3,foeSp:3,allies:[1]},
 {name:'center tie low two adjacent free',lane:1,t:2,life:10,sp:3,foeSp:3,allies:[]},
 {name:'left lead healthy full board',lane:0,t:1,life:11,sp:4,foeSp:3,allies:[1,2]},
 {name:'center lead low full board',lane:1,t:1,life:10,sp:4,foeSp:3,allies:[0,2]},
];
const legacy=['CENTER_POWER','DEPLOY_DAMAGE','THORNS','PIERCE','DEPLOY_HEAL','RUSH','THORNS','CENTER_POWER','DEPLOY_HEAL','SUPPORT_BOND'];
const filler='MTCG_ELEMENTARY_ENEMY_010',second='MTCG_ELEMENTARY_HERO_WARRIOR';
const normal=u=>u&&({uid:u.uid,cardId:u.cardId,health:u.health,shield:u.shield,ready:u.ready,attack:u.timedAttackBonuses??[],hp:u.timedHealthBonuses??[]});
export function verifyReviewWave36(engine,cards,starters,rules){
 const result=new Map(),observations=[];
 const blank=(seed)=>{const x=engine.createPlacementBattle(starters.ELEMENTARY,0,seed);for(const side of [x.player,x.cpu])Object.assign(side,{lanes:Array.from({length:3},()=>({unit:null,support:null})),hand:[],deck:[],discard:[],sp:0,maxSp:8,life:20});return x;};
 const fillerUnit=(uid,atk=0)=>({uid,cardId:filler,health:15,healthBonus:20,attackBonus:atk,shield:0,ready:true,stunned:false});
 for(const [index,[short,expects]] of Object.entries(cardsToCheck).entries()){
  const id='MTCG_ELEMENTARY_'+short,card=cards.get(id),testId='WAVE36_ELEMENTARY_DAMAGED_'+short,seed=68001+index;
  assert.equal(card.effectProgram.trigger,'DAMAGED');assert.equal(card.effect,legacy[index]);assert.equal(card.effectProgram.resetRule,short==='ENEMY_020'?'EVERY_TRIGGER':'ONCE_PER_TURN');assert.deepEqual(card.rulesText,rules[id]);
  const mk=(o,shield=0,uid='target')=>{
   const x=blank(seed);x.turn='CPU';x.turnNumber=o.t;x.player.life=o.life;x.cpu.life=19;x.player.sp=o.sp;x.cpu.sp=o.foeSp;x.player.hand=[second,filler];x.player.deck=[second,filler,second];
   for(const j of o.allies)x.player.lanes[j].unit=fillerUnit('ally-'+j);
   x.player.lanes[o.lane].unit={uid,cardId:id,health:card.health-1,healthBonus:0,attackBonus:-card.attack-(card.effect==='CENTER_POWER'&&o.lane===1?1:0),shield,ready:false,stunned:false};
   x.cpu.lanes[o.lane].unit=fillerUnit('attacker',1-cards.get(filler).attack);
   return x;
  };
  const cases=[];
  const run=(x,o,flags,{blocked=false,damage=1}={})=>{
   const before=structuredClone(x),a=engine.attackPlacementLane(x,'cpu',o.lane);assert(a.ok);assert.deepEqual(x,before);
   const y=a.battle,has=c=>flags.includes(c),old=x.player.lanes[o.lane].unit,uid=old.uid,key=card.effectProgram.memoryKey+':player:'+uid,stamp=o.t*2+1;
   let hpDamage=Math.max(0,damage-old.shield);
   const own=x.player.lanes.map(l=>l.unit&&structuredClone(l.unit)),t=own[o.lane],first=own.findIndex(Boolean);
   t.health-=hpDamage;t.shield=Math.max(0,t.shield-damage);
   if(has('q'))t.shield++;if(has('Q'))t.shield+=2;
   if(has('a'))(t.timedAttackBonuses??=[]).push({amount:1,expiresAtTurn:o.t+2});
   if(has('H')){t.health++;(t.timedHealthBonuses??=[]).push({amount:1,expiresAtTurn:o.t+2});}
   if(has('s'))t.health++;
   if(has('h'))own[first].health++;
   if(has('M')){const dest=[o.lane-1,o.lane+1].find(j=>j>=0&&j<3&&!own[j]);assert.notEqual(dest,undefined);own[dest]=t;own[o.lane]=null;t.ready=true;}
   assert.deepEqual(y.player.lanes.map(l=>normal(l.unit)),own.map(normal),id+' own '+o.name+' '+flags);
   const attacker=x.cpu.lanes[o.lane].unit;
   assert.equal(y.cpu.lanes[o.lane].unit.health,attacker.health-(card.effect==='THORNS'&&hpDamage>0?2:0)-(has('d')?1:0)-engine.getUnitAttack(x.player.lanes[o.lane],o.lane),id+' counter + thorns '+o.name);
   assert.equal(y.player.sp,Math.min(8,x.player.sp+(has('p')?1:0)),id+' SP');
   assert.deepEqual([y.player.life,y.cpu.life],[x.player.life,x.cpu.life]);
   if(has('R')){assert.equal(y.player.hand.length,x.player.hand.length+(has('r')?1:0));assert.deepEqual([...y.player.hand,...y.player.deck].sort(),[...x.player.hand,...x.player.deck].sort());}
   else assert.deepEqual(y.player.hand,has('r')?[...x.player.hand,x.player.deck[0]]:x.player.hand);
   assert.equal(y.effectMemory[key+':mark']??0,(x.effectMemory[key+':mark']??0)+(has('m')?1:0),id+' mark');
   const logs=z=>z.log.filter(v=>v===card.name+'：固有効果').length;
   assert.equal(logs(y)-logs(x),flags==='-'?0:1,id+' log '+o.name);
   assert.equal(y.effectMemory[key+':turn']??0,short==='ENEMY_020'?0:(blocked||flags!=='-'?stamp:0),id+' stamp '+o.name);
   assert.equal(y.effectDepth,0);assert(!Object.keys(y.effectMemory).some(k=>k.endsWith(':resolving')));
   cases.push({name:o.name,flags,own:y.player.lanes.map(l=>normal(l.unit)),cpuHP:y.cpu.lanes[o.lane].unit.health,sp:y.player.sp,hand:y.player.hand,mark:y.effectMemory[key+':mark']??0,stamp:y.effectMemory[key+':turn']??0});
   return y;
  };
  for(const [j,o] of setups.entries())run(mk(o),o,expects[j]);
  const o=setups[0],shieldFlags=expects[0];
  for(const shield of [1,3])run(mk(o,shield),{...o,name:'absorbed damage shield '+shield},shieldFlags);
  const first=run(mk(o),o,expects[0]);
  const repeated=mk(o);repeated.effectMemory={...first.effectMemory};
  run(repeated,{...o,name:'same UID same enemy turn'},short==='ENEMY_020'?'mH':'-',{blocked:short!=='ENEMY_020'});
  const copy=mk(o,0,'copy');copy.effectMemory={...first.effectMemory};run(copy,{...o,name:'other copy same turn'},expects[0]);
  const next={...o,t:2,name:'next enemy turn'};const again=mk(next);again.effectMemory={...first.effectMemory};run(again,next,expects[0]);
  if(short==='ENEMY_020'){const higher={...o,life:11,name:'marked then life recovers'};const x=mk(higher);x.effectMemory={...first.effectMemory};run(x,higher,'H');}
  // Repeat the same attack on the real resulting battle (no copied fake memory).
  if(['ENEMY_003','ENEMY_009','ENEMY_016','ENEMY_018','ENEMY_020','ENEMY_022','ENEMY_038','ENEMY_045'].includes(short)){
   const x=short==='ENEMY_009'?run(mk(o,1),o,expects[0]):structuredClone(first);x.cpu.lanes[o.lane].unit.ready=true;
   run(x,{...o,name:'consecutive hit on actual battle'},short==='ENEMY_020'?'mH':'-',{blocked:short!=='ENEMY_020'});
  }
  // When your own unit attacks into a defending unit, counterdamage also invokes DAMAGED.
  if(short==='ENEMY_009'||short==='ENEMY_020'){
   const x=mk(o);x.turn='PLAYER';x.player.lanes[1].unit.ready=true;x.player.lanes[1].unit.attackBonus=0;
   const hit=engine.attackPlacementLane(x,'player',1);assert(hit.ok);
   const u=hit.battle.player.lanes[1].unit;const k=short==='ENEMY_009'?'timedAttackBonuses':'timedHealthBonuses';
   assert.deepEqual(u[k],[{amount:1,expiresAtTurn:o.t+1}]);
   const b=structuredClone(first);b.cpu.hand=[];b.cpu.deck=[];b.cpu.lanes.forEach(l=>{l.unit=null;l.support=null;});
   const next=engine.runCpuTurn(b);assert.deepEqual(next.player.lanes[1].unit[k],[{amount:1,expiresAtTurn:o.t+2}]);
   next.player.hand=[];next.player.deck=[];const expired=engine.runCpuTurn(engine.endPlayerTurn(next));assert.deepEqual(expired.player.lanes[1].unit[k],[]);
  }
  if(short==='ENEMY_016'){const x=mk({...o,life:11});x.player.hand=[];const r=run(x,{...o,life:11,name:'empty hand no effect'},'-');assert.equal(r.player.hand.length,0);}
  if(short==='ENEMY_033'){const x=mk(setups[4],1);x.player.lanes[1].unit.health=card.health+1;run(x,{...setups[4],name:'full HP shield absorbed full field'},'-');}
  // Lethal attack never runs DAMAGED. Thorns is evaluated before defeat.
  const dead=mk(o);dead.player.lanes[o.lane].unit.health=1;const loss=engine.attackPlacementLane(dead,'cpu',o.lane);assert(loss.ok);assert.equal(loss.battle.player.lanes[o.lane].unit,null);assert(loss.battle.player.discard.includes(id));assert(!loss.battle.log.includes(card.name+'：固有効果'));assert.equal(loss.battle.cpu.lanes[o.lane].unit.health,15-(card.effect==='THORNS'?2:0));
  // Non-combat deploy damage at the same lane triggers the unique reaction, but not THORNS.
  const non=mk(o);non.cpu.lanes[o.lane].unit=null;non.cpu.hand=[second];const hit=engine.playPlacementCard(non,'cpu',0,o.lane);assert(hit.ok);assert(hit.battle.log.includes(card.name+'：固有効果'));assert.equal(hit.battle.cpu.lanes[o.lane].unit.health,cards.get(second).health-(short==='ENEMY_003'?1:0));
  // Legacy signature independently exercised on a clean board.
  const b=blank(seed);b.turn='PLAYER';b.player.sp=8;b.player.hand=[id];b.player.lanes[0].unit=fillerUnit('ally');b.cpu.lanes[1].unit=fillerUnit('enemy');const deployed=engine.playPlacementCard(b,'player',0,1);assert(deployed.ok);const y=deployed.battle;
  if(card.effect==='DEPLOY_DAMAGE')assert.equal(y.cpu.lanes[1].unit.health,14);
  if(card.effect==='DEPLOY_HEAL')assert.equal(y.player.lanes[0].unit.health,17);
  if(card.effect==='RUSH')assert(y.player.lanes[1].unit.ready);
  if(card.effect==='CENTER_POWER'){assert.equal(engine.getUnitAttack(y.player.lanes[1],1),card.attack+1);assert.equal(engine.getUnitMaxHealth(y.player.lanes[1],1),card.health+1);}
  if(card.effect==='SUPPORT_BOND'){const support=[...cards.values()].find(c=>c.kind==='SUPPORT'&&c.effect!=='ATTACK_AURA');y.player.lanes[1].support={uid:'allyS',cardId:support.id,durability:2};assert.equal(engine.getUnitAttack(y.player.lanes[1],1),card.attack+1);}
  if(card.effect==='PIERCE'){y.player.lanes[1].unit.ready=true;y.player.lanes[1].unit.attackBonus=4;y.cpu.lanes[1].unit.health=1;y.cpu.lanes[1].unit.attackBonus=-cards.get(filler).attack;const pierce=engine.attackPlacementLane(y,'player',1);assert(pierce.ok);assert.equal(pierce.battle.cpu.life,18);}
  result.set(testId,id);observations.push({cardId:id,seed,testId,cases});
 }
 return {result,observations};
}
