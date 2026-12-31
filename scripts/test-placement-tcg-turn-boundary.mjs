import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'vite';

const vite = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, watch: null }, appType: 'custom', logLevel: 'error' });
try {
  const base = '/src/mini-games/placement-tcg/';
  const engine = await vite.ssrLoadModule(base + 'placementTcgEngine.ts');
  const cards = await vite.ssrLoadModule(base + 'placementTcgCards.ts');
  const { CARDS_LIBRARY } = await vite.ssrLoadModule('/src/constants.ts');
  const card = (id) => {
    const result = cards.PLACEMENT_TCG_CARD_MAP.get('MTCG_' + id);
    assert(result, id);
    return result;
  };
  const corridor = card('ELEMENTARY_ENEMY_090');
  const snake = card('MAGIC_ENEMY_033');
  const passive = card('ELEMENTARY_HERO_WARRIOR');
  const supportCard = card('SUPPORT_ZENITEN_DO');
  const makeUnit = (def, uid) => ({
    uid, cardId: def.id, health: def.health, attackBonus: 0, healthBonus: 0, shield: 0, ready: true, stunned: false,
  });
  // The missing timed fields also represent older battle snapshots passed to the engine.
  const blank = (seed) => {
    const b = engine.createPlacementBattle(cards.PLACEMENT_TCG_EDITION_DECKS.ELEMENTARY, 0, seed);
    for (const side of [b.player, b.cpu]) {
      side.lanes = Array.from({ length: 3 }, () => ({ unit: null, support: null }));
      side.hand = []; side.deck = []; side.discard = [];
      side.sp = 4; side.maxSp = 4;
    }
    return b;
  };
  const mark = (b, uid) => Object.entries(b.effectMemory).find(([key]) => key.endsWith(':' + uid + ':mark'))?.[1] ?? 0;
  const countLog = (b, def) => b.log.filter(line => line === def.name + '：固有効果').length;
  const uids = (b, side) => b[side].lanes.map(lane => lane.unit?.uid ?? null);

  // Turn end: the corridor can move into a later slot (and should not be redispatched).
  // Turn start: the snake with higher next-turn SP must have exactly one effect, not zero.
  for (const [cardDef, owner, transition] of [[corridor, 'player', engine.endPlayerTurn], [snake, 'cpu', engine.endPlayerTurn]]) {
    for (const [laneIndex, expected] of [[0,1],[1,0],[2,1]]) {
      let b = blank(2200 + laneIndex);
      const uid = 'natural-' + laneIndex;
      b[owner].lanes[laneIndex].unit = makeUnit(cardDef, uid);
      const before = JSON.stringify(b);
      b = transition(b);
      assert.equal(b[owner].lanes[expected].unit?.uid, uid, cardDef.name + ' ' + laneIndex + ': move exactly one adjacent tile');
      assert.equal(mark(b, uid), 1);
      assert.equal(countLog(b, cardDef), 1);
      assert.equal(b[owner].discard.length, 0);
      assert.equal(JSON.parse(before)[owner].lanes[laneIndex].unit.uid, uid);
      assert.equal(b.effectDepth, 0);
      const next = engine.endPlayerTurn(engine.runCpuTurn(b));
      const nextLane = expected === 0 ? 1 : 0;
      assert.equal(next[owner].lanes[nextLane].unit?.uid, uid, cardDef.name + ': next matching boundary triggers again');
      assert.equal(mark(next, uid), 2);
      assert.equal(countLog(next, cardDef), 2);
    }
  }

  // Two copies are two units, not a card-ID lock. Left-to-right snapshot is
  // observable: the first copy takes center; the right copy cannot jump over it.
  for (const [cardDef, owner] of [[corridor,'player'],[snake,'cpu']]) {
    const b = blank(2204);
    b[owner].lanes[0].unit=makeUnit(cardDef,'first-copy');
    b[owner].lanes[2].unit=makeUnit(cardDef,'second-copy');
    const result=engine.endPlayerTurn(b);
    assert.deepEqual(uids(result,owner),[null,'first-copy','second-copy']);
    assert.equal(mark(result,'first-copy'),1);
    assert.equal(mark(result,'second-copy'),1);
    assert.equal(countLog(result,cardDef),2);
  }

  // A hostile turn is not the owner's end trigger. Likewise the owner's own
  // turn finish must not fire a start-only program while the CPU starts.
  for(const [cardDef, owner] of [[corridor,'cpu'],[snake,'player']]){
    const b=blank(2205);
    if(owner==='player') { b.cpu.maxSp=3; b.cpu.sp=3; }
    b[owner].lanes[0].unit=makeUnit(cardDef,'other-boundary');
    const first=engine.endPlayerTurn(b);
    assert.equal(mark(first,'other-boundary'),0);
    const next=engine.runCpuTurn(first);
    assert.equal(mark(next,'other-boundary'),1);
    assert.deepEqual(uids(next,owner),[null,'other-boundary',null]);
  }
  {
    const b=blank(2206);
    b.player.lanes[1].unit=makeUnit(passive,'blocking-center');
    b.player.lanes[2].unit=makeUnit(corridor,'corner');
    const result=engine.endPlayerTurn(b);
    assert.deepEqual(uids(result,'player'),[null,'blocking-center','corner']);
    assert.equal(mark(result,'corner'),1,'the empty-but-nonadjacent lane still meets the explicit MARK condition');
    assert.equal(countLog(result,corridor),1);
  }
  {
    const b=blank(2207);
    b.cpu.lanes[0].unit=makeUnit(snake,'moved-to-support');
    b.cpu.lanes[1].support={uid:'center-support',cardId:supportCard.id,durability:supportCard.durability};
    const result=engine.endPlayerTurn(b);
    const unit=result.cpu.lanes[1].unit;
    assert.equal(unit.uid,'moved-to-support');
    assert.equal(unit.shield,1,'different support still resolves in the later slot');
    assert.equal(unit.timedAttackBonuses.length,1);
    assert.equal(unit.timedAttackBonuses[0].amount,1);
    assert.equal(countLog(result,supportCard),1);
    assert(result.log.indexOf(supportCard.name+'：固有効果')<result.log.indexOf(snake.name+'：固有効果'));
    assert.equal(b.cpu.lanes[1].unit,null,'public reducers do not mutate source snapshots');
  }

  // Compare full deterministic state traces for unaffected opening battles.
  // These hashes were measured on the prior engine, before the S5 change.
  // For the supply artwork migration, normalize only exact play-log labels.
  // All other state, including other log messages, must match the original hash.
  const legacyPlayLabels = new Map(Object.entries(cards.PLACEMENT_TCG_SUPPORT_ART_REPLACEMENTS).map(([oldId,newId]) => [
    'あなた：' + CARDS_LIBRARY[newId].name + 'を使用', 'あなた：' + CARDS_LIBRARY[oldId].name + 'を使用',
  ]));
  const control = [
    ['ELEMENTARY',0,2221,'62a0a721637a3378b778192551341b2547093eca5603e5e01cec3ffc9d897176'],
    ['HIGH_SCHOOL',1,2222,'69882e94b262d8e31f7e1e916c7066255b00a17de52beb2eb16c0703d28f2bfb'],
    ['MAGIC',2,2223,'bc37c3fd31b161da1f9b1b78c7a23d8456061482767a41ef522ac4f8b59e7ff3'],
  ];
  for (const [edition,index,seed,expected] of control) {
    let battle=engine.createPlacementBattle(cards.PLACEMENT_TCG_EDITION_DECKS[edition],index,seed);
    const history=[battle];
    for(let round=0;round<7&&!battle.winner;round++){
      for(let attempt=0;attempt<3;attempt++){
        let played=false;
        for(let hand=0;hand<battle.player.hand.length&&!played;hand++){
          for(let lane=0;lane<3&&!played;lane++){
            const result=engine.playPlacementCard(battle,'player',hand,lane);
            if(result.ok){battle=result.battle;played=true;}
          }
        }
        if(!played||battle.winner)break;
      }
      for(let lane=0;lane<3&&!battle.winner;lane++){
        const result=engine.attackPlacementLane(battle,'player',lane);
        if(result.ok)battle=result.battle;
      }
      if(!battle.winner)battle=engine.runCpuTurn(engine.endPlayerTurn(battle));
      history.push(battle);
    }
    const normalizedHistory = history.map(turn => ({ ...turn, log: turn.log.map(line => legacyPlayLabels.get(line) ?? line) }));
    assert.equal(createHash('sha256').update(JSON.stringify(normalizedHistory)).digest('hex'),expected,edition+' baseline');
  }
  console.log('PASS S5 turn boundaries: both exact IDs, 6 initial placements, next turn, both owners, distinct same-ID units, blocked adjacency, support order, 3 deterministic CPU traces identical after exact supply play-label migration');
}finally{
  await vite.close();
}
