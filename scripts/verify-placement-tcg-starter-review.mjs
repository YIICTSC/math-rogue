import assert from 'node:assert/strict';

export function verifyStarterReview(engine, byId, starters, reviewedRules) {
  const card = (key) => {
    const definition = byId.get('MTCG_' + key);
    assert(definition, key);
    return definition;
  };
  const left = card('HIGH_SCHOOL_HERO_ASSASSIN');
  const caretaker = card('ELEMENTARY_HERO_CARETAKER');
  const passiveSupport = card('SUPPORT_GON_KURU');
  const cardsToDraw = Array(9).fill(left.id);
  const evidence = new Map();
  const unit = (definition, uid, override = {}) => ({
    uid, cardId: definition.id, health: definition.health, attackBonus: 0,
    healthBonus: 0, shield: 0, ready: true, stunned: false, ...override,
  });
  const support = (definition, uid, durability = definition.durability) => ({ uid, cardId: definition.id, durability });
  const blank = (seed) => {
    const b = engine.createPlacementBattle(starters.ELEMENTARY, 0, seed);
    for (const side of [b.player, b.cpu]) {
      side.lanes = Array.from({ length: 3 }, () => ({ unit: null, support: null }));
      side.hand = []; side.deck = []; side.discard = [];
      side.sp = 8; side.maxSp = 8;
    }
    b.cpu.sp = 2; b.cpu.maxSp = 2;
    return b;
  };
  const play = (b, cardDef, lane, existing = false) => {
    if (!existing) b.player.hand.unshift(cardDef.id);
    const selected = b.player.hand.indexOf(cardDef.id);
    const r = engine.playPlacementCard(b, 'player', selected, lane);
    assert(r.ok, cardDef.id + ': ' + r.message);
    return r.battle;
  };
  const hit = (b, side, lane) => {
    const r = engine.attackPlacementLane(b, side, lane);
    assert(r.ok, r.message);
    return r.battle;
  };
  const finish = (b) => engine.endPlayerTurn(b);
  const start = (b) => engine.runCpuTurn(finish(b));
  const meaning = (definition, jp, en) => {
    assert.equal(definition.rulesText.jp, reviewedRules[definition.id].jp);
    assert.equal(definition.rulesText.en, reviewedRules[definition.id].en);
    for (const chunk of jp) assert(definition.rulesText.jp.includes(chunk), chunk);
    for (const chunk of en) assert(definition.rulesText.en.includes(chunk), chunk);
  };
  // Caretaker: heal and Shield go to different targets, with the leftmost not a free choice.
  {
    const b = blank(41101);
    b.player.lanes[0].unit = unit(left, 'heal-left', { health: 3 });
    b.player.lanes[2].unit = unit(left, 'not-healed-right', { health: 3 });
    const deployed = play(b, caretaker, 1);
    assert.equal(deployed.player.lanes[1].unit.ready, true);
    const done = finish(deployed);
    assert.equal(done.player.lanes[0].unit.health, 5);
    assert.equal(done.player.lanes[2].unit.health, 3);
    assert.equal(done.player.lanes[1].unit.shield, 1);
    assert.equal(done.player.lanes[0].unit.shield, 0);
    meaning(caretaker, ['自分のターン終了時', '左端の味方ユニット', '体力を2回復', 'このユニットにシールド1'],
      ['end of your turn', 'leftmost unit', 'restore 2 Health', 'give this unit 1 Shield']);
    evidence.set('STARTER_CARETAKER_LEFT_HEAL_AND_SELF_SHIELD', caretaker.id);
  }
  // Lunch leader: current and max Health affect the whole team including self; life threshold is independent.
  {
    const chef = card('ELEMENTARY_HERO_CHEF'); const b = blank(41102);
    b.player.life = 10; b.player.deck = [...cardsToDraw];
    b.player.lanes[0].unit = unit(left, 'lunch-ally', { health: 3 });
    b.player.lanes[1].support = support(passiveSupport,'lunch-support');
    const deployed = play(b, chef, 1);
    assert.equal(deployed.player.lanes[0].unit.health, 4);
    assert.equal(deployed.player.lanes[1].unit.health, chef.health + 1);
    assert.equal(engine.getUnitMaxHealth(deployed.player.lanes[1], 1), chef.health + 1);
    assert.equal(engine.getUnitAttack(deployed.player.lanes[1], 1), chef.attack + 1);
    assert.equal(deployed.player.hand.length, 1);
    const aboveHalf = blank(41102);
    aboveHalf.player.life = 11; aboveHalf.player.deck = [...cardsToDraw];
    const noThreshold = play(aboveHalf, chef, 1);
    assert.equal(noThreshold.player.hand.length, 0);
    assert.equal(noThreshold.player.lanes[1].unit.health, chef.health + 1);
    evidence.set('STARTER_CHEF_TEAM_BUFF_AND_HALF_LIFE_DRAW', chef.id);
  }
  // Librarian: replacing N cards does not mean drawing N additional cards, and kill draw is separate.
  {
    const lib = card('ELEMENTARY_HERO_LIBRARIAN'); const b = blank(41103);
    b.player.lanes[1].unit = unit(lib, 'librarian');
    b.player.hand = [caretaker.id]; b.player.deck = [...cardsToDraw];
    const began = start(b);
    assert.equal(began.player.hand.length, 3, 'one redraw + one solid bonus + standard draw');
    assert.equal(began.player.deck.length, 7);
    began.cpu.lanes[1].unit = unit(caretaker, 'first-enemy', {health:1, attackBonus:-caretaker.attack});
    const first = hit(began, 'player', 1);
    assert.equal(first.player.hand.length, 4);
    first.player.lanes[1].unit.ready = true;
    first.cpu.lanes[1].unit = unit(caretaker, 'second-enemy', {health:1, attackBonus:-caretaker.attack});
    const second = hit(first, 'player', 1);
    assert.equal(second.player.hand.length, 4);
    evidence.set('STARTER_LIBRARIAN_REDRAW_AND_KILL_LIMIT', lib.id);
  }
  {
    const rebel = card('HIGH_SCHOOL_HERO_WARRIOR'); const b = blank(41104);
    b.player.life = 10;
    b.player.lanes[0].unit = unit(left, 'first-ally', {health:3});
    b.player.lanes[2].unit = unit(left, 'other-ally', {health:3});
    b.cpu.lanes[1].unit = unit(caretaker, 'rebel-target', {health:18, attackBonus:-caretaker.attack});
    const deployed = play(b, rebel, 1);
    assert.equal(deployed.player.lanes[0].unit.health, 5);
    assert.equal(deployed.player.lanes[2].unit.health, 3);
    deployed.player.lanes[1].unit.ready = true;
    const done = hit(deployed, 'player', 1);
    assert.equal(done.cpu.lanes[1].unit.health,18 - rebel.attack - 1);
    assert.equal(done.player.sp,8 - rebel.spCost + 1);
    const tiedBefore = { ...deployed, cpu: { ...deployed.cpu, sp: deployed.player.sp } };
    const tied = hit(tiedBefore, 'player', 1);
    assert.equal(tied.cpu.lanes[1].unit.health, 18 - rebel.attack, 'the later SP gain cannot enable the earlier tied condition');
    assert.equal(tied.player.sp, 8 - rebel.spCost + 1);
    evidence.set('STARTER_REBEL_OTHER_ALLY_AND_ORDERED_ATTACK', rebel.id);
  }
  {
    const shizuku = card('MAGIC_HERO_SHIZUKU_BEFORE'); const b = blank(41105);
    b.player.life = 10;
    b.cpu.lanes[0].unit = unit(left,'ice-left');
    b.cpu.lanes[1].unit = unit(left,'ice-center');
    b.cpu.lanes[0].support = support(passiveSupport,'ice-support-left',1);
    b.cpu.lanes[2].support = support(passiveSupport,'ice-support-right',2);
    const played = play(b, shizuku, 1);
    assert.equal(played.cpu.lanes[1].unit.health,left.health-1);
    assert(played.cpu.lanes[0].unit.stunned && played.cpu.lanes[1].unit.stunned);
    assert.equal(played.cpu.lanes[0].support,null);
    assert.equal(played.cpu.lanes[2].support.durability,1);
    const full = blank(41105);
    full.player.life = 11;
    full.player.lanes[0].unit = unit(left,'own-left'); full.player.lanes[2].unit = unit(left,'own-right');
    full.cpu.lanes[1].unit = unit(left,'ice-condition');
    full.cpu.lanes[2].support = support(passiveSupport,'ice-support');
    const done = play(full, shizuku, 1);
    assert.equal(done.cpu.lanes[1].unit.health,left.health-1);
    assert(!done.cpu.lanes[1].unit.stunned);
    assert.equal(done.cpu.lanes[2].support.durability,passiveSupport.durability);
    meaning(shizuku,['自分のライフが半分以下','敵ユニット全体','自分の場にユニットの空きレーン','すべての耐久を1減らす'],
      ['your Life is half or lower','all enemy units','you have an empty unit lane','every enemy Support’s Durability by 1']);
    evidence.set('STARTER_SHIZUKU_LOW_LIFE_AND_OPEN_LANE', shizuku.id);
  }
  {
    const akari = card('MAGIC_HERO_AKARI_AFTER');
    for(const lane of [1,2]){
      const b=blank(41106);
      b.player.lanes[0].unit=unit(left,'star-ally',{health:3});
      b.cpu.lanes[0].unit=unit(caretaker,'star-enemy');
      b.cpu.lanes[2].unit=unit(caretaker,'star-enemy-right');
      const done=play(b,akari,lane);
      assert.equal(done.player.lanes[0].unit.health,5);
      assert.equal(done.cpu.lanes[0].unit.stunned,lane===1);
      assert.equal(done.cpu.lanes[2].unit.stunned,lane===1);
    }
    const solo = play(blank(41106),akari,2);
    assert.equal(solo.player.lanes[2].unit.health,akari.health);
    meaning(akari,['以外の左端の味方','ほかに味方ユニットがいなければ','中央レーンに配置','敵ユニット全体'],
      ['leftmost other allied unit','no other allied units','center lane','stun all enemy units']);
    evidence.set('STARTER_AKARI_CENTER_STUN_AND_ALLY_HEAL', akari.id);
  }
  {
    const b=blank(41107);
    b.player.lanes[0].unit=unit(left,'chestnut-left',{health:3});
    b.player.lanes[1].unit=unit(left,'chestnut-center',{health:3});
    const played=play(b,passiveSupport,1);
    assert.equal(played.player.lanes[0].unit.shield,1);
    assert.equal(played.player.lanes[0].unit.health,3);
    assert.equal(played.player.lanes[1].unit.shield,0);
    assert.equal(played.player.lanes[1].unit.health,4);
    assert.equal(start(played).player.lanes[1].unit.health,5);
    evidence.set('STARTER_CHESTNUT_SUPPORT_TARGETS', passiveSupport.id);
  }
  {
    const melos=card('SUPPORT_HASHIRE_MELOS'); const b=blank(41108);
    b.player.deck=[...cardsToDraw];
    b.player.lanes[1].unit=unit(left,'melos-ally',{health:1,attackBonus:-left.attack});
    b.cpu.lanes[1].unit=unit(caretaker,'melos-enemy');
    const played=play(b,melos,1);
    assert.equal(played.player.hand.length,1);
    const done=hit(finish(played),'cpu',1);
    assert.equal(done.player.lanes[1].unit,null);
    assert.equal(done.player.lanes[1].support.durability,melos.durability-1);
    assert.equal(done.player.hand.length,2);
    evidence.set('STARTER_MELOS_COST_ORDER_AND_ALLY_FALL', melos.id);
  }
  {
    const idiom=card('EVENT_KOKUGO_SYUKUGO');
    const b=blank(41109); b.player.deck=[...cardsToDraw]; b.player.hand=[idiom.id,idiom.id];
    b.player.lanes[1].unit=unit(left,'idiom-ally');
    const one=play(b,idiom,1,true); assert.equal(one.player.hand.length,5);
    const two=play(one,idiom,1,true); assert.equal(two.player.hand.length,6,'the second copy draws two, not four');
    const alone=blank(41109); alone.player.deck=[...cardsToDraw];
    assert.equal(play(alone,idiom,0).player.hand.length,3);
    evidence.set('STARTER_IDIOM_BASE_AND_SHARED_DRAW', idiom.id);
  }
  {
    const diary=card('EVENT_KOKUGO_NIKKI'); const b=blank(41110);
    b.player.hand=[diary.id];
    b.cpu.lanes[0].support=support(passiveSupport,'diary-auto',2);
    b.cpu.lanes[2].support=support(passiveSupport,'diary-picked',2);
    const invalid=engine.playPlacementCard(b,'player',0,1);
    assert.equal(invalid.ok,false); assert.strictEqual(invalid.battle,b);
    const played=play(b,diary,2,true);
    assert.equal(played.cpu.lanes[0].support.durability,1);
    assert.equal(played.cpu.lanes[2].support.durability,1);
    const tied=play({...b,cpu:{...b.cpu,sp:5}},diary,2,true);
    assert.equal(tied.cpu.lanes[0].support.durability,2);
    assert.equal(tied.cpu.lanes[2].support.durability,1);
    evidence.set('STARTER_DIARY_PICKED_VS_AUTO_AND_SP_TIE', diary.id);
  }
  return evidence;
}
