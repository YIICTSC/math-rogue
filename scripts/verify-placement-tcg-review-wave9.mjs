import assert from 'node:assert/strict';

export function verifyReviewWave9(engine, catalog, starters, reviewedRules) {
  const result = new Map(), observations = [];
  const filler = 'MTCG_ELEMENTARY_ENEMY_010', deck = starters.ELEMENTARY.slice(0, 6);
  const unit = (uid, health = 4, attackBonus = 0) => ({
    uid, cardId: filler, health, healthBonus: 12, attackBonus, shield: 0, ready: true, stunned: false,
  });
  const memory = (b,d) => Object.fromEntries(Object.entries(b.effectMemory).filter(([k])=>k.startsWith(d.effectProgram.memoryKey + ':')));
  const used = (b,d) => Object.keys(memory(b,d)).some(k=>k.endsWith(':turn'));
  const snapshot = (b,d) => ({
    own: b.cpu.lanes.map(l=>l.unit ? [l.unit.health, l.unit.shield, l.unit.timedHealthBonuses?.[0]?.amount??0, l.unit.timedAttackBonuses?.[0]?.amount??0] : null),
    hp: b.player.lanes.map(l=>l.unit?.health??null), enemySupports:b.player.lanes.map(l=>l.support?.durability??null),
    support:b.cpu.lanes[1].support?.durability??null, hand:b.cpu.hand, discard:b.cpu.discard, sp:b.cpu.sp,
    memory:memory(b,d), log:b.log.slice(0,6),
  });
  const make = (d,seed,o={}) => {
    const b=engine.createPlacementBattle(starters[d.edition],0,seed);
    for(const side of [b.player,b.cpu]){
      side.lanes=Array.from({length:3},()=>({unit:null,support:null}));
      side.hand=[];side.deck=[...deck];side.discard=[];side.sp=5;side.maxSp=8;
    }
    b.turn='PLAYER'; b.turnNumber=1;
    b.player.sp=o.tie?6:4; b.cpu.sp=6; b.cpu.life=o.life??10;
    b.player.lanes[1].unit=unit('atk-mid',20,12);
    b.player.lanes[0].unit=unit('atk-left',20,12);
    if(o.noEnemyLeftUnit) b.player.lanes[0].unit=null;
    for(const i of [0,2]) {
      b.player.lanes[i].support={uid:'enemy-support-'+i,cardId:'MTCG_SUPPORT_MELOS_TRUST',durability:3};
      if(!o.alone && !(i===0&&o.rightOnly)) b.cpu.lanes[i].unit=unit('survive-'+i,4);
    }
    b.cpu.lanes[1].unit=unit('victim',o.tough?25:1);
    if(o.noSupport!==true)b.cpu.lanes[1].support={uid:'review-support',cardId:d.id,durability:o.dur??4};
    if(o.hand)b.cpu.hand=[...o.hand];
    return b;
  };
  const hit=(b,lane=1)=>{
    const turn=b.turn;
    const r=engine.attackPlacementLane(b,turn==='PLAYER'?'player':'cpu',lane);
    assert(r.ok,r.message);return r.battle;
  };
  const own = b=>b.cpu.lanes.map(l=>l.unit ? [l.unit.health,l.unit.shield,l.unit.timedHealthBonuses?.[0]?.amount??0,l.unit.timedAttackBonuses?.[0]?.amount??0]:null);
  const test=(key, legacy, checks)=>{
    const id='MTCG_SUPPORT_'+key,d=catalog.get(id),seed=47901+result.size;
    assert.equal(d.kind,'SUPPORT');assert.equal(d.effect,legacy);
    assert.equal(d.effectProgram.trigger,'ALLY_DEFEATED');assert.equal(d.effectProgram.resetRule,'ONCE_PER_TURN');
    assert.deepEqual(d.rulesText,reviewedRules[id]);assert.match(d.rulesText.jp,/同じレーン/);assert.match(d.rulesText.en,/in this lane/);
    const b=o=>make(d,seed,o), m=(o)=>hit(b(o));
    const hitOther=b();hitOther.cpu.lanes[0].unit.health=1;
    const wrong=hit(hitOther,0);assert.equal(wrong.cpu.lanes[0].unit,null);assert(!used(wrong,d));
    const survived=m({tough:true});assert(survived.cpu.lanes[1].unit);assert(!used(survived,d));
    const unsupported=m({noSupport:true});assert.equal(unsupported.cpu.lanes[1].unit,null);assert(!used(unsupported,d));
    const half=m(); assert.equal(half.cpu.lanes[1].unit,null);assert(used(half,d));
    const second=structuredClone(half);
    second.player.lanes[1].unit.ready=true;second.cpu.lanes[1].unit=unit('second-victim',1);
    const same=hit(second);assert.deepEqual(memory(same,d),memory(half,d));
    const next=structuredClone(same);next.turnNumber=2;next.player.lanes[1].unit.ready=true;next.cpu.lanes[1].unit=unit('third-victim',1);
    const third=hit(next);
    assert.notDeepEqual(memory(third,d),memory(half,d),id+' triggers on next valid turn');
    const facts=checks(d,m,half,b);
    if(d.effectProgram.steps[0].action==='MARK'){
      const first=Object.entries(memory(half,d)).find(([k])=>k.endsWith(':mark'));
      assert.equal(first?.[1],1);
      const later=structuredClone(half); later.turnNumber++;later.cpu.life=11;
      later.player.lanes[1].unit.ready=true;later.cpu.lanes[1].unit=unit('recovered-life-victim',1);
      const replay=hit(later);
      assert.deepEqual(snapshot(replay,d).own.map((l,i)=>l&&l.map((v,k)=>v-(snapshot(half,d).own[i]?.[k]??0))).map(l=>l?.slice(0,2)??null),
        key==='KASA_JIZO'||key==='CACTUS'?row([1,0],[1,0]):row([0,0],[0,0]));
      assert.equal(memory(replay,d)[first[0]],1);assert.notDeepEqual(memory(replay,d),memory(half,d));
      if(key==='OMUSUBI_KORORIN') assert.deepEqual(replay.cpu.hand,deck);
      if(key==='MANDRAKE_ROOT') assert.equal(replay.cpu.lanes[0].unit.timedAttackBonuses.length,2);
      facts.lifeRecoveredAfterMark=snapshot(replay,d);
    }
    const testId='WAVE9_DEFEAT_'+key;
    result.set(testId,id);
    observations.push({cardId:id,testId,seed,checks:{noDefeat:snapshot(survived,d),otherLane:snapshot(wrong,d),absentSupport:snapshot(unsupported,d),half:snapshot(half,d),sameTurn:snapshot(same,d),nextTurn:snapshot(third,d),...facts}});
  };
  const proof=(d,named)=>Object.fromEntries(Object.entries(named).map(([k,v])=>[k,snapshot(v,d)]));
  const row=(l,r)=>[l,null,r];
  const plain=[4,0,0,0];
  test('KASA_JIZO','HEALTH_AURA',(d,m,a)=>{
    const above=m({life:11});assert.deepEqual(own(above),row(plain,plain));assert(!used(above,d));
    assert.deepEqual(own(a),row([5,0,1,0],[5,0,1,0]));
    const alone=m({alone:true});assert(used(alone,d));assert.deepEqual(own(alone),row(null,null));
    const marked=structuredClone(a);marked.turnNumber++;marked.cpu.life=11;marked.player.lanes[1].unit.ready=true;marked.cpu.lanes[1].unit=unit('replacement',1);
    const aboveAfterMark=hit(marked);assert.deepEqual(own(aboveAfterMark),row([6,0,1,0],[6,0,1,0]));assert.equal(aboveAfterMark.cpu.lanes[0].unit.timedHealthBonuses.length,2);
    return proof(d,{above,alone,aboveAfterMark});
  });
  test('ISSUN_BOSHI','TURN_HEAL',(d,m,a,b)=>{
    const above=m({life:11}), right=m({rightOnly:true}), alone=m({alone:true});
    assert.deepEqual(own(a),row([6,1,0,0],plain));assert.deepEqual(own(above),row([6,0,0,0],plain));
    assert.deepEqual(own(right),row(null,[6,1,0,0]));assert(!used(alone,d));
    const capped=b({});capped.cpu.lanes[0].unit.health=engine.getUnitMaxHealth(capped.cpu.lanes[0],0);
    const max=hit(capped);assert.equal(max.cpu.lanes[0].unit.health,capped.cpu.lanes[0].unit.health);assert.equal(max.cpu.lanes[2].unit.health,4);
    return proof(d,{above,right,alone,max});
  });
  test('TSURU_ONGAESHI','DAMAGE_WARD',(d,m,a)=>{
    assert.deepEqual(own(a),row([4,1,0,0],[4,1,0,0]));assert.equal(a.player.lanes[0].support.durability,2);assert.equal(a.cpu.lanes[1].support.durability,3);
    const tie=m({tie:true}), above=m({life:11}), broke=m({dur:1}), alt=m({noEnemyLeftUnit:true});
    assert.equal(tie.player.lanes[0].support.durability,3);assert.equal(above.cpu.lanes[0].unit.shield,0);
    assert.equal(broke.cpu.lanes[1].support,null);assert(!used(broke,d));assert.equal(alt.player.lanes[0].support.durability,2);
    return proof(d,{tie,above,broke,alt});
  });
  test('OMUSUBI_KORORIN','DRAW_ON_DEFEAT',(d,m,a)=>{
    const above=m({life:11}), alone=m({alone:true});
    assert.deepEqual(a.cpu.hand,deck.slice(0,3));assert.deepEqual(above.cpu.hand,deck.slice(0,1));assert(!used(above,d));
    assert.equal(a.cpu.lanes[1].support.durability,3);assert.deepEqual(alone.cpu.hand,deck.slice(0,3));
    return proof(d,{above,alone});
  });
  test('NEZUMI_NO_YOMEIRI','ATTACK_AURA',(d,m,a)=>{
    const above=m({life:11}), right=m({rightOnly:true}), alone=m({alone:true});
    assert.deepEqual(own(a),row([4,1,0,1],[4,0,0,1]));assert.deepEqual(own(above),row([4,0,0,1],[4,0,0,1]));
    assert.deepEqual(own(right),row(null,[4,1,0,1]));assert(!used(alone,d));
    return proof(d,{above,right,alone});
  });
  test('SUNFLOWER','HEALTH_AURA',(d,m,a)=>{
    const tie=m({tie:true}), above=m({life:11}), alone=m({alone:true});
    assert.deepEqual(own(a),row([6,0,2,0],[6,0,2,0]));assert.deepEqual(a.cpu.hand,deck.slice(0,1));
    assert.deepEqual(own(tie),row(plain,plain));assert.deepEqual(tie.cpu.hand,deck.slice(0,1));
    assert.equal(above.cpu.hand.length,0);assert.deepEqual(alone.cpu.hand,deck.slice(0,1));
    return proof(d,{above,tie,alone});
  });
  test('CACTUS','TURN_HEAL',(d,m,a)=>{
    const above=m({life:11}), alone=m({alone:true});
    assert.deepEqual(own(a),row([5,0,0,0],[5,0,0,0]));assert(!used(above,d));assert(used(alone,d));
    return proof(d,{above,alone});
  });
  test('ROSE','DAMAGE_WARD',(d,m,a)=>{
    const above=m({life:11}), alt=m({noEnemyLeftUnit:true}), broke=m({dur:1}), alone=m({alone:true});
    assert.deepEqual(own(a),row([4,2,0,0],[4,2,0,0]));assert.equal(a.player.lanes[0].unit.health,19);
    assert.equal(above.player.lanes[0].unit.health,20);assert.equal(alt.player.lanes[1].unit.health,a.player.lanes[1].unit.health-1);
    assert(!used(broke,d));assert.equal(alone.player.lanes[0].unit.health,19);
    return proof(d,{above,alt,broke,alone});
  });
  test('GIANT_VINE','DRAW_ON_DEFEAT',(d,m,a)=>{
    const above=m({life:11}), tie=m({tie:true}), seeded=m({hand:[deck[5]]});
    assert.deepEqual(a.cpu.hand,[deck[1]]);assert.deepEqual(above.cpu.hand,deck.slice(0,2));
    assert.deepEqual(tie.cpu.hand,[deck[0]]);assert.deepEqual(seeded.cpu.hand,[deck[5],deck[1]]);
    assert(a.cpu.discard.includes(deck[0]));assert.equal(a.cpu.lanes[1].support.durability,3);
    return proof(d,{above,tie,seeded});
  });
  test('MANDRAKE_ROOT','ATTACK_AURA',(d,m,a)=>{
    const above=m({life:11}), alone=m({alone:true});
    assert.deepEqual(own(a),row([4,0,0,2],[4,0,0,2]));assert(!used(above,d));assert(used(alone,d));
    return proof(d,{above,alone});
  });
  test('PEA_SHOOTER','HEALTH_AURA',(d,m,a)=>{
    const above=m({life:11}), right=m({rightOnly:true}), alone=m({alone:true});
    assert.deepEqual(own(a),row([6,0,1,0],[5,0,1,0]));assert.deepEqual(own(above),row([5,0,1,0],[5,0,1,0]));
    assert.deepEqual(own(right),row(null,[6,0,1,0]));assert(!used(alone,d));return proof(d,{above,right,alone});
  });
  test('RIPE_TOMATO','TURN_HEAL',(d,m,a)=>{
    const above=m({life:11}), tie=m({tie:true}), alone=m({alone:true});
    assert.deepEqual(own(a),row([6,0,0,0],[6,0,0,0]));assert.equal(a.cpu.sp,7);
    assert.equal(above.cpu.sp,6);assert.deepEqual(own(tie),row(plain,plain));assert.equal(tie.cpu.sp,7);assert.equal(alone.cpu.sp,7);
    return proof(d,{above,tie,alone});
  });
  return {result,observations};
}
