// A small revision probe is enough to recover a missed final update without streaming full worlds.
export const RPG_WORLD_SYNC_CAPABILITY=1;
export const RPG_WORLD_SYNC_IDLE_MS=8_000;
export const RPG_WORLD_SYNC_MIN_MS=1_000;
export type RpgWorldSyncRequest={type:'state-resync';revision?:number};

export function needsRpgWorldResync(request:{revision?:unknown},revision:number){
  return request.revision===undefined||
    Number.isSafeInteger(request.revision)&&request.revision!==revision;
}

export class RpgWorldSyncProbe {
  private lastSnapshot=-Infinity;
  private lastProbe=-Infinity;
  private lastForced=-Infinity;
  reset(now:number){this.lastSnapshot=now;this.lastProbe=-Infinity;this.lastForced=-Infinity;}
  observe(now:number){this.lastSnapshot=now;}
  request(now:number,revision:number,reason:'idle'|'wake'|'delta',send:(packet:RpgWorldSyncRequest)=>boolean){
    const forced=reason==='delta';
    const last=forced?this.lastForced:this.lastProbe;
    const every=reason==='idle'?RPG_WORLD_SYNC_IDLE_MS:RPG_WORLD_SYNC_MIN_MS;
    if(now-last<every||reason==='idle'&&now-this.lastSnapshot<RPG_WORLD_SYNC_IDLE_MS)return false;
    if(!send(forced?{type:'state-resync'}:{type:'state-resync',revision}))return false;
    if(forced)this.lastForced=now;
    this.lastProbe=now;
    return true;
  }
}
