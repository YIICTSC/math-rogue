import assert from 'node:assert/strict';

// Legacy support family and amount, independent of the per-card start trigger.
export const wave14=[
 ['YOSEI_HOSHI','HEALTH_AURA',1],['LIFE_MAINTENANCE','TURN_HEAL',2],['SPACE_GREETING','DAMAGE_WARD',1],
 ['KAIKETSU_ZORORI','DRAW_ON_DEFEAT',2],['ZENITEN_DO','ATTACK_AURA',1],['HOSHI_NO_OJI','HEALTH_AURA',2],
 ['MOMO_TIME','TURN_HEAL',1],['TIME_THIEF','DAMAGE_WARD',2],['NEVERENDING_STORY','DRAW_ON_DEFEAT',1],
 ['TOTTO_CHAN','ATTACK_AURA',2],['GALAXY_EXPRESS','HEALTH_AURA',1],['YODAKA_NO_HOSHI','TURN_HEAL',2],
 ['MANY_ORDERS','DAMAGE_WARD',1],['BUY_GLOVES','DRAW_ON_DEFEAT',2],['GAUCHE_CELLO','ATTACK_AURA',1],
];
export function verifyReviewWave14(engine,catalog,starters,rules){
 const result=new Map(),observations=[];
 const uid='MTCG_ELEMENTARY_ENEMY_010',extra='MTCG_SUPPORT_MELOS_TRUST';
 const pile=[uid,extra,'MTCG_ELEMENTARY_HERO_WARRIOR'],handId='MTCG_ELEMENTARY_HERO_CARETAKER';
 const unit=(id,health=4)=>({uid:id,cardId:uid,health,healthBonus:20,attackBonus:0,shield:0,ready:false,stunned:false});
 const hp=side=>side.lanes.map(l=>l.unit?.health??null);
 const sh=side=>side.lanes.map(l=>l.unit?.shield??null);
 const time=(side,mode)=>side.lanes.map(l=>l.unit?l.unit[mode]?.reduce((a,v)=>a+v.amount,0)??0:null);
 const th=x=>time(x.cpu,'timedHealthBonuses'),ta=x=>time(x.cpu,'timedAttackBonuses');
 const ds=side=>side.lanes.map(l=>l.support?.durability??null);
 for(const [name,legacy,legacyAmount] of wave14){
  const id='MTCG_SUPPORT_'+name,d=catalog.get(id),seed=48401+result.size;
  assert.equal(d.kind,'SUPPORT');assert.equal(d.effect,legacy);assert.equal(d.amount,legacyAmount);
  assert.equal(d.effectProgram.trigger,'TURN_START');
  assert.equal(d.effectProgram.resetRule,'ONCE_PER_TURN');
  assert.deepEqual(d.rulesText,rules[id]);
  const memory=x=>Object.fromEntries(Object.entries(x.effectMemory).filter(([k])=>k.startsWith(d.effectProgram.memoryKey+':')));
  const used=x=>Object.entries(memory(x)).some(([k,v])=>k.endsWith(':turn')&&v===x.turnNumber*2+(x.turn==='CPU'?1:0));
  const marks=x=>Object.entries(memory(x)).filter(([k])=>k.endsWith(':mark')).map(([,v])=>v);
  const b=(o={})=>{
   const x=engine.createPlacementBattle(starters[d.edition],0,seed);
   for(const s of [x.player,x.cpu])Object.assign(s,{lanes:Array.from({length:3},()=>({unit:null,support:null})),hand:[],deck:[],discard:[],sp:4,maxSp:5,life:20});
   x.turn='PLAYER';x.turnNumber=1;x.player.sp=o.enemySP??4;
   x.cpu.hand=[...(o.hand??[])];x.cpu.deck=[...(o.deck??pile)];
   for(const i of o.own??[0,1,2])x.cpu.lanes[i].unit=unit('own-'+i,o.health?.[i]);
   for(const i of o.opponents??[0,2])x.player.lanes[i].unit=unit('enemy-'+i,15);
   if(!o.noSupport)x.cpu.lanes[o.lane??1].support={uid:'reviewed-'+id,cardId:id,durability:o.dur??d.durability};
   for(const [i,value] of (o.rivals??[3,0,3]).entries())if(value)x.player.lanes[i].support={uid:'enemy-support-'+i,cardId:extra,durability:value};
   for(const i of o.full??[])x.cpu.lanes[i].unit.health=engine.getUnitMaxHealth(x.cpu.lanes[i],i);
   return x;
  };
  const audit={};
  const snap=x=>({turn:x.turn,turnNumber:x.turnNumber,allyHP:hp(x.cpu),enemyHP:hp(x.player),shield:sh(x.cpu),healthBonus:th(x),attackBonus:ta(x),sp:[x.cpu.sp,x.player.sp],support:ds(x.cpu),rivalSupport:ds(x.player),hand:x.cpu.hand,discard:x.cpu.discard,memory:memory(x),log:x.log.slice(0,6)});
  const start=(label,o={})=>{
   const original=b(o),untouched=structuredClone(original);
   const x=engine.endPlayerTurn(original);assert.deepEqual(original,untouched);audit[label]=snap(x);return x;
  };
  const base=start('positive');assert(used(base),name);assert.equal(base.turn,'CPU');
  assert.equal(base.log.filter(x=>x===d.name+'：固有効果').length,1);
  assert.equal(base.cpu.lanes[1].support?.durability,d.durability);
  const notPlaced=start('noSupport',{noSupport:true});assert(!used(notPlaced));assert.equal(notPlaced.cpu.hand.length,1);
  // Install identical support through the normal play API. It does not use up its
  // next TURN_START trigger on deployment; ending the wrong side is a no-op.
  const draft=b({noSupport:true,hand:[id]});draft.turn='CPU';draft.cpu.sp=6;
  const played=engine.playPlacementCard(draft,'cpu',0,1);assert(played.ok,played.message);
  assert.equal(played.battle.cpu.lanes[1].support.cardId,id);assert(!used(played.battle));assert.deepEqual(memory(played.battle),{});
  assert.equal(engine.endPlayerTurn(played.battle),played.battle);audit.normalPlacement=snap(played.battle);
  // Preserve a support's physical UID while advancing both real side boundaries.
  const after=structuredClone(base);after.cpu.hand=[];after.cpu.deck=[...pile];
  for(const {unit} of after.cpu.lanes)if(unit)unit.ready=false;
  const playerTurn=engine.runCpuTurn(after);
  assert.equal(playerTurn.turn,'PLAYER');assert.equal(playerTurn.turnNumber,2);assert(!used(playerTurn));
  assert.equal(playerTurn.log.filter(x=>x===d.name+'：固有効果').length,1);
  playerTurn.cpu.lanes.forEach((l,i)=>{l.unit=unit('next-own-'+i);});
  const next=engine.endPlayerTurn(playerTurn);assert(used(next),name+' rearms on the next owner turn');
  assert.equal(next.cpu.lanes[1].support?.uid,base.cpu.lanes[1].support?.uid);
  assert.equal(next.log.filter(x=>x===d.name+'：固有効果').length,2);audit.ownerTurnTwo=snap(next);

  const draw=(side,expected)=>assert.deepEqual(side.hand,expected);
  switch(name){
   case 'YOSEI_HOSHI':{
    assert.deepEqual(th(base),[1,1,1]);assert.deepEqual(hp(base.cpu),[5,5,5]);assert.deepEqual(marks(base),[1]);
    assert(!used(start('outer',{lane:0})));
    const empty=start('noAlliesMark',{own:[]});assert(used(empty));assert.deepEqual(marks(empty),[1]);assert.deepEqual(th(empty),[null,null,null]);
    break;
   }
   case 'LIFE_MAINTENANCE':
    assert.deepEqual(hp(base.cpu),[4,8,4]);assert.deepEqual(sh(base.cpu),[1,0,0]);
    {const x=start('rightAlly',{lane:2,own:[2]});assert.deepEqual(hp(x.cpu),[null,null,6]);assert.deepEqual(sh(x.cpu),[null,null,1]);}
    assert(!used(start('noAlly',{own:[]})));break;
   case 'SPACE_GREETING':
    assert.deepEqual(ds(base.player),[2,null,3]);assert.deepEqual(sh(base.cpu),[1,0,0]);
    {const x=start('spTie',{enemySP:6});assert.deepEqual(ds(x.player),[3,null,3]);assert.deepEqual(sh(x.cpu),[1,0,0]);}
    {const x=start('spLeadNoAllies',{enemySP:5,own:[],rivals:[0,0,1]});assert.deepEqual(ds(x.player),[null,null,null]);assert(used(x));assert.deepEqual(x.player.discard,[extra]);}
    assert(!used(start('spTieNoAllies',{enemySP:6,own:[]})));break;
   case 'KAIKETSU_ZORORI':
    draw(base.cpu,pile);assert.deepEqual(marks(base),[1]);
    {const x=start('outer',{lane:2});draw(x.cpu,pile.slice(0,1));assert(!used(x));}
    {const x=start('centerEmptyDeck',{deck:[]});draw(x.cpu,[]);assert(used(x));assert.deepEqual(marks(x),[1]);}
    break;
   case 'ZENITEN_DO':
    assert.deepEqual(ta(base),[0,1,0]);assert.deepEqual(sh(base.cpu),[1,0,0]);
    {const x=start('centerWithRightAlly',{own:[2]});assert.deepEqual(ta(x),[null,null,0]);assert.deepEqual(sh(x.cpu),[null,null,1]);}
    assert(!used(start('noAllies',{own:[]})));break;
   case 'HOSHI_NO_OJI':
    assert.deepEqual(th(base),[2,0,0]);assert.deepEqual(hp(base.cpu),[6,4,4]);draw(base.cpu,pile.slice(0,2));
    {const x=start('spTie',{enemySP:6});assert.deepEqual(th(x),[0,0,0]);draw(x.cpu,pile.slice(0,2));}
    {const x=start('rightOnlyLead',{enemySP:5,own:[2]});assert.deepEqual(th(x),[null,null,2]);}
    assert(!used(start('noAllies',{own:[]})));break;
   case 'MOMO_TIME':
    assert.deepEqual(hp(base.cpu),[5,6,5]);assert.deepEqual(marks(base),[1]);
    {const x=start('outer',{lane:2});assert.deepEqual(hp(x.cpu),[4,4,5]);assert(!used(x));}
    {const x=start('noAlliesMark',{own:[]});assert(used(x));assert.deepEqual(marks(x),[1]);}
    break;
   case 'TIME_THIEF':
    assert.deepEqual(sh(base.cpu),[0,2,0]);assert.deepEqual(hp(base.player),[14,null,15]);
    {const x=start('enemyRightAndNoCenterAlly',{own:[2],opponents:[2]});assert.deepEqual(sh(x.cpu),[null,null,0]);assert.deepEqual(hp(x.player),[null,null,14]);}
    assert(!used(start('noAllies',{own:[]})));break;
   case 'NEVERENDING_STORY':
    draw(base.cpu,[extra]);assert.deepEqual(base.cpu.discard,[uid]);
    {const x=start('tieDiscardsExisting',{enemySP:6,hand:[handId]});draw(x.cpu,[uid]);assert.deepEqual(x.cpu.discard,[handId]);assert(used(x));}
    {const x=start('tieEmptyHand',{enemySP:6});draw(x.cpu,[uid]);assert.deepEqual(x.cpu.discard,[]);assert(!used(x));}
    {const x=start('noAllyDrawWithoutDiscard',{own:[]});draw(x.cpu,pile.slice(0,2));assert.deepEqual(x.cpu.discard,[]);}
    break;
   case 'TOTTO_CHAN':
    assert.deepEqual(ta(base),[2,2,2]);assert.deepEqual(marks(base),[1]);
    assert(!used(start('outer',{lane:0})));
    {const x=start('emptyMark',{own:[]});assert(used(x));assert.deepEqual(marks(x),[1]);}
    break;
   case 'GALAXY_EXPRESS':
    assert.deepEqual(hp(base.cpu),[5,5,4]);assert.deepEqual(th(base),[0,1,0]);
    {const x=start('leftFullDoesNotSkip',{full:[0]});assert.equal(hp(x.cpu)[0],engine.getUnitMaxHealth(x.cpu.lanes[0],0));assert.deepEqual(hp(x.cpu).slice(1),[5,4]);}
    assert(!used(start('leftFullOuter',{lane:2,full:[0]})));break;
   case 'YODAKA_NO_HOSHI':
    assert.deepEqual(hp(base.cpu),[6,6,4]);assert.equal(base.cpu.sp,7);
    {const x=start('spTie',{enemySP:6});assert.deepEqual(hp(x.cpu),[4,6,4]);assert.equal(x.cpu.sp,7);}
    {const x=start('leftFull',{full:[0]});assert.equal(hp(x.cpu)[1],6);assert.equal(x.cpu.sp,7);}
    assert(!used(start('noAllies',{own:[]})));break;
   case 'MANY_ORDERS':
    assert.deepEqual(sh(base.cpu),[1,1,1]);assert.deepEqual(marks(base),[1]);
    assert(!used(start('outer',{lane:2})));assert(used(start('evenWithNoAllies',{own:[]})));
    break;
   case 'BUY_GLOVES':
    draw(base.cpu,pile);assert.deepEqual(hp(base.cpu),[5,4,4]);
    {const x=start('outer',{lane:2});draw(x.cpu,pile.slice(0,1));assert.deepEqual(hp(x.cpu),[5,4,4]);}
    {const x=start('fullHandNoTargets',{own:[],hand:Array(9).fill(handId)});assert.equal(x.cpu.hand.length,9);assert(!used(x));}
    break;
   case 'GAUCHE_CELLO':
    assert.deepEqual(ta(base),[1,0,0]);assert.deepEqual(ds(base.player),[2,null,3]);
    {const x=start('spTie',{enemySP:6});assert.deepEqual(ta(x),[0,0,0]);assert.deepEqual(ds(x.player),[2,null,3]);}
    {const x=start('noRivals',{rivals:[0,0,0],own:[2]});assert.deepEqual(ta(x),[null,null,1]);}
    assert(!used(start('noAllies',{own:[]})));break;
  }

  // Legacy portion of this particular card, separately from TURN_START.
  if(legacy==='ATTACK_AURA'||legacy==='HEALTH_AURA'){
   const withAura=b(),withoutAura=b({noSupport:true});
   const f=legacy==='ATTACK_AURA'?engine.getUnitAttack:engine.getUnitMaxHealth;
   assert.equal(f(withAura.cpu.lanes[1],1)-f(withoutAura.cpu.lanes[1],1),legacyAmount);
   assert.equal(f(withAura.cpu.lanes[0],0),f(withoutAura.cpu.lanes[0],0));
   audit.legacyAura={sameLane:[f(withoutAura.cpu.lanes[1],1),f(withAura.cpu.lanes[1],1)],otherLane:[f(withoutAura.cpu.lanes[0],0),f(withAura.cpu.lanes[0],0)]};
  }
  if(legacy==='DAMAGE_WARD'||legacy==='DRAW_ON_DEFEAT'){
   const hit=x=>{
    x.player.lanes[1].unit=unit('attacker',18);x.player.lanes[1].unit.attackBonus=5;x.player.lanes[1].unit.ready=true;
    const y=engine.attackPlacementLane(x,'player',1);assert(y.ok,y.message);return y.battle;
   };
   if(legacy==='DAMAGE_WARD'){
    const original=b({health:[15,20,15]}),without=b({noSupport:true,health:[15,20,15]});
    const first=hit(original),firstWithout=hit(without);assert.equal(hp(first.cpu)[1]-hp(firstWithout.cpu)[1],legacyAmount);
    const second=hit(structuredClone(first)),secondWithout=hit(structuredClone(firstWithout));assert.equal(hp(second.cpu)[1]-hp(secondWithout.cpu)[1],legacyAmount);
    assert.equal(ds(second.cpu)[1],d.durability-1);assert(!used(second));
    audit.legacyFirstHit=snap(first);audit.legacySecondSameTurn=snap(second);
   }else{
    const lost=hit(b({health:[4,1,4],dur:1}));assert.equal(lost.cpu.lanes[1].unit,null);draw(lost.cpu,pile.slice(0,1));
    assert.equal(ds(lost.cpu)[1],null);assert(lost.cpu.discard.includes(id));assert(!used(lost));audit.legacyDefeatAtDurabilityOne=snap(lost);
   }
  }
  if([...th(base),...ta(base)].some(n=>n>0)){
   const expire=structuredClone(base);expire.cpu.hand=[];expire.cpu.deck=[];expire.cpu.lanes[1].support=null;
   for(const {unit} of expire.cpu.lanes)if(unit)unit.ready=false;
   const afterExpiry=engine.endPlayerTurn(engine.runCpuTurn(expire));
   assert.deepEqual(th(afterExpiry),[0,0,0]);assert.deepEqual(ta(afterExpiry),[0,0,0]);assert(!used(afterExpiry));
   audit.expiryAtNextOwnerTurn=snap(afterExpiry);
  }
  const testId='WAVE14_START_'+name;result.set(testId,id);observations.push({cardId:id,testId,seed,checks:audit});
 }
 return {result,observations};
}
