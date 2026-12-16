import assert from 'node:assert/strict';

const family=[
 ['KOKUGO_MANYO',4],['SANSU_KUKU',4],['SANSU_UNIT',2],['RIKA_PLANETS',4],['RIKA_ANATOMY',2],
 ['SYAKAI_MARKET',4],['SYAKAI_BANK',2],['PE_TEAM',4],['PE_DANCE',2],
 ['RIKA_ECLIPSE',4],['SYAKAI_COIN_BAG',2],['PE_BASKET',2],
];
export function verifyReviewWave11(engine,catalog,starters,reviewedRules){
 const result=new Map(),observations=[];
 const unitId='MTCG_ELEMENTARY_ENEMY_010',backId='MTCG_SUPPORT_MELOS_TRUST';
 const unit=uid=>({uid,cardId:unitId,health:12,healthBonus:20,attackBonus:0,shield:0,ready:true,stunned:false});
 const make=(d,seed,opts={})=>{
  const b=engine.createPlacementBattle(starters[d.edition],0,seed);
  for(const side of [b.player,b.cpu]){
   side.lanes=Array.from({length:3},()=>({unit:null,support:null}));
   side.hand=[];side.deck=[];side.discard=[];side.sp=8;side.maxSp=8;side.life=20;
  }
  b.player.hand=[d.id,unitId,d.id];
  b.player.deck=[backId,unitId];
  b.player.sp=opts.sp??8; b.player.life=opts.life??10; b.cpu.sp=opts.enemySp??0;
  for(const i of opts.own??[0,1,2]) b.player.lanes[i].unit=unit('p'+i);
  for(const i of opts.enemy??[0,1,2]) b.cpu.lanes[i].unit=unit('e'+i);
  for(const [i,durability] of [[0,3],[2,1]]) b.cpu.lanes[i].support={uid:'back'+i,cardId:backId,durability};
  return b;
 };
 const run=(b,lane,idx=0)=>engine.playPlacementCard(b,'player',idx,lane);
 const apply=(b,lane,idx=0)=>{const x=run(b,lane,idx);assert(x.ok,x.message);return x.battle;};
 const field=(b,side,key)=>b[side].lanes.map(l=>l.unit?.[key]??null);
 const stun=b=>field(b,'cpu','stunned'), shields=b=>field(b,'player','shield');
 const dur=b=>b.cpu.lanes.map(l=>l.support?.durability??null);
 const mem=(b,d)=>Object.fromEntries(Object.entries(b.effectMemory).filter(([k])=>k.startsWith(d.effectProgram.memoryKey+':')));
 const used=(b,d)=>Object.keys(mem(b,d)).some(k=>k.endsWith(':used'));
 const snap=(b,d)=>({stun:stun(b),enemyReady:field(b,'cpu','ready'),shields:shields(b),enemySupport:dur(b),sp:[b.player.sp,b.cpu.sp],hand:b.player.hand,discard:b.player.discard,memory:mem(b,d),turn:b.turn,life:[b.player.life,b.cpu.life],log:b.log.slice(0,5)});
 for(const [key,cost] of family){
  const id='MTCG_EVENT_'+key,d=catalog.get(id), seed=48101+result.size;
  const defense=result.size>=9;
  assert.equal(d.kind,'EVENT');assert.equal(d.spCost,cost);assert.equal(d.effect,defense?'EVENT_SHIELD':'EVENT_STUN');
  assert.equal(d.effectProgram.resetRule,'ONCE_PER_BATTLE');
  assert.deepEqual(d.rulesText,reviewedRules[id]);assert.match(d.rulesText.jp,/同じ側の同名カードで1戦1回/);
  const b=o=>make(d,seed,o);
  // A support in a lane cannot substitute for the enemy unit; no SP, hand, or state changes.
  const invalid=b(defense?{own:[0,2]}:{enemy:[1,2]});const lane=defense?1:0;
  const prior=structuredClone(invalid),failed=run(invalid,lane);
  assert(!failed.ok);assert.deepEqual(invalid,prior);assert.deepEqual(failed.battle,prior);
  const expensive=b({sp:cost-1}),denied=run(expensive,1);assert(!denied.ok);assert.deepEqual(denied.battle,expensive);
  const a=apply(b({}),1);
  assert(used(a,d));assert.equal(a.player.sp,8-cost);
  const saved=structuredClone(a);
  // The first effect may have discarded the second copy. Put one back only in the fixture,
  // leaving the original side+card once-per-battle memory intact.
  saved.player.hand=[d.id,unitId];
  const duplicate=apply(saved,2);assert.deepEqual(mem(duplicate,d),mem(a,d));
  assert.deepEqual(duplicate.player.hand,[unitId]);assert.equal(duplicate.player.sp,8-cost*2);
  if(defense){assert.equal(duplicate.player.lanes[2].unit.shield,a.player.lanes[2].unit.shield+3);}
  else {assert.equal(duplicate.cpu.lanes[2].unit.stunned,true);}
  const phase=engine.endPlayerTurn(a), cycle=engine.runCpuTurn(phase), again=engine.endPlayerTurn(cycle);
  assert.equal(phase.turn,'CPU');assert.equal(again.turn,'CPU');
  if(!defense){
   assert(!phase.cpu.lanes[1].unit.stunned);assert(!phase.cpu.lanes[1].unit.ready);
   assert(!engine.attackPlacementLane(phase,'cpu',1).ok);
   assert(again.cpu.lanes[1].unit.ready);
  }else{assert.deepEqual(shields(phase),shields(a));}
  const localStorageBefore=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const cache=new Map();
  let reloaded,newBattle;
  try{
   Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:key=>cache.get(key)??null,setItem:(key,value)=>cache.set(key,value),removeItem:key=>cache.delete(key)}});
   const deck=[...starters[d.edition]];
   if(!deck.includes(id)) deck[deck.length-1]=id;
   const authored=engine.createNewPlacementRun(d.edition,seed,deck);
   engine.savePlacementRun(authored);
   reloaded=engine.loadPlacementRun();
   assert(reloaded.deck.includes(id));assert.deepEqual(reloaded.deck,deck);
   assert.equal(reloaded.version,2);
   newBattle=engine.createPlacementBattle(reloaded.deck,0,seed);
   assert.deepEqual(mem(newBattle,d),{});
  }finally{
   if(localStorageBefore)Object.defineProperty(globalThis,'localStorage',localStorageBefore);
   else delete globalThis.localStorage;
  }
  const extra={};
  const observe=(label,o,l=1)=>{const x=apply(b(o),l);extra[label]=snap(x,d);return x;};
  if(key==='KOKUGO_MANYO'){
   assert.deepEqual(stun(a),[true,true,true]);assert.deepEqual(a.player.hand,[unitId]);
   const tie=observe('equalAfterPay',{enemySp:4});assert.deepEqual(tie.player.hand,[unitId,id]);
   assert.deepEqual(stun(tie),[true,true,true]);
  }
  if(key==='SANSU_KUKU'){
   assert.deepEqual(stun(a),[true,true,false]);assert.deepEqual(shields(a),[0,1,0]);
   const noSame=observe('allyNotOnChosenLane',{own:[0,2]});assert.deepEqual(shields(noSame),[0,null,0]);
   const same=observe('sameEnemyChosen',{},0);assert.deepEqual(stun(same),[true,false,false]);assert(used(same,d));
  }
  if(key==='SANSU_UNIT'){
   assert.deepEqual(stun(a),[true,true,true]);assert.deepEqual(a.player.hand,[unitId]);
   const edge=observe('sideLane',{},2);assert.deepEqual(stun(edge),[true,true,true]);assert.deepEqual(edge.player.hand,[unitId,id]);
  }
  if(key==='RIKA_PLANETS'){
   assert.deepEqual(stun(a),[true,true,true]);
   const tie=observe('equalAfterPay',{enemySp:4});assert.deepEqual(stun(tie),[false,true,false]);assert(!used(tie,d));
   const lead=observe('leadOneAfterPay',{enemySp:3});assert.deepEqual(stun(lead),[true,true,true]);
  }
  if(key==='RIKA_ANATOMY'){
   assert.deepEqual(stun(a),[true,true,false]);assert.deepEqual(a.player.hand,[unitId,id,backId]);
   const noAlly=observe('noAllies',{own:[]});assert.deepEqual(noAlly.player.hand,[unitId,id]);
  }
  if(key==='SYAKAI_MARKET'){
   assert.deepEqual(stun(a),[true,true,true]);assert.deepEqual(a.player.hand,[unitId]);
   const above=observe('moreThanHalf',{life:11});assert.deepEqual(above.player.hand,[unitId,id]);assert.deepEqual(stun(above),[true,true,true]);
  }
  if(key==='SYAKAI_BANK'){
   assert.deepEqual(stun(a),[true,true,true]);
   const edge=observe('sideLane',{},2);assert.deepEqual(stun(edge),[false,false,true]);assert(!used(edge,d));
  }
  if(key==='PE_TEAM'){
   assert.deepEqual(stun(a),[true,true,false]);assert.deepEqual(dur(a),[2,null,null]);assert(a.cpu.discard.includes(backId));
   const none=observe('noAllies',{own:[]});assert.deepEqual(dur(none),[3,null,1]);assert.deepEqual(stun(none),[true,true,false]);
  }
  if(key==='PE_DANCE'){
   assert.deepEqual(stun(a),[true,true,true]);assert.deepEqual(a.player.hand,[unitId,id]);
   const gap=observe('anyOwnLaneEmpty',{own:[0,1]});assert.deepEqual(gap.player.hand,[unitId]);assert.deepEqual(stun(gap),[true,true,true]);
  }
  if(key==='RIKA_ECLIPSE'){
   assert.deepEqual(shields(a),[1,4,1]);assert.deepEqual(dur(a),[2,null,null]);
   const solo=observe('onlySelectedAllyNoEnemyUnits',{own:[2],enemy:[]},2);assert.deepEqual(shields(solo),[null,null,4]);assert.deepEqual(dur(solo),[2,null,null]);
  }
  if(key==='SYAKAI_COIN_BAG'){
   assert.deepEqual(shields(a),[1,5,1]);
   const edge=observe('sideLane',{},2);assert.deepEqual(shields(edge),[1,1,5]);
  }
  if(key==='PE_BASKET'){
   assert.deepEqual(shields(a),[1,4,1]);
   const edge=observe('sideLane',{},2);assert.deepEqual(shields(edge),[0,0,3]);assert(!used(edge,d));
  }
  const testId='WAVE11_CONTROL_'+key;
  result.set(testId,id);observations.push({cardId:id,testId,seed,states:{positive:snap(a,d),duplicate:snap(duplicate,d),firstCpuPhase:snap(phase,d),nextCpuPhase:snap(again,d),reloadedRun:{version:reloaded.version,deckKeepsCard:reloaded.deck.includes(id),newBattleEffectMemory:mem(newBattle,d)},...extra},declines:{invalidTarget:failed.message,notEnoughSP:denied.message}});
 }
 return {result,observations};
}
