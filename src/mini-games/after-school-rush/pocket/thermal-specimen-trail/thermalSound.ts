import {nativeDestination,type PocketNativeAudio} from '../nativeAudio';
import {registerGameAudio,resumeGameAudio} from '../../../../services/webAudioSession';
const pitches:Readonly<Record<number,readonly number[]>>={
 1:[485,654],2:[729],3:[470],4:[493,658,830],5:[773,985],6:[294,221],7:[229],8:[522,654,784,1047],9:[353,277,185],
};
export class ThermalSound{
 private ctx?:AudioContext;
 private bus?:GainNode;
 private remove?:()=>void;
 private alive=true;
 private notes=new Set<OscillatorNode>();
 constructor(private scope:PocketNativeAudio|null){}
 prime(gain:number){
  if(!this.alive||gain<=0)return;
  try{
   if(!this.ctx){
    this.ctx=new AudioContext();
    this.bus=this.ctx.createGain();this.bus.connect(nativeDestination(this.scope,this.ctx));
    this.remove=registerGameAudio(this.ctx,()=>this.alive);
   }
   this.level(gain);
   if(this.ctx.state!=='running')void resumeGameAudio(this.ctx,true,()=>this.alive);
  }catch{/* A muted or unavailable device never blocks the puzzle. */}
 }
 level(n:number){
  if(this.bus)this.bus.gain.value=n;
  if(!n)for(const v of this.notes)try{v.stop();}catch{}
 }
 play(event:number){
  const c=this.ctx,b=this.bus;if(c?.state!=='running'||!b?.gain.value||document.hidden)return;
  for(const [i,pitch] of (pitches[event]??[]).entries()){
   const o=c.createOscillator(),g=c.createGain(),at=c.currentTime+i*.052;this.notes.add(o);
   o.type=event===6||event===9?'triangle':'sine';o.frequency.setValueAtTime(pitch,at);
   g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(.055,at+.007);g.gain.exponentialRampToValueAtTime(.0001,at+.105);
   o.connect(g);g.connect(b);o.onended=()=>{this.notes.delete(o);o.disconnect();g.disconnect();};
   o.start(at);o.stop(at+.115);
  }
 }
 close(){
  this.alive=false;this.level(0);this.bus?.disconnect();this.remove?.();void this.ctx?.close().catch(()=>{}).finally(()=>this.scope?.refresh());
 }
}
