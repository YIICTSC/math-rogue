import {nativeDestination,type PocketNativeAudio} from '../nativeAudio';
import {registerGameAudio,resumeGameAudio} from '../../../../services/webAudioSession';
const notes:Record<number,number[]>={1:[270,390],2:[516,446],3:[620,785],4:[288,191],5:[215,148],6:[489,632,790,1067],7:[202,137],8:[322,217]};
export class RelaySound {
 private ctx?:AudioContext;
 private bus?:GainNode;
 private removal?:()=>void;
 private active=true;
 private voices=new Set<OscillatorNode>();
 constructor(private readonly scope:PocketNativeAudio|null){}
 prime(){
  if(!this.active)return;
  try{
   if(!this.ctx){
    this.ctx=new AudioContext();
    this.bus=this.ctx.createGain();this.bus.gain.value=0;
    this.bus.connect(nativeDestination(this.scope,this.ctx));
    this.removal=registerGameAudio(this.ctx,()=>this.active);
   }
   if(this.ctx.state!=='running')void resumeGameAudio(this.ctx,true,()=>this.active);
  }catch{/* No audio device is not a gameplay error. */}
 }
 level(n:number){
  if(this.bus)this.bus.gain.value=n;
  if(!n)for(const v of this.voices)try{v.stop();}catch{}
 }
 play(event:number){
  const c=this.ctx,b=this.bus;if(c?.state!=='running'||!b?.gain.value||document.hidden)return;
  for(const [i,pitch] of (notes[event]??[]).entries()){
   const o=c.createOscillator(),g=c.createGain(),at=c.currentTime+i*.05;this.voices.add(o);
   o.type=event===2||event===6?'sine':'triangle';o.frequency.value=pitch;g.gain.setValueAtTime(.0001,at);
   g.gain.exponentialRampToValueAtTime(.045,at+.012);g.gain.exponentialRampToValueAtTime(.0001,at+.13);
   o.connect(g).connect(b);o.onended=()=>{this.voices.delete(o);o.disconnect();g.disconnect();};
   o.start(at);o.stop(at+.14);
  }
 }
 close(){this.active=false;this.level(0);this.bus?.disconnect();this.removal?.();void this.ctx?.close().catch(()=>{}).finally(()=>this.scope?.refresh());}
}
