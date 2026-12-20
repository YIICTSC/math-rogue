import {nativeDestination,type PocketNativeAudio} from '../nativeAudio';
import {registerGameAudio,resumeGameAudio} from '../../../../services/webAudioSession';
// Original short clockwork chimes, no ambient music or reused tracks.
const notes:Record<number,readonly number[]>={1:[495,620],2:[330],3:[196,247],4:[784,1175],5:[523,659,784,1047],6:[349,294]};
export class ArcLabSound {
 private context?:AudioContext;
 private out?:GainNode;
 private cleanup?:()=>void;
 private alive=true;
 private voices=new Set<OscillatorNode>();
 constructor(private readonly scope:PocketNativeAudio|null){}
 wake(gesture:boolean){
  if(!this.alive)return;
  try{
   if(!this.context){
    const context=new AudioContext();
    this.context=context;this.out=context.createGain();
    this.out.gain.value=0;this.out.connect(nativeDestination(this.scope,context,'sfx'));
    this.cleanup=registerGameAudio(context,()=>this.alive);
   }
   if(this.context.state!=='running')void resumeGameAudio(this.context,gesture,()=>this.alive);
  }catch{/* optional sound does not prevent play */}
 }
 level(level:number){
  if(this.out){
   this.out.gain.value=Number.isFinite(level)?Math.max(0,Math.min(1,level)):0;
   if(!this.out.gain.value)this.quiet();
  }
 }
 play(event:number){
  const c=this.context,out=this.out;if(!out||!out.gain.value||!c||c.state!=='running'||document.hidden)return;
  for(const [i,frequency] of (notes[event]??[]).entries()){
   const n=c.createOscillator(),env=c.createGain(),t=c.currentTime+.065*i;
   n.type=event===4?'sine':'triangle';n.frequency.value=frequency;
   env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(event===4?.019:.068,t+.018);
   env.gain.exponentialRampToValueAtTime(.0001,t+.13);
   this.voices.add(n);n.connect(env).connect(out);
   n.onended=()=>{this.voices.delete(n);n.disconnect();env.disconnect();};n.start(t);n.stop(t+.133);
  }
 }
 quiet(){for(const n of this.voices)try{n.stop();}catch{/* already stopped */}}
 close(){this.alive=false;this.quiet();this.cleanup?.();void this.context?.close().catch(()=>{});}
}
