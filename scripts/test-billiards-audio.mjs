import assert from 'node:assert/strict';
import { createServer } from 'vite';
const server = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  logLevel: 'error',
});
try {
  const { gameCommand, tickGames } = await server.ssrLoadModule('/src/mini-games/gakuro-craft/homeGames.ts');
  const home = { tile: 9, level: 1, furniture: [{ slot: 2, item: 'billiards' }] };
  const player = { id: 'p', name: 'Player', indoors: true, homeTile: 9, progress: { home } };
  const world = {
    tiles: [],
    homeViews: { 9: home },
    players: { p: player },
    games: {},
    time: 10,
    paused: false,
  };
  world.tiles[9] = { homeOwner: 'p' };
  const send = (c) => gameCommand(world, player, { key: '9:2', ...c });
  send({ type: 'game_join', slot: 2 });
  send({ type: 'game_start' });
  const pool = world.games['9:2'].pool;
  const tick = () => {
    world.time += 0.05;
    tickGames(world, 0.05);
  };
  send({ type: 'game_shot', angle: 0, power: 0.9 });
  assert.equal(pool.impacts[0].kind, 'cue');
  assert.equal(pool.impacts[0].speed, 2.7);
  send({ type: 'game_shot', angle: 0, power: 0.4 });
  assert.equal(pool.impacts.length, 1);
  for (let i = 0; i < 19; i++) tick();
  assert(pool.impacts.filter((i) => i.kind === 'hit').length > 2);
  assert(pool.impacts.every((e, i, all) => !i || (e.id === all[i - 1].id + 1 && e.at >= all[i - 1].at)));
  Object.assign(pool.balls[0], { x: 0.1, y: 0.025, vx: 0, vy: -0.55, potted: false });
  tick();
  assert(pool.impacts.some((e) => e.kind === 'rail' && e.x < 0.2));
  Object.assign(pool.balls[1], { x: 0.5, y: 0.05, vx: 0, vy: -0.2, potted: false });
  tick();
  assert(pool.impacts.some((e) => e.kind === 'pocket'));
  assert(pool.impacts.length <= 20);
  console.log('PASS billiards impacts, duplicate shot rejection, rail, pocket, bounded history');
} finally {
  await server.close();
}
