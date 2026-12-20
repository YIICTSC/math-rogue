import {nativeDestination,type PocketNativeAudio} from '../nativeAudio';
import {registerGameAudio,resumeGameAudio} from '../../../../services/webAudioSession';
const tone:Record<number,readonly number[]>={1:[622],2:[740],3:[494],4:[440,440],5:[523,698,880],6:[392,311],7:[349],8:[329],9:[659,784,988]};
export class ChimeSound {
 private ctx?:AudioContext;private bus?:GainNode;private dispose?:()=>void;private alive=true;
 private sounds=new Set<OscillatorNode>();
 constructor(private readonly scope:PocketNativeAudio|null){}
 activate(gesture:boolean){
  if(!this.alive)return;
  try{
   if(!this.ctx){
    const ctx=new AudioContext();this.ctx=ctx;
    this.bus=ctx.createGain();this.bus.gain.value=0;this.bus.connect(nativeDestination(this.scope,ctx,'sfx'));
    this.dispose=registerGameAudio(ctx,()=>this.alive&&this.ctx===ctx);
   }
   if(this.ctx.state!=='running')void resumeGameAudio(this.ctx,gesture,()=>this.alive);
  }catch{/* always playable without audio */}
 }
 level(value:number){if(this.bus)this.bus.gain.value=Math.max(0,Math.min(1,value));}
 event(id:number){
  const c=this.ctx,b=this.bus;if(!c||!b||b.gain.value===0||c.state!=='running'||document.hidden)return;
  for(const [i,n] of (tone[id]??[]).entries()){
   const o=c.createOscillator(),amp=c.createGain(),t=c.currentTime+.068*i;
   o.type='triangle';o.frequency.value=n;amp.gain.setValueAtTime(.0001,t);amp.gain.exponentialRampToValueAtTime(.08,t+.016);
   amp.gain.exponentialRampToValueAtTime(.0001,t+.154);o.connect(amp).connect(b);
   this.sounds.add(o);o.onended=()=>{this.sounds.delete(o);o.disconnect();amp.disconnect();};o.start(t);o.stop(t+.161);
  }
 }
 quiet(){for(const o of this.sounds)try{o.stop();}catch{/* already finished */}}
 close(){this.alive=false;this.quiet();this.dispose?.();void this.ctx?.close().catch(()=>{});}
}
