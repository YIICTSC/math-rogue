import {nativeDestination,type PocketNativeAudio} from '../nativeAudio';
import {registerGameAudio,resumeGameAudio} from '../../../../services/webAudioSession';
const melody:Record<number,readonly number[]>={1:[180],2:[328],3:[440,660,880],4:[523,659,784,1046],5:[440,330],6:[190,160]};
export class LedgerSound {
 private ctx?:AudioContext;
 private out?:GainNode;
 private clean?:()=>void;
 private alive=true;
 private active=new Set<OscillatorNode>();
 constructor(private readonly scope:PocketNativeAudio|null){}
 start(){
  if(!this.alive)return;
  try{
   if(!this.ctx){const ctx=new AudioContext();this.ctx=ctx;this.out=ctx.createGain();this.out.gain.value=0;
    this.out.connect(nativeDestination(this.scope,ctx,'sfx'));this.clean=registerGameAudio(ctx,()=>this.alive);}
   if(this.ctx.state!=='running')void resumeGameAudio(this.ctx,true,()=>this.alive);
  }catch{/* sound is optional */}
 }
 setLevel(l:number){
  if(!this.out)return;
  this.out.gain.value=l;
  if(!l)for(const v of this.active)try{v.stop();}catch{/* already silent */}
 }
 play(which:number){
  const c=this.ctx,out=this.out;if(!c||!out?.gain.value||c.state!=='running'||document.hidden)return;
  (melody[which]??[]).forEach((p,i)=>{
   const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+i*.048;this.active.add(o);
   o.type=which===1||which===2||which===5?'sine':'triangle';o.frequency.value=p;
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.044,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+.105);
   o.connect(g).connect(out);o.onended=()=>{o.disconnect();g.disconnect();this.active.delete(o);};o.start(t);o.stop(t+.11);
  });
 }
 close(){this.alive=false;this.setLevel(0);this.out?.disconnect();this.clean?.();void this.ctx?.close().catch(()=>{});}
}
