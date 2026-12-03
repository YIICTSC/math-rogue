import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent' });
try {
  const { PLACEMENT_TCG_CARDS, PLACEMENT_TCG_CARD_MAP, PLACEMENT_TCG_EDITION_DECKS } =
    await server.ssrLoadModule('/src/mini-games/placement-tcg/placementTcgCards.ts');
  const e = await server.ssrLoadModule('/src/mini-games/placement-tcg/placementTcgEngine.ts');
  const { getPlacementDestinations } = await server.ssrLoadModule('/src/mini-games/placement-tcg/placementTcgTargets.ts');
  const seed = Date.parse('2026-12-03T05:30:06Z');
  const deck = PLACEMENT_TCG_EDITION_DECKS.ELEMENTARY;
  const initial = e.createPlacementBattle(deck, 0, seed);
  const affordable = battle => battle.player.hand.findIndex(id => {
    const card = PLACEMENT_TCG_CARD_MAP.get(id);
    return card.kind === 'UNIT' && card.spCost <= battle.player.sp;
  });
  const freeze = object => {
    if (object && typeof object === 'object' && !Object.isFrozen(object)) {
      Object.freeze(object);
      for (const value of Object.values(object)) freeze(value);
    }
    return object;
  };
  const logicalPreview = (source, hand) => {
    const snapshot = JSON.stringify(source);
    const random = Math.random;
    try {
      Math.random = () => { throw new Error('Preview cannot consume random state'); };
      const results = getPlacementDestinations(freeze(source), hand);
      const repeated = getPlacementDestinations(source, hand);
      assert.deepEqual(repeated, results);
      assert.equal(JSON.stringify(source), snapshot, 'No change to hand, SP, board, log, serial, or deck sequence');
      assert.equal(results.length, 3);
      for (let lane = 0; lane < 3; lane++) {
        const { ok, message } = e.playPlacementCard(source, 'player', hand, lane);
        assert.deepEqual(results[lane], { ok, message });
        assert.deepEqual(Object.keys(results[lane]).sort(), ['message','ok'], 'Never leak the speculative board');
      }
      return results;
    } finally { Math.random = random; }
  };
  const first = affordable(initial);
  assert(first >= 0);
  assert.deepEqual(logicalPreview(initial, first).map(x => x.ok), [true,true,true]);
  const placed = e.playPlacementCard(initial, 'player', first, 2).battle;
  const turnTwo = e.runCpuTurn(e.endPlayerTurn(placed));
  assert(turnTwo.player.lanes[2].unit);
  const second = affordable(turnTwo);
  assert(second >= 0);
  const mixed = logicalPreview(turnTwo, second);
  assert.deepEqual(mixed.map(x => x.ok), [true,true,false]);
  assert.equal(mixed[2].message, 'ユニット枠が埋まっています。');

  const event = PLACEMENT_TCG_CARDS.find(card => card.effect === 'EVENT_DAMAGE');
  const noEnemies = e.createPlacementBattle(deck, 0, seed);
  noEnemies.player.hand = [event.id]; noEnemies.player.sp = 8;
  assert(logicalPreview(noEnemies, 0).every(x => !x.ok && x.message === 'この効果の対象がいません。'));
  const noSp = e.createPlacementBattle(deck, 0, seed); noSp.player.sp = 0;
  assert(logicalPreview(noSp, affordable(initial)).every(x => !x.ok));
  for (const definition of PLACEMENT_TCG_CARDS) {
    const sample = structuredClone(initial);
    sample.player.hand = [definition.id];
    sample.player.sp = 8;
    logicalPreview(sample, 0);
  }
  assert.deepEqual(e.createPlacementBattle(deck, 0, seed), initial, 'Original seeded game reproduces the identical state after previews');
  console.log('PASS placement previews: unchanged/frozen source, no random consumption, exact validator results, unit slot, event target, SP, and every catalog entry on the fixture');
} finally { await server.close(); }
