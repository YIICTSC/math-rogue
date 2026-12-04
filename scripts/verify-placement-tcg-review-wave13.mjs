import assert from 'node:assert/strict';

export const wave13Cards=[
 ['RIKA_VOLCANO','BREAK',3],['RIKA_SPRING','BREAK',1],['SYAKAI_CITY','BREAK',3],
 ['SYAKAI_REVOLUTION','BREAK',1],['PE_CHEER','BREAK',3],['EVENT_MORNING','BREAK',1],
 ['RIKA_ALCOHOL','ENERGY',3],['SYAKAI_CULTURE','ENERGY',3],['EVENT_CLEANING','ENERGY',1],
 ['SANSU_FRACTION','SHIELD',2],['SYAKAI_FACTORY','SHIELD',4],['EVENT_LUNCH','SHIELD',4],
];

export function verifyReviewWave13(engine,catalog,starters,rules){
 const result=new Map(),observations=[];
 const unitId='MTCG_ELEMENTARY_ENEMY_010',supportId='MTCG_SUPPORT_MELOS_TRUST';
 const makeUnit=(uid,health=10)=>({uid,cardId:unitId,health,healthBonus:20,attackBonus:0,shield:0,ready:false,stunned:false});
 const durability=x=>x.cpu.lanes.map(l=>l.support?.durability??null);
 const health=side=>side.lanes.map(l=>l.unit?.health??null);
 const stun=x=>x.cpu.lanes.map(l=>l.unit?.stunned??null);
 const shield=x=>x.player.lanes.map(l=>l.unit?.shield??null);
 const life=x=>[x.player.life,x.cpu.life];
 for(const [suffix,effect,cost] of wave13Cards){
  const id='MTCG_EVENT_'+suffix,d=catalog.get(id),seed=48301+result.size;
  assert.equal(d.spCost,cost);assert.equal(d.effect,'EVENT_'+effect);
  assert.equal(d.effectProgram.resetRule,'ONCE_PER_BATTLE');assert.deepEqual(d.rulesText,rules[id]);
  const build=(o={})=>{
   const x=engine.createPlacementBattle(starters[d.edition],0,seed);
   for(const s of [x.player,x.cpu])Object.assign(s,{lanes:Array.from({length:3},()=>({unit:null,support:null})),hand:[],deck:[],discard:[],sp:8,maxSp:8,life:20});
   x.turnNumber=o.turn??1;x.player.hand=[id,id];x.player.sp=o.sp??8;x.player.life=o.life??10;x.cpu.sp=o.enemySp??0;x.cpu.life=o.cpuLife??20;
   for(const i of o.own??[0,1])x.player.lanes[i].unit=makeUnit('p'+i,o.ownHealth?.[i]);
   for(const i of o.enemies??[0,2])x.cpu.lanes[i].unit=makeUnit('e'+i);
   for(const [i,value] of (o.supports??[3,3,3]).entries())if(value)x.cpu.lanes[i].support={uid:'es'+i,cardId:supportId,durability:value};
   x.player.lanes[2].support={uid:'our-support-in-empty-unit-lane',cardId:supportId,durability:3};
   return x;
  };
  const memory=x=>Object.fromEntries(Object.entries(x.effectMemory).filter(([k])=>k.startsWith(d.effectProgram.memoryKey+':')));
  const used=x=>Object.keys(memory(x)).some(k=>k.endsWith(':used'));
  const mark=x=>Object.entries(memory(x)).find(([k])=>k.endsWith(':mark'))?.[1]??0;
  const snapshot=x=>({sp:x.player.sp,enemySP:x.cpu.sp,life:life(x),ownHealth:health(x.player),enemyHealth:health(x.cpu),enemyDurability:durability(x),enemyStun:stun(x),shield:shield(x),discards:[x.player.discard,x.cpu.discard],memory:memory(x),turn:x.turnNumber,log:x.log.slice(0,4)});
  const checks={},refusals={};
  const play=(x,l)=>engine.playPlacementCard(x,'player',0,l);
  const resolve=(label,x,l=1)=>{
   const copy=structuredClone(x),t=play(x,l);assert(t.ok,suffix+' '+label+': '+t.message);assert.deepEqual(x,copy);
   assert(t.battle.player.discard.includes(id));assert.equal(t.battle.player.lanes[2].support?.durability,3);
   checks[label]=snapshot(t.battle);return t.battle;
  };
  const probe=(label,o,l)=>resolve(label,build(o),l);
  const decline=(label,o,l)=>{
   const x=build(o),copy=structuredClone(x),t=play(x,l);
   assert(!t.ok,suffix+' '+label); assert.deepEqual(x,copy);assert.deepEqual(t.battle,copy);
   refusals[label]=t.message;
  };
  const positive=probe('both/default');assert(used(positive),suffix);
  assert.equal(positive.log.filter(x=>x===d.name+'：固有効果').length,1,suffix);
  const sameBattle=structuredClone(positive);sameBattle.player.sp=8;
  const next=resolve('secondCopy',sameBattle); assert.deepEqual(memory(next),memory(positive));
  assert.equal(next.log.filter(x=>x===d.name+'：固有効果').length,1,suffix);
  assert(used(probe('freshBattle')),'one battle does not gate a new one');
  decline('insufficientSP',{sp:cost-1},1);decline('outside',{},3);
  if(effect==='BREAK'){
   decline('emptySelectedEnemySupport',{supports:[3,0,3]},1);
   const inactive={turn:2,own:[0,1,2],supports:[3,3,3]};
   const outer=probe('declineAllUnique',inactive,2);
   assert(!used(outer),suffix);assert.deepEqual(durability(outer),[3,3,2]);
   assert.equal(next.cpu.lanes[1].support?.durability,(positive.cpu.lanes[1].support?.durability>1?positive.cpu.lanes[1].support.durability-1:undefined));
  }
  if(effect==='SHIELD'){
   decline('emptySelectedAlly',{},2);
   assert.deepEqual(shield(next),shield(positive).map((n,i)=>i===1?n+3:n));
   const only=probe('baseAllyOnly',{enemies:[],enemySp:6},0);
   assert.deepEqual(shield(only),[3,0,null]);assert(!used(only));
  }
  if(effect==='ENERGY')assert.equal(next.player.sp,Math.min(8,9-cost));
  switch(suffix){
   case 'RIKA_VOLCANO':
    assert.deepEqual(durability(positive),[2,2,3]);assert.deepEqual(stun(positive),[true,null,true]);
    assert.deepEqual(stun(probe('evenTurn',{turn:2})),[false,null,false]);
    assert.deepEqual(durability(probe('noEmpty',{own:[0,1,2]})),[3,2,3]);
    assert.deepEqual(durability(probe('selectedDestroyed',{supports:[0,1,3]})),[null,null,2]);
    break;
   case 'RIKA_SPRING':
    assert.deepEqual(durability(positive),[2,1,2]);assert.deepEqual(health(positive.player),[11,10,null]);
    assert.deepEqual(durability(probe('edge',{own:[0,1]},2)),[3,3,2]);
    {const only=probe('firstAllyFull',{ownHealth:[engine.getUnitMaxHealth(build().player.lanes[0],0),10]},2);
     assert.equal(health(only.player)[1],10);assert(!used(only));}
    assert.deepEqual(health(probe('firstPresent',{own:[1]},1).player),[null,11,null]);
    break;
   case 'SYAKAI_CITY':
    assert.equal(mark(positive),1);assert.deepEqual(durability(positive),[2,2,3]);
    {const x=probe('markWithoutSupport',{supports:[0,1,0]});assert.deepEqual(durability(x),[null,null,null]);assert.deepEqual(x.cpu.discard,[supportId]);assert(used(x));assert.equal(mark(x),1);}
    assert.deepEqual(durability(probe('fallbackToNextSupport',{supports:[0,1,3]})),[null,null,2]);break;
   case 'SYAKAI_REVOLUTION':
    assert.deepEqual(durability(positive),[2,2,3]);assert.equal(positive.player.sp,8);
    assert.equal(probe('evenTurn',{turn:2}).player.sp,7);
    assert.deepEqual(durability(probe('onlyOddGain',{own:[0,1,2]})),[3,2,3]);break;
   case 'PE_CHEER':
    assert.deepEqual(durability(positive),[2,1,2]);assert.deepEqual(health(positive.cpu),[9,null,10]);
    assert.deepEqual(health(probe('firstPresentEnemy',{enemies:[2]}).cpu),[null,null,9]);
    assert.deepEqual(health(probe('noEmpty',{own:[0,1,2]}).cpu),[10,null,10]);
    assert.deepEqual(durability(probe('edge',{},2)),[3,3,2]);break;
   case 'EVENT_MORNING':
    assert.deepEqual(durability(positive),[2,1,2]);assert.equal(mark(positive),1);
    {const x=probe('markWithoutSupport',{supports:[0,1,0]});assert(used(x));assert.deepEqual(durability(x),[null,null,null]);assert.equal(mark(x),1);}
    break;
   case 'RIKA_ALCOHOL':
    assert.equal(positive.player.sp,8);
    assert.equal(probe('evenOnlyEmpty',{turn:2},2).player.sp,7);
    assert.equal(probe('oddFull',{own:[0,1,2]}).player.sp,7);
    {const x=probe('evenFull',{own:[0,1,2],turn:2});assert.equal(x.player.sp,6);assert(!used(x));}
    break;
   case 'SYAKAI_CULTURE':
    assert.equal(positive.player.sp,7);assert.equal(mark(positive),1);
    {const x=probe('onlySupports',{enemies:[]});assert.equal(x.player.sp,6);assert(!used(x));assert.equal(mark(x),0);}
    assert.equal(probe('noUnitsOnChosenLane',{enemies:[2]},0).player.sp,7);break;
   case 'EVENT_CLEANING':
    assert.equal(positive.player.sp,8);assert.deepEqual(life(positive),[10,19]);
    {const x=probe('evenAtSpCap',{turn:2});assert.equal(x.player.sp,8);assert.deepEqual(life(x),[10,20]);assert(!used(x));}
    {const x=probe('evenMissingSp',{turn:2,sp:7});assert.equal(x.player.sp,8);assert(used(x));}
    {const x=probe('lifeOne',{cpuLife:1,own:[0,1,2]});assert.equal(x.winner,'player');assert.deepEqual(life(x),[10,0]);}
    break;
   case 'SANSU_FRACTION':
    assert.deepEqual(shield(positive),[1,4,null]);assert.equal(mark(positive),1);
    assert.deepEqual(shield(probe('chooseLeft',{},0)),[4,1,null]);
    assert.deepEqual(shield(probe('supportNotUnit',{enemies:[]})),[0,3,null]);break;
   case 'SYAKAI_FACTORY':
    assert.deepEqual(shield(positive),[2,5,null]);assert.equal(mark(positive),1);
    {const x=probe('afterPaymentTie',{enemySp:4});assert.deepEqual(shield(x),[0,3,null]);assert(!used(x));}
    assert.deepEqual(shield(probe('afterPaymentOneMore',{enemySp:3,enemies:[]})),[2,5,null]);break;
   case 'EVENT_LUNCH':
    assert.deepEqual(shield(positive),[2,5,null]);assert.deepEqual(life(positive),[11,19]);
    {const x=probe('tieButShield',{enemySp:4});assert.deepEqual(shield(x),[2,5,null]);assert.deepEqual(life(x),[10,20]);}
    {const x=probe('leadNoUnits',{enemies:[]});assert.deepEqual(shield(x),[0,3,null]);assert.deepEqual(life(x),[11,19]);}
    assert.deepEqual(life(probe('lifeCap',{life:20,cpuLife:1})),[20,0]);break;
  }
  const testId='WAVE13_TACTICS_'+suffix;result.set(testId,id);observations.push({testId,cardId:id,seed,checks,refusals});
 }
 return {result,observations};
}
