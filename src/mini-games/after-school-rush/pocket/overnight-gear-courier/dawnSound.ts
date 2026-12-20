import {nativeDestination,type PocketNativeAudio} from '../nativeAudio';
import {registerGameAudio,resumeGameAudio} from '../../../../services/webAudioSession';
// Entirely new station bells and drivetrain feedback. No upstream sound data.
const tones:Record<number,readonly number[]>={1:[228],2:[494,660,816],3:[523,659,780,1047],4:[246,184],5:[291,220],6:[345,259]};
export class DawnSound {
 private ctx?:AudioContext;private output?:GainNode;private unregister?:()=>void;
 private live=true;private voices=new Set<OscillatorNode>();
 constructor(private readonly scope:PocketNativeAudio|null){}
 start(){
  if(!this.live)return;
  try{
   if(!this.ctx){
    this.ctx=new AudioContext();this.output=this.ctx.createGain();this.output.gain.value=0;
    this.output.connect(nativeDestination(this.scope,this.ctx,'sfx'));this.unregister=registerGameAudio(this.ctx,()=>this.live);
   }
   if(this.ctx.state!=='running')void resumeGameAudio(this.ctx,true,()=>this.live);
  }catch{/* The route remains playable without audio. */}
 }
 level(level:number){if(!this.output)return;this.output.gain.value=level;if(!level)for(const o of this.voices)try{o.stop();}catch{}}
 play(event:number){
  const c=this.ctx,out=this.output;if(!c||!out?.gain.value||c.state!=='running'||document.hidden)return;
  (tones[event]??[]).forEach((tone,i)=>{
   const o=c.createOscillator(),g=c.createGain(),when=c.currentTime+.061*i;
   this.voices.add(o);o.type=event===1?'square':'triangle';o.frequency.value=tone;
   g.gain.setValueAtTime(.0001,when);g.gain.exponentialRampToValueAtTime(.043,when+.014);g.gain.exponentialRampToValueAtTime(.0001,when+.1);
   o.connect(g).connect(out);o.onended=()=>{o.disconnect();g.disconnect();this.voices.delete(o);};o.start(when);o.stop(when+.11);
  });
 }
 close(){this.live=false;this.level(0);this.output?.disconnect();this.unregister?.();void this.ctx?.close().catch(()=>{});}
}
