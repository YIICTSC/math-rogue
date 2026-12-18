import Peer, { type DataConnection, type PeerOptions } from 'peerjs';
import { createHostRoomCode } from '../../services/onlineTransport';
import { shouldReportPeerError } from './tableNetworkPolicy';
import { tableRoomCode } from './tableInvite';

export type TableProfile = { name: string; hero: string };
type Member = TableProfile & { id: string; cpu: boolean };
type Packet = { selfId: string };
type CachedState = { sequence: number; json: string };
type ReservedSeat = { key: string; expires?: ReturnType<typeof setTimeout> };
const REJOIN_MS=16000, HOLD_SEAT_MS=18000, SYNC_MS=3500;
interface Session<A> {
  members: Member[];
  join(member: Member): boolean;
  leave(id: string): void;
  command(id: string, action: A, revision: number): boolean;
  tick(): void;
}

type TransportOptions<P extends Packet> = {
  namespace: string;
  protocol: number;
  seats: number;
  revision: (packet: P | null) => number;
  live: (packet: P | null) => boolean;
};

/** Transport for host-authoritative turn-based tables and offline CPU matches. */
export abstract class PeerTableRoom<P extends Packet, A, S extends Session<A>> {
  private peer: Peer | null = null;
  protected session: S | null = null;
  private readonly channels = new Map<string, DataConnection>();
  protected cpuTimer: ReturnType<typeof setInterval> | null = null;
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();
  private readonly controller = new AbortController();
  private closed = false;
  private connecting = false;
  private sequence = 0;
  private snapshotSequence = -1;
  private receivedAt = 0;
  private recovering = false;
  private rejoinUntil = 0;
  private roomKey = '';
  private readonly latest = new Map<string, CachedState>();
  private readonly reserved = new Map<string, ReservedSeat>();
  private syncTimer: ReturnType<typeof setInterval> | null = null;
  private stopWatching: (() => void) | undefined;
  private retryTimer: ReturnType<typeof setTimeout> | undefined;
  selfId = 'local';
  code = '';
  host = false;
  last: P | null = null;
  constructor(
    private readonly options: TransportOptions<P>,
    private readonly update: (packet: P) => void,
    private readonly status: (message: string) => void,
  ) {}

  protected abstract makeSession(emit: (id: string, packet: P) => void): S;

  private notify(packet: P) {
    if (this.closed) return;
    this.last = packet;
    this.update(packet);
  }

  private transmit(c: DataConnection, json: string) {
    try {
      if (c.open && (c.dataChannel?.bufferedAmount ?? 0) <= 256 * 1024) c.send(json);
    } catch {
      if (!this.closed) this.status('NETWORK_ERROR');
    }
  }

  private send(c: DataConnection, data: unknown) {
    this.transmit(c, JSON.stringify(data));
  }

  private replay(c: DataConnection, seen?: unknown) {
    const cached=this.latest.get(c.peer);
    if (!cached) return;
    if (seen === cached.sequence) this.send(c, {type:'current', sequence:cached.sequence});
    else this.transmit(c, cached.json);
  }

  private beginSession(profile: TableProfile) {
    this.session = this.makeSession((id, packet) => {
      if (id === this.selfId) this.notify(packet);
      else {
        const sequence=++this.sequence;
        const json=JSON.stringify({type:'state', packet, sequence});
        this.latest.set(id,{sequence,json});
        const channel=this.channels.get(id);
        if (channel) this.transmit(channel,json);
      }
    });
    this.session.join({ id: this.selfId, ...profile, cpu: false });
    this.cpuTimer = setInterval(() => this.session?.tick(), 550);
  }

  practice(profile: TableProfile) {
    this.host = true;
    this.beginSession(profile);
  }

  private peerId() {
    return `${this.options.namespace}-v${this.options.protocol}-${this.code}`;
  }

  private timeout(callback: () => void, ms: number) {
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      callback();
    }, ms);
    this.timers.add(timer);
    return timer;
  }

  private stopTimer(timer: ReturnType<typeof setTimeout>) {
    clearTimeout(timer);
    this.timers.delete(timer);
  }

  private async open(id?: string) {
    const env = import.meta.env;
    const options: PeerOptions = env.VITE_RPG_PEER_HOST
      ? {
          host: env.VITE_RPG_PEER_HOST,
          port: Number(env.VITE_RPG_PEER_PORT || 443),
          path: env.VITE_RPG_PEER_PATH || '/',
          secure: env.VITE_RPG_PEER_SECURE !== 'false',
        }
      : {};
    if (env.VITE_KART_ICE_SERVERS) {
      try {
        options.config = { iceServers: JSON.parse(env.VITE_KART_ICE_SERVERS) };
      } catch {
        throw Error('ICE_CONFIG_ERROR');
      }
    }
    const peer = id ? new Peer(id, options) : new Peer(options);
    this.peer = peer;
    await new Promise<void>((resolve, reject) => {
      const finish = (error?: Error) => {
        this.stopTimer(timer);
        this.controller.signal.removeEventListener('abort', abort);
        error ? reject(error) : resolve();
      };
      const abort = () => finish(Error('CLOSED'));
      const timer = this.timeout(() => finish(Error('TIMEOUT')), 18000);
      this.controller.signal.addEventListener('abort', abort, { once: true });
      peer.once('open', () => finish());
      peer.once('error', (e) => finish(Error(e.type)));
    });
    if (this.closed) {
      peer.destroy();
      throw Error('CLOSED');
    }
    this.selfId = peer.id;
    peer.on('error', (error) => {
      const openChannels = [...this.channels.values()].filter((channel) => channel.open).length;
      if (
        !this.closed &&
        shouldReportPeerError(error.type, this.options.live(this.last), openChannels)
      ) {
        this.status('NETWORK_ERROR');
      }
    });
    peer.on('disconnected', () => {
      if (!this.closed && !peer.destroyed) {
        try { peer.reconnect(); } catch { /* Active data channels are independent of signalling. */ }
      }
    });
    return peer;
  }

  async create(profile: TableProfile) {
    if (this.connecting || this.closed) return;
    this.connecting = true;
    this.host = true;
    try {
      let peer: Peer | undefined;
      for (let attempt = 0; attempt < 3; attempt++) {
        this.code = createHostRoomCode();
        try {
          peer = await this.open(this.peerId());
          break;
        } catch (error) {
          this.peer?.destroy();
          if (!String(error).includes('unavailable-id') || attempt === 2) throw error;
        }
      }
      if (!peer) throw Error('NETWORK_ERROR');
      this.beginSession(profile);
      peer.on('connection', (c) => this.accept(c));
    } finally {
      this.connecting = false;
    }
  }

  private accept(c: DataConnection) {
    if (this.closed || this.channels.has(c.peer) || this.channels.size >= this.options.seats - 1) {
      c.close();
      return;
    }
    this.channels.set(c.peer, c);
    let admitted = false, intentional = false,
      windowAt = 0,
      count = 0;
    const timer = this.timeout(() => {
      if (!admitted) c.close();
    }, 12000);
    c.on('data', (raw) => {
      if (this.closed || typeof raw !== 'string' || raw.length > 4096) return;
      const now = Date.now();
      if (now - windowAt > 1000) {
        windowAt = now;
        count = 0;
      }
      if (++count > 25) return;
      let data;
      try {
        data = JSON.parse(raw);
      } catch {
        return;
      }
      if (!data || typeof data !== 'object' || Array.isArray(data)) return;
      if (data.type === 'hello' && !admitted) {
        if (data.protocol !== this.options.protocol) {
          this.send(c, {type:'error',message:'ROOM_FULL_OR_STARTED'});return;
        }
        const key=typeof data.key==='string'&&/^[a-f0-9]{32}$/.test(data.key)?data.key:undefined;
        const seat=this.reserved.get(c.peer);
        if (seat) {
          if (!seat.expires || !key || key!==seat.key) {
            this.send(c, {type:'error',message:'ROOM_FULL_OR_STARTED'});return;
          }
          this.stopTimer(seat.expires);seat.expires=undefined;admitted=true;
          this.replay(c);
        } else {
          const p={id:c.peer,name:data.name,hero:data.hero,cpu:false};
          admitted=!!this.session?.join(p);
          if(admitted&&key)this.reserved.set(c.peer,{key});
        }
        if (admitted) this.stopTimer(timer);
        else this.send(c, { type: 'error', message: 'ROOM_FULL_OR_STARTED' });
      } else if (
        data.type === 'action' &&
        admitted &&
        data.action &&
        typeof data.action === 'object'
      ) {
        if(data.seen!==undefined && data.seen!==this.latest.get(c.peer)?.sequence) this.replay(c);
        else if(this.session?.command(c.peer, data.action, data.revision)===false)this.replay(c);
      } else if (data.type === 'sync' && admitted) this.replay(c,data.seen);
      else if (data.type === 'leave' && admitted) {intentional=true;c.close();}
    });
    c.on('close', () => {
      this.stopTimer(timer);
      if (this.channels.get(c.peer)!==c)return;
      this.channels.delete(c.peer);
      if(!admitted||this.closed)return;
      const expire=()=>{
        this.reserved.delete(c.peer);this.latest.delete(c.peer);this.session?.leave(c.peer);
      };
      const seat=this.reserved.get(c.peer);
      if(seat&&!intentional)seat.expires=this.timeout(expire,HOLD_SEAT_MS);
      else expire();
    });
    c.on('error', () => c.close());
  }

  async join(profile: TableProfile, code: string) {
    if (this.connecting || this.closed) return;
    this.connecting = true;
    try {
      this.code = tableRoomCode(code);
      if (!this.code) throw Error('INVALID_CODE');
      const peer = await this.open();
      this.roomKey=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
      await this.joinChannel(peer,profile,false);
      const request=()=>{
        if(this.closed||document.hidden)return;
        const c=this.channels.get('host');
        if(this.snapshotSequence>=0&&!this.recovering&&c?.open)
          this.send(c,{type:'sync',seen:this.snapshotSequence});
      };
      const visible=()=>{
        if(document.hidden)return;
        this.receivedAt=Date.now();request();
      };
      document.addEventListener('visibilitychange',visible);
      window.addEventListener('pageshow',visible);
      window.addEventListener('online',visible);
      this.stopWatching=()=>{
        document.removeEventListener('visibilitychange',visible);
        window.removeEventListener('pageshow',visible);
        window.removeEventListener('online',visible);
      };
      this.syncTimer=setInterval(()=>{
        if(this.closed||document.hidden||this.recovering)return;
        const c=this.channels.get('host');
        if(this.snapshotSequence>=0&&Date.now()-this.receivedAt>=14000&&c?.open)c.close();
        else request();
      },SYNC_MS);
    } finally {
      this.connecting = false;
    }
  }

  private joinChannel(peer: Peer, profile: TableProfile, retrying: boolean) {
    const c=peer.connect(this.peerId(),{reliable:true});
    this.channels.set('host',c);
    return new Promise<void>((resolve,reject)=>{
      let admitted=false,settled=false;
      const settle=(error?: Error)=>{
        if(settled)return;settled=true;
        this.stopTimer(timer);
        this.controller.signal.removeEventListener('abort',abort);
        error?reject(error):resolve();
      };
      const abort=()=>settle(Error('CLOSED'));
      const timer=this.timeout(()=>{
        settle(Error('TIMEOUT'));c.close();
      },retrying?Math.min(4500,Math.max(100,this.rejoinUntil-Date.now())):20000);
      this.controller.signal.addEventListener('abort',abort,{once:true});
      const current=()=>!this.closed&&this.channels.get('host')===c;
      c.on('open',()=>{
        if(current())this.send(c,{type:'hello',protocol:this.options.protocol,...profile,key:this.roomKey});
      });
      c.on('data',raw=>{
        if(!current()||typeof raw!=='string'||raw.length>500000)return;
        let data;
        try{data=JSON.parse(raw);}catch{return;}
        if(data?.type==='state'&&data.packet?.selfId===this.selfId){
          if(typeof data.sequence==='number'&&Number.isSafeInteger(data.sequence)&&data.sequence>=0){
            if(admitted&&data.sequence<this.snapshotSequence)return;
            if(admitted&&data.sequence===this.snapshotSequence){this.receivedAt=Date.now();return;}
            this.snapshotSequence=data.sequence;
          }
          this.receivedAt=Date.now();
          if(!admitted){
            admitted=true;
            if(this.recovering){this.recovering=false;this.rejoinUntil=0;this.status('');}
            settle();
          }
          this.notify(data.packet);
        }else if(data?.type==='current'&&data.sequence===this.snapshotSequence){
          this.receivedAt=Date.now();
        }else if(data?.type==='error'&&!admitted){
          settle(Error(data.message));c.close();
        }
      });
      c.on('close',()=>{
        if(!current())return;
        this.channels.delete('host');
        if(admitted&&this.snapshotSequence>=0)this.recover(peer,profile);
        else if(admitted)this.status('HOST_DISCONNECTED');
        else settle(Error('HOST_DISCONNECTED'));
      });
      c.on('error',()=>{
        if(current()){if(!admitted)settle(Error('NETWORK_ERROR'));c.close();}
      });
    });
  }

  private recover(peer: Peer,profile: TableProfile){
    if(this.closed||this.retryTimer!==undefined)return;
    if(!this.recovering){
      this.recovering=true;this.rejoinUntil=Date.now()+REJOIN_MS;
      this.status('RECONNECTING');
    }
    if(Date.now()>=this.rejoinUntil||peer.destroyed){
      this.status('HOST_DISCONNECTED');return;
    }
    this.retryTimer=this.timeout(()=>{
      this.retryTimer=undefined;
      if(this.closed)return;
      if(peer.disconnected){
        try{peer.reconnect();}catch{/* Recheck within the recovery period. */}
        this.recover(peer,profile);return;
      }
      void this.joinChannel(peer,profile,true).catch(()=>this.recover(peer,profile));
    },850);
  }

  command(action: A) {
    const revision = this.options.revision(this.last);
    if (this.host) this.session?.command(this.selfId, action, revision);
    else {
      const c = this.channels.get('host');
      if (c && !this.recovering) this.send(c, {type:'action',action,revision,...(this.snapshotSequence>=0?{seen:this.snapshotSequence}:{})});
    }
  }

  close() {
    if (this.closed) return;
    const hostChannel=this.channels.get('host');
    if(!this.host&&hostChannel?.open)this.send(hostChannel,{type:'leave'});
    this.closed = true;
    this.controller.abort();
    if (this.cpuTimer) clearInterval(this.cpuTimer);
    if (this.syncTimer) clearInterval(this.syncTimer);
    this.stopWatching?.();
    this.reserved.clear();
    this.latest.clear();
    for (const timer of this.timers) clearTimeout(timer);
    this.timers.clear();
    const peer = this.peer,
      channels = [...this.channels.values()];
    this.peer = null;
    this.channels.clear();
    setTimeout(() => {
      for (const c of channels) c.close();
      peer?.destroy();
    }, 250);
  }
}
