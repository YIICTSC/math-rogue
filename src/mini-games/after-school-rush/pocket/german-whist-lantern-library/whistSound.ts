import {nativeDestination,type PocketNativeAudio} from '../nativeAudio';
import {registerGameAudio,runWhenGameAudioReady} from '../../../../services/webAudioSession';
const tones:Readonly<Record<number,readonly number[]>>={1:[334],2:[479,621],3:[621,831,990],4:[293,252],5:[174,153]};
export class WhistSound {
 private context:AudioContext|undefined;
 private unregister:(()=>void)|undefined;
 private live=true;
 constructor(private readonly scope:PocketNativeAudio|null){}
 wake(){
  if(!this.live)return;
  try{
   if(!this.context){
    this.context=new AudioContext();
    this.unregister=registerGameAudio(this.context,()=>this.live);
   }
   if(this.context.state!=='running') void this.context.resume().catch(()=>{});
  }catch{/* Browser or audio unavailable. */}
 }
 note(kind:number,volume:number){
  const ctx=this.context,band=tones[kind];
  if(!ctx||!band||!this.live||volume<=0)return;
  runWhenGameAudioReady(ctx,()=>{
   band.forEach((frequency,index)=>{
    const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+index*.038;
    o.type='sine';o.frequency.setValueAtTime(frequency,t);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime((this.scope?1:Math.min(1,volume))*.065,t+.008);
    g.gain.exponentialRampToValueAtTime(.0001,t+.135);
    o.connect(g).connect(nativeDestination(this.scope,ctx));
    o.onended=()=>{o.disconnect();g.disconnect();};
    o.start(t);o.stop(t+.14);
   });
  },()=>this.live);
 }
 dispose(){this.live=false;this.unregister?.();if(this.context)void this.context.close().catch(()=>{});}
}
