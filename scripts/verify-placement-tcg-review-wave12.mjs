import assert from 'node:assert/strict';
const list=[
 ['KOKUGO_GOKAN',2,1,2],['KOKUGO_RITOKU',4,1,1],['SANSU_COMPASS',2,2,1],['SANSU_AREA',4,2,2],
 ['RIKA_MAGNET',2,1,1],['RIKA_GRAVITY',4,2,1],['SYAKAI_COIN',2,1,2],['SYAKAI_CASTLE',4,1,1],
 ['PE_SOCCER',4,2,2],['RIKA_BACTERIA',2,3,0],['PE_DASH',4,4,0],['PE_HORIZONTAL_BAR',2,4,0],
];
export function verifyReviewWave12(e,catalog,starters,rules){
 const result=new Map(),observations=[];
 const unitId='MTCG_ELEMENTARY_ENEMY_010',supportId='MTCG_SUPPORT_MELOS_TRUST';
 const pile=[unitId,supportId,'MTCG_ELEMENTARY_HERO_WARRIOR','MTCG_ELEMENTARY_HERO_CARETAKER',unitId,supportId];
 const unit=uid=>({uid,cardId:unitId,health:12,healthBonus:20,attackBonus:0,shield:0,ready:false,stunned:false});
 const points=b=>b.player.lanes.map(l=>l.unit?l.unit.timedAttackBonuses?.reduce((a,t)=>a+t.amount,0)??0:null);
 const support=b=>b.cpu.lanes.map(l=>l.support?.durability??null);
 const life=b=>[b.player.life,b.cpu.life];
 for(const [suffix,cost,value,span] of list){
  const id='MTCG_EVENT_'+suffix,d=catalog.get(id),seed=48201+result.size,draw=!span;
  assert.equal(d.spCost,cost);assert.equal(d.effect,draw?'EVENT_DRAW':'EVENT_BUFF');assert.equal(d.effectProgram.resetRule,'ONCE_PER_BATTLE');assert.deepEqual(d.rulesText,rules[id]);
  const b=(o={})=>{
   const x=e.createPlacementBattle(starters[d.edition],0,seed);
   for(const s of [x.player,x.cpu])Object.assign(s,{lanes:Array.from({length:3},()=>({unit:null,support:null})),hand:[],deck:[],discard:[],sp:8,maxSp:8,life:20});
   x.turnNumber=o.turn??1;x.player.hand=[id,...(o.hand??[])];x.player.deck=[...(o.deck??pile)];x.player.sp=o.sp??8;x.player.life=o.life??10;x.cpu.sp=o.enemySp??0;
   for(const i of o.own??[0,1])x.player.lanes[i].unit=unit('p'+i);
   for(const i of o.enemy??[0,2])x.cpu.lanes[i].unit=unit('e'+i);
   for(const [i,durability] of [[0,3],[2,1]])x.cpu.lanes[i].support={uid:'s'+i,cardId:supportId,durability};
   return x;
  };
  const play=(x,l)=>e.playPlacementCard(x,'player',0,l);
  const ok=(x,l)=>{const t=play(x,l);assert(t.ok,t.message);return t.battle;};
  const memory=x=>Object.fromEntries(Object.entries(x.effectMemory).filter(([k])=>k.startsWith(d.effectProgram.memoryKey+':')));
  const used=x=>Object.keys(memory(x)).some(k=>k.endsWith(':used'));
  const snap=x=>({hand:x.player.hand,life:life(x),sp:x.player.sp,own:x.player.lanes.map(l=>l.unit&&[l.unit.uid,l.unit.health,l.unit.healthBonus,l.unit.attackBonus,l.unit.shield,l.unit.timedAttackBonuses??[]]),opponentSupport:support(x),memory:memory(x),turn:x.turnNumber,log:x.log.slice(0,4)});
  const state=ok(b(),1);assert(used(state));assert.equal(state.player.sp,8-cost);
  const second=structuredClone(state);second.player.hand=[id];second.player.deck=[...pile];
  const again=ok(second,1);assert.deepEqual(memory(again),memory(state));
  const evidence={positive:snap(state),secondCopy:snap(again)},declines={};
  for(const [label,opts,l] of [['outside',{},3],['lowSP',{sp:cost-1},1],...(draw?[]:[['emptyAlly',{},2]])]){
   const x=b(opts),pristine=structuredClone(x),r=play(x,l);assert(!r.ok);assert.deepEqual(r.battle,pristine);assert.deepEqual(x,pristine);declines[label]=r.message;
  }
  const t=(label,o,l=1)=>{const x=ok(b(o),l);evidence[label]=snap(x);return x;};
  if(draw){
   assert.deepEqual(state.player.hand,pile.slice(0,value)); assert.deepEqual(again.player.hand,pile.slice(0,2));
   const cap=t('handLimit',{hand:Array(8).fill(supportId)});assert.equal(cap.player.hand.length,9);assert.equal(cap.player.hand.at(-1),pile[0]);
   assert.deepEqual(t('emptyBoard',{own:[]}).player.hand,pile.slice(0,value));assert.deepEqual(t('emptyDeck',{deck:[]}).player.hand,[id]);
   assert.equal(used(cap),suffix!=='PE_HORIZONTAL_BAR');
  }else{
   assert.deepEqual(points(state),[value,value,null]);assert.equal(state.player.lanes[1].unit.health,14);assert.equal(state.player.lanes[1].unit.healthBonus,22);
   assert.equal(state.player.lanes[1].unit.attackBonus,2);assert.equal(state.player.lanes[0].unit.attackBonus,0);assert.equal(again.player.lanes[1].unit.attackBonus,4);assert.deepEqual(points(again),points(state));
   const next=e.runCpuTurn(e.endPlayerTurn(state)),later=e.runCpuTurn(e.endPlayerTurn(next));evidence.nextOwn=snap(next);evidence.laterOwn=snap(later);
   assert.deepEqual(points(next),span===2?[value,value,null]:[0,0,null]);assert.deepEqual(points(later),[0,0,null]);assert.equal(later.player.lanes[1].unit.attackBonus,2);
  }
  switch(suffix){
   case 'KOKUGO_GOKAN':assert(!used(t('lifeAboveHalf',{life:11})));break;
   case 'KOKUGO_RITOKU':assert.deepEqual(support(t('noEnemyUnits',{enemy:[]})),[2,null,null]);break;
   case 'SANSU_COMPASS':
    assert.deepEqual(points(t('enemyOnly',{enemySp:6})),[1,1,null]);assert.deepEqual(points(t('spOnly',{enemy:[]})),[1,1,null]);assert(!used(t('neither',{enemySp:6,enemy:[]})));break;
   case 'SANSU_AREA':assert(!used(t('even',{turn:2})));break;
   case 'RIKA_MAGNET':{const x=t('chooseLeft',{},0);assert.equal(x.player.lanes[0].unit.shield,1);assert.equal(x.player.lanes[1].unit.shield,0);break;}
   case 'RIKA_GRAVITY':
    assert.deepEqual(life(state),[11,19]);assert.deepEqual(life(t('spTie',{enemySp:4})),[10,20]);{const x=t('drainOnly',{enemy:[]});assert.deepEqual(points(x),[0,0,null]);assert.deepEqual(life(x),[11,19]);}break;
   case 'SYAKAI_COIN':assert(!used(t('onlyEnemySupport',{enemy:[]})));break;
   case 'SYAKAI_CASTLE':assert.deepEqual(state.player.hand,[pile[0]]);assert.equal(t('handLimit',{hand:Array(8).fill(supportId)}).player.hand.length,9);break;
   case 'PE_SOCCER':assert(!used(t('spTie',{enemySp:4})));assert.deepEqual(points(t('spOneMore',{enemySp:3})),[2,2,null]);break;
   case 'RIKA_BACTERIA':assert.deepEqual(t('edge',{},0).player.hand,pile.slice(0,2));break;
   case 'PE_DASH':assert.deepEqual(t('lifeAboveHalf',{life:11}).player.hand,pile.slice(0,2));break;
   case 'PE_HORIZONTAL_BAR':assert.deepEqual(t('fullLanes',{own:[0,1,2]}).player.hand,pile.slice(0,3));break;
  }
  const testId='WAVE12_GROWTH_'+suffix;result.set(testId,id);observations.push({testId,cardId:id,seed,states:evidence,declines});
 }
 return {result,observations};
}
