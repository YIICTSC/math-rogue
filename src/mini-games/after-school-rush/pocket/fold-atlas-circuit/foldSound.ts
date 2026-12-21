import {nativeDestination,type PocketNativeAudio} from '../nativeAudio';
import {registerGameAudio,resumeGameAudio} from '../../../../services/webAudioSession';
const notes:Record<number,number[]>={1:[307],2:[410,545],3:[223],4:[280,204],5:[313,261],6:[524,655,842],7:[211,152],8:[377]};
export class FoldAtlasSound {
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
   o.type=event===4?'sine':'triangle';o.frequency.value=pitch;g.gain.setValueAtTime(.0001,at);
   g.gain.exponentialRampToValueAtTime(.045,at+.012);g.gain.exponentialRampToValueAtTime(.0001,at+.13);
   o.connect(g).connect(b);o.onended=()=>{this.voices.delete(o);o.disconnect();g.disconnect();};
   o.start(at);o.stop(at+.14);
  }
 }
 close(){this.active=false;this.level(0);this.bus?.disconnect();this.removal?.();void this.ctx?.close().catch(()=>{}).finally(()=>this.scope?.refresh());}
}
