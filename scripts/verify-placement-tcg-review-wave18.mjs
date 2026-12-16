import assert from 'node:assert/strict';
export const wave18=[
 ['ELEMENTARY',1,'REGEN'],['ELEMENTARY',19,'DEPLOY_DAMAGE'],['ELEMENTARY',25,'SUPPORT_BOND'],
 ['ELEMENTARY',40,'RUSH'],['ELEMENTARY',60,'RUSH'],['ELEMENTARY',109,'DEPLOY_DAMAGE'],
 ['HIGH_SCHOOL',4,'CENTER_POWER'],['HIGH_SCHOOL',8,'DIRECT_HEAL'],['HIGH_SCHOOL',20,'DEPLOY_DAMAGE'],
 ['HIGH_SCHOOL',31,'RUSH'],['HIGH_SCHOOL',45,'KILL_DRAW'],['HIGH_SCHOOL',61,'RUSH'],
 ['HIGH_SCHOOL',68,'DIRECT_HEAL'],['HIGH_SCHOOL',75,'KILL_DRAW'],['HIGH_SCHOOL',88,'DIRECT_HEAL'],
];
export function verifyReviewWave18(engine,catalog,starters,rules){
 const result=new Map(),observations=[];
 const uid='MTCG_ELEMENTARY_ENEMY_010',support='MTCG_SUPPORT_MELOS_TRUST';
 const pile=[uid,support,'MTCG_ELEMENTARY_HERO_WARRIOR'],held='MTCG_ELEMENTARY_HERO_CARETAKER';
 const unit=(id,cardId=uid,health=14)=>({uid:id,cardId,health,healthBonus:24,attackBonus:0,shield:0,ready:true,stunned:false});
 const ds=x=>x.cpu.lanes.map(l=>l.support?.durability??null);
 const hs=x=>x.cpu.lanes.map(l=>l.unit?.health??null);
 const stun=x=>x.cpu.lanes.map(l=>l.unit?.stunned??null);
 const draw=(x,expected)=>assert.deepEqual(x.player.hand,expected);
 for(const [edition,index,legacy] of wave18){
  const tag=edition+'_'+String(index).padStart(3,'0'), id='MTCG_'+tag.replace(/_(\d+)$/,'_ENEMY_$1');
  const d=catalog.get(id),seed=48801+result.size;
  assert.equal(d.effect,legacy);assert.equal(d.effectProgram.trigger,'DIRECT_ATTACK');assert.equal(d.effectProgram.resetRule,'ONCE_PER_TURN');
  assert.deepEqual(d.rulesText,rules[id]);
  const mk=(o={})=>{
   const x=engine.createPlacementBattle(starters[d.edition],0,seed);
   for(const s of [x.player,x.cpu])Object.assign(s,{lanes:Array.from({length:3},()=>({unit:null,support:null})),hand:[],deck:[],discard:[],sp:4,maxSp:5,life:20});
   const l=o.lane??1;x.turn='PLAYER';x.turnNumber=o.turn??1;x.player.life=o.life??9;
   x.player.sp=o.sp??6;x.cpu.sp=o.enemySp??4;x.player.hand=[...(o.hand??[])];x.player.deck=[...(o.deck??pile)];
   x.player.lanes[l].unit=unit('attacking-instance',id,4);
   for(const i of o.allies??[0])if(i!==l)x.player.lanes[i].unit=unit('ally-'+i);
   for(const i of o.enemies??[0,2])if(i!==l)x.cpu.lanes[i].unit=unit('enemy-'+i);
   if(o.defender)x.cpu.lanes[l].unit=unit('defender',uid,o.defender);
   for(const [i,durability] of (o.supports??[3,3,3]).entries())if(durability)x.cpu.lanes[i].support={uid:'s'+i,cardId:support,durability};
   return x;
  };
  const memory=x=>Object.fromEntries(Object.entries(x.effectMemory).filter(([k])=>k.startsWith(d.effectProgram.memoryKey+':')));
  const fires=x=>x.log.filter(v=>v===d.name+'：固有効果').length;
  const used=x=>fires(x)>0;
  const timed=(x,l,k)=>x.player.lanes[l].unit?.[k]?.reduce((n,r)=>n+r.amount,0)??0;
  const th=(x,l=1)=>timed(x,l,'timedHealthBonuses'),ta=(x,l=1)=>timed(x,l,'timedAttackBonuses');
  const extraLife=x=>20-x.cpu.life-x.lastAction.amount;
  const audit={};
  const snap=(x,l)=>({turn:x.turn,turnNumber:x.turnNumber,direct:x.lastAction?.direct,attack:x.lastAction?.amount,life:[x.player.life,x.cpu.life],sp:[x.player.sp,x.cpu.sp],own:x.player.lanes[l].unit,enemyHealth:hs(x),enemyStun:stun(x),enemySupport:ds(x),hand:x.player.hand,discard:x.player.discard,memory:memory(x),log:x.log.slice(0,6)});
  const hit=(k,x,l=1)=>{
   const orig=structuredClone(x),r=engine.attackPlacementLane(x,'player',l);
   assert(r.ok,r.message);assert.deepEqual(x,orig);audit[k]=snap(r.battle,l);return r.battle;
  };
  const q=(k,o={})=>hit(k,mk(o),o.lane??1);
  const base=q('positive');assert(used(base),tag);assert.equal(base.lastAction.direct,true);
  assert.equal(base.player.lanes[1].unit.ready,false);assert.equal(fires(base),1);
  const refuse=structuredClone(base),r=engine.attackPlacementLane(refuse,'player',1);assert(!r.ok);assert.deepEqual(refuse,base);assert.deepEqual(r.battle,base);audit.exhaustedAttackRejected={message:r.message};
  const blocked=q('blockedByUnit',{defender:20});assert.equal(blocked.lastAction.direct,false);assert(!used(blocked));assert.deepEqual(memory(blocked),{});assert.equal(blocked.cpu.life,20);
  const replay=structuredClone(base);replay.player.lanes[1].unit.ready=true;
  const same=hit('sameUidSameTurn',replay);assert.equal(fires(same),1);assert.deepEqual(memory(same),memory(base));
  const retry=engine.endPlayerTurn(base);retry.cpu.hand=[];retry.cpu.deck=[];for(const l of retry.cpu.lanes)if(l.unit)l.unit.ready=false;
  assert.equal(ta(retry),ta(base));assert.equal(th(retry),th(base));audit.temporaryOnOpponentTurn=snap(retry,1);
  const next=engine.runCpuTurn(retry);assert.equal(next.turnNumber,2);
  assert.equal(next.player.lanes[1].unit.uid,base.player.lanes[1].unit.uid);assert(next.player.lanes[1].unit.ready);
  assert.equal(ta(next),0);assert.equal(th(next),0);audit.nextStartExpiry=snap(next,1);
  // On turn 2 use control conditions that re-trigger each individual program.
  next.player.life=9;next.player.sp=6;next.cpu.sp=4;next.player.hand=[];next.player.deck=[...pile];
  const again=hit('nextOwnerDirect',next);assert.equal(fires(again),2,tag);
  switch(tag){
   case 'ELEMENTARY_001':
    assert.equal(extraLife(base),1);assert.equal(base.player.life,10);assert.equal(base.player.sp,7);
    {const x=q('drainBeforeHalfCheck',{life:10});assert.equal(x.player.life,11);assert.equal(x.player.sp,6);}
    {const x=q('spCap',{sp:8});assert.equal(x.player.sp,8);}
    assert.equal(engine.endPlayerTurn(base).player.lanes[1].unit.health,5);break;
   case 'ELEMENTARY_019':
    assert.deepEqual(stun(base),[true,null,true]);draw(base,[uid]);
    {const x=q('noEnemyUnitStillDraws',{enemies:[]});draw(x,[uid]);assert.deepEqual(stun(x),[null,null,null]);}
    {const x=q('edgeOnlyStuns',{lane:0});draw(x,[]);assert.deepEqual(stun(x),[null,null,true]);}
    assert(!used(q('edgeNoEnemy',{lane:0,enemies:[]})));break;
   case 'ELEMENTARY_025':
    assert.equal(ta(base),1);assert.equal(base.player.sp,7);
    {const x=q('aboveOnlyCenterSP',{life:11});assert.equal(ta(x),0);assert.equal(x.player.sp,7);}
    assert(!used(q('edgeAbove',{lane:2,life:11})));
    {const x=mk(),no=engine.getUnitAttack(x.player.lanes[1],1);x.player.lanes[1].support={uid:'friendly',cardId:support,durability:2};assert.equal(engine.getUnitAttack(x.player.lanes[1],1)-no,1);}
    break;
   case 'ELEMENTARY_040':
    assert.equal(extraLife(base),1);assert.equal(base.player.life,10);draw(base,[uid]);
    {const x=q('aboveOnlyDraw',{life:11});assert.equal(extraLife(x),0);draw(x,[uid]);}
    {const x=q('exactHalfEvenSp',{life:10,enemySp:6});assert.equal(x.player.life,11);draw(x,[]);}
    assert(!used(q('aboveTie',{life:11,enemySp:6})));break;
   case 'ELEMENTARY_060':
    assert.deepEqual(stun(base),[true,null,true]);draw(base,[uid]);
    {const x=q('edgeOnlyDraw',{lane:0});draw(x,[uid]);assert.deepEqual(stun(x),[null,null,false]);}
    {const x=q('aboveOnlyStun',{life:11});draw(x,[]);assert.deepEqual(stun(x),[true,null,true]);}
    assert(!used(q('aboveNoTargets',{life:11,enemies:[]})));break;
   case 'ELEMENTARY_109':
    assert.equal(th(base),1);assert.equal(base.player.lanes[1].unit.health,5);draw(base,[uid]);
    {const x=q('centerNoEnemy',{enemies:[]});draw(x,[]);assert.equal(th(x),1);}
    {const x=q('edgeOnlyDraw',{lane:0});draw(x,[uid]);assert.equal(th(x,0),0);}
    assert(!used(q('edgeNoTargets',{lane:0,enemies:[]})));break;
   case 'HIGH_SCHOOL_004':
    draw(base,[uid]);assert.deepEqual(hs(base),[13,null,14]);
    {const x=q('evenOnlyDrawRight',{turn:2,enemies:[2]});draw(x,[uid]);assert.deepEqual(hs(x),[null,null,14]);}
    {const x=q('oddRightOnly',{enemies:[2]});assert.deepEqual(hs(x),[null,null,13]);}
    assert(!used(q('enemySupportIsNotEnemyUnit',{enemies:[]})));
    {const a=mk(),l=a.player.lanes[1];assert.equal(engine.getUnitAttack(l,1)-engine.getUnitAttack(l,0),1);assert.equal(engine.getUnitMaxHealth(l,1)-engine.getUnitMaxHealth(l,0),1);}
    break;
   case 'HIGH_SCHOOL_008':
    assert.equal(extraLife(base),2);assert.equal(base.player.life,12);assert.equal(ta(base),0);
    {const x=q('healsToHalfBeforeBuff',{enemySp:6,life:9});assert.equal(x.player.life,10);assert.equal(ta(x),2);}
    {const x=q('drainsAboveHalfBeforeBuff',{life:8});assert.equal(x.player.life,11);assert.equal(ta(x),0);}
    {const x=q('bothApplyBelowHalf',{life:7});assert.equal(x.player.life,10);assert.equal(ta(x),2);}
    assert(!used(q('baseHealOnly',{enemySp:6,life:10})));break;
   case 'HIGH_SCHOOL_020':
    draw(base,[uid]);assert.deepEqual(base.player.discard,[support]);
    {const x=q('tieDiscardsOld',{enemySp:6,hand:[held,support]});draw(x,[held]);assert.deepEqual(x.player.discard,[support]);}
    {const x=q('fullFrontOnlyDraw',{allies:[0,2]});draw(x,pile.slice(0,2));assert.deepEqual(x.player.discard,[]);}
    assert(!used(q('tieAndEmptyHand',{enemySp:6})));break;
   case 'HIGH_SCHOOL_031':
    assert.equal(extraLife(base),2);assert.equal(base.player.life,11);draw(base,pile.slice(0,2));
    {const x=q('edgeOnlyDraw',{lane:2});assert.equal(extraLife(x),0);draw(x,pile.slice(0,2));}
    {const x=q('centerOnlyDrain',{enemySp:6});assert.equal(extraLife(x),2);draw(x,[]);}
    assert(!used(q('edgeTie',{lane:2,enemySp:6})));break;
   case 'HIGH_SCHOOL_045':
    draw(base,[uid]);assert.equal(base.player.sp,7);
    {const x=q('spTieDoesNotRedrawAfterGain',{enemySp:6});draw(x,[]);assert.equal(x.player.sp,7);}
    {const x=q('fullFrontOnlyDraw',{allies:[0,2]});draw(x,[uid]);assert.equal(x.player.sp,6);}
    assert(!used(q('cappedAndEmptyDeck',{sp:8,enemySp:8,deck:[]})));break;
   case 'HIGH_SCHOOL_061':
    assert.deepEqual(stun(base),[true,null,true]);draw(base,[uid]);
    {const x=q('equalOnlyDraw',{enemySp:6});assert.deepEqual(stun(x),[false,null,false]);draw(x,[uid]);}
    {const x=q('aboveOnlyStun',{life:11});assert.deepEqual(stun(x),[true,null,true]);draw(x,[]);}
    assert(!used(q('noTargetsAbove',{life:11,enemies:[]})));break;
   case 'HIGH_SCHOOL_068':
    assert.deepEqual(ds(base),[2,3,3]);draw(base,[uid]);assert.equal(base.player.life,10);
    {const x=q('centerEnemySupportAlone',{enemies:[]});assert.deepEqual(ds(x),[3,3,3]);draw(x,[uid]);}
    {const x=q('edgeOnlyBreak',{lane:2,supports:[0,0,1]});assert.deepEqual(ds(x),[null,null,null]);draw(x,[]);}
    assert(!used(q('edgeNoEnemy',{lane:2,enemies:[]})));break;
   case 'HIGH_SCHOOL_075':
    assert.equal(base.player.sp,7);assert.deepEqual(ds(base),[2,3,3]);
    {const x=q('equalBecomesLeadBeforeBreak',{enemySp:6});assert.equal(x.player.sp,7);assert.deepEqual(ds(x),[2,3,3]);}
    {const x=q('fullFrontEqualNotActivated',{enemySp:6,allies:[0,2]});assert(!used(x));}
    assert(!used(q('capNoTargets',{sp:8,enemySp:8,supports:[0,0,0]})));break;
   case 'HIGH_SCHOOL_088':
    assert.deepEqual(hs(base),[13,null,14]);assert.deepEqual(ds(base),[3,2,3]);assert.equal(base.player.life,10);
    {const x=q('tieOnlyThisLaneBreak',{enemySp:6,supports:[3,1,3]});assert.deepEqual(ds(x),[3,null,3]);assert.deepEqual(hs(x),[14,null,14]);}
    {const x=q('edgeOnlyHitsFirstRemaining',{lane:0,enemies:[2]});assert.deepEqual(hs(x),[null,null,13]);assert.deepEqual(ds(x),[3,3,3]);}
    assert(!used(q('edgeSpTie',{lane:2,enemySp:6})));break;
  }
  // Prove each relevant basic skill, independently of the direct-attack effect.
  if(legacy==='KILL_DRAW'){
   const killed=q('baseKill',{defender:1});assert.equal(killed.lastAction.direct,false);assert(!used(killed));draw(killed,[uid]);assert.equal(killed.cpu.lanes[1].unit,null);
  }
  if(legacy==='DEPLOY_DAMAGE'||legacy==='RUSH'){
   const fresh=mk({defender:12,hand:[id]});fresh.player.lanes[1].unit=null;fresh.player.sp=8;
   const placed=engine.playPlacementCard(fresh,'player',0,1);assert(placed.ok,placed.message);assert(!used(placed.battle));
   if(legacy==='DEPLOY_DAMAGE')assert.equal(placed.battle.cpu.lanes[1].unit.health,11);else assert(placed.battle.player.lanes[1].unit.ready);
   audit.basicPlacement=snap(placed.battle,1);
  }
  const testId='WAVE18_DIRECT_'+tag;result.set(testId,id);observations.push({cardId:id,testId,seed,checks:audit});
 }
 return {result,observations};
}
