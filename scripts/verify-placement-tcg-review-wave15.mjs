import assert from 'node:assert/strict';

// Legacy support family and amount, independent of the per-card start trigger.
export const wave15=[
 ['SACRED_LOTUS','HEALTH_AURA',2],['LUCKY_CLOVER','TURN_HEAL',1],['POISON_IVY','DAMAGE_WARD',2],
 ['TULIP_DRAW','DRAW_ON_DEFEAT',1],['STURDY_BAMBOO','ATTACK_AURA',2],['SAKURA_STORM','HEALTH_AURA',1],
 ['ETERNAL_PINE','TURN_HEAL',2],['CRIMSON_MAPLE','DAMAGE_WARD',1],['HOLY_GARLIC','DRAW_ON_DEFEAT',2],
 ['HEALING_GINGER','ATTACK_AURA',1],['CALM_LAVENDER','HEALTH_AURA',2],['GREAT_OAK','TURN_HEAL',1],
 ['MORNING_GLORY','DAMAGE_WARD',2],['RAINBOW_HYDRANGEA','DRAW_ON_DEFEAT',1],['ECHO_BLUEBELL','ATTACK_AURA',2],
];
export function verifyReviewWave15(engine,catalog,starters,rules){
 const result=new Map(),observations=[];
 const uid='MTCG_ELEMENTARY_ENEMY_010',extra='MTCG_SUPPORT_MELOS_TRUST';
 const pile=[uid,extra,'MTCG_ELEMENTARY_HERO_WARRIOR'],handId='MTCG_ELEMENTARY_HERO_CARETAKER';
 const unit=(id,health=4)=>({uid:id,cardId:uid,health,healthBonus:20,attackBonus:0,shield:0,ready:false,stunned:false});
 const hp=side=>side.lanes.map(l=>l.unit?.health??null);
 const sh=side=>side.lanes.map(l=>l.unit?.shield??null);
 const time=(side,mode)=>side.lanes.map(l=>l.unit?l.unit[mode]?.reduce((a,v)=>a+v.amount,0)??0:null);
 const th=x=>time(x.cpu,'timedHealthBonuses'),ta=x=>time(x.cpu,'timedAttackBonuses');
 const ds=side=>side.lanes.map(l=>l.support?.durability??null);
 for(const [name,legacy,legacyAmount] of wave15){
  const id='MTCG_SUPPORT_'+name,d=catalog.get(id),seed=48501+result.size;
  assert.equal(d.kind,'SUPPORT');assert.equal(d.effect,legacy);assert.equal(d.amount,legacyAmount);
  assert.equal(d.effectProgram.trigger,'TURN_START');
  assert.equal(d.effectProgram.resetRule,'EVERY_TRIGGER');
  assert.deepEqual(d.rulesText,rules[id]);
  const memory=x=>Object.fromEntries(Object.entries(x.effectMemory).filter(([k])=>k.startsWith(d.effectProgram.memoryKey+':')));
  const fires=x=>x.log.filter(v=>v===d.name+'：固有効果').length;
  const used=x=>fires(x)>0;
  const marks=x=>Object.entries(memory(x)).filter(([k])=>k.endsWith(':mark')).map(([,v])=>v);
  const b=(o={})=>{
   const x=engine.createPlacementBattle(starters[d.edition],0,seed);
   for(const s of [x.player,x.cpu])Object.assign(s,{lanes:Array.from({length:3},()=>({unit:null,support:null})),hand:[],deck:[],discard:[],sp:4,maxSp:5,life:20});
   x.turn='PLAYER';x.turnNumber=1;x.player.sp=o.enemySP??4;
   x.cpu.maxSp=o.ownMaxSP??5; x.cpu.hand=[...(o.hand??[])];x.cpu.deck=[...(o.deck??pile)];
   for(const i of o.own??[0,1])x.cpu.lanes[i].unit=unit('own-'+i,o.health?.[i]);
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
  const nextOwner=(initial,{fill=false,replacement=false,noSupport=false}={})=>{
   const after=structuredClone(initial);after.cpu.hand=[];after.cpu.deck=[...pile];
   for(const {unit} of after.cpu.lanes)if(unit)unit.ready=false;
   const priorFires=fires(after);
   const playerTurn=engine.runCpuTurn(after);
   assert.equal(playerTurn.turn,'PLAYER');assert.equal(playerTurn.turnNumber,2);
   assert.equal(fires(playerTurn),priorFires,'never activates on the opposing turn');
   // Restore only damaged unit values for a reproducible second boundary.
   for(const l of playerTurn.cpu.lanes)if(l.unit)l.unit.health=4;
   if(fill)playerTurn.cpu.lanes[2].unit=unit('third-fills-last-empty');
   if(replacement||noSupport)playerTurn.cpu.lanes[1].support=null;
   if(replacement){
    playerTurn.cpu.hand=[id];playerTurn.cpu.sp=8;playerTurn.turn='CPU';
    const deployed=engine.playPlacementCard(playerTurn,'cpu',0,1);assert(deployed.ok,deployed.message);
    const rebuilt=deployed.battle;rebuilt.turn='PLAYER';return engine.endPlayerTurn(rebuilt);
   }
   return engine.endPlayerTurn(playerTurn);
  };
  const next=nextOwner(base);assert.equal(fires(next),2,name+' repeats on the following owner turn');
  assert.equal(next.cpu.lanes[1].support?.uid,base.cpu.lanes[1].support?.uid);
  audit.ownerTurnTwo=snap(next);
  const draw=(side,expected)=>assert.deepEqual(side.hand,expected);
  const plantMark=['SACRED_LOTUS','TULIP_DRAW','ETERNAL_PINE','HEALING_GINGER','MORNING_GLORY'].includes(name);
  if(plantMark){
   assert.deepEqual(marks(base),[1]);
   const full=start('freshBoardFull',{own:[0,1,2]});
   assert(!used(full));assert.deepEqual(marks(full),[]);
   const still=nextOwner(base,{fill:true});
   assert.equal(fires(still),2,'existing physical support keeps its mark with all lanes full');
   assert.deepEqual(marks(still),[1],'no new mark is added with all lanes full');
   const replacement=nextOwner(base,{fill:true,replacement:true});
   assert.equal(fires(replacement),1,'replacement of the same card ID does not inherit mark');
   assert.notEqual(replacement.cpu.lanes[1].support?.uid,base.cpu.lanes[1].support?.uid);
   assert.deepEqual(marks(replacement),[1],'the old mark is still in memory but belongs to the prior uid');
   audit.markRetainedWithFullBoard=snap(still);audit.noInheritedMark=snap(replacement);
   switch(name){
    case 'SACRED_LOTUS':assert.deepEqual(th(still),[2,2,2]);assert.deepEqual(th(replacement),[0,0,0]);break;
    case 'TULIP_DRAW':draw(still.cpu,pile.slice(0,2));draw(replacement.cpu,pile.slice(0,1));break;
    case 'ETERNAL_PINE':assert.deepEqual(hp(still.cpu),[6,8,6]);assert.deepEqual(hp(replacement.cpu),[4,6,4]);break;
    case 'HEALING_GINGER':assert.deepEqual(ta(still),[1,1,1]);assert.deepEqual(ta(replacement),[0,0,0]);break;
    case 'MORNING_GLORY':assert.deepEqual(hp(still.player),[11,null,11]);assert.deepEqual(hp(replacement.player),[13,null,13]);break;
   }
  }
  switch(name){
   case 'SACRED_LOTUS':{
    assert.deepEqual(th(base),[2,2,null]);assert.deepEqual(hp(base.cpu),[6,6,null]);
    const x=start('noAllies',{own:[]});assert.deepEqual(marks(x),[1]);assert.deepEqual(th(x),[null,null,null]);
    assert.deepEqual(th(start('outerStillEligible',{lane:2})),[2,2,null]);break;
   }
   case 'LUCKY_CLOVER':
    assert.deepEqual(hp(base.cpu),[4,6,null]);assert.deepEqual(sh(base.cpu),[1,0,null]);
    {const x=start('fullBoardStillShield',{own:[0,1,2]});assert.deepEqual(hp(x.cpu),[4,5,4]);assert.deepEqual(sh(x.cpu),[1,0,0]);}
    {const x=start('moveToOccupiedEdge',{lane:0});assert.deepEqual(hp(x.cpu),[6,4,null]);assert.deepEqual(sh(x.cpu),[0,0,null]);}
    assert(!used(start('emptySupportLaneAndEdge',{lane:2})));break;
   case 'POISON_IVY':
    assert.deepEqual(ds(base.player),[1,null,3]);assert.deepEqual(sh(base.cpu),[1,0,null]);
    {const x=start('tieOnlyBreak',{enemySP:6,rivals:[0,0,2]});assert.deepEqual(ds(x.player),[null,null,null]);assert.deepEqual(x.player.discard,[extra]);assert.deepEqual(sh(x.cpu),[0,0,null]);}
    {const x=start('edgeOnlyShield',{lane:2});assert.deepEqual(ds(x.player),[3,null,3]);assert.deepEqual(sh(x.cpu),[1,0,null]);}
    assert(!used(start('noTargets',{own:[],rivals:[0,0,0]})));break;
   case 'TULIP_DRAW':
    draw(base.cpu,pile.slice(0,2));
    {const x=start('fullHandStillMarks',{hand:Array(9).fill(handId)});draw(x.cpu,Array(9).fill(handId));assert.deepEqual(marks(x),[1]);}
    {const x=start('noUnitsAndNoDeck',{own:[],deck:[]});draw(x.cpu,[]);assert.deepEqual(marks(x),[1]);}
    break;
   case 'STURDY_BAMBOO':
    assert.deepEqual(ta(base),[0,2,null]);assert.deepEqual(sh(base.cpu),[1,0,null]);
    {const x=start('fullBoardOnlyShield',{own:[0,1,2]});assert.deepEqual(ta(x),[0,0,0]);assert.deepEqual(sh(x.cpu),[1,0,0]);}
    {const x=start('otherLaneOwnOnly',{lane:0});assert.deepEqual(ta(x),[2,0,null]);assert.deepEqual(sh(x.cpu),[0,0,null]);}
    assert(!used(start('edgeWithoutUnit',{lane:2})));break;
   case 'SAKURA_STORM':
    assert.deepEqual(th(base),[1,0,null]);assert.deepEqual(hp(base.cpu),[5,4,null]);draw(base.cpu,pile.slice(0,2));
    {const x=start('tieOnlyHealth',{enemySP:6,own:[1]});draw(x.cpu,pile.slice(0,1));assert.deepEqual(th(x),[null,1,null]);}
    {const x=start('edgeDrawNoAllies',{own:[],lane:0});draw(x.cpu,pile.slice(0,2));assert.deepEqual(th(x),[null,null,null]);}
    assert(!used(start('edgeTieNeither',{lane:0,enemySP:6})));break;
   case 'ETERNAL_PINE':
    assert.deepEqual(hp(base.cpu),[6,8,null]);
    {const x=start('markWithoutTargets',{own:[]});assert.deepEqual(marks(x),[1]);assert.deepEqual(hp(x.cpu),[null,null,null]);}
    {const x=start('onlyRight',{own:[2]});assert.deepEqual(hp(x.cpu),[null,null,6]);}
    break;
   case 'CRIMSON_MAPLE':
    assert.deepEqual(sh(base.cpu),[0,1,null]);assert.deepEqual(hp(base.player),[14,null,15]);
    {const x=start('fullBoardOnlyEnemy',{own:[0,1,2],opponents:[2]});assert.deepEqual(sh(x.cpu),[0,0,0]);assert.deepEqual(hp(x.player),[null,null,14]);}
    {const x=start('edgeOnlyShield',{lane:0});assert.deepEqual(sh(x.cpu),[1,0,null]);assert.deepEqual(hp(x.player),[15,null,15]);}
    assert(!used(start('noTargets',{own:[],opponents:[]})));break;
   case 'HOLY_GARLIC':
    draw(base.cpu,pile);assert.equal(base.cpu.sp,7);
    {const x=start('tieOnlyDraw',{enemySP:6});draw(x.cpu,pile);assert.equal(x.cpu.sp,6);}
    {const x=start('edgeOnlyEnergy',{lane:2,own:[]});draw(x.cpu,pile.slice(0,1));assert.equal(x.cpu.sp,7);}
    {const x=start('edgeSpCapNoEffect',{lane:0,ownMaxSP:7,enemySP:7});assert(!used(x));assert.equal(x.cpu.sp,8);}
    break;
   case 'HEALING_GINGER':
    assert.deepEqual(ta(base),[1,1,null]);assert.deepEqual(ta(start('outerWithOnlyRight',{lane:0,own:[2]})),[null,null,1]);
    assert.deepEqual(marks(start('noAllies',{own:[]})),[1]);break;
   case 'CALM_LAVENDER':
    assert.deepEqual(th(base),[0,2,null]);assert.deepEqual(hp(base.cpu),[5,6,null]);
    {const x=start('fullBoardOnlyHeal',{own:[0,1,2]});assert.deepEqual(th(x),[0,0,0]);assert.deepEqual(hp(x.cpu),[5,4,4]);}
    {const x=start('leftFullDoesNotRetarget',{full:[0]});assert.deepEqual(hp(x.cpu).slice(1),[6,null]);}
    assert(!used(start('edgeEmptyTarget',{lane:2})));break;
   case 'GREAT_OAK':
    assert.deepEqual(hp(base.cpu),[5,5,null]);assert.equal(base.cpu.sp,7);
    {const x=start('centerTieOnlyHeal',{enemySP:6});assert.deepEqual(hp(x.cpu),[5,5,null]);assert.equal(x.cpu.sp,6);}
    {const x=start('edgeNoAlliesOnlySp',{lane:0,own:[],enemySP:5});assert.equal(x.cpu.sp,7);}
    assert(!used(start('edgeEnergyCapped',{lane:2,ownMaxSP:7,enemySP:7})));break;
   case 'MORNING_GLORY':
    assert.deepEqual(hp(base.player),[13,null,13]);
    {const x=start('noEnemyButMarks',{opponents:[]});assert.deepEqual(marks(x),[1]);assert.deepEqual(hp(x.player),[null,null,null]);}
    {const x=start('outsideStillHitsBoth',{lane:2});assert.deepEqual(hp(x.player),[13,null,13]);}
    break;
   case 'RAINBOW_HYDRANGEA':
    draw(base.cpu,pile.slice(0,2));assert.deepEqual(hp(base.cpu),[5,4,null]);
    {const x=start('fullBoardOnlyHeal',{own:[0,1,2]});draw(x.cpu,pile.slice(0,1));assert.deepEqual(hp(x.cpu),[5,4,4]);}
    {const x=start('otherLaneOnlyDraw',{lane:2});draw(x.cpu,pile.slice(0,2));assert.deepEqual(hp(x.cpu),[4,4,null]);}
    assert(!used(start('fullDeckCapNoHealing',{lane:2,hand:Array(9).fill(handId)})));break;
   case 'ECHO_BLUEBELL':
    assert.deepEqual(ta(base),[2,0,null]);assert.deepEqual(ds(base.player),[2,null,3]);
    {const x=start('tieOnlyAttack',{enemySP:6,own:[1]});assert.deepEqual(ta(x),[null,2,null]);assert.deepEqual(ds(x.player),[3,null,3]);}
    {const x=start('edgeLeadOnlyBreak',{lane:2,own:[],rivals:[0,0,1]});assert.deepEqual(ds(x.player),[null,null,null]);assert.deepEqual(x.player.discard,[extra]);}
    assert(!used(start('noTargets',{own:[],rivals:[0,0,0]})));break;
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
   assert.deepEqual(th(afterExpiry),[0,0,null]);assert.deepEqual(ta(afterExpiry),[0,0,null]);assert.equal(fires(afterExpiry),1);
   audit.expiryAtNextOwnerTurn=snap(afterExpiry);
  }
  const testId='WAVE15_PLANT_'+name;result.set(testId,id);observations.push({cardId:id,testId,seed,checks:audit});
 }
 return {result,observations};
}
