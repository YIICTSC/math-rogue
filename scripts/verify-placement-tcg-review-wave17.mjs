import assert from 'node:assert/strict';
export const wave17=[
 [
  "FORBIDDEN_APPLE",
  "HEALTH_AURA",
  1
 ],
 [
  "SOLAR_ORANGE",
  "TURN_HEAL",
  2
 ],
 [
  "RICH_GRAPE",
  "DAMAGE_WARD",
  1
 ],
 [
  "LAYERED_CABBAGE",
  "DRAW_ON_DEFEAT",
  2
 ],
 [
  "SWORD_DAIKON",
  "ATTACK_AURA",
  1
 ],
 [
  "MYSTIC_MUSHROOM",
  "HEALTH_AURA",
  2
 ],
 [
  "SACRED_LILY",
  "TURN_HEAL",
  1
 ],
 [
  "WINTER_CAMELLIA",
  "DAMAGE_WARD",
  2
 ],
 [
  "AUTUMN_COSMOS",
  "DRAW_ON_DEFEAT",
  1
 ],
 [
  "FLUFFY_DANDELION",
  "ATTACK_AURA",
  2
 ],
 [
  "WISDOM_GINKGO",
  "HEALTH_AURA",
  1
 ],
 [
  "CAUSTIC_WASABI",
  "TURN_HEAL",
  2
 ],
 [
  "POWER_SHIITAKE",
  "DAMAGE_WARD",
  1
 ],
 [
  "BOUNTY_PERSIMMON",
  "DRAW_ON_DEFEAT",
  2
 ],
 [
  "EARLY_PLUM",
  "ATTACK_AURA",
  1
 ]
];
export function verifyReviewWave17(engine,catalog,starters,rules){
 const outcome=new Map(),observations=[];
 const uid='MTCG_ELEMENTARY_ENEMY_010', rival='MTCG_SUPPORT_MELOS_TRUST';
 const pile=[uid,rival,'MTCG_ELEMENTARY_HERO_WARRIOR'], handId='MTCG_ELEMENTARY_HERO_CARETAKER';
 const unit=(id,health=4)=>({uid:id,cardId:uid,health,healthBonus:20,attackBonus:0,shield:0,ready:false,stunned:false});
 const hp=s=>s.lanes.map(l=>l.unit?.health??null);
 const ds=s=>s.lanes.map(l=>l.support?.durability??null);
 const sh=s=>s.lanes.map(l=>l.unit?.shield??null);
 const timed=(x,key)=>x.player.lanes.map(l=>l.unit?l.unit[key]?.reduce((n,r)=>n+r.amount,0)??0:null);
 const th=x=>timed(x,'timedHealthBonuses'),ta=x=>timed(x,'timedAttackBonuses');
 const draws=(x,expected)=>assert.deepEqual(x.player.hand,expected);
 for(const [name,legacy,amount] of wave17){
  const id='MTCG_SUPPORT_'+name, d=catalog.get(id),seed=48701+outcome.size;
  assert.equal(d.effect,legacy);assert.equal(d.amount,amount);
  assert.equal(d.effectProgram.trigger,'TURN_END');assert.equal(d.effectProgram.resetRule,'EVERY_TRIGGER');
  assert.deepEqual(d.rulesText,rules[id]);
  const mk=(o={})=>{
   const x=engine.createPlacementBattle(starters[d.edition],0,seed);
   for(const s of [x.player,x.cpu])Object.assign(s,{lanes:Array.from({length:3},()=>({unit:null,support:null})),hand:[],deck:[],discard:[],sp:4,maxSp:5,life:20});
   x.turn='PLAYER';x.player.life=o.life??10;x.turnNumber=o.turn??1;x.player.sp=o.sp??6;x.cpu.sp=o.enemySP??4;
   x.player.hand=[...(o.hand??[])];x.player.deck=[...(o.deck??pile)];
   for(const i of o.own??[0,1])x.player.lanes[i].unit=unit('own-'+i,o.ownHP?.[i]);
   for(const i of o.enemies??[0,2])x.cpu.lanes[i].unit=unit('rival-'+i,15);
   for(const [i,h] of (o.rivals??[3,0,3]).entries())if(h)x.cpu.lanes[i].support={uid:'enemy-support-'+i,cardId:rival,durability:h};
   if(!o.absent)x.player.lanes[o.lane??1].support={uid:'reviewed-'+id,cardId:id,durability:o.dur??d.durability};
   for(const i of o.full??[])x.player.lanes[i].unit.health=engine.getUnitMaxHealth(x.player.lanes[i],i);
   return x;
  };
  const fires=x=>x.log.filter(v=>v===d.name+'：固有効果').length;
  const used=x=>fires(x)>0;
  const memory=x=>Object.fromEntries(Object.entries(x.effectMemory).filter(([k])=>k.startsWith(d.effectProgram.memoryKey+':')));
  const marks=x=>Object.entries(memory(x)).filter(([k])=>k.endsWith(':mark')).map(([,v])=>v);
  const audit={};
  const snap=x=>({turn:x.turn,turnNo:x.turnNumber,allyHP:hp(x.player),rivalHP:hp(x.cpu),shield:sh(x.player),healthBonus:th(x),attackBonus:ta(x),sp:[x.player.sp,x.cpu.sp],rivalSupport:ds(x.cpu),support:ds(x.player),hand:x.player.hand,discard:x.player.discard,memory:memory(x),log:x.log.slice(0,6)});
  const test=(k,o={})=>{
   const x=mk(o),copy=structuredClone(x),after=engine.endPlayerTurn(x);
   assert.deepEqual(x,copy);
   assert.equal(after.turn,'CPU');audit[k]=snap(after);return after;
  };
  const stalled=test('noSupport',{absent:true});assert(!used(stalled));
  const base=test('positive');assert.equal(fires(base),1,name);
  assert(!Object.keys(memory(base)).some(k=>k.endsWith(':turn')),'no once-per-turn stamp on EVERY_TRIGGER');
  assert.equal(base.player.lanes[1].support.durability,d.durability);
  assert.equal(engine.endPlayerTurn(base),base,'the same boundary cannot be re-entered on the opposing half turn');
  const pending=mk({absent:true,hand:[id]});const play=engine.playPlacementCard(pending,'player',0,1);
  assert(play.ok,play.message);assert(!used(play.battle));assert.deepEqual(memory(play.battle),{});audit.normalPlacement=snap(play.battle);
  const nextStart=x=>{
   const frozen=structuredClone(x);frozen.cpu.hand=[];frozen.cpu.deck=[];
   for(const {unit} of frozen.cpu.lanes)if(unit)unit.ready=false;
   const restored=engine.runCpuTurn(frozen);
   assert.equal(restored.turn,'PLAYER');assert.equal(fires(restored),fires(x));
   return restored;
  };
  const turn2=nextStart(base);
  assert.equal(turn2.turnNumber,2);audit.nextOwnerStart=snap(turn2);
  if([...(th(base)),...(ta(base))].some(v=>v>0)){
   assert.deepEqual(th(turn2),th(base));assert.deepEqual(ta(turn2),ta(base));
   const beforeExpire=structuredClone(turn2);beforeExpire.player.lanes[1].support=null;
   const expired=nextStart(engine.endPlayerTurn(beforeExpire));
   assert.equal(expired.turnNumber,3);assert.deepEqual(th(expired),[0,0,null]);assert.deepEqual(ta(expired),[0,0,null]);
   audit.secondOwnerStartExpired=snap(expired);
  }
  const marked=['FORBIDDEN_APPLE','LAYERED_CABBAGE','SACRED_LILY','FLUFFY_DANDELION','POWER_SHIITAKE'].includes(name);
  if(marked){
   assert.deepEqual(marks(base),[1]);
   const fresh=test('freshNoAllies',{own:[]});assert(!used(fresh));assert.deepEqual(marks(fresh),[]);
   const temporarilyEmpty=structuredClone(turn2);temporarilyEmpty.player.lanes.forEach(l=>{l.unit=null;});
   temporarilyEmpty.player.hand=[];temporarilyEmpty.player.deck=[...pile];
   const prior=engine.endPlayerTurn(temporarilyEmpty);assert.deepEqual(marks(prior),[1]);
   const repl=structuredClone(temporarilyEmpty);repl.player.lanes[1].support=null;repl.player.hand=[id];repl.player.sp=8;
   const replacement=engine.playPlacementCard(repl,'player',0,1);assert(replacement.ok,replacement.message);
   const neither=engine.endPlayerTurn(replacement.battle);
   assert.notEqual(neither.player.lanes[1].support.uid,base.player.lanes[1].support.uid);
   assert.deepEqual(marks(neither),[1],'only the departed copy retains a memory entry');
   assert.equal(fires(neither),1);
   if(name==='LAYERED_CABBAGE'){draws(prior,pile.slice(0,2));draws(neither,[]);assert.equal(fires(prior),2);}
   else assert.equal(fires(prior),1,'persisting record needs an applicable target');
   const returns=nextStart(prior);returns.player.lanes[2].unit=unit('repopulated');
   returns.player.hand=[];returns.player.deck=[...pile];
   const rearmed=engine.endPlayerTurn(returns);
   assert.equal(fires(rearmed),fires(prior)+1);assert.deepEqual(marks(rearmed),[2]);
   audit.recordOnEmptyBoard=snap(prior);audit.freshSameNameWithoutRecord=snap(neither);audit.repopulate=snap(rearmed);
  }
  switch(name){
   case 'FORBIDDEN_APPLE':
    assert.deepEqual(th(base),[1,1,null]);assert.deepEqual(hp(base.player),[5,5,null]);
    assert.deepEqual(th(test('allyInOtherLane',{own:[2]})),[null,null,1]);break;
   case 'SOLAR_ORANGE':
    assert.deepEqual(hp(base.player),[4,6,null]);assert.deepEqual(sh(base.player),[1,0,null]);
    {const x=test('lifeAboveHalf',{life:11});assert.deepEqual(hp(x.player),[4,4,null]);assert.deepEqual(sh(x.player),[1,0,null]);}
    {const x=test('evenOnlyHeal',{turn:2});assert.deepEqual(hp(x.player),[4,6,null]);assert.deepEqual(sh(x.player),[0,0,null]);}
    assert(!used(test('evenAndAboveHalf',{turn:2,life:11})));break;
   case 'RICH_GRAPE':
    assert.deepEqual(ds(base.cpu),[2,null,3]);assert.deepEqual(sh(base.player),[1,0,null]);
    {const x=test('leftAbsentSpTie',{enemySP:6,rivals:[0,0,1]});assert.deepEqual(ds(x.cpu),[null,null,null]);assert.deepEqual(x.cpu.hand,[rival]);assert.deepEqual(sh(x.player),[0,0,null]);}
    {const x=test('aboveOnlyShield',{life:11});assert.deepEqual(ds(x.cpu),[3,null,3]);assert.deepEqual(sh(x.player),[1,0,null]);}
    assert(!used(test('noTarget',{own:[],rivals:[0,0,0]})));break;
   case 'LAYERED_CABBAGE':
    draws(base,pile.slice(0,2));{const x=test('fullHandStillMarks',{hand:Array(9).fill(handId)});draws(x,Array(9).fill(handId));assert.deepEqual(marks(x),[1]);}break;
   case 'SWORD_DAIKON':
    assert.deepEqual(ta(base),[0,1,null]);assert.deepEqual(sh(base.player),[1,0,null]);
    {const x=test('evenOnlyAttack',{turn:2});assert.deepEqual(ta(x),[0,1,null]);assert.deepEqual(sh(x.player),[0,0,null]);}
    {const x=test('aboveOnlyShieldRight',{life:11,own:[2]});assert.deepEqual(ta(x),[null,null,0]);assert.deepEqual(sh(x.player),[null,null,1]);}
    assert(!used(test('noAlly',{own:[]})));break;
   case 'MYSTIC_MUSHROOM':
    assert.deepEqual(th(base),[2,0,null]);draws(base,[uid]);
    {const x=test('tieOnlyHealth',{enemySP:6});assert.deepEqual(th(x),[2,0,null]);draws(x,[]);}
    {const x=test('aboveOnlyDraw',{life:11,own:[]});assert.deepEqual(th(x),[null,null,null]);draws(x,[uid]);}
    assert(!used(test('aboveTieNeither',{life:11,enemySP:6})));break;
   case 'SACRED_LILY':
    assert.deepEqual(hp(base.player),[5,5,null]);assert.deepEqual(hp(test('oneFullOtherHeals',{full:[0]}).player).slice(1),[5,null]);break;
   case 'WINTER_CAMELLIA':
    assert.deepEqual(sh(base.player),[0,2,null]);assert.deepEqual(hp(base.cpu),[14,null,15]);
    {const x=test('aboveOnlyEnemyWithoutAllies',{life:11,own:[],enemies:[2]});assert.deepEqual(hp(x.cpu),[null,null,14]);}
    {const x=test('evenOnlyShield',{turn:2});assert.deepEqual(sh(x.player),[0,2,null]);assert.deepEqual(hp(x.cpu),[15,null,15]);}
    assert(!used(test('neither',{own:[],enemies:[]})));break;
   case 'AUTUMN_COSMOS':
    draws(base,[]);assert.deepEqual(base.player.discard,[uid]);
    {const x=test('tieOnlyDraw',{enemySP:6});draws(x,[uid]);assert.deepEqual(x.player.discard,[]);}
    {const x=test('aboveOnlyDiscard',{life:11,hand:[handId,rival]});draws(x,[handId]);assert.deepEqual(x.player.discard,[rival]);}
    assert(!used(test('aboveEmptyHand',{life:11})));break;
   case 'FLUFFY_DANDELION':
    assert.deepEqual(ta(base),[2,2,null]);assert.deepEqual(ta(test('allyElsewhere',{lane:2,own:[0]})),[2,null,null]);break;
   case 'WISDOM_GINKGO':
    assert.deepEqual(th(base),[0,1,null]);assert.deepEqual(hp(base.player),[5,5,null]);
    {const x=test('aboveOnlyHeal',{life:11});assert.deepEqual(th(x),[0,0,null]);assert.deepEqual(hp(x.player),[5,4,null]);}
    {const x=test('evenOnlyHealth',{turn:2});assert.deepEqual(hp(x.player),[4,5,null]);}
    assert(!used(test('aboveEvenNeither',{life:11,turn:2})));break;
   case 'CAUSTIC_WASABI':
    assert.deepEqual(hp(base.player),[6,4,null]);assert.equal(base.player.sp,7);
    {const x=test('tieOnlyHeal',{enemySP:6});assert.deepEqual(hp(x.player),[6,4,null]);assert.equal(x.player.sp,6);}
    {const x=test('aboveOnlySp',{life:11,own:[]});assert.equal(x.player.sp,7);}
    assert(!used(test('noAllyAtCap',{own:[],sp:8})));break;
   case 'POWER_SHIITAKE':
    assert.deepEqual(sh(base.player),[1,1,null]);assert.deepEqual(sh(test('rightAlly',{own:[2]}).player),[null,null,1]);break;
   case 'BOUNTY_PERSIMMON':
    draws(base,pile.slice(0,2));assert.deepEqual(hp(base.player),[5,4,null]);
    {const x=test('aboveOnlyHeal',{life:11});draws(x,[]);assert.deepEqual(hp(x.player),[5,4,null]);}
    {const x=test('evenOnlyDraw',{turn:2,own:[]});draws(x,pile.slice(0,2));}
    assert(!used(test('aboveAndEven',{life:11,turn:2})));break;
   case 'EARLY_PLUM':
    assert.deepEqual(ta(base),[1,0,null]);assert.deepEqual(ds(base.cpu),[2,null,3]);
    {const x=test('tieOnlyAttack',{enemySP:6,own:[2]});assert.deepEqual(ta(x),[null,null,1]);assert.deepEqual(ds(x.cpu),[3,null,3]);}
    {const x=test('aboveOnlyBreak',{life:11,own:[],rivals:[0,0,1]});assert.deepEqual(ds(x.cpu),[null,null,null]);assert.deepEqual(x.cpu.hand,[rival]);}
    assert(!used(test('noTargets',{own:[],rivals:[0,0,0]})));break;
  }
  if(legacy==='ATTACK_AURA'||legacy==='HEALTH_AURA'){
   const withAura=mk(),without=mk({absent:true}),f=legacy==='ATTACK_AURA'?engine.getUnitAttack:engine.getUnitMaxHealth;
   assert.equal(f(withAura.player.lanes[1],1)-f(without.player.lanes[1],1),amount);
   assert.equal(f(withAura.player.lanes[0],0),f(without.player.lanes[0],0));
   audit.legacyAura={sameLane:[f(without.player.lanes[1],1),f(withAura.player.lanes[1],1)],otherLane:[f(without.player.lanes[0],0),f(withAura.player.lanes[0],0)]};
  }else if(legacy==='TURN_HEAL'){
   const x=mk();x.turn='CPU';const own=engine.runCpuTurn(x);
   assert.deepEqual(hp(own.player),[4,4+amount,null]);assert(!used(own));audit.legacyTurnStart=snap(own);
  }else{
   const hit=x=>{
    x.turn='CPU';x.cpu.lanes[1].unit=unit('attacker',18);x.cpu.lanes[1].unit.attackBonus=5;x.cpu.lanes[1].unit.ready=true;
    const y=engine.attackPlacementLane(x,'cpu',1);assert(y.ok,y.message);return y.battle;
   };
   if(legacy==='DAMAGE_WARD'){
    const first=hit(mk({ownHP:[15,20]})),control=hit(mk({absent:true,ownHP:[15,20]}));
    assert.equal(hp(first.player)[1]-hp(control.player)[1],amount);
    const second=hit(structuredClone(first)),control2=hit(structuredClone(control));
    assert.equal(hp(second.player)[1]-hp(control2.player)[1],amount);
    assert.equal(ds(second.player)[1],d.durability-1);assert(!used(second));audit.legacyFirstWard=snap(first);audit.noSecondWard=snap(second);
   }else{
    const lost=hit(mk({ownHP:[4,1],dur:1}));assert.equal(lost.player.lanes[1].unit,null);draws(lost,[uid]);
    assert.equal(ds(lost.player)[1],null);assert(lost.player.discard.includes(id));assert(!used(lost));audit.legacyDefeatDraw=snap(lost);
   }
  }
  const testId='WAVE17_HARVEST_'+name;outcome.set(testId,id);observations.push({cardId:id,testId,seed,checks:audit});
 }
 return {result:outcome,observations};
}
