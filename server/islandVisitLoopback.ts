import { randomBytes, randomInt } from 'node:crypto';
import { createServer,type IncomingMessage } from 'node:http';
import type { AddressInfo } from 'node:net';
import { WebSocket, WebSocketServer } from 'ws';
import { decodeIslandVisitClient, decodeIslandVisitServer, VISIT_PACKET_LIMIT } from '../src/mini-games/gakuro-island/islandVisitWire';
import { createIslandVisitRoom, stepIslandVisitRoom } from '../src/mini-games/gakuro-island/islandVisitRoom';

export const ISLAND_VISIT_LOOPBACK_PATH = '/island-visit-loopback';
const MAX_SOCKETS = 24, MAX_ROOMS = 4;
const BACKLOG = 96 * 1024, IDLE_MS = 25_000, RATE_WINDOW_MS = 10_000, PACKETS_PER_WINDOW = 40;
type Room = NonNullable<ReturnType<typeof createIslandVisitRoom>['room']>;
type Transition = ReturnType<typeof createIslandVisitRoom>;
export type IslandVisitTrialRole = 'operator'|'visitor';
const HOST_ACTIONS=new Set(['open','approve','decline','revoke','close','coop-start','coop-stop','treasure-start','treasure-stop','build-start','build-stop','pond-start','pond-stop']);
type Socket = { ws: WebSocket; trialRole?:IslandVisitTrialRole; code?: string; alive: boolean; received: number; windowAt: number };
interface Options {
  // Deliberately no environment-variable default and no production entry-point import.
  enabled: true;
  cooperativeEnabled?: true;
  origin: string;
  port?: number;
  now?: () => number;
  // Optional isolated pilot only: a trusted same-machine edge authenticates the upgrade.
  trialAuthorize?: (request:IncomingMessage) => IslandVisitTrialRole|null;
}
function canonicalVisitOrigin(origin: string): boolean {
  try {
    const u = new URL(origin);
    return u.origin === origin && u.protocol === 'http:' && u.hostname === '127.0.0.1' && !!u.port;
  } catch { return false; }
}

export async function startIslandVisitLoopback(options: Options) {
  if (options?.enabled !== true || !canonicalVisitOrigin(options.origin)) throw new Error('Visit loopback requires explicit opt-in and a loopback HTTP origin with a port.');
  const { origin } = options;
  const port = options.port ?? 0, clock = options.now ?? Date.now;
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new RangeError('Invalid visit loopback port.');

  const http = createServer((_req, res) => {
    res.writeHead(404, { 'Cache-Control': 'no-store', 'Connection': 'close' });
    res.end();
  });
  http.maxConnections = MAX_SOCKETS + 4;
  http.headersTimeout = 5_000;
  http.requestTimeout = 8_000;
  http.setTimeout(8_000, socket => socket.destroy());
  const wss = new WebSocketServer({ noServer: true, maxPayload: VISIT_PACKET_LIMIT, perMessageDeflate: false });
  const trialRoles=new WeakMap<WebSocket,IslandVisitTrialRole>();
  const peers = new Map<string, Socket>();
  const rooms = new Map<string, Room>();
  let ended = false;
  const stamp = () => { const now = clock(); return Number.isSafeInteger(now) && now >= 0 ? now : Date.now(); };
  const id = () => randomBytes(16).toString('hex');
  const token = () => randomBytes(32).toString('base64url');

  const send = (peer: Socket, packet: Transition['effects'][number]['packet']) => {
    if (peer.ws.readyState !== WebSocket.OPEN) return;
    const validated = decodeIslandVisitServer(packet);
    if (!validated) { peer.ws.terminate(); return; }
    const serialized = JSON.stringify(validated);
    const bytes = Buffer.byteLength(serialized);
    if (bytes > VISIT_PACKET_LIMIT || peer.ws.bufferedAmount + bytes > BACKLOG) { peer.ws.terminate(); return; }
    peer.ws.send(serialized, error => { if (error) peer.ws.terminate(); });
  };
  const apply = (code: string, transition: Transition) => {
    if (transition.room) rooms.set(code, transition.room);
    else rooms.delete(code);
    for (const effect of transition.effects) {
      const peer = peers.get(effect.connection);
      if (!peer) continue;
      if (effect.packet.type === 'session') peer.code = code;
      send(peer, effect.packet);
      if (effect.close) {
        peer.code = undefined;
        peer.ws.close(1000);
      }
    }
    if (!transition.room) for (const peer of peers.values()) if (peer.code === code) peer.code = undefined;
  };
  const reject = (peer: Socket) => send(peer, { type: 'denied' });
  const tick = (now = stamp()) => {
    for (const [code, room] of rooms) apply(code, stepIslandVisitRoom(room, { type: 'tick', now }));
  };

  http.on('upgrade', (req, socket, head) => {
    const localPort = (http.address() as AddressInfo | null)?.port;
    const trialRole=options.trialAuthorize?.(req);
    if (ended || options.trialAuthorize!==undefined&&!trialRole || !localPort || req.method !== 'GET' || req.url !== ISLAND_VISIT_LOOPBACK_PATH ||
        req.socket.remoteAddress !== '127.0.0.1' || req.headers.host !== '127.0.0.1:' + localPort ||
        req.headers.origin !== origin || req.headers['sec-websocket-protocol'] !== undefined ||
        peers.size >= MAX_SOCKETS) {
      socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\nContent-Length: 0\r\n\r\n');
      return;
    }
    wss.handleUpgrade(req, socket, head, ws => {if(trialRole)trialRoles.set(ws,trialRole);wss.emit('connection', ws, req);});
  });
  wss.on('connection', ws => {
    const connection = id();
    const peer: Socket = { ws, trialRole:trialRoles.get(ws), alive: true, received: 0, windowAt: Date.now() };
    peers.set(connection, peer);
    ws.on('pong', () => { peer.alive = true; });
    ws.on('error', () => ws.terminate());
    ws.on('close', () => {
      peers.delete(connection);
      const code = peer.code, room = code && rooms.get(code);
      if (code && room && !ended) apply(code, stepIslandVisitRoom(room, { type: 'disconnect', connection, now: stamp() }));
    });
    ws.on('message', (data, isBinary) => {
      if (ended || peer.ws.readyState !== WebSocket.OPEN) return;
      const realtime = Date.now();
      if (realtime - peer.windowAt >= RATE_WINDOW_MS) { peer.received = 0; peer.windowAt = realtime; }
      if (++peer.received > PACKETS_PER_WINDOW) { ws.close(1008); return; }
      if (isBinary) { ws.close(1003); return; }
      let value: unknown;
      try { value = JSON.parse(data.toString()); } catch { reject(peer); return; }
      const message = decodeIslandVisitClient(value);
      if (!message || (peer.trialRole==='visitor'&&HOST_ACTIONS.has(message.type)) || (peer.trialRole==='operator'&&message.type==='request')) { reject(peer); return; }
      const now = stamp();
      tick(now);
      if (peer.ws.readyState !== WebSocket.OPEN) return;
      if (message.type === 'open') {
        if (peer.code || rooms.size >= MAX_ROOMS) { reject(peer); return; }
        let code: string;
        do { code = randomBytes(8).toString('hex').toUpperCase(); } while (rooms.has(code));
        apply(code, createIslandVisitRoom({ connection, code, token: token(), message, now,
          ...(options.cooperativeEnabled===true?{cooperativeEnabled:true as const}:{}) }));
        return;
      }
      if ((message.type === 'request' || message.type === 'resume') && peer.code) { reject(peer); return; }
      const code = message.type === 'request' || message.type === 'resume' ? message.code : peer.code;
      const room = code && rooms.get(code);
      if (!code || !room) { reject(peer); return; }
      if(peer.trialRole&&message.type==='resume'&&((room.host.token===message.token)!==(peer.trialRole==='operator'))){reject(peer);return;}
      apply(code, stepIslandVisitRoom(room, { type: 'packet', connection, message, now,
        ...(message.type === 'request' || message.type === 'resume' ? { issuedToken: token() } : {}),
        ...(options.cooperativeEnabled===true && message.type==='treasure-start' ? { treasureDraw: randomInt(1_000_000) / 1_000_000 } : {}) }));
    });
  });

  const sweep = setInterval(tick, 1_000);
  const heartbeat = setInterval(() => {
    for (const peer of peers.values()) {
      if (peer.ws.readyState !== WebSocket.OPEN) continue;
      if (!peer.alive) { peer.ws.terminate(); continue; }
      peer.alive = false;
      peer.ws.ping();
    }
  }, IDLE_MS);
  sweep.unref();
  heartbeat.unref();
  try {
    await new Promise<void>((resolve, reject) => {
      http.once('error', reject);
      http.listen(port, '127.0.0.1', () => {
        http.removeListener('error', reject);
        resolve();
      });
    });
  } catch (error) {
    clearInterval(sweep);
    clearInterval(heartbeat);
    wss.close();
    throw error;
  }
  const address = http.address() as AddressInfo;
  return {
    port: address.port,
    url: 'ws://127.0.0.1:' + address.port + ISLAND_VISIT_LOOPBACK_PATH,
    // Locks lifetime to the owning QA harness; no external status or mutation endpoint.
    async close() {
      if (ended) return;
      ended = true;
      clearInterval(sweep);
      clearInterval(heartbeat);
      rooms.clear();
      for (const peer of peers.values()) peer.ws.terminate();
      peers.clear();
      await Promise.all([
        new Promise<void>(resolve => wss.close(() => resolve())),
        new Promise<void>(resolve => http.close(() => resolve()))
      ]);
    }
  };
}
