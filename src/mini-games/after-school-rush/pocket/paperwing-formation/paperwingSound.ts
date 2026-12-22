import {nativeDestination,type PocketNativeAudio} from '../nativeAudio';
import {registerGameAudio,resumeGameAudio} from '../../../../services/webAudioSession';
const song:Record<number,readonly number[]>={1:[413,577],2:[355,646],3:[477,637,849],4:[525,956,748],5:[581,848,966,1292],6:[276,201],7:[193,151]};
export class WingSound{
 private ctx?:AudioContext;private bus?:GainNode;private remove?:()=>void;private active=true;
 private voices=new Set<OscillatorNode>();
 constructor(private readonly scope:PocketNativeAudio|null){}
 prime(){
  if(!this.active)return;
  try{
   if(!this.ctx){this.ctx=new AudioContext();this.bus=this.ctx.createGain();this.bus.gain.value=0;
    this.bus.connect(nativeDestination(this.scope,this.ctx));this.remove=registerGameAudio(this.ctx,()=>this.active);}
   if(this.ctx.state!=='running')void resumeGameAudio(this.ctx,true,()=>this.active);
  }catch{/* Audio device access must not affect play. */}
 }
 level(n:number){if(this.bus)this.bus.gain.value=n;if(!n)for(const v of this.voices)try{v.stop();}catch{}}
 play(cue:number){
  const c=this.ctx,b=this.bus;if(c?.state!=='running'||!b?.gain.value||document.hidden)return;
  for(const [i,f] of (song[cue]??[]).entries()){
   const o=c.createOscillator(),g=c.createGain(),at=c.currentTime+i*.055;
   o.type=cue===6?'sine':'triangle';o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(f*(cue===6?.63:1.035),at+.093);
   g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(.048,at+.014);g.gain.exponentialRampToValueAtTime(.0001,at+.113);
   this.voices.add(o);o.connect(g).connect(b);o.onended=()=>{this.voices.delete(o);o.disconnect();g.disconnect();};o.start(at);o.stop(at+.12);
  }
 }
 close(){this.active=false;this.level(0);this.bus?.disconnect();this.remove?.();void this.ctx?.close().catch(()=>{}).finally(()=>this.scope?.refresh());}
}
