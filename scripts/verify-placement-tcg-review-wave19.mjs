import assert from 'node:assert/strict';

const magic = [
  ['HERO_AKARI_BEFORE','DIRECT_HEAL','EVERY_TRIGGER'],
  ['HERO_MADOKA_BEFORE','DIRECT_HEAL','ONCE_PER_TURN'],
  ['HERO_SOMA_BEFORE','DIRECT_HEAL','ONCE_PER_TURN'],
  ['HERO_ELLIOT_BEFORE','DIRECT_HEAL','EVERY_TRIGGER'],
  ['ENEMY_005','DIRECT_HEAL','ONCE_PER_TURN'],
  ['ENEMY_015','DIRECT_HEAL','EVERY_TRIGGER'],
  ['ENEMY_025','DIRECT_HEAL','ONCE_PER_TURN'],
  ['ENEMY_035','DIRECT_HEAL','ONCE_PER_TURN'],
  ['ENEMY_045','DIRECT_HEAL','EVERY_TRIGGER'],
  ['ENEMY_055','DIRECT_HEAL','ONCE_PER_TURN'],
  ['ENEMY_065','DIRECT_HEAL','ONCE_PER_TURN'],
  ['HERO_MADOKA_VACATION','KILL_DRAW','ONCE_PER_TURN'],
  ['HERO_LEON_VACATION','CENTER_POWER','EVERY_TRIGGER'],
];

export function verifyReviewWave19(engine, cards, starters, rules) {
  const result = new Map(), observations = [];
  const filler='MTCG_ELEMENTARY_ENEMY_010', support='MTCG_SUPPORT_MELOS_TRUST';
  const drawPile=[filler,support,'MTCG_ELEMENTARY_HERO_WARRIOR'];
  const unit=(uid,cardId=filler,health=14)=>({uid,cardId,health,healthBonus:24,attackBonus:0,shield:0,ready:true,stunned:false});
  const h=x=>x.cpu.lanes.map(l=>l.unit?.health??null);
  const s=x=>x.cpu.lanes.map(l=>l.support?.durability??null);
  const z=x=>x.cpu.lanes.map(l=>l.unit?.stunned??null);
  const atk=x=>x.player.lanes.map(l=>l.unit?(l.unit.timedAttackBonuses?.reduce((sum,v)=>sum+v.amount,0)??0):null);

  for (const [idx,[short,legacy,reset]] of magic.entries()) {
    const cardId='MTCG_MAGIC_'+short, d=cards.get(cardId), seed=49901+idx;
    const testId='WAVE19_MAGIC_DIRECT_'+short;
    assert.equal(d.edition,'MAGIC');
    assert.equal(d.effect,legacy);
    assert.equal(d.effectProgram.trigger,'DIRECT_ATTACK');
    assert.equal(d.effectProgram.resetRule,reset);
    assert.deepEqual(d.rulesText,rules[cardId]);
    const mk=(o={})=>{
      const x=engine.createPlacementBattle(starters.MAGIC,0,seed);
      for (const side of [x.player,x.cpu]) Object.assign(side,{lanes:Array.from({length:3},()=>({unit:null,support:null})),hand:[],deck:[],discard:[],sp:4,maxSp:5,life:20});
      const l=o.lane??1;
      x.turn='PLAYER'; x.turnNumber=o.turn??1;
      x.player.life=o.life??8;x.player.sp=o.sp??6;x.cpu.sp=o.enemySp??4;
      x.player.deck=[...(o.deck??drawPile)];
      x.player.lanes[l].unit=unit('actor',cardId,4);
      for(const i of o.allies??[0])if(i!==l)x.player.lanes[i].unit=unit('friend-'+i);
      for(const i of o.enemies??[0,2])if(i!==l)x.cpu.lanes[i].unit=unit('foe-'+i);
      if(o.defender)x.cpu.lanes[l].unit=unit('front',filler,o.defender);
      for(const [i,durability] of (o.supports??[3,3,3]).entries())if(durability)x.cpu.lanes[i].support={uid:'support-'+i,cardId:support,durability};
      return x;
    };
    const mem=x=>Object.fromEntries(Object.entries(x.effectMemory).filter(([k])=>k.startsWith(d.effectProgram.memoryKey+':')));
    const mark=(x,id='actor')=>mem(x)[d.effectProgram.memoryKey+':player:'+id+':mark']??0;
    const fires=x=>x.log.filter(v=>v===d.name+'：固有効果').length;
    const lost=x=>20-x.cpu.life-x.lastAction.amount;
    const audit={};
    const snap=(x,l)=>({turn:x.turn,turnNumber:x.turnNumber,lastAction:x.lastAction,life:[x.player.life,x.cpu.life],sp:[x.player.sp,x.cpu.sp],
      own:x.player.lanes[l].unit,enemyHealth:h(x),enemySupport:s(x),enemyStunned:z(x),ownTimedAttack:atk(x),hand:x.player.hand,
      enemyDiscard:x.cpu.discard,memory:mem(x),log:x.log.slice(0,8)});
    const hit=(caseId,x,l=1)=>{
      const before=structuredClone(x), actual=engine.attackPlacementLane(x,'player',l);
      assert(actual.ok,actual.message);assert.deepEqual(x,before,'The public engine returns a new state');
      audit[caseId]=snap(actual.battle,l);return actual.battle;
    };
    const run=(id,o={})=>hit(id,mk(o),o.lane??1);
    const base=run('positive');
    assert.equal(base.lastAction.direct,true);assert.equal(fires(base),1,cardId);
    assert.equal(base.player.lanes[1].unit.ready,false);
    const exhausted=engine.attackPlacementLane(base,'player',1);
    assert.equal(exhausted.ok,false);assert.deepEqual(exhausted.battle,base);
    audit.exhaustedRejected={message:exhausted.message};
    const defended=run('defendedByFront',{defender:20});
    assert.equal(defended.lastAction.direct,false);assert.equal(defended.player.life,8);
    assert.equal(defended.cpu.life,20);assert.equal(fires(defended),0);assert.deepEqual(mem(defended),{});
    const same=structuredClone(base);same.player.lanes[1].unit.ready=true;
    const twice=hit('sameInstanceAndTurnIfReadyAgain',same);
    assert.equal(fires(twice),reset==='EVERY_TRIGGER'?2:1,cardId);
    const other=engine.endPlayerTurn(base);
    assert.deepEqual(atk(other),atk(base),'Duration-1 direct hit buffs survive the opposing phase');
    audit.opposingTurn=snap(other,1);
    other.cpu.hand=[];other.cpu.deck=[];for(const lane of other.cpu.lanes)if(lane.unit)lane.unit.ready=false;
    const next=engine.runCpuTurn(other);
    assert.equal(next.turnNumber,2);assert.equal(next.player.lanes[1].unit.uid,'actor');assert(next.player.lanes[1].unit.ready);
    assert.equal(atk(next).filter(n=>n!==null).every(n=>n===0),true);
    assert.equal(mark(next),mark(base));
    audit.nextOwnerStart=snap(next,1);
    next.cpu.life=20;next.player.life=8;next.player.sp=6;next.cpu.sp=4;next.player.hand=[];next.player.deck=[...drawPile];
    // A fresh legal direct attack after the real turn boundary can trigger the same individual again.
    const again=hit('secondOwnerTurn',next);
    assert.equal(fires(again),2,cardId);

    if (['HERO_AKARI_BEFORE','HERO_ELLIOT_BEFORE','ENEMY_015','ENEMY_045','HERO_MADOKA_VACATION','HERO_LEON_VACATION'].includes(short)) {
      const lever=short==='HERO_MADOKA_VACATION'?{turn:2}:short==='HERO_LEON_VACATION'?{lane:0}:{sp:4};
      const cold=run('withoutMarkOrInitialCondition',lever);
      assert.equal(mark(cold),0);assert.equal(fires(cold),0);
      assert.equal(mark(base),1);
      const keep=structuredClone(base);
      keep.turnNumber=2;keep.player.deck=[...drawPile];keep.player.hand=[];keep.player.sp=4;keep.cpu.sp=4;
      keep.player.life=8;keep.cpu.life=20;
      keep.player.lanes[1].unit.ready=true;
      if(short==='HERO_LEON_VACATION'){
        keep.player.lanes[0].unit=keep.player.lanes[1].unit;keep.player.lanes[1].unit=null;keep.cpu.lanes[0].unit=null;
      }
      if(short==='ENEMY_015')for(const lane of keep.cpu.lanes)if(lane.unit){lane.unit.stunned=false;lane.unit.ready=true;}
      const l=short==='HERO_LEON_VACATION'?0:1;
      const warm=hit('markPersistsWithInitialConditionNowFalse',keep,l);
      assert.equal(mark(warm),1);assert.equal(fires(warm),2);
      const swap=structuredClone(keep);swap.player.lanes[l].unit=unit('another-copy',cardId,4);
      const replaced=hit('newPhysicalCopyDoesNotInheritMark',swap,l);
      assert.equal(mark(replaced,'another-copy'),0);assert.equal(fires(replaced),1);
      if(short==='HERO_AKARI_BEFORE'){assert.deepEqual(h(base),[12,null,12]);assert.deepEqual(h(warm),[10,null,10]);assert.deepEqual(h(replaced),[12,null,12]);}
      if(short==='HERO_ELLIOT_BEFORE'){assert.deepEqual(s(base),[2,2,2]);assert.deepEqual(s(warm),[1,1,1]);assert.deepEqual(s(replaced),[2,2,2]);}
      if(short==='ENEMY_015'){
        assert.deepEqual(z(base),[true,null,true]);assert.deepEqual(z(warm),[true,null,true]);assert.deepEqual(z(replaced),[false,null,false]);
        assert.deepEqual(z(other),[false,null,false]);assert(other.cpu.lanes[0].unit.ready===false&&other.cpu.lanes[2].unit.ready===false);
      }
      if(short==='ENEMY_045'){assert.equal(lost(base),1);assert.equal(lost(warm),1);assert.equal(lost(replaced),0);assert.equal(base.player.life,10);assert.equal(warm.player.life,10);assert.equal(replaced.player.life,9);}
      if(short==='HERO_MADOKA_VACATION'){
        assert.deepEqual(base.player.hand,[filler]);assert.deepEqual(warm.player.hand,[filler]);assert.deepEqual(replaced.player.hand,[]);
        const killed=run('baseDefeatDrawWithoutDirectMark',{defender:1});assert.equal(killed.lastAction.direct,false);assert.equal(mark(killed),0);assert.equal(fires(killed),0);assert.deepEqual(killed.player.hand,[filler]);
        const empty=run('markStillWrittenWithEmptyDeck',{deck:[]});assert.equal(mark(empty),1);assert.deepEqual(empty.player.hand,[]);
      }
      if(short==='HERO_LEON_VACATION'){
        assert.deepEqual(atk(base),[0,1,null]);assert.equal(atk(warm)[0],2);assert.equal(atk(replaced)[0],0);
        const l0=mk().player.lanes[1];assert.equal(engine.getUnitAttack(l0,1)-engine.getUnitAttack(l0,0),1);assert.equal(engine.getUnitMaxHealth(l0,1)-engine.getUnitMaxHealth(l0,0),1);
      }
    }

    if(short==='HERO_MADOKA_BEFORE'){
      assert.equal(base.player.lanes[1].unit.shield,2);assert.deepEqual(s(base),[2,2,2]);
      const onlyShield=run('oddWithSupportsButNoEnemyUnits',{enemies:[]});assert.equal(onlyShield.player.lanes[1].unit.shield,2);assert.deepEqual(s(onlyShield),[3,3,3]);
      const onlySupports=run('evenWithEnemyOnOtherLanes',{turn:2});assert.equal(onlySupports.player.lanes[1].unit.shield,0);assert.deepEqual(s(onlySupports),[2,2,2]);
      const none=run('evenSupportAloneDoesNotCount',{turn:2,enemies:[]});assert.equal(fires(none),0);assert.deepEqual(s(none),[3,3,3]);
      // A no-op does not use this individual's per-turn slot.
      none.player.lanes[1].unit.ready=true;none.cpu.lanes[2].unit=unit('late-foe');
      const after=hit('noOpDoesNotSpendOncePerTurn',none);assert.equal(fires(after),1);assert.deepEqual(s(after),[2,2,2]);
    }
    if(short==='HERO_SOMA_BEFORE'){
      assert.deepEqual(h(base),[12,null,12]);assert.deepEqual(s(base),[1,3,3]);
      const self=run('attackerAloneIsAlliedUnit',{lane:0,allies:[]});assert.deepEqual(h(self),[null,null,12]);assert.deepEqual(s(self),[3,3,3]);
      const first=run('noEnemyUnitButFirstExistingSupportBreaks',{enemies:[],supports:[0,2,4]});
      assert.deepEqual(s(first),[null,null,4]);assert.deepEqual(first.cpu.discard,[support]);
      assert.equal(fires(run('edgeNoTargets',{lane:0,enemies:[]})),0);
    }
    if(short==='ENEMY_005'){
      assert.deepEqual(h(base),[13,null,13]);assert.equal(base.player.lanes[1].unit.health,5);
      const even=run('evenHealsThisUnitOnly',{turn:2});assert.deepEqual(h(even),[14,null,14]);assert.equal(even.player.lanes[1].unit.health,5);
      assert.equal(fires(run('supportDoesNotCountAsEnemyUnit',{enemies:[]})),0);
      const survived=run('oneEnemySurvivesBeforeSelfHeal',{enemies:[0]});
      assert.equal(survived.player.lanes[1].unit.health,5);
      const die=mk({enemies:[0]});die.cpu.lanes[0].unit.health=1;
      const kill=hit('oddRemovesTheLastTargetBeforeCheckingHeal',die);
      assert.deepEqual(h(kill),[null,null,null]);assert.equal(kill.player.lanes[1].unit.health,4);
    }
    if(short==='ENEMY_025'){
      assert.equal(lost(base),1);assert.equal(base.player.life,10);assert.deepEqual(s(base),[2,2,2]);
      const edge=run('normalHealReachesExactlyHalf',{life:9});assert.equal(lost(edge),1);assert.equal(edge.player.life,11);
      const above=run('normalHealMovesAboveHalf',{life:10});assert.equal(lost(above),0);assert.equal(above.player.life,11);assert.deepEqual(s(above),[2,2,2]);
      const full=run('fullAllyUnitLanesPreventSupportDamage',{allies:[0,2]});assert.equal(lost(full),1);assert.deepEqual(s(full),[3,3,3]);
      assert.equal(fires(run('aboveHalfAndFull',{life:10,allies:[0,2]})),0);
    }
    if(short==='ENEMY_035'){
      assert.equal(lost(base),1);assert.deepEqual(s(base),[1,3,3]);
      const supportOnly=run('noEnemyUnitStillBreaksLeftmostSupport',{enemies:[],supports:[0,4,3]});assert.equal(lost(supportOnly),0);assert.deepEqual(s(supportOnly),[null,2,3]);
      const tied=run('spTieOnlyDrainsWithEnemyUnit',{sp:4});assert.equal(lost(tied),1);assert.deepEqual(s(tied),[3,3,3]);
      assert.equal(fires(run('spTieNoEnemyUnits',{sp:4,enemies:[]})),0);
    }
    if(short==='ENEMY_055'){
      assert.deepEqual(atk(base),[1,1,null]);assert.deepEqual(h(base),[12,null,12]);
      const alone=run('attackerAlone',{allies:[]});assert.deepEqual(atk(alone),[null,1,null]);assert.deepEqual(h(alone),[12,null,12]);
      const full=run('fullAllyLanesStillDamageButNotBuff',{allies:[0,2]});assert.deepEqual(atk(full),[0,0,0]);assert.deepEqual(h(full),[12,null,12]);
      assert.equal(fires(run('fullAndNoTargets',{allies:[0,2],enemies:[]})),0);
    }
    if(short==='ENEMY_065'){
      assert.deepEqual(h(base),[13,null,13]);assert.deepEqual(s(base),[2,2,2]);
      const threshold=run('normalHealReachesHalfAtSpTie',{life:9,sp:4});assert.deepEqual(h(threshold),[14,null,14]);assert.deepEqual(s(threshold),[2,2,2]);
      const above=run('normalHealFromHalfThenOnlyDamageUnits',{life:10});assert.deepEqual(h(above),[13,null,13]);assert.deepEqual(s(above),[3,3,3]);
      assert.equal(fires(run('aboveHalfAndSpTie',{life:10,sp:4})),0);
    }
    result.set(testId,cardId);observations.push({cardId,testId,seed,checks:audit});
  }
  return {result,observations};
}
