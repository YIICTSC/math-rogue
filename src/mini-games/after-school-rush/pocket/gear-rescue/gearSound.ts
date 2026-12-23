import {nativeDestination,type PocketNativeAudio} from '../nativeAudio';
import {registerGameAudio,resumeGameAudio} from '../../../../services/webAudioSession';

const sounds:Record<number,readonly number[]>={1:[387,508],2:[700,952],3:[489,651,817],4:[173],5:[212,153],6:[523,659,784,1047],7:[318,242,151],8:[208,260],9:[522,784],10:[359]};
export class GearSound{
 private ctx?:AudioContext;private bus?:GainNode;private drop?:()=>void;
 private on=true;private voices=new Set<OscillatorNode>();
 constructor(private scope:PocketNativeAudio|null){}
 prime(){
  if(!this.on)return;
  try{
   if(!this.ctx){this.ctx=new AudioContext();this.bus=this.ctx.createGain();this.bus.gain.value=0;
    this.bus.connect(nativeDestination(this.scope,this.ctx));this.drop=registerGameAudio(this.ctx,()=>this.on);}
   if(this.ctx.state!=='running')void resumeGameAudio(this.ctx,true,()=>this.on);
  }catch{/* The game works without an audio device. */}
 }
 level(value:number){
  if(this.bus)this.bus.gain.value=value;
  if(!value)for(const v of this.voices)try{v.stop();}catch{}
 }
 play(event:number){
  const c=this.ctx,b=this.bus;if(c?.state!=='running'||!b?.gain.value||document.hidden)return;
  (sounds[event]??[]).forEach((pitch,i)=>{
   const note=c.createOscillator(),gain=c.createGain(),start=c.currentTime+i*.047;
   this.voices.add(note);note.type=event===4||event===5?'square':'triangle';note.frequency.value=pitch;
   gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(.053,start+.012);gain.gain.exponentialRampToValueAtTime(.0001,start+.113);
   note.connect(gain).connect(b);note.onended=()=>{this.voices.delete(note);note.disconnect();gain.disconnect();};
   note.start(start);note.stop(start+.116);
  });
 }
 close(){this.on=false;this.level(0);this.bus?.disconnect();this.drop?.();void this.ctx?.close().catch(()=>{}).finally(()=>this.scope?.refresh());}
}
