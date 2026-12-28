import assert from 'node:assert/strict';
// Each literal row specifies expected reactive outcomes after an actual CPU attack.
// m mark, H/J all allies +1/+2 Health for 2 own turns, A all allies +2 Attack for 2,
// a self +1 Attack for one, h all ally heal1, q self shield1, k leftmost shield1,
// e all enemies -1, f all supports -1, p/P SP +1/+2, S all stun, t leftmost stun.
const cardsToCheck={
 HERO_HIYORI_AFTER:['mH','mH','mH','mH','mH'],
 HERO_MIRAI_AFTER:['mq','-','-','mq','mq'],
 HERO_RIKU_AFTER:['mS','-','mS','-','mS'],
 ENEMY_010:['P','-','p','p','P'],
 ENEMY_020:['mf','mf','mf','mf','mf'],
 ENEMY_030:['ma','-','-','ma','ma'],
 ENEMY_040:['mh','-','mh','-','mh'],
 ENEMY_050:['ep','e','ep','e','ep'],
 ENEMY_060:['mk','-','-','mk','mk'],
 HERO_REI_VACATION:['mf','-','mf','-','mf'],
 HERO_SAKUYA_VACATION:['mt','-','-','mt','mt'],
 HERO_HIYORI_VACATION_AFTER:['mJ','-','mJ','-','mJ'],
 HERO_MIRAI_VACATION_AFTER:['mA','-','-','mA','mA'],
 HERO_RIKU_VACATION_AFTER:['mS','-','-','mS','mS'],
};
const setups=[
 {name:'center lead low left blocked',lane:1,t:1,life:9,sp:4,foeSp:3,allies:[0]},
 {name:'right tie healthy remote empty',lane:2,t:2,life:11,sp:3,foeSp:3,allies:[1]},
 {name:'center tie low two adjacent free',lane:1,t:2,life:10,sp:3,foeSp:3,allies:[]},
 {name:'left lead healthy full board',lane:0,t:1,life:11,sp:4,foeSp:3,allies:[1,2]},
 {name:'center lead low full board',lane:1,t:1,life:9,sp:4,foeSp:3,allies:[0,2]},
];
const legacy=[...Array(9).fill('THORNS'),'CENTER_POWER','SUPPORT_BOND','DEPLOY_HEAL','CENTER_POWER','DEPLOY_HEAL'];
const filler='MTCG_ELEMENTARY_ENEMY_010',second='MTCG_ELEMENTARY_HERO_WARRIOR';
const normal=u=>u&&({uid:u.uid,cardId:u.cardId,health:u.health,shield:u.shield,ready:u.ready,stunned:u.stunned,attack:u.timedAttackBonuses??[],hp:u.timedHealthBonuses??[]});
export function verifyReviewWave40(engine,cards,starters,rules){
 const result=new Map(),observations=[];const support=[...cards.values()].find(c=>c.kind==='SUPPORT'&&c.effect==='HEALTH_AURA').id;
 const blank=(seed)=>{const x=engine.createPlacementBattle(starters.MAGIC,0,seed);for(const side of [x.player,x.cpu])Object.assign(side,{lanes:Array.from({length:3},()=>({unit:null,support:null})),hand:[],deck:[],discard:[],sp:0,maxSp:8,life:20});return x;};
 const fillerUnit=(uid,atk=0)=>({uid,cardId:filler,health:15,healthBonus:20,attackBonus:atk,shield:0,ready:true,stunned:false});
 for(const [index,[short,expects]] of Object.entries(cardsToCheck).entries()){
  const id='MTCG_MAGIC_'+short,card=cards.get(id),testId='WAVE40_MAGIC_DAMAGED_'+short,seed=72001+index;
  const every=!['ENEMY_010','ENEMY_050','HERO_REI_VACATION'].includes(short);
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
   if(has('q'))t.shield++;if(has('k'))own[first].shield++;
   if(has('H')||has('J'))for(const u of own)if(u){const amount=has('H')?1:2;u.health+=amount;(u.timedHealthBonuses??=[]).push({amount,expiresAtTurn:o.t+3});}
   if(has('A'))for(const u of own)if(u)(u.timedAttackBonuses??=[]).push({amount:2,expiresAtTurn:o.t+3});
   if(has('a'))(t.timedAttackBonuses??=[]).push({amount:1,expiresAtTurn:o.t+2});
   if(has('h'))for(const [j,u] of own.entries())if(u)u.health=Math.min(engine.getUnitMaxHealth(x.player.lanes[j],j),u.health+1);
   assert.deepEqual(y.player.lanes.map(l=>normal(l.unit)),own.map(normal),id+' own '+o.name+' '+flags);
   const firstEnemy=x.cpu.lanes.findIndex(l=>l.unit),firstSupport=x.cpu.lanes.findIndex(l=>l.support);
   for(const [j,l] of x.cpu.lanes.entries()){
    if(!l.unit){assert.equal(y.cpu.lanes[j].unit,null);const hp=l.support?l.support.durability-(has('f')||has('b')&&j===firstSupport?1:0):0;assert.equal(y.cpu.lanes[j].support?.durability??0,Math.max(0,hp));continue;}
    const raw=(j===o.lane&&card.effect==='THORNS'&&hpDamage>0?2:0)+(j===o.lane?engine.getUnitAttack(x.player.lanes[o.lane],o.lane):0)+(has('e')?1:0)+(has('d')&&j===firstEnemy?1:0)+(has('z')&&j===o.lane?1:0);
    assert.equal(y.cpu.lanes[j].unit.health,l.unit.health-raw,id+' enemy HP '+o.name+' lane '+j);
    assert.equal(y.cpu.lanes[j].unit.stunned,has('S')||has('t')&&j===firstEnemy||l.unit.stunned);
    assert.equal(y.cpu.lanes[j].unit.ready,has('S')||has('t')&&j===firstEnemy||j===o.lane?false:l.unit.ready);
    const hp=l.support?l.support.durability-(has('f')||has('b')&&j===firstSupport?1:0):0;
    assert.equal(y.cpu.lanes[j].support?.durability??0,Math.max(0,hp),id+' support '+j);
   }
   assert.deepEqual(y.cpu.discard,[...x.cpu.discard,...x.cpu.lanes.flatMap((l,j)=>l.support&&(has('f')||has('b')&&j===firstSupport)&&l.support.durability<=1?[support]:[])]);
   assert.equal(y.player.sp,Math.min(8,x.player.sp+(has('P')?2:has('p')?1:0)),id+' SP');
   assert.deepEqual([y.player.life,y.cpu.life],[Math.min(20,x.player.life+(has('z')||has('i')?1:0)),Math.max(0,x.cpu.life-(has('i')?1:0))]);
   const n=0;
   const expectedHand=[...x.player.hand,...x.player.deck.slice(0,n)],expectedDiscard=[...x.player.discard];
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
  // Actual consecutive hits against the same surviving unit, not a reset fixture.
  const repeat=structuredClone(first);repeat.cpu.lanes[o.lane].unit.ready=true;repeat.cpu.lanes[o.lane].unit.stunned=false;
  run(repeat,{...o,name:'consecutive hit on actual battle'},every?expects[0]:'-',{blocked:!every});
  const suffix=expects[0].replace('m','');
  if(expects[0].includes('m')){
   // The condition can disappear, but a mark belongs to the same UID across turns.
   const neutral={...setups[1],name:'marked even healthy off-center at SP tie'},z=mk(neutral);z.effectMemory={...first.effectMemory};
   const retained=['HERO_HIYORI_AFTER','ENEMY_020'].includes(short)?expects[0]:suffix;
   run(z,neutral,retained);
   const other=mk(neutral,0,'unmarked-copy');other.effectMemory={...first.effectMemory};
   run(other,{...neutral,name:'new copy cannot inherit another mark'},expects[1]);
  }
  if(['HERO_HIYORI_AFTER','HERO_HIYORI_VACATION_AFTER','HERO_MIRAI_VACATION_AFTER','ENEMY_030'].includes(short)){
   const hp=short.includes('HIYORI'),duration=short==='ENEMY_030'?1:2,amount=['HERO_HIYORI_AFTER','ENEMY_030'].includes(short)?1:2;
   const field=hp?'timedHealthBonuses':'timedAttackBonuses', b=structuredClone(first);
   b.cpu.hand=[];b.cpu.deck=[];b.cpu.lanes.forEach(l=>{l.unit=null;l.support=null;});b.player.hand=[];b.player.deck=[];
   let next=engine.runCpuTurn(b);assert.deepEqual(next.player.lanes[1].unit[field],[{amount,expiresAtTurn:o.t+duration+1}]);
   for(let i=1;i<=duration;i++){next=engine.runCpuTurn(engine.endPlayerTurn(next));assert.deepEqual(next.player.lanes[1].unit[field],i<duration?[{amount,expiresAtTurn:o.t+duration+1}]:[]);}
  }
  if(['HERO_RIKU_AFTER','HERO_SAKUYA_VACATION','HERO_RIKU_VACATION_AFTER'].includes(short)){
   assert(first.cpu.lanes[0].unit.stunned&&!first.cpu.lanes[0].unit.ready);
   assert(!engine.attackPlacementLane(first,'cpu',0).ok);
   const z=structuredClone(first);z.cpu.hand=[];z.cpu.deck=[];z.player.hand=[];z.player.deck=[];
   const next=engine.runCpuTurn(z),following=engine.endPlayerTurn(next);
   assert.equal(following.cpu.lanes[0].unit.stunned,false);assert.equal(following.cpu.lanes[0].unit.ready,false);
  }
  if(short==='ENEMY_010'){
   const x=mk({...o,sp:7});run(x,{...o,name:'two independent gains cap at 8'},'p');
   const y=mk({...o,sp:8});run(y,{...o,name:'already at SP cap'},'-');
  }
  if(short==='ENEMY_020'||short==='HERO_HIYORI_AFTER'){
   const x=mk(o);x.cpu.lanes[0].unit=null;x.cpu.lanes[1].unit.health=2;
   const key=card.effectProgram.memoryKey+':player:target:mark';
   const a=engine.attackPlacementLane(x,'cpu',1);assert(a.ok);assert.equal(a.battle.cpu.lanes[1].unit,null);
   assert.equal(a.battle.effectMemory[key]??0,0);assert(!a.battle.log.includes(card.name+'：固有効果'));
   x.effectMemory={...first.effectMemory};x.turnNumber=3;const b=engine.attackPlacementLane(x,'cpu',1);assert(b.ok);
   assert.equal(b.battle.effectMemory[key],1);assert(b.battle.log.includes(card.name+'：固有効果'));
   if(short==='ENEMY_020')assert.equal(b.battle.cpu.lanes[0].support,null);
   else assert.equal(b.battle.player.lanes[1].unit.health,card.health-1);
  }
  // Lethal attack never runs DAMAGED. Thorns is evaluated before defeat.
  const dead=mk(o);dead.player.lanes[o.lane].unit.health=1;const loss=engine.attackPlacementLane(dead,'cpu',o.lane);assert(loss.ok);assert.equal(loss.battle.player.lanes[o.lane].unit,null);assert(loss.battle.player.discard.includes(id));assert(!loss.battle.log.includes(card.name+'：固有効果'));assert.equal(loss.battle.cpu.lanes[o.lane].unit.health,15-(card.effect==='THORNS'?2:0));
  // Non-combat deploy damage at the same lane triggers the unique reaction, but not THORNS.
  const non=mk(o);non.cpu.lanes[o.lane].unit=null;non.cpu.hand=[second];const hit=engine.playPlacementCard(non,'cpu',0,o.lane);assert(hit.ok);assert(hit.battle.log.includes(card.name+'：固有効果'));assert.equal(hit.battle.cpu.lanes[o.lane].unit.health,cards.get(second).health-(short==='ENEMY_050'?1:0));
  // Legacy signature independently exercised on a clean board.
  const b=blank(seed);b.turn='PLAYER';b.player.sp=8;b.player.hand=[id];b.player.lanes[0].unit=fillerUnit('ally');b.cpu.lanes[1].unit=fillerUnit('enemy');const deployed=engine.playPlacementCard(b,'player',0,1);assert(deployed.ok);const y=deployed.battle;
  if(card.effect==='DEPLOY_HEAL')assert.equal(y.player.lanes[0].unit.health,17);
  if(card.effect==='CENTER_POWER'){assert.equal(engine.getUnitAttack(y.player.lanes[1],1),card.attack+1);assert.equal(engine.getUnitMaxHealth(y.player.lanes[1],1),card.health+1);}
  if(card.effect==='SUPPORT_BOND'){const support=[...cards.values()].find(c=>c.kind==='SUPPORT'&&c.effect!=='ATTACK_AURA');y.player.lanes[1].support={uid:'allyS',cardId:support.id,durability:2};assert.equal(engine.getUnitAttack(y.player.lanes[1],1),card.attack+1);}
  if(card.effect==='PIERCE'){y.cpu.sp=y.player.sp;y.player.lanes[1].unit.ready=true;y.player.lanes[1].unit.attackBonus=4;y.cpu.lanes[1].unit.health=1;y.cpu.lanes[1].unit.attackBonus=-cards.get(filler).attack;const pierce=engine.attackPlacementLane(y,'player',1);assert(pierce.ok);assert.equal(pierce.battle.cpu.life,18);}
  if(card.effect==='REGEN'){y.player.lanes[1].unit.health=2;assert.equal(engine.endPlayerTurn(y).player.lanes[1].unit.health,3);}
  if(card.effect==='DIRECT_HEAL'){y.player.lanes[1].unit.ready=true;y.player.life=10;y.cpu.lanes[1].unit=null;const direct=engine.attackPlacementLane(y,'player',1);assert(direct.ok);assert.equal(direct.battle.player.life,11);assert.equal(direct.battle.cpu.life,20-card.attack);}
  result.set(testId,id);observations.push({cardId:id,seed,testId,cases});
 }
 return {result,observations};
}
