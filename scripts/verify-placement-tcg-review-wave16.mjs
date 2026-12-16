import assert from 'node:assert/strict';
export const wave16=[
 ['MINE_BLAST_G','HEALTH_AURA',2],['RASHOMON','TURN_HEAL',1],['KUMO_NO_ITO_D','DAMAGE_WARD',2],
 ['OSAMU_NIGHT','DRAW_ON_DEFEAT',1],['GOSHI_REVENGE','ATTACK_AURA',2],['KOKORO_SOSEKI','HEALTH_AURA',1],
 ['BOTCHAN','TURN_HEAL',2],['WAGAHAI_NEKO','DAMAGE_WARD',1],['DOKKO_CHAN','DRAW_ON_DEFEAT',2],
 ['KITSUNE_NO_MADO','ATTACK_AURA',1],['KACHIKACHI_YAMA','HEALTH_AURA',2],['URASHIMA_TARO','TURN_HEAL',1],
 ['MOMOTARO','DAMAGE_WARD',2],['KAGUYA_HIME','DRAW_ON_DEFEAT',1],['HANASAKA_JIISAN','ATTACK_AURA',2]
];
export function verifyReviewWave16(engine,catalog,starters,rules){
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
 for(const [name,legacy,amount] of wave16){
  const id='MTCG_SUPPORT_'+name, d=catalog.get(id),seed=48601+outcome.size;
  assert.equal(d.effect,legacy);assert.equal(d.amount,amount);
  assert.equal(d.effectProgram.trigger,'TURN_END');assert.equal(d.effectProgram.resetRule,'ONCE_PER_TURN');
  assert.deepEqual(d.rulesText,rules[id]);
  const mk=(o={})=>{
   const x=engine.createPlacementBattle(starters[d.edition],0,seed);
   for(const s of [x.player,x.cpu])Object.assign(s,{lanes:Array.from({length:3},()=>({unit:null,support:null})),hand:[],deck:[],discard:[],sp:4,maxSp:5,life:20});
   x.turn='PLAYER';x.turnNumber=o.turn??1;x.player.sp=o.sp??6;x.cpu.sp=o.enemySP??4;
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
  assert(Object.values(memory(base)).includes(2),'owner-turn stamp for turn 1, not CPU stamp');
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
  const marker=['MINE_BLAST_G','OSAMU_NIGHT','BOTCHAN','KITSUNE_NO_MADO','MOMOTARO'].includes(name);
  if(marker){
   assert.deepEqual(marks(base),[1]);
   const even=test('freshEven',{turn:2});
   assert(!used(even));assert.deepEqual(marks(even),[]);
   const prior=structuredClone(turn2);
   prior.player.hand=[];prior.player.deck=[...pile];
   const repeat=engine.endPlayerTurn(prior);assert.equal(fires(repeat),2,'same physical card retains its mark even on even turn');assert.deepEqual(marks(repeat),[1]);
   const replace=structuredClone(prior);replace.player.lanes[1].support=null;replace.player.hand=[id];replace.player.sp=8;
   const replacement=engine.playPlacementCard(replace,'player',0,1);assert(replacement.ok,replacement.message);
   const neither=engine.endPlayerTurn(replacement.battle);
   assert.equal(fires(neither),1,'same ID new individual does not inherit old mark');assert.notEqual(neither.player.lanes[1].support.uid,base.player.lanes[1].support.uid);
   audit.evenWithMark=snap(repeat);audit.replacementEven=snap(neither);
   switch(name){
    case 'MINE_BLAST_G':assert.deepEqual(th(repeat),[4,4,null]);assert.deepEqual(th(neither),[2,2,null]);break;
    case 'OSAMU_NIGHT':draws(repeat,[uid]);draws(neither,[]);break;
    case 'BOTCHAN':assert.deepEqual(hp(repeat.player),[8,10,null]);assert.deepEqual(hp(neither.player),[6,8,null]);break;
    case 'KITSUNE_NO_MADO':assert.deepEqual(ta(repeat),[2,2,null]);assert.deepEqual(ta(neither),[1,1,null]);break;
    case 'MOMOTARO':assert.deepEqual(hp(repeat.cpu),[11,null,11]);assert.deepEqual(hp(neither.cpu),[13,null,13]);break;
   }
  }
  switch(name){
   case 'MINE_BLAST_G':
    assert.deepEqual(th(base),[2,2,null]);assert.deepEqual(hp(base.player),[6,6,null]);
    {const x=test('noAllyStillMarks',{own:[]});assert.deepEqual(marks(x),[1]);assert.deepEqual(th(x),[null,null,null]);}
    break;
   case 'RASHOMON':
    assert.deepEqual(hp(base.player),[4,5,null]);assert.deepEqual(sh(base.player),[1,0,null]);
    {const x=test('evenOnlyShield',{turn:2,own:[1]});assert.deepEqual(hp(x.player),[null,4,null]);assert.deepEqual(sh(x.player),[null,1,null]);}
    assert(!used(test('noAllies',{own:[]})));break;
   case 'KUMO_NO_ITO_D':
    assert.deepEqual(ds(base.cpu),[1,null,3]);assert.deepEqual(sh(base.player),[1,0,null]);
    {const x=test('tieOnlyShield',{enemySP:6,own:[1]});assert.deepEqual(ds(x.cpu),[3,null,3]);assert.deepEqual(sh(x.player),[null,1,null]);}
    {const x=test('fullBoardOnlyBreak',{own:[0,1,2],rivals:[0,0,2]});assert.deepEqual(ds(x.cpu),[null,null,null]);assert.deepEqual(sh(x.player),[0,0,0]);assert.deepEqual(x.cpu.hand,[rival]);}
    assert(!used(test('noTargets',{own:[],rivals:[0,0,0]})));break;
   case 'OSAMU_NIGHT':
    draws(base,[uid]);assert.deepEqual(marks(test('emptyDeckStillMarks',{deck:[]})),[1]);
    {const x=test('fullHandStillMarks',{hand:Array(9).fill(handId)});draws(x,Array(9).fill(handId));assert.deepEqual(marks(x),[1]);}
    break;
   case 'GOSHI_REVENGE':
    assert.deepEqual(ta(base),[0,2,null]);assert.deepEqual(sh(base.player),[1,0,null]);
    assert.deepEqual(ta(test('evenOnlyShield',{turn:2})),[0,0,null]);
    {const x=test('ownUnitOnlyOtherLane',{lane:2});assert.deepEqual(ta(x),[0,0,null]);assert.deepEqual(sh(x.player),[1,0,null]);}
    assert(!used(test('noAllies',{own:[]})));break;
   case 'KOKORO_SOSEKI':
    assert.deepEqual(th(base),[1,0,null]);draws(base,[uid]);
    {const x=test('spTieOnlyDraw',{enemySP:6});assert.deepEqual(th(x),[0,0,null]);draws(x,[uid]);}
    {const x=test('fullLanesOnlyHealth',{own:[0,1,2]});assert.deepEqual(th(x),[1,0,0]);draws(x,[]);}
    {const x=test('noAllyStillDraws',{own:[]});draws(x,[uid]);}
    assert(!used(test('fullTieNeither',{own:[0,1,2],enemySP:6})));break;
   case 'BOTCHAN':
    assert.deepEqual(hp(base.player),[6,6,null]);assert.deepEqual(marks(test('noAlliesStillMarks',{own:[]})),[1]);
    assert.deepEqual(hp(test('leftFullOtherStillHeals',{full:[0]}).player).slice(1),[6,null]);break;
   case 'WAGAHAI_NEKO':
    assert.deepEqual(sh(base.player),[0,1,null]);assert.deepEqual(hp(base.cpu),[14,null,15]);
    {const x=test('evenEnemyRight',{turn:2,enemies:[2]});assert.deepEqual(sh(x.player),[0,0,null]);assert.deepEqual(hp(x.cpu),[null,null,14]);}
    {const x=test('shieldWithoutEnemy',{enemies:[]});assert.deepEqual(sh(x.player),[0,1,null]);}
    assert(!used(test('noAlliesNoSignal',{own:[]})));break;
   case 'DOKKO_CHAN':
    draws(base,pile.slice(0,2));assert.equal(base.player.sp,7);
    {const x=test('spTieOnlyEnergy',{enemySP:6});draws(x,[]);assert.equal(x.player.sp,7);}
    {const x=test('fullBoardOnlyDraw',{own:[0,1,2]});draws(x,pile.slice(0,2));assert.equal(x.player.sp,6);}
    {const x=test('capNoTarget',{sp:8,enemySP:8,hand:Array(9).fill(handId)});assert(!used(x));assert.equal(x.player.sp,8);}
    break;
   case 'KITSUNE_NO_MADO':
    assert.deepEqual(ta(base),[1,1,null]);assert.deepEqual(marks(test('oddNoAlly',{own:[]})),[1]);break;
   case 'KACHIKACHI_YAMA':
    assert.deepEqual(th(base),[0,2,null]);assert.deepEqual(hp(base.player),[5,6,null]);
    {const x=test('evenOnlyHeal',{turn:2,own:[1]});assert.deepEqual(th(x),[null,0,null]);assert.deepEqual(hp(x.player),[null,5,null]);}
    {const x=test('leftFullDoesNotRetarget',{full:[0]});assert.deepEqual(hp(x.player).slice(1),[6,null]);}
    assert(!used(test('noAllies',{own:[]})));break;
   case 'URASHIMA_TARO':
    assert.deepEqual(hp(base.player),[5,4,null]);assert.equal(base.player.sp,7);
    {const x=test('spTieOnlyEnergy',{enemySP:6});assert.deepEqual(hp(x.player),[4,4,null]);assert.equal(x.player.sp,7);}
    {const x=test('noAllyStillEnergy',{own:[]});assert.equal(x.player.sp,7);}
    assert(!used(test('spCapNoAllies',{own:[],sp:8,enemySP:8})));break;
   case 'MOMOTARO':
    assert.deepEqual(hp(base.cpu),[13,null,13]);
    {const x=test('noEnemiesStillMarks',{enemies:[]});assert.deepEqual(marks(x),[1]);assert.deepEqual(hp(x.cpu),[null,null,null]);}
    break;
   case 'KAGUYA_HIME':
    draws(base,[uid]);assert.deepEqual(hp(base.player),[5,4,null]);
    {const x=test('evenOnlyHeal',{turn:2,own:[1]});draws(x,[]);assert.deepEqual(hp(x.player),[null,5,null]);}
    {const x=test('noAllyStillDraws',{own:[]});draws(x,[uid]);}
    assert(!used(test('evenNoAlly',{turn:2,own:[]})));break;
   case 'HANASAKA_JIISAN':
    assert.deepEqual(ta(base),[2,0,null]);assert.deepEqual(ds(base.cpu),[2,null,3]);
    {const x=test('tieOnlyBreak',{enemySP:6,rivals:[0,0,1]});assert.deepEqual(ta(x),[0,0,null]);assert.deepEqual(ds(x.cpu),[null,null,null]);}
    {const x=test('fullOnlyAttack',{own:[0,1,2]});assert.deepEqual(ta(x),[2,0,0]);assert.deepEqual(ds(x.cpu),[3,null,3]);}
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
  const testId='WAVE16_END_'+name;outcome.set(testId,id);observations.push({cardId:id,testId,seed,checks:audit});
 }
 return {result:outcome,observations};
}
