import type {Action, NativeScene, Site} from './engine';

type BattleAction=Extract<Action,{type:'native-ready'|'native-damage'|'native-finish'}>;
export const isNativeSceneDelivery=(action:Pick<Action,'type'>):action is BattleAction=>
 action.type==='native-ready'||action.type==='native-damage'||action.type==='native-finish';
export const isRpgMovementAction=(type:string)=>type==='move'||type==='voxel-move'||type==='voxel-jump'||type==='voxel-dive';
export const NATIVE_RETRY_MS=550;
type SceneStatus={scene:Pick<NativeScene,'token'|'sequence'>;site?:Pick<Site,'nativeInitialized'|'bossPhase'|'cleared'>};

export class NativeSceneDelivery {
 private pending=new Map<BattleAction['type'],{action:BattleAction;at:number}>();
 private token?:string;

 offer(action:BattleAction){
  if(this.token!==action.token){this.clear();this.token=action.token;}
  const previous=this.pending.get(action.type);
  if(previous&&action.type==='native-damage'&&previous.action.type==='native-damage'&&previous.action.sequence>=action.sequence)return;
  if(previous&&action.type!=='native-damage'&&JSON.stringify(previous.action)===JSON.stringify(action))return;
  this.pending.set(action.type,{action,at:-Infinity});
 }
 clear(){this.token=undefined;this.pending.clear();}
 get waiting(){return this.pending.size>0;}

 /** World packets from the admitted authority acknowledge ready/damage and
  * the disappearance of this player's scene acknowledges finish. Resends
  * carry the original token/sequence and never apply a result twice. */
 flush(status:SceneStatus|undefined,now:number,send:(action:BattleAction)=>boolean){
  if(!this.pending.size)return;
  if(!status||status.scene.token!==this.token){this.clear();return;}
  for(const kind of ['native-ready','native-damage','native-finish'] as const){
   const next=this.pending.get(kind);
   if(!next)continue;
   const a=next.action;
   if(a.type==='native-ready'&&status.site?.nativeInitialized||a.type==='native-damage'&&
     (status.scene.sequence>=a.sequence||status.site?.cleared||a.phase!==undefined&&(status.site?.bossPhase??1)>a.phase)){
    this.pending.delete(kind);
    continue;
   }
   if(now-next.at>=NATIVE_RETRY_MS&&send(a))next.at=now;
  }
 }
}

/** Reserve a small, separately capped path for native battle messages so
 * movement and visual/input bursts cannot starve state transitions. */
export class RpgNativeCommandBudget {
 private time=-Infinity;
 private count=0;
 accepts(now:number){
  if(now-this.time>=1000){this.time=now;this.count=0;}
  return ++this.count<=8;
 }
}
