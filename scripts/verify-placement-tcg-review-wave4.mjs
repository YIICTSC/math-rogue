import assert from 'node:assert/strict';

export function verifyReviewWave4(engine, catalog, starters, reviewedRules) {
  const testIds = new Map();
  const testUnit = catalog.get('MTCG_ELEMENTARY_ENEMY_010');
  const dummySupport = 'MTCG_SUPPORT_MELOS_TRUST';
  const unit = (uid, overrides = {}) => ({
    uid, cardId: testUnit.id, health: 10, attackBonus: 0, healthBonus: 12, shield: 0,
    ready: true, stunned: false, ...overrides,
  });
  const newBattle = (seed, d, opts = {}) => {
    const b = engine.createPlacementBattle(starters[d.edition], 0, seed);
    for (const side of [b.player, b.cpu]) {
      side.lanes = Array.from({length: 3}, () => ({unit: null, support: null}));
      side.hand = []; side.deck = []; side.discard = [];
      side.sp = 7; side.maxSp = 7;
    }
    b.player.deck = Array(8).fill(testUnit.id);
    b.player.lanes[0].unit = unit('ally-left');
    b.player.lanes[2].unit = unit('ally-right');
    b.cpu.sp = opts.tie ? 7 - d.spCost : 0;
    b.cpu.maxSp = b.cpu.sp;
    if (opts.enemy) {
      b.cpu.lanes[0].unit = unit('enemy-left', {ready:false, stunned:true});
      b.cpu.lanes[2].unit = unit('enemy-right', {ready:false, stunned:true});
    }
    if (opts.full) b.player.lanes[1].unit = unit('ally-center');
    if (opts.supports) {
      b.cpu.lanes[0].support = {uid:'enemy-support-left', cardId:dummySupport, durability:5};
      b.cpu.lanes[2].support = {uid:'enemy-support-right', cardId:dummySupport, durability:2};
    }
    return b;
  };
  const play = (b, d, lane) => {
    const input = {...b, player:{...b.player, hand:[d.id,...b.player.hand]}};
    const result = engine.playPlacementCard(input, 'player', 0, lane);
    assert(result.ok, d.id + ': ' + result.message);
    assert.equal(result.battle.player.lanes[lane].support?.cardId, d.id);
    return result.battle;
  };
  const attack = (b, lane) => {
    const result = engine.attackPlacementLane(b, 'cpu', lane);
    assert(result.ok, result.message);
    return result.battle;
  };
  const test = (name, spec) => {
    const d = catalog.get('MTCG_SUPPORT_' + name);
    assert(d?.kind === 'SUPPORT' && d.effectProgram.trigger === 'DEPLOY', name);
    const seed = 43401 + testIds.size;
    spec(d, opts => newBattle(seed, d, opts));
    testIds.set('WAVE4_DEPLOY_' + name,d.id);
  };
  const own = (b, key) => [0,2].map(l => b.player.lanes[l].unit?.[key]);
  const foe = (b, key) => [0,2].map(l => b.cpu.lanes[l].unit?.[key]);
  const dur = b => [0,2].map(l => b.cpu.lanes[l].support?.durability);
  const bonus = (b, attr) => own(b, 'timed'+attr+'Bonuses').map(x => x?.[0]?.amount ?? 0);
  const start = b => engine.runCpuTurn(engine.endPlayerTurn(b));

  test('KUMO_NO_ITO',(d, make) => {
    const a=play(make(),d,0); assert.deepEqual(own(a,'health'),[12,12]);
    assert.deepEqual(own(play(make({tie:true}),d,0),'health'),[10,10]);
    assert.deepEqual(own(start(a),'health'),[14,12]);
    a.player.sp=7;
    const copy=play(a,d,2); assert.deepEqual(own(copy,'health'),[14,14],'fresh copy retains its own deploy effect');
  });
  test('TORA_HO',(d, make) => {
    const a=play(make(),d,2);
    assert.deepEqual(bonus(a,'Attack'),[1,1]); assert.deepEqual(bonus(play(make({tie:true}),d,2),'Attack'),[0,0]);
    assert.equal(engine.getUnitAttack(a.player.lanes[2],2),testUnit.attack+2);
    assert.equal(engine.getUnitAttack(start(a).player.lanes[2],2),testUnit.attack+1);
  });
  test('OI_DETEKOI',(d, make) => {
    const a=play(make(),d,1); assert.deepEqual(own(a,'health'),[11,10]);
    assert.equal(a.player.sp,7-d.spCost+1);
    const tie=play(make({tie:true}),d,1); assert.deepEqual(own(tie,'health'),[10,10]); assert.equal(tie.player.sp,7-d.spCost+1);
    const side=play(make({tie:true}),d,2); assert.equal(side.player.sp,7-d.spCost);
    assert.deepEqual(own(start(side),'health'),[10,11]);
  });
  test('KOROSHIYA',(d, make) => {
    const a=play(make({enemy:true}),d,2); assert.deepEqual(foe(a,'health'),[8,8]);
    assert.deepEqual(foe(play(make({tie:true,enemy:true}),d,2),'health'),[10,10]);
    const cpu=engine.endPlayerTurn(a); cpu.cpu.lanes[2].unit.ready=true;cpu.cpu.lanes[2].unit.stunned=false;
    const first=attack(cpu,2); assert.equal(first.player.lanes[2].unit.health,10-testUnit.attack+2);
    assert.equal(first.player.lanes[2].support.durability,d.durability-1);
    first.cpu.lanes[2].unit.ready=true;
    const second=attack(first,2); assert.equal(second.player.lanes[2].support.durability,d.durability-1);
    assert.equal(second.player.lanes[2].unit.health,10-2*testUnit.attack+2);
  });
  test('KAGAMI_HOSHI',(d, make) => {
    const a=play(make({supports:true}),d,1); assert.deepEqual(bonus(a,'Attack'),[2,0]); assert.deepEqual(dur(a),[4,2]);
    const tie=play(make({supports:true,tie:true}),d,1); assert.deepEqual(bonus(tie,'Attack'),[0,0]);assert.deepEqual(dur(tie),[4,2]);
    const side=play(make({supports:true}),d,2); assert.deepEqual(dur(side),[5,2]);
    assert.equal(engine.getUnitAttack(side.player.lanes[2],2),testUnit.attack+2);
    assert.match(reviewedRules[d.id].jp,/左端の敵サポートの耐久を1減らす/);
  });
  test('AWAKE_COFFEE',(d, make) => {
    const a=play(make({enemy:true}),d,2);assert.deepEqual(own(a,'health'),[12,12]);assert.deepEqual(bonus(a,'Health'),[2,2]);
    const noEnemy=play(make({supports:true}),d,2);assert.deepEqual(own(noEnemy,'health'),[10,10]);
    assert.equal(engine.getUnitMaxHealth(a.player.lanes[2],2),testUnit.health+12+4);
    assert.equal(engine.getUnitMaxHealth(start(a).player.lanes[2],2),testUnit.health+12+2);
  });
  test('EXPLOSIVE_PEPPER',(d, make) => {
    const a=play(make({supports:true}),d,1);assert.deepEqual(dur(a),[3,2]);assert.deepEqual(own(a,'shield'),[1,0]);
    const full=play(make({supports:true,full:true}),d,1);assert.deepEqual(dur(full),[5,2]);assert.deepEqual(own(full,'shield'),[1,0]);
    const tie=play(make({supports:true,tie:true}),d,1);assert.deepEqual(dur(tie),[3,2]);assert.deepEqual(own(tie,'shield'),[0,0]);
    const shielded=play(make({enemy:true}),d,0);
    const cpu=engine.endPlayerTurn(shielded);cpu.cpu.lanes[0].unit.ready=true;cpu.cpu.lanes[0].unit.stunned=false;
    cpu.cpu.lanes[0].unit.attackBonus=1-testUnit.attack;
    const ward=attack(cpu,0);assert.equal(ward.player.lanes[0].unit.health,10);assert.equal(ward.player.lanes[0].unit.shield,0);
    assert.equal(ward.player.lanes[0].support.durability,d.durability-1,'fully shielded hit still consumes first ward use');
    assert.match(reviewedRules[d.id].en,/leftmost enemy Support/);
  });
  test('WILLOW_WIND',(d, make) => {
    const seeded=make({enemy:true});seeded.player.lanes[2].unit.health=1;
    const a=play(seeded,d,2);assert.equal(a.player.hand.length,1);
    assert.equal(play(make({supports:true}),d,2).player.hand.length,0);
    const cpu=engine.endPlayerTurn(a); cpu.cpu.lanes[2].unit.ready=true;cpu.cpu.lanes[2].unit.stunned=false;
    const death=attack(cpu,2);
    assert.equal(death.player.lanes[2].unit,null);
    assert.equal(death.player.hand.length,2);assert.equal(death.player.lanes[2].support.durability,d.durability-1);
  });
  test('MEDICINAL_ALOE',(d, make) => {
    const a=play(make(),d,2);assert.deepEqual(bonus(a,'Health'),[1,0]);assert.deepEqual(own(a,'health'),[11,10]);
    assert.equal(a.player.hand.length,1); assert.equal(engine.getUnitMaxHealth(a.player.lanes[2],2),testUnit.health+13);
    const full=play(make({full:true}),d,2);assert.deepEqual(bonus(full,'Health'),[0,0]);assert.equal(full.player.hand.length,1);
    const tie=play(make({tie:true}),d,2);assert.deepEqual(bonus(tie,'Health'),[1,0]);assert.equal(tie.player.hand.length,0);
  });
  test('REFRESH_MINT',(d, make) => {
    const a=play(make({enemy:true}),d,0);assert.deepEqual(own(a,'health'),[12,12]);
    assert.deepEqual(own(play(make({supports:true}),d,0),'health'),[10,10]);
    assert.deepEqual(own(start(a),'health'),[14,12]);
  });
  test('ULTIMATE_BONSAI',(d, make) => {
    const a=play(make(),d,1);assert.equal(a.player.hand.length,2);assert.equal(a.player.sp,7-d.spCost+1);
    const full=play(make({full:true}),d,1);assert.equal(full.player.hand.length,0);assert.equal(full.player.sp,7-d.spCost+1);
    const tie=play(make({tie:true}),d,1);assert.equal(tie.player.hand.length,2);assert.equal(tie.player.sp,7-d.spCost);
  });
  test('YGGDRASIL',(d, make) => {
    const a=play(make({enemy:true}),d,2);assert.deepEqual(bonus(a,'Attack'),[1,1]);
    assert.deepEqual(bonus(play(make({supports:true}),d,2),'Attack'),[0,0]);
    assert.equal(engine.getUnitAttack(a.player.lanes[2],2),testUnit.attack+2);
    assert.equal(engine.getUnitAttack(start(a).player.lanes[2],2),testUnit.attack+1);
  });
  return testIds;
}
