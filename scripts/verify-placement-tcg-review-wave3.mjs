import assert from 'node:assert/strict';

export function verifyReviewWave3(engine, byId, starters, reviewedRules) {
  const card = (key) => byId.get('MTCG_' + key);
  const fixture = card('ELEMENTARY_HERO_CHEF');
  const ward = card('SUPPORT_KAGAMI_HOSHI');
  const evidence = new Map();
  const unit = (uid, fields = {}, def = fixture) => ({uid, cardId: def.id, health: def.health,
    attackBonus: 0, healthBonus: 0, shield: 0, ready: true, stunned: false, ...fields});
  const support = uid => ({uid, cardId: ward.id, durability: 4});
  const blank = (seed, edition = 'HIGH_SCHOOL') => {
    const state = engine.createPlacementBattle(starters[edition], 0, seed);
    for (const side of [state.player, state.cpu]) {
      side.lanes = Array.from({length: 3}, () => ({unit: null, support: null}));
      side.hand = []; side.deck = []; side.discard = [];
      side.sp = 7; side.maxSp = 7;
    }
    state.cpu.sp = 1; state.cpu.maxSp = 1;
    return state;
  };
  const deck = () => Array(9).fill(fixture.id);
  const play = (b, def, lane) => {
    const input = {...b, player: {...b.player, hand: [def.id, ...b.player.hand]}};
    const r = engine.playPlacementCard(input, 'player', 0, lane);
    assert(r.ok, def.id + ': ' + r.message);
    return r.battle;
  };
  const attack = (b, who, lane) => {
    const r = engine.attackPlacementLane(b, who, lane); assert(r.ok, r.message); return r.battle;
  };
  const finish = engine.endPlayerTurn;
  const start = b => engine.runCpuTurn(finish(b));
  const check = (key, id, test) => {
    const def = card(key); assert(def, key);
    test(def); evidence.set('WAVE3_' + id, def.id);
  };
  const copy = (def, jp, en) => {
    assert.deepEqual(def.rulesText, reviewedRules[def.id]);
    for (const [lang, expected] of [['jp',jp], ['en',en]]) for (const part of expected) assert(def.rulesText[lang].includes(part), part);
  };

  check('HIGH_SCHOOL_HERO_CARETAKER','BIOLOGY_END_TARGET_SP', def => {
    const b = blank(42301); b.player.deck=deck();
    b.player.lanes[0].unit=unit('left',{health:2}); b.player.lanes[2].unit=unit('right',{health:2});
    b.cpu.lanes[1].unit=unit('opponent',{health:4});
    const deployed=play(b,def,1); assert.equal(deployed.cpu.lanes[1].unit.health,3);
    const end=finish(deployed);
    assert.deepEqual([end.player.lanes[0].unit.health,end.player.lanes[2].unit.health,end.player.hand.length],[3,2,1]);
    deployed.player.sp=deployed.cpu.sp; assert.equal(finish(deployed).player.hand.length,0);
    copy(def,['自分のターン終了時','左端の味方ユニット'],['end of your turn','leftmost allied unit']);
  });
  check('HIGH_SCHOOL_HERO_BARD','BROADCAST_CENTER_AND_SP', def => {
    const b=blank(42302);
    b.player.lanes[0].unit=unit('ally'); b.player.lanes[1].unit=unit('director',{},def);
    // Set CPU's turn directly: other lanes cannot attack, and this isolates player beginning.
    const cpu=finish(b); cpu.cpu.lanes[0].unit=unit('left',{ready:false}); cpu.cpu.lanes[2].unit=unit('right',{ready:false});
    const next=engine.runCpuTurn(cpu);
    assert.deepEqual(next.cpu.lanes.map(l=>l.unit?.stunned),[true,undefined,false]);
    assert.deepEqual(next.player.lanes.map(l=>l.unit?.shield),[1,1,undefined]);
    cpu.player.lanes[1].unit=null; cpu.player.lanes[2].unit=unit('director-side',{},def);
    assert.equal(engine.runCpuTurn(cpu).cpu.lanes[0].unit.stunned,false);
    const combat=blank(42302); combat.turn='CPU'; combat.player.lanes[1].unit=unit('director',{},def);
    combat.cpu.lanes[1].unit=unit('striker',{health:20,attackBonus:-fixture.attack+1});
    const attacked=attack(combat,'cpu',1);
    assert.equal(attacked.cpu.lanes[1].unit.health,20-def.attack-2);
    combat.player.lanes[1].unit.shield=1;
    assert.equal(attack(combat,'cpu',1).cpu.lanes[1].unit.health,20-def.attack);
  });
  check('HIGH_SCHOOL_HERO_GARDENER','GARDEN_EMPTY_LANE_TIMED_HEALTH', def => {
    const b=blank(42303);
    b.player.lanes[0].unit=unit('ally',{health:2});
    b.player.lanes[1]={unit:unit('garden',{health:2},def),support:support('bond')};
    b.player.lanes[2].support=support('without-unit');
    const next=start(b);
    assert.deepEqual([next.player.lanes[0].unit.health,next.player.lanes[1].unit.health],[3,4]);
    assert.equal(engine.getUnitMaxHealth(next.player.lanes[1],1),def.health+1);
    assert.equal(engine.getUnitAttack(next.player.lanes[1],1),def.attack+ward.amount+1);
    b.player.lanes[2].unit=unit('lane-filled');
    const filled=start(b); assert.equal(engine.getUnitMaxHealth(filled.player.lanes[1],1),def.health);
    next.player.lanes[2].unit=unit('lane-filled'); const expired=start(next);
    assert.equal(engine.getUnitMaxHealth(expired.player.lanes[1],1),def.health);
  });
  check('MAGIC_HERO_SHIZUKU_AFTER','MOON_MARK_PERSISTS_PER_UNIT', def => {
    const b=blank(42304,'MAGIC');
    b.player.lanes[0].unit=unit('ally');
    const r=play(b,def,1); assert.equal(r.player.lanes[1].unit.ready,true);
    assert.equal(attack(r,'player',1).player.lanes[0].unit.shield,0,'direct Life attack cannot establish the mark');
    r.cpu.lanes[1].unit=unit('target',{health:40,attackBonus:-fixture.attack,stunned:true});
    const odd=attack(r,'player',1);
    assert.equal(odd.player.lanes[0].unit.shield,1);
    const even=start(odd);
    assert.equal(even.turnNumber,2);
    const again=attack(even,'player',1);
    assert.equal(again.player.lanes[0].unit.shield,2,'same moon knight triggers on the next even round after its first odd attack');
    even.cpu.lanes[2].unit=unit('new-target',{health:30,attackBonus:-fixture.attack});
    const evenNew=attack(play(even,def,2),'player',2);
    assert.equal(evenNew.player.lanes[0].unit.shield,1,'new copy does not inherit mark');
    copy(def,['奇数ターンに一度でも敵ユニットを攻撃した','その攻撃を含め'],['Once this unit has attacked an enemy unit on an odd-numbered turn','including that first attack']);
  });
  check('MAGIC_HERO_HIYORI_BEFORE','FLOWER_REGEN_LEFT_SUPPORT_DAMAGE', def => {
    const b=blank(42305,'MAGIC');
    b.player.lanes[1].unit=unit('flora',{health:2},def);
    b.cpu.lanes[0].support=support('left'); b.cpu.lanes[2].support=support('right');
    let end=finish(b);
    assert.equal(end.player.lanes[1].unit.health,4); assert.equal(end.player.lanes[1].unit.timedHealthBonuses[0].amount,1);
    assert.deepEqual([end.cpu.lanes[0].support.durability,end.cpu.lanes[2].support.durability],[2,4]);
    b.player.lanes[0].unit=unit('left');b.player.lanes[2].unit=unit('right');
    b.cpu.lanes[0].support.durability=2;
    end=finish(b); assert.equal(end.player.lanes[1].unit.health,3); assert.equal(end.cpu.lanes[0].support,null);
    copy(def,['左端の敵サポート','耐久を2減らす'],['leftmost enemy Support','Durability by 2']);
  });
  check('SUPPORT_MELOS_TRUST','TRUST_COST_LEFT_BUFF_CENTER_DRAW', def => {
    const b=blank(42306);b.player.deck=deck();
    b.player.lanes[0].unit=unit('left');b.player.lanes[1].unit=unit('center');
    const center=play(b,def,1);
    assert.equal(center.player.lanes[0].unit.health,fixture.health+1);
    assert.equal(center.player.lanes[1].unit.health,fixture.health);
    assert.equal(engine.getUnitMaxHealth(center.player.lanes[1],1),fixture.health+1);
    assert.equal(center.player.hand.length,1);
    b.player.sp=def.spCost+b.cpu.sp;
    const tie=play(b,def,1); assert.equal(tie.player.lanes[0].unit.health,fixture.health);assert.equal(tie.player.hand.length,1);
  });
  check('SUPPORT_SANGETSUKI','TIGER_DEPLOY_TWO_DRAW_AND_RETIRE_ONE', def => {
    const b=blank(42307); b.player.deck=deck();
    b.player.lanes[1].unit=unit('doomed',{health:1});
    const deployed=play(b,def,1);
    assert.equal(deployed.player.hand.length,2);
    assert.equal(deployed.player.sp,7-def.spCost+1);
    const cpu=finish(deployed);cpu.cpu.lanes[1].unit=unit('opponent',{health:30,attackBonus:20});
    const attacked=attack(cpu,'cpu',1);
    assert.equal(attacked.player.lanes[1].unit,null);
    assert.equal(attacked.player.hand.length,3);
    assert.equal(attacked.player.lanes[1].support.durability,def.durability-1);
  });
  check('EVENT_KOKUGO_DICTIONARY','DICTIONARY_CENTER_OR_SIDE_SECOND_COPY', def => {
    const b=blank(42308); b.player.sp=3;
    b.player.lanes[0].unit=unit('ally'); b.player.lanes[2].support=support('still empty');
    const center=play(b,def,1);
    assert.equal(center.player.sp,4); assert.equal(center.player.lanes[0].unit.shield,1);
    const repeat=play(center,def,1); assert.equal(repeat.player.sp,4);assert.equal(repeat.player.lanes[0].unit.shield,1);
    const side=play(b,def,2); assert.equal(side.player.sp,3);assert.equal(side.player.lanes[0].unit.shield,1);
  });
  check('EVENT_KOKUGO_KOTOWAZA','PROVERB_BASE_TARGET_AND_LEFTMOST_EXTRA', def => {
    const b=blank(42309);
    b.player.lanes[0].unit=unit('left',{health:1}); b.player.lanes[1].unit=unit('selected',{health:1});
    const center=play(b,def,1);
    assert.deepEqual(center.player.lanes.map(l=>l.unit?.health),[3,5,undefined]);
    const repeat=play(center,def,1); assert.equal(repeat.player.lanes[0].unit.health,3);
    const side=play(b,def,0); assert.deepEqual(side.player.lanes.map(l=>l.unit?.health),[5,1,undefined]);
  });
  check('EVENT_KOKUGO_RODOKU','READING_FIRST_TEAM_STUN_REPEAT_TARGET', def => {
    const b=blank(42310,'MAGIC');b.cpu.lanes[0].unit=unit('left');b.cpu.lanes[2].unit=unit('right');
    const first=play(b,def,2); assert.equal(first.cpu.lanes[0].unit.stunned,true);assert.equal(first.cpu.lanes[2].unit.stunned,true);
    first.cpu.lanes[0].unit.stunned=false;first.cpu.lanes[2].unit.stunned=false;
    const repeat=play(first,def,2);assert.equal(repeat.cpu.lanes[0].unit.stunned,false);assert.equal(repeat.cpu.lanes[2].unit.stunned,true);
    copy(def,['同名カードを通じて1戦1回','敵ユニット全体'],['once per battle across copies','all enemy units']);
  });
  return evidence;
}
