import assert from 'node:assert/strict';
const cases=[
 ['KOKUGO_KANJI_TEST','EMPTY_LANE','GAIN_SP',true,1],
 ['KOKUGO_BUNPO','CENTER_LANE','DAMAGE',false,3],
 ['SANSU_CHART','EMPTY_LANE','DAMAGE',true,3],
 ['RIKA_PHOTOSYNTHESIS','CENTER_LANE','SHIELD',false,1],
 ['SYAKAI_LAW','EMPTY_LANE','STUN',true,1],
 ['SYAKAI_NEWS','CENTER_LANE','HEAL',false,3],
 ['PE_MARATHON','EMPTY_LANE','GAIN_SP',false,3],
];
export function verifyReviewWave10(engine,catalog,starters,reviewedRules){
 const result=new Map(),observations=[];
 const unitId='MTCG_ELEMENTARY_ENEMY_010',supportId='MTCG_SUPPORT_MELOS_TRUST';
 const unit=(uid,ready=false)=>({uid,cardId:unitId,health:3,healthBonus:12,attackBonus:0,shield:0,ready,stunned:false});
 const make=(d,seed,opt={})=>{
  const b=engine.createPlacementBattle(starters[d.edition],0,seed);
  for(const player of [b.player,b.cpu]){
   player.lanes=Array.from({length:3},()=>({unit:null,support:null}));
   player.hand=[];player.deck=[];player.discard=[];player.sp=7;player.maxSp=8;
  }
  b.player.sp=opt.sp??7;b.turnNumber=opt.turn??1;
  if(!opt.empty)b.player.lanes[opt.source??1].unit=unit('mover');
  for(const n of opt.block??[])b.player.lanes[n].unit=unit('block-'+n);
  b.player.lanes[0].support={uid:'ally-back',cardId:supportId,durability:3};
  if(!opt.noEnemy)for(const n of [0,2])b.cpu.lanes[n].unit=unit('enemy-'+n,true);
  b.cpu.lanes[1].support={uid:'enemy-back',cardId:supportId,durability:3};
  b.player.hand=[d.id,d.id];
  return b;
 };
 const perform=(b,lane,side='player')=>engine.playPlacementCard(b,side,0,lane);
 const ok=(b,lane)=>{const r=perform(b,lane);assert(r.ok,r.message);return r.battle;};
 const mem=(b,d)=>Object.fromEntries(Object.entries(b.effectMemory).filter(([k])=>k.startsWith(d.effectProgram.memoryKey+':')));
 const used=(b,d,side='player')=>Object.keys(mem(b,d)).some(k=>k.includes(':'+side+':')&&k.endsWith(':used'));
 const snap=(b,d)=>({
  player:b.player.lanes.map(x=>[x.unit?.uid??null,x.unit?.health??null,x.unit?.shield??null,x.unit?.ready??null,x.unit?.stunned??null,x.support?.uid??null]),
  cpu:b.cpu.lanes.map(x=>[x.unit?.uid??null,x.unit?.health??null,x.unit?.shield??null,x.unit?.ready??null,x.unit?.stunned??null,x.support?.uid??null]),
  sp:[b.player.sp,b.cpu.sp],life:[b.player.life,b.cpu.life],hand:b.player.hand,discard:b.player.discard,memory:mem(b,d),log:b.log.slice(0,6),
 });
 const onBoard=(b,dst,uid='mover')=>{
  assert.equal(b.player.lanes[dst].unit.uid,uid);assert(b.player.lanes[dst].unit.ready);
  assert.equal(b.player.lanes.filter(x=>x.unit?.uid===uid).length,1);
  assert.equal(b.player.lanes[0].support?.uid,'ally-back');assert.equal(b.cpu.lanes[1].support?.uid,'enemy-back');
 };
 for(const [key,cond,action,odd,cost] of cases){
  const id='MTCG_EVENT_'+key,d=catalog.get(id),seed=48001+result.size;
  assert.equal(d.effect,'EVENT_MOVE');assert.equal(d.spCost,cost);assert.equal(d.effectProgram.resetRule,'ONCE_PER_BATTLE');
  assert(d.effectProgram.steps.some(s=>s.action==='MOVE'&&s.target==='SELF'&&s.condition===cond));
  assert(d.effectProgram.steps.some(s=>s.action===action&&(odd?s.condition==='ODD_TURN':true)));
  assert.deepEqual(d.rulesText,reviewedRules[id]);assert.match(d.rulesText.jp,/1回だけ.*左優先/);assert.match(d.rulesText.en,/one lane.*left first/);
  const b=o=>make(d,seed,o);
  const left=ok(b({}),1);onBoard(left,0);assert.equal(left.player.lanes[1].unit,null);
  const right=ok(b({block:[0]}),1);onBoard(right,2);assert.equal(right.player.lanes[1].unit,null);
  const fromLeft=ok(b({source:0}),0);onBoard(fromLeft,1);assert.equal(fromLeft.player.lanes[0].unit,null);
  const fromRight=ok(b({source:2}),2);onBoard(fromRight,1);assert.equal(fromRight.player.lanes[2].unit,null);
  const even=ok(b({turn:2}),1);
  const atCost=ok(b({sp:cost}),1);
  assert.equal(atCost.player.sp,action==='GAIN_SP'?1:0);
  const beforeFailure={};
  for(const [name,opts,lane] of [['full',{block:[0,2]},1],['edgeOnlyFarEmpty',{source:0,block:[1]},0],['noUnit',{empty:true},1],['noSP',{sp:cost-1},1]]){
   const x=b(opts),prior=structuredClone(x),r=perform(x,lane);
   assert.equal(r.ok,false);assert.deepEqual(r.battle,prior);assert.deepEqual(x,prior);
   beforeFailure[name]={message:r.message,sp:x.player.sp,hand:x.player.hand};
  }
  const copy=ok(left,0);onBoard(copy,1);assert.deepEqual(mem(copy,d),mem(left,d));
  assert.equal(copy.player.sp,left.player.sp-cost);
  const nextTurn=structuredClone(copy);nextTurn.turnNumber=3;nextTurn.player.sp=7;nextTurn.player.hand=[d.id];
  const next=ok(nextTurn,1);onBoard(next,0);assert.deepEqual(mem(next,d),mem(left,d));
  const stunIn=b({});stunIn.player.lanes[1].unit.stunned=true;
  const stunOut=ok(stunIn,1);onBoard(stunOut,0);
  assert.equal(stunOut.player.lanes[0].unit.stunned,true);
  assert.equal(engine.attackPlacementLane(stunOut,'player',0).ok,false);
  const attack=engine.attackPlacementLane(left,'player',0);
  assert(attack.ok);assert.equal(attack.battle.player.lanes[0].unit?.ready??false,false);
  const cpuBoard=structuredClone(left);cpuBoard.turn='CPU';cpuBoard.cpu.hand=[d.id];
  cpuBoard.cpu.lanes[0].unit=null;cpuBoard.cpu.lanes[1].unit=unit('cpu-mover');
  const other=perform(cpuBoard,1,'cpu');assert(other.ok,other.message);
  assert.equal(other.battle.cpu.lanes[0].unit.uid,'cpu-mover');assert(used(other.battle,d,'cpu'));
  if(odd){assert(used(left,d));assert(!used(even,d));}else{assert(used(left,d));assert(used(even,d));}
  const extras={};
  if(action==='GAIN_SP'){
   assert.equal(left.player.sp,8-cost);assert.equal(even.player.sp,(odd?7:8)-cost);
  }
  if(key==='SANSU_CHART'){
   assert.equal(left.cpu.life,19);assert.equal(even.cpu.life,20);assert.equal(copy.cpu.life,19);
  }
  if(key==='SYAKAI_LAW'){
   assert.deepEqual(left.cpu.lanes.map(l=>l.unit?.stunned??null),[true,null,true]);
   assert.deepEqual(even.cpu.lanes.map(l=>l.unit?.stunned??null),[false,null,false]);
   const noTarget=ok(b({noEnemy:true}),1);assert(!used(noTarget,d));extras.noEnemy=snap(noTarget,d);
  }
  if(key==='KOKUGO_BUNPO'){
   assert.deepEqual(left.cpu.lanes.map(l=>l.unit?.health??null),[2,null,3]);
   assert.deepEqual(fromLeft.cpu.lanes.map(l=>l.unit?.health??null),[2,null,3]);
   assert.deepEqual(copy.cpu.lanes.map(l=>l.unit?.health??null),[2,null,3]);
   const noTarget=ok(b({noEnemy:true}),1);assert(!used(noTarget,d));extras.noEnemy=snap(noTarget,d);
   const shields=b({});shields.cpu.lanes[0].unit.shield=1;
   const shield=ok(shields,1);assert.equal(shield.cpu.lanes[0].unit.shield,0);assert.equal(shield.cpu.lanes[0].unit.health,3);
   assert(!used(shield,d));extras.shieldOnly=snap(shield,d);
  }
  if(key==='RIKA_PHOTOSYNTHESIS'){
   assert.deepEqual(right.player.lanes.map(l=>l.unit?.shield??null),[1,null,1]);
   assert.equal(fromLeft.player.lanes[1].unit.shield,1);assert.equal(copy.player.lanes[1].unit.shield,1);
  }
  if(key==='SYAKAI_NEWS'){
   assert.deepEqual(right.player.lanes.map(l=>l.unit?.health??null),[4,null,3]);
   assert.equal(fromLeft.player.lanes[1].unit.health,4);assert.equal(copy.player.lanes[1].unit.health,4);
   const z=b({block:[0]});z.player.lanes[0].unit.health=engine.getUnitMaxHealth(z.player.lanes[0],0);
   const max=ok(z,1);assert.equal(max.player.lanes[0].unit.health,z.player.lanes[0].unit.health);assert(!used(max,d));extras.fullHealth=snap(max,d);
  }
  const testId='WAVE10_MOVE_'+key;
  result.set(testId,id);observations.push({testId,cardId:id,seed,states:{left:snap(left,d),right:snap(right,d),fromLeft:snap(fromLeft,d),fromRight:snap(fromRight,d),even:snap(even,d),atCost:snap(atCost,d),sameCopy:snap(copy,d),laterTurn:snap(next,d),stunOut:snap(stunOut,d),didAttack:snap(attack.battle,d),otherSide:snap(other.battle,d),...extras},declines:beforeFailure});
 }
 return {result,observations};
}
