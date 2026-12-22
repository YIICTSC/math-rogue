import {nativeDestination,type PocketNativeAudio} from '../nativeAudio';
import {registerGameAudio,resumeGameAudio} from '../../../../services/webAudioSession';
const notes:Record<number,number[]>={1:[264,396],2:[328],3:[418,523,628],4:[512,358,246],5:[392,494,587,784],6:[349,246,175],7:[266,218],8:[148],9:[464,661,830],10:[633,794]};
export class WaterHatchSound {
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
   o.type=event===3||event===10?'sine':'triangle';o.frequency.value=pitch;g.gain.setValueAtTime(.0001,at);
   g.gain.exponentialRampToValueAtTime(.045,at+.012);g.gain.exponentialRampToValueAtTime(.0001,at+.13);
   o.connect(g).connect(b);o.onended=()=>{this.voices.delete(o);o.disconnect();g.disconnect();};
   o.start(at);o.stop(at+.14);
  }
 }
 close(){this.active=false;this.level(0);this.bus?.disconnect();this.removal?.();void this.ctx?.close().catch(()=>{}).finally(()=>this.scope?.refresh());}
}
