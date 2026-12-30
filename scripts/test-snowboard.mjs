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
  const load = (p) => server.ssrLoadModule('/src/mini-games/gakuro-craft/' + p + '.ts');
  const { gameCommand, tickGames } = await load('homeGames');
  const { progressCommand } = await load('progression');
  const { spawn, advance, control, LENGTH, features, lanes, forest } = await load('snowboard/slope');
  const { furnishing } = await server.ssrLoadModule('/src/rpg/homeCatalog.ts');
  assert.equal(furnishing('snowboard').game, 'snowboard');
  const home = { tile: 9, level: 1, furniture: [] };
  const p = {
    name: 'Test',
    id: 'p',
    indoors: true,
    homeTile: 9,
    coins: 10,
    bag: { wood: 10 },
    progress: { home, daily: { day: 0 } },
  };
  const w = { tiles: [], homeViews: { 9: home }, players: { p }, games: {}, time: 1, paused: false };
  w.tiles[9] = { homeOwner: 'p' };
  const send = (type, extra = {}) => gameCommand(w, p, { type, key: '9:2', slot: 2, ...extra });
  send('game_join');
  assert.equal(Object.keys(w.games).length, 0);
  progressCommand(w, p, { type: 'home_make', item: 'snowboard' });
  progressCommand(w, p, { type: 'home_place', item: 'snowboard', slot: 2 });
  assert.equal(home.furniture[0].item, 'snowboard');
  send('game_join');
  send('game_start');
  const g = w.games['9:2'];
  assert.equal(g.phase, 'playing');
  const cmd = (action, steer = 0) => send('game_snow', { steer, brake: false, action });
  const step = (n = 1) => {
    for (let i = 0; i < n; i++) {
      w.time += 0.025;
      tickGames(w, 0.025);
    }
  };
  cmd('pause');
  step(40);
  assert.equal(g.snow.d, 0);
  cmd('pause');
  cmd('jump');
  cmd('spin');
  cmd('grab');
  step(46);
  assert.equal(g.snow.landings, 1);
  assert.equal(g.snow.combo, 1);
  assert(g.snow.points > 400);
  cmd(undefined, -1);
  step(15);
  assert(g.snow.x < 0);
  cmd(undefined, NaN);
  assert(Number.isFinite(g.snow.steer));
  step(13000);
  assert.equal(g.phase, 'finished');
  assert.equal(g.snow.d, LENGTH);
  assert.equal(w.learning.p.matches, 1);
  send('game_start');
  assert.equal(g.snow.points, 0);
  assert.equal(g.snow.d, 0);
  send('game_leave');
  assert.equal(Object.keys(w.games).length, 0);
  assert.deepEqual(forest(96), forest(96));
  for (const i of [-1, 0, 1]) {
    let s = spawn();
    for (let j = 0; j < 6000 && s.d < LENGTH; j++) {
      const target = lanes(s.d + 9)[i + 1];
      control(s, {
        steer: (target - s.x) * 0.16,
        brake: false,
        action: s.air && s.air < 0.06 && !s.flip ? 'flip' : undefined,
      });
      advance(s, 0.025);
    }
    assert.equal(s.d, LENGTH);
    assert(s.points > 0);
    console.log('route', i, s.gates, s.jumps, s.points);
  }
  const r = spawn();
  control(r, { action: 'jump', brake: false, steer: 0 });
  advance(r, 0.3);
  advance(r, 0.3);
  control(r, { action: 'flip', brake: false, steer: 0 });
  advance(r, 0.3);
  advance(r, 0.3);
  assert.equal(r.falls, 1);
  assert(features.some((f) => f.jump));
  console.log('PASS furniture, controls, tricks, crash, routes, learning, finish, retry and exit');
} finally {
  await server.close();
}
