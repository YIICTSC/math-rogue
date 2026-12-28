import assert from 'node:assert/strict';
// Each literal row specifies expected reactive outcomes after an actual CPU attack.
// d enemy leftmost -1, e all enemies -1, q/Q shield +1/+2, A team shield1,
// r draw, h leftmost ally heal1, J health+2, m mark, b break support1, s own heal, p SP+1, z life drain1, D life damage1.
const cardsToCheck={
 ENEMY_050:['mb','-','-','mb','mb'],
 ENEMY_052:['Qd','-','Q','d','Qd'],
 ENEMY_063:['mz','-','mz','-','mz'],
 ENEMY_071:['zJ','-','z','-','zJ'],
 ENEMY_076:['Dr','-','r','D','Dr'],
 ENEMY_092:['qr','-','q','r','qr'],
 ENEMY_097:['eQ','e','eQ','e','eQ'],
 ENEMY_102:['hD','h','h','hD','hD'],
 ENEMY_107:['As','A','As','A','As'],
 ENEMY_116:['ep','-','p','e','ep'],
};
const setups=[
 {name:'center lead low left blocked',lane:1,t:1,life:9,sp:4,foeSp:3,allies:[0]},
 {name:'right tie healthy remote empty',lane:2,t:2,life:11,sp:3,foeSp:3,allies:[1]},
 {name:'center tie low two adjacent free',lane:1,t:2,life:10,sp:3,foeSp:3,allies:[]},
 {name:'left lead healthy full board',lane:0,t:1,life:11,sp:4,foeSp:3,allies:[1,2]},
 {name:'center lead low full board',lane:1,t:1,life:9,sp:4,foeSp:3,allies:[0,2]},
];
const legacy=['RUSH','THORNS','CENTER_POWER','REGEN','PIERCE','THORNS','DIRECT_HEAL','THORNS','DIRECT_HEAL','PIERCE'];
const filler='MTCG_ELEMENTARY_ENEMY_010',second='MTCG_ELEMENTARY_HERO_WARRIOR';
const normal=u=>u&&({uid:u.uid,cardId:u.cardId,health:u.health,shield:u.shield,ready:u.ready,attack:u.timedAttackBonuses??[],hp:u.timedHealthBonuses??[]});
export function verifyReviewWave37(engine,cards,starters,rules){
 const result=new Map(),observations=[];const support=[...cards.values()].find(c=>c.kind==='SUPPORT'&&c.effect==='HEALTH_AURA').id;
 const blank=(seed)=>{const x=engine.createPlacementBattle(starters.ELEMENTARY,0,seed);for(const side of [x.player,x.cpu])Object.assign(side,{lanes:Array.from({length:3},()=>({unit:null,support:null})),hand:[],deck:[],discard:[],sp:0,maxSp:8,life:20});return x;};
 const fillerUnit=(uid,atk=0)=>({uid,cardId:filler,health:15,healthBonus:20,attackBonus:atk,shield:0,ready:true,stunned:false});
 for(const [index,[short,expects]] of Object.entries(cardsToCheck).entries()){
  const id='MTCG_ELEMENTARY_'+short,card=cards.get(id),testId='WAVE37_ELEMENTARY_DAMAGED_'+short,seed=69001+index;
  const every=['ENEMY_050','ENEMY_063'].includes(short);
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
   if(has('a'))(t.timedAttackBonuses??=[]).push({amount:1,expiresAtTurn:o.t+2});
   if(has('J')){t.health+=2;(t.timedHealthBonuses??=[]).push({amount:2,expiresAtTurn:o.t+2});}
   if(has('A'))for(const u of own)if(u)u.shield++;
   if(has('s'))t.health++;
   if(has('h'))own[first].health++;
   if(has('M')){const dest=[o.lane-1,o.lane+1].find(j=>j>=0&&j<3&&!own[j]);assert.notEqual(dest,undefined);own[dest]=t;own[o.lane]=null;t.ready=true;}
   assert.deepEqual(y.player.lanes.map(l=>normal(l.unit)),own.map(normal),id+' own '+o.name+' '+flags);
   const firstEnemy=x.cpu.lanes.findIndex(l=>l.unit),firstSupport=x.cpu.lanes.findIndex(l=>l.support);
   for(const [j,l] of x.cpu.lanes.entries()){
    if(!l.unit){assert.equal(y.cpu.lanes[j].unit,null);continue;}
    const raw=(j===o.lane&&card.effect==='THORNS'&&hpDamage>0?2:0)+(j===o.lane?engine.getUnitAttack(x.player.lanes[o.lane],o.lane):0)+(has('e')||has('d')&&j===firstEnemy?1:0);
    assert.equal(y.cpu.lanes[j].unit.health,l.unit.health-raw,id+' enemy HP '+o.name+' lane '+j);
    const hp=l.support?l.support.durability-(has('b')&&j===firstSupport?1:0):0;
    assert.equal(y.cpu.lanes[j].support?.durability??0,Math.max(0,hp),id+' support '+j);
   }
   assert.deepEqual(y.cpu.discard,[...x.cpu.discard,...x.cpu.lanes.flatMap((l,j)=>l.support&&j===firstSupport&&has('b')&&l.support.durability===1?[support]:[])]);
   assert.equal(y.player.sp,Math.min(8,x.player.sp+(has('p')?1:0)),id+' SP');
   assert.deepEqual([y.player.life,y.cpu.life],[Math.min(20,x.player.life+(has('z')?1:0)),Math.max(0,x.cpu.life-(has('z')||has('D')?1:0))]);
   if(has('R')){assert.equal(y.player.hand.length,x.player.hand.length+(has('r')?1:0));assert.deepEqual([...y.player.hand,...y.player.deck].sort(),[...x.player.hand,...x.player.deck].sort());}
   else assert.deepEqual(y.player.hand,has('r')?[...x.player.hand,x.player.deck[0]]:x.player.hand);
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
  if(every){
   const higher={...o,life:11,t:2,name:'marked then life recovers or even turn'};const x=mk(higher);x.effectMemory={...first.effectMemory};run(x,higher,short==='ENEMY_050'?'b':'z');
  }
  // Repeat on actual resulting battle: mark can repeatedly destroy supports/drain Life;
  // once-per-turn effects remain blocked even for a new attack.
  const x=structuredClone(first);x.cpu.lanes[o.lane].unit.ready=true;
  run(x,{...o,name:'consecutive hit on actual battle'},every?expects[0]:'-',{blocked:!every});
  if(short==='ENEMY_071'){
   const x=mk(o);x.turn='PLAYER';x.player.lanes[1].unit.ready=true;x.player.lanes[1].unit.attackBonus=0;
   const hit=engine.attackPlacementLane(x,'player',1);assert(hit.ok);
   assert.deepEqual(hit.battle.player.lanes[1].unit.timedHealthBonuses,[{amount:2,expiresAtTurn:o.t+1}]);
   const b=structuredClone(first);b.cpu.hand=[];b.cpu.deck=[];b.cpu.lanes.forEach(l=>{l.unit=null;l.support=null;});
   const next=engine.runCpuTurn(b);assert.deepEqual(next.player.lanes[1].unit.timedHealthBonuses,[{amount:2,expiresAtTurn:o.t+2}]);
   next.player.hand=[];next.player.deck=[];const expired=engine.runCpuTurn(engine.endPlayerTurn(next));assert.deepEqual(expired.player.lanes[1].unit.timedHealthBonuses,[]);
  }
  if(short==='ENEMY_050'){const x=mk(o);x.cpu.lanes.forEach(l=>l.support=null);run(x,{...o,name:'no support still marks'},'m');}
  if(short==='ENEMY_063'){const x=mk(o);x.player.life=20;x.cpu.life=1;x.effectMemory={...first.effectMemory};const y=run(x,{...o,name:'marked lethal life drain at full own life'},'z');assert.equal(y.winner,'player');}
  if(short==='ENEMY_076'){const x=mk(o);x.player.hand=Array(9).fill(second);run(x,{...o,name:'full hand still life damage'},'D');}
  if(short==='ENEMY_116'){const x=mk({...o,sp:8});run(x,{...o,sp:8,name:'SP cap still all damage'},'e');}
  // Lethal attack never runs DAMAGED. Thorns is evaluated before defeat.
  const dead=mk(o);dead.player.lanes[o.lane].unit.health=1;const loss=engine.attackPlacementLane(dead,'cpu',o.lane);assert(loss.ok);assert.equal(loss.battle.player.lanes[o.lane].unit,null);assert(loss.battle.player.discard.includes(id));assert(!loss.battle.log.includes(card.name+'：固有効果'));assert.equal(loss.battle.cpu.lanes[o.lane].unit.health,15-(card.effect==='THORNS'?2:0));
  // Non-combat deploy damage at the same lane triggers the unique reaction, but not THORNS.
  const non=mk(o);non.cpu.lanes[o.lane].unit=null;non.cpu.hand=[second];const hit=engine.playPlacementCard(non,'cpu',0,o.lane);assert(hit.ok);assert(hit.battle.log.includes(card.name+'：固有効果'));assert.equal(hit.battle.cpu.lanes[o.lane].unit.health,cards.get(second).health-(['ENEMY_097','ENEMY_116'].includes(short)?1:0));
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
  result.set(testId,id);observations.push({cardId:id,seed,testId,cases});
 }
 return {result,observations};
}
