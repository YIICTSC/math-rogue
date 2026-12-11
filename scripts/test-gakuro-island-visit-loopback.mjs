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
let adapter = await startIslandVisitLoopback({ enabled: true, origin, now: () => now });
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

  async function findRoster(owner, predicate) {
    for (let i = 0; i < 24; ++i) {
      const packet = await owner.take('roster');
      if (predicate(packet.guests)) return packet.guests;
    }
    assert.fail('Expected roster transition');
  }

  const guests = [first, ...await Promise.all([client(), client()])];
  const sessions = [seat];
  const seats = [firstSeat];
  for (const [i, guest] of guests.entries()) {
    if (i === 0) continue;
    guest.send({ type: 'request', code: room.code });
    sessions[i] = await guest.take('session');
    assert.equal(sessions[i].role, 'guest');
    assert.equal(sessions[i].code, room.code);
    await guest.take('waiting');
    const rows = await findRoster(reconnect, rows => rows.length === i + 1);
    seats[i] = rows[i].seat;
    assert.deepEqual(rows[i], { seat: seats[i], approved: false, connected: true });
    assert(!guest.history.some(p => p.type === 'view'));
  }
  assert.equal(new Set([resumed.token, ...sessions.map(x => x.token)]).size, 4);
  const extra = await client();
  extra.send({ type: 'request', code: room.code });
  await extra.take('denied');
  assert(!extra.history.some(p => p.type === 'session' || p.type === 'view'));

  // A disconnected pending guest keeps their seat but not access to the view.
  await guests[2].stop();
  await findRoster(reconnect, rows => rows.some(g => g.seat === seats[2] && !g.connected));
  now += 44_999;
  const waitingResumed = await client();
  waitingResumed.send({ type: 'resume', code: room.code, token: sessions[2].token });
  const waitingNewSession = await waitingResumed.take('session');
  assert.notEqual(waitingNewSession.token, sessions[2].token);
  await waitingResumed.take('waiting');
  assert(!waitingResumed.history.some(p => p.type === 'view'));
  await findRoster(reconnect, rows => rows.some(g => g.seat === seats[2] && g.connected && !g.approved));
  guests[2] = waitingResumed;

  // All three guests on the same invite really view the map after individual approval.
  for (let i = 1; i < guests.length; i++) {
    reconnect.send({ type: 'approve', seat: seats[i] });
    assert.deepEqual(await guests[i].take('view'), { type: 'view', map });
  }
  await findRoster(reconnect, rows => rows.length === 3 && rows.every(g => g.approved && g.connected));
  assert(guests.every(g => !g.history.some(p => p.type === 'roster')));

  // A previously approved guest can reconnect while the host is away, but stays paused.
  await guests[1].stop();
  await findRoster(reconnect, rows => rows.some(g => g.seat === seats[1] && !g.connected));
  await reconnect.stop();
  await Promise.all([guests[0].take('paused'), guests[2].take('paused')]);
  const visitorResumed = await client();
  visitorResumed.send({ type: 'resume', code: room.code, token: sessions[1].token });
  const visitorNewSession = await visitorResumed.take('session');
  assert.equal(visitorNewSession.role, 'guest');
  assert.notEqual(visitorNewSession.token, sessions[1].token);
  await visitorResumed.take('paused');
  assert(!visitorResumed.history.some(p => p.type === 'view'));
  guests[1] = visitorResumed;
  const hostAgain = await client();
  hostAgain.send({ type: 'resume', code: room.code, token: resumed.token });
  const hostNewSession = await hostAgain.take('session');
  assert.equal(hostNewSession.role, 'host');
  assert.notEqual(hostNewSession.token, resumed.token);
  await Promise.all(guests.map(async guest => assert.deepEqual(await guest.take('view'), { type: 'view', map })));
  const restored = await findRoster(hostAgain, rows => rows.length === 3);
  assert.deepEqual(restored, seats.map(seat => ({ seat, approved: true, connected: true })));

  // Revocation closes exactly one viewing socket, and the freed seat can be used.
  hostAgain.send({ type: 'revoke', seat: seats[0] });
  assert.deepEqual(await guests[0].take('closed'), { type: 'closed' });
  await findRoster(hostAgain, rows => rows.length === 2 && !rows.some(g => g.seat === seats[0]));
  const replacement = await client();
  replacement.send({ type: 'request', code: room.code });
  await replacement.take('session'); await replacement.take('waiting');
  assert(!replacement.history.some(p => p.type === 'view'));
  const newRows = await findRoster(hostAgain, rows => rows.length === 3);
  assert(newRows[2].seat > seats[2]);
  hostAgain.send({ type: 'approve', seat: newRows[2].seat });
  assert.deepEqual(await replacement.take('view'), { type: 'view', map });
  now = room.expiresAt;
  await hostAgain.take('closed');
  for (const guest of [guests[1], guests[2], replacement]) await guest.take('closed');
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
  now += 45_000;
  const stale = await client();
  stale.send({ type: 'resume', code: room2.code, token: viewerSession.token });
  await stale.take('denied');
  assert(!stale.history.some(p => p.type === 'view'));
  const restartGuest = await client();
  restartGuest.send({ type: 'request', code: room2.code });
  const restartGuestSession = await restartGuest.take('session');
  await restartGuest.take('waiting');
  let lastRoster;
  do { lastRoster = await host2.take('roster'); } while (!lastRoster.guests.some(g=>!g.approved && g.connected));
  host2.send({ type: 'approve', seat: lastRoster.guests.find(g=>!g.approved && g.connected).seat });
  await restartGuest.take('view');
  const liveSocketClosed = new Promise(resolve => restartGuest.socket.once('close', resolve));
  const port = adapter.port;
  await adapter.close();
  await liveSocketClosed;
  adapter = await startIslandVisitLoopback({ enabled: true, origin, port, now: () => now });
  const checkInvalidated = async packet => {
    const c = await client();
    c.send(packet);
    await c.take('denied');
    assert(!c.history.some(p=>p.type==='view'||p.type==='session'||p.type==='coop-progress'));
  };
  await checkInvalidated({ type: 'request', code: room2.code });
  await checkInvalidated({ type: 'resume', code: room2.code, token: room2.token });
  await checkInvalidated({ type: 'resume', code: room2.code, token: restartGuestSession.token });
  const nextHost = await client();
  nextHost.send({ type: 'open', confirmed: true, map });
  assert.notEqual((await nextHost.take('session')).code, room2.code);
  console.log('PASS service stop and fresh start on same local port disconnects approved visitor and invalidates previous invitation and both resume tokens');
  console.log('PASS: localhost only; host and 3 approved visitors, individual consent, pending and approved resume, host pause/resume, revocation/replacement, exact guest and room deadlines');
} finally {
  for (const socket of sockets) socket.terminate();
  await adapter.close();
}
