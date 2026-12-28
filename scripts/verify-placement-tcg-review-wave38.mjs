import assert from 'node:assert/strict';
// Each literal row specifies expected reactive outcomes after an actual CPU attack.
// d enemy leftmost -1, E all enemies -2, Q shield2, V team shield2, S all stun,
// r/R draw1/2, H leftmost heal2, Z same-lane damage2 and life heal2, a attack+2, B support -2, p SP+1, D/L life damage1/2, M move, x discard.
const cardsToCheck={
 HERO_MAGE:['dr','-','r','d','dr'],
 ENEMY_003:['pD','-','pD','D','pD'],
 ENEMY_007:['EB','-','B','E','EB'],
 ENEMY_012:['HZ','-','Z','H','HZ'],
 ENEMY_014:['Ea','-','Ea','-','Ea'],
 ENEMY_019:['RL','-','L','R','RL'],
 ENEMY_023:['SB','-','S','B','SB'],
 ENEMY_030:['VB','-','VB','-','VB'],
 ENEMY_033:['Rx','-','x','R','Rx'],
 ENEMY_035:['M','-','M','Q','Q'],
};
const setups=[
 {name:'center lead low left blocked',lane:1,t:1,life:9,sp:4,foeSp:3,allies:[0]},
 {name:'right tie healthy remote empty',lane:2,t:2,life:11,sp:3,foeSp:3,allies:[1]},
 {name:'center tie low two adjacent free',lane:1,t:2,life:10,sp:3,foeSp:3,allies:[]},
 {name:'left lead healthy full board',lane:0,t:1,life:11,sp:4,foeSp:3,allies:[1,2]},
 {name:'center lead low full board',lane:1,t:1,life:9,sp:4,foeSp:3,allies:[0,2]},
];
const legacy=['PIERCE','THORNS','PIERCE','REGEN','CENTER_POWER','DEPLOY_HEAL','THORNS','DEPLOY_DAMAGE','THORNS','KILL_DRAW'];
const filler='MTCG_ELEMENTARY_ENEMY_010',second='MTCG_ELEMENTARY_HERO_WARRIOR';
const normal=u=>u&&({uid:u.uid,cardId:u.cardId,health:u.health,shield:u.shield,ready:u.ready,stunned:u.stunned,attack:u.timedAttackBonuses??[],hp:u.timedHealthBonuses??[]});
export function verifyReviewWave38(engine,cards,starters,rules){
 const result=new Map(),observations=[];const support=[...cards.values()].find(c=>c.kind==='SUPPORT'&&c.effect==='HEALTH_AURA').id;
 const blank=(seed)=>{const x=engine.createPlacementBattle(starters.HIGH_SCHOOL,0,seed);for(const side of [x.player,x.cpu])Object.assign(side,{lanes:Array.from({length:3},()=>({unit:null,support:null})),hand:[],deck:[],discard:[],sp:0,maxSp:8,life:20});return x;};
 const fillerUnit=(uid,atk=0)=>({uid,cardId:filler,health:15,healthBonus:20,attackBonus:atk,shield:0,ready:true,stunned:false});
 for(const [index,[short,expects]] of Object.entries(cardsToCheck).entries()){
  const id='MTCG_HIGH_SCHOOL_'+short,card=cards.get(id),testId='WAVE38_HIGH_SCHOOL_DAMAGED_'+short,seed=70001+index;
  const every=false;
  assert.equal(card.effectProgram.trigger,'DAMAGED');assert.equal(card.effect,legacy[index]);assert.equal(card.effectProgram.resetRule,every?'EVERY_TRIGGER':'ONCE_PER_TURN');assert.deepEqual(card.rulesText,rules[id]);
  const mk=(o,shield=0,uid='target')=>{
   const x=blank(seed);x.turn='CPU';x.turnNumber=o.t;x.player.life=o.life;x.cpu.life=19;x.player.sp=o.sp;x.cpu.sp=o.foeSp;x.player.hand=[second,filler];x.player.deck=[second,filler,second];
   for(const j of o.allies)x.player.lanes[j].unit=fillerUnit('ally-'+j);
   x.player.lanes[o.lane].unit={uid,cardId:id,health:card.health-1,healthBonus:0,attackBonus:-card.attack-(card.effect==='CENTER_POWER'&&o.lane===1?1:0),shield,ready:false,stunned:false};
   x.cpu.lanes[o.lane].unit=fillerUnit('attacker',1-cards.get(filler).attack);
   const other=o.lane===0?2:0;x.cpu.lanes[other].unit=fillerUnit('otherEnemy');
   for(const j of [0,2])if(j!==o.lane)x.cpu.lanes[j].support={uid:'support-'+j,cardId:support,durability:j===0?1:3};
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
   if(has('a'))(t.timedAttackBonuses??=[]).push({amount:2,expiresAtTurn:o.t+2});
   if(has('J')){t.health+=2;(t.timedHealthBonuses??=[]).push({amount:2,expiresAtTurn:o.t+2});}
   if(has('V'))for(const u of own)if(u)u.shield+=2;
   if(has('s'))t.health++;
   if(has('H'))own[first].health=Math.min(engine.getUnitMaxHealth(x.player.lanes[first],first),own[first].health+2);
   if(has('M')){const dest=[o.lane-1,o.lane+1].find(j=>j>=0&&j<3&&!own[j]);assert.notEqual(dest,undefined);own[dest]=t;own[o.lane]=null;t.ready=true;}
   assert.deepEqual(y.player.lanes.map(l=>normal(l.unit)),own.map(normal),id+' own '+o.name+' '+flags);
   const firstEnemy=x.cpu.lanes.findIndex(l=>l.unit),firstSupport=x.cpu.lanes.findIndex(l=>l.support);
   for(const [j,l] of x.cpu.lanes.entries()){
    if(!l.unit){assert.equal(y.cpu.lanes[j].unit,null);continue;}
    const raw=(j===o.lane&&card.effect==='THORNS'&&hpDamage>0?2:0)+(j===o.lane?engine.getUnitAttack(x.player.lanes[o.lane],o.lane):0)+(has('E')?2:0)+(has('d')&&j===firstEnemy?1:0)+(has('Z')&&j===o.lane?2:0);
    assert.equal(y.cpu.lanes[j].unit.health,l.unit.health-raw,id+' enemy HP '+o.name+' lane '+j);
    assert.equal(y.cpu.lanes[j].unit.stunned,has('S')||l.unit.stunned);
    assert.equal(y.cpu.lanes[j].unit.ready,has('S')||j===o.lane?false:l.unit.ready);
    const hp=l.support?l.support.durability-(has('B')&&j===firstSupport?2:0):0;
    assert.equal(y.cpu.lanes[j].support?.durability??0,Math.max(0,hp),id+' support '+j);
   }
   assert.deepEqual(y.cpu.discard,[...x.cpu.discard,...x.cpu.lanes.flatMap((l,j)=>l.support&&j===firstSupport&&has('B')&&l.support.durability<=2?[support]:[])]);
   assert.equal(y.player.sp,Math.min(8,x.player.sp+(has('p')?1:0)),id+' SP');
   assert.deepEqual([y.player.life,y.cpu.life],[Math.min(20,x.player.life+(has('Z')?2:0)),Math.max(0,x.cpu.life-(has('D')?1:has('L')?2:0))]);
   const n=has('R')?Math.min(2,9-x.player.hand.length):has('r')?Math.min(1,9-x.player.hand.length):0;
   const expectedHand=[...x.player.hand,...x.player.deck.slice(0,n)],expectedDiscard=[...x.player.discard];
   if(has('x')&&expectedHand.length)expectedDiscard.push(expectedHand.pop());
   assert.deepEqual(y.player.hand,expectedHand,id+' hand '+o.name);assert.deepEqual(y.player.deck,x.player.deck.slice(n));assert.deepEqual(y.player.discard,expectedDiscard);
   assert.equal(y.effectMemory[key+':mark']??0,(x.effectMemory[key+':mark']??0)+(has('m')?1:0),id+' mark');
   const logs=z=>z.log.filter(v=>v===card.name+'：固有効果').length;
   assert.equal(logs(y)-logs(x),flags==='-'?0:1,id+' log '+o.name);
   assert.equal(y.effectMemory[key+':turn']??0,every?0:(blocked||flags!=='-'?stamp:0),id+' stamp '+o.name);
   assert.equal(y.effectDepth,0);assert(!Object.keys(y.effectMemory).some(k=>k.endsWith(':resolving')));
   cases.push({name:o.name,flags,own:y.player.lanes.map(l=>normal(l.unit)),cpuHP:y.cpu.lanes[o.lane].unit.health,sp:y.player.sp,hand:y.player.hand,mark:y.effectMemory[key+':mark']??0,stamp:y.effectMemory[key+':turn']??0});
   return y;
  };
  for(const [j,o] of setups.entries())run(mk(o),o,expects[j]);
  const o=setups[0],shieldFlags=expects[0];
  for(const shield of [1,3])run(mk(o,shield),{...o,name:'absorbed damage shield '+shield},shieldFlags);
  const first=run(mk(o),o,expects[0]);
  const repeated=mk(o);repeated.effectMemory={...first.effectMemory};
  run(repeated,{...o,name:'same UID same enemy turn'},every?expects[0]:'-',{blocked:!every});
  const copy=mk(o,0,'copy');copy.effectMemory={...first.effectMemory};run(copy,{...o,name:'other copy same turn'},expects[0]);
  const again=mk(o);again.effectMemory={...first.effectMemory};again.turnNumber=3;run(again,{...o,t:3,name:'next odd enemy turn'},expects[0]);
  // Actual repeated hit; a moved defender must be hit in its new lane.
  if(short!=='ENEMY_035'){
   const x=short==='ENEMY_030'?run(mk(o,1),o,expects[0]):structuredClone(first);x.cpu.lanes[o.lane].unit.ready=true;x.cpu.lanes[o.lane].unit.stunned=false;
   run(x,{...o,name:'consecutive hit on actual battle'},'-',{blocked:true});
  }
  if(short==='ENEMY_003'){const x=mk({...o,sp:2});run(x,{...o,sp:2,name:'gain reaches tie not lead'},'p');const y=mk({...o,sp:3});run(y,{...o,sp:3,name:'gain turns tie into lead'},'pD');}
  if(short==='ENEMY_014'){
   const b=structuredClone(first);b.cpu.hand=[];b.cpu.deck=[];b.cpu.lanes.forEach(l=>{l.unit=null;l.support=null;});
   const next=engine.runCpuTurn(b);assert.deepEqual(next.player.lanes[1].unit.timedAttackBonuses,[{amount:2,expiresAtTurn:o.t+2}]);next.player.hand=[];next.player.deck=[];
   const expired=engine.runCpuTurn(engine.endPlayerTurn(next));assert.deepEqual(expired.player.lanes[1].unit.timedAttackBonuses,[]);
  }
  if(short==='ENEMY_035'){
   const moved=run(mk(setups[2]),{...setups[2],name:'both adjacent free prefers left'},'M');
   assert.equal(moved.player.lanes[0].unit.uid,'target');assert.equal(moved.player.lanes[0].unit.shield,0);
   // Moving away may leave original lane empty, so the following SELF shield doesn't follow.
   assert.equal(first.player.lanes[2].unit.uid,'target');assert.equal(first.player.lanes[2].unit.shield,0);
   assert.equal(first.player.lanes[1].unit,null);
  }
  if(short==='ENEMY_012'){
   const x=mk(o);x.cpu.lanes[1].unit.shield=2;const before=x.player.life;
   const y=engine.attackPlacementLane(x,'cpu',1);assert(y.ok);assert.equal(y.battle.cpu.lanes[1].unit.health,15);assert.equal(y.battle.cpu.lanes[1].unit.shield,0);assert.equal(y.battle.player.life,before);
  }
  if(short==='ENEMY_023'){
   assert(first.cpu.lanes[0].unit.stunned&&!first.cpu.lanes[0].unit.ready);
   const denied=engine.attackPlacementLane(first,'cpu',0);assert(!denied.ok);
   const z=structuredClone(first);z.cpu.hand=[];z.cpu.deck=[];z.player.hand=[];z.player.deck=[];
   // CPU AI skips the stunned units during this turn. Its following turn's
   // preparation consumes the status but also leaves them unable to attack.
   const next=engine.runCpuTurn(z), following=engine.endPlayerTurn(next);
   assert.equal(following.cpu.lanes[0].unit.stunned,false);assert.equal(following.cpu.lanes[0].unit.ready,false);
  }
  if(short==='ENEMY_033'){const x=mk(o);x.player.hand=Array(9).fill(second);run(x,{...o,name:'full hand discards last despite no draw'},'x');}
  // Lethal attack never runs DAMAGED. Thorns is evaluated before defeat.
  const dead=mk(o);dead.player.lanes[o.lane].unit.health=1;const loss=engine.attackPlacementLane(dead,'cpu',o.lane);assert(loss.ok);assert.equal(loss.battle.player.lanes[o.lane].unit,null);assert(loss.battle.player.discard.includes(id));assert(!loss.battle.log.includes(card.name+'：固有効果'));assert.equal(loss.battle.cpu.lanes[o.lane].unit.health,15-(card.effect==='THORNS'?2:0));
  // Non-combat deploy damage at the same lane triggers the unique reaction, but not THORNS.
  const non=mk(o);non.cpu.lanes[o.lane].unit=null;non.cpu.hand=[second];const hit=engine.playPlacementCard(non,'cpu',0,o.lane);assert(hit.ok);assert(hit.battle.log.includes(card.name+'：固有効果'));assert.equal(hit.battle.cpu.lanes[o.lane].unit.health,cards.get(second).health-(['ENEMY_007','ENEMY_012','ENEMY_014'].includes(short)?2:0));
  // Legacy signature independently exercised on a clean board.
  const b=blank(seed);b.turn='PLAYER';b.player.sp=8;b.player.hand=[id];b.player.lanes[0].unit=fillerUnit('ally');b.cpu.lanes[1].unit=fillerUnit('enemy');const deployed=engine.playPlacementCard(b,'player',0,1);assert(deployed.ok);const y=deployed.battle;
  if(card.effect==='DEPLOY_DAMAGE')assert.equal(y.cpu.lanes[1].unit.health,14);
  if(card.effect==='DEPLOY_HEAL')assert.equal(y.player.lanes[0].unit.health,17);
  if(card.effect==='RUSH')assert(y.player.lanes[1].unit.ready);
  if(card.effect==='CENTER_POWER'){assert.equal(engine.getUnitAttack(y.player.lanes[1],1),card.attack+1);assert.equal(engine.getUnitMaxHealth(y.player.lanes[1],1),card.health+1);}
  if(card.effect==='SUPPORT_BOND'){const support=[...cards.values()].find(c=>c.kind==='SUPPORT'&&c.effect!=='ATTACK_AURA');y.player.lanes[1].support={uid:'allyS',cardId:support.id,durability:2};assert.equal(engine.getUnitAttack(y.player.lanes[1],1),card.attack+1);}
  if(card.effect==='PIERCE'){y.cpu.sp=y.player.sp;y.player.lanes[1].unit.ready=true;y.player.lanes[1].unit.attackBonus=4;y.cpu.lanes[1].unit.health=1;y.cpu.lanes[1].unit.attackBonus=-cards.get(filler).attack;const pierce=engine.attackPlacementLane(y,'player',1);assert(pierce.ok);assert.equal(pierce.battle.cpu.life,18);}
  if(card.effect==='REGEN'){y.player.lanes[1].unit.health=2;assert.equal(engine.endPlayerTurn(y).player.lanes[1].unit.health,3);}
  if(card.effect==='DIRECT_HEAL'){y.player.lanes[1].unit.ready=true;y.player.life=10;y.cpu.lanes[1].unit=null;const direct=engine.attackPlacementLane(y,'player',1);assert(direct.ok);assert.equal(direct.battle.player.life,11);assert.equal(direct.battle.cpu.life,20-card.attack);}
  if(card.effect==='KILL_DRAW'){
   y.player.lanes[1].unit.ready=true;y.player.lanes[1].unit.attackBonus=4;y.cpu.lanes[1].unit.health=1;y.cpu.lanes[1].unit.attackBonus=-cards.get(filler).attack;y.player.deck=[second,filler];y.player.hand=[];
   const killed=engine.attackPlacementLane(y,'player',1);assert(killed.ok);assert.equal(killed.battle.player.hand.length,1);assert.equal(killed.battle.cpu.lanes[1].unit,null);
   // Defender's counterdamage is resolved even when defeated; this unit may move.
   const j=killed.battle.player.lanes.findIndex(l=>l.unit?.cardId===id);assert(j>=0);
   killed.battle.player.lanes[j].unit.ready=true;killed.battle.cpu.lanes[j].unit=fillerUnit('weak2',-cards.get(filler).attack);killed.battle.cpu.lanes[j].unit.health=1;
   const twice=engine.attackPlacementLane(killed.battle,'player',j);assert(twice.ok);assert.equal(twice.battle.player.hand.length,1);
  }
  result.set(testId,id);observations.push({cardId:id,seed,testId,cases});
 }
 return {result,observations};
}
