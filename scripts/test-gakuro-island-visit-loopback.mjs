import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import { WebSocket } from 'ws';

const result = await build({
  entryPoints: ['server/islandVisitLoopback.ts'], bundle: true, write: false, format: 'cjs',
  platform: 'node', external: ['ws']
});
const mod = { exports: {} };
new Function('require', 'module', 'exports', result.outputFiles[0].text)(
  createRequire(import.meta.url), mod, mod.exports
);
const { startIslandVisitLoopback, ISLAND_VISIT_LOOPBACK_PATH } = mod.exports;
const origin = 'http://127.0.0.1:39381';
const map = { version: 1, access: 'view-only', width: 2, height: 2,
  terrain: ['grass', 'sand', 'sea', 'path'] };
let now = 1_800_000_000_000;
await assert.rejects(startIslandVisitLoopback({ enabled: false, origin }));
await assert.rejects(startIslandVisitLoopback({ enabled: true, origin: 'https://example.invalid' }));
const adapter = await startIslandVisitLoopback({ enabled: true, origin, now: () => now });
const sockets = [];
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
async function client() {
  const socket = new WebSocket(adapter.url, { origin });
  sockets.push(socket);
  const queue = [], history = [];
  socket.on('error', () => {}); // Handshake promise below owns failure.
  socket.on('message', value => {
    const packet = JSON.parse(value);
    queue.push(packet);
    history.push(packet);
  });
  await new Promise((resolve, reject) => {
    socket.once('open', resolve);
    socket.once('error', reject);
  });
  return {
    socket, history,
    send: packet => socket.send(JSON.stringify(packet)),
    async take(types) {
      const accepted = typeof types === 'string' ? [types] : types;
      const limit = Date.now() + 4_000;
      do {
        const i = queue.findIndex(x => accepted.includes(x.type));
        if (i >= 0) return queue.splice(i, 1)[0];
        await delay(8);
      } while (Date.now() < limit);
      assert.fail('Expected ' + accepted.join('/') + '; received ' + queue.map(x => x.type).join(','));
    },
    async stop() {
      if (socket.readyState === WebSocket.CLOSED) return;
      await new Promise(resolve => { socket.once('close', resolve); socket.close(); });
    }
  };
}
const failUpgrade = (url, options) => new Promise((resolve, reject) => {
  const socket = new WebSocket(url, options);
  socket.once('open', () => { socket.terminate(); reject(new Error('Unexpected upgrade')); });
  socket.once('error', error => {
    try { assert.match(error.message, /403/); resolve(); } catch (cause) { reject(cause); }
  });
});
try {
  assert(new URL(adapter.url).hostname === '127.0.0.1');
  assert(new URL(adapter.url).pathname === ISLAND_VISIT_LOOPBACK_PATH);
  const res = await fetch(adapter.url.replace(/^ws:/, 'http:'));
  assert.equal(res.status, 404);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  await failUpgrade(adapter.url, {});
  await failUpgrade(adapter.url + '?unexpected=1', { origin });

  const host = await client(), first = await client();
  host.send({ type: 'open', confirmed: true, map });
  const room = await host.take('session');
  assert.equal(room.role, 'host');
  assert.equal(room.maxPlayers, 4);
  assert.match(room.code, /^[A-F0-9]{16}$/);
  assert.match(room.token, /^[a-zA-Z0-9_-]{43}$/);
  assert(room.expiresAt > now);
  first.send({ type: 'request', code: room.code });
  const seat = await first.take('session');
  assert.equal(seat.role, 'guest');
  assert.notEqual(seat.token, room.token);
  await first.take('waiting');
  let roster;
  do { roster = await host.take('roster'); } while (!roster.guests.length);
  const firstSeat = roster.guests[0].seat;
  assert.deepEqual(roster.guests[0], { seat: firstSeat, approved: false, connected: true });
  assert(!first.history.some(p => p.type === 'view' || p.type === 'roster'));
  host.send({ type: 'approve', seat: firstSeat });
  assert.deepEqual((await first.take('view')).map, map);
  assert(!host.history.some(p => p.type === 'view'));

  await host.stop();
  await first.take('paused');
  const reconnect = await client();
  reconnect.send({ type: 'resume', code: room.code, token: room.token });
  const resumed = await reconnect.take('session');
  assert.equal(resumed.role, 'host');
  assert.deepEqual((await first.take('view')).map, map);

  const guests = await Promise.all([client(), client()]);
  for (const guest of guests) {
    guest.send({ type: 'request', code: room.code });
    await guest.take('session'); await guest.take('waiting');
    assert(!guest.history.some(p => p.type === 'view'));
  }
  const extra = await client();
  extra.send({ type: 'request', code: room.code });
  await extra.take('denied');
  assert(!extra.history.some(p => p.type === 'session' || p.type === 'view'));

  reconnect.send({ type: 'revoke', seat: firstSeat });
  await first.take(['closed','denied']);
  assert(first.history.filter(p => p.type === 'view').length === 2);
  now = room.expiresAt + 1;
  await reconnect.take('closed');
  for (const guest of guests) await guest.take('closed');
  const expired = await client();
  expired.send({ type: 'request', code: room.code });
  await expired.take('denied');
  assert(!expired.history.some(p => p.type === 'view'));

  const host2 = await client(), waiting = await client();
  host2.send({ type: 'open', confirmed: true, map });
  const room2 = await host2.take('session');
  assert.notEqual(room2.code, room.code);
  waiting.send({ type: 'request', code: room2.code });
  await waiting.take('session'); await waiting.take('waiting');
  let roster2;
  do { roster2 = await host2.take('roster'); } while (!roster2.guests.length);
  host2.send({ type: 'decline', seat: roster2.guests[0].seat });
  await waiting.take('closed');
  assert(!waiting.history.some(p => p.type === 'view'));

  const viewer = await client();
  viewer.send({ type: 'request', code: room2.code });
  const viewerSession = await viewer.take('session');
  let roster3;
  do { roster3 = await host2.take('roster'); } while (!roster3.guests.length);
  host2.send({ type: 'approve', seat: roster3.guests[0].seat });
  await viewer.take('view');
  await viewer.stop();
  let waitingForDisconnect;
  do { waitingForDisconnect = await host2.take('roster'); }
  while (!waitingForDisconnect.guests.some(g => !g.connected));
  now += 45_001;
  const stale = await client();
  stale.send({ type: 'resume', code: room2.code, token: viewerSession.token });
  await stale.take('denied');
  assert(!stale.history.some(p => p.type === 'view'));
  host2.send({ type: 'close' });
  await host2.take('closed');
  console.log('PASS: bounded loopback only, two clients (plus capacity clients), host consent, pause/resume, revoke, room expiry');
} finally {
  for (const socket of sockets) socket.terminate();
  await adapter.close();
}
