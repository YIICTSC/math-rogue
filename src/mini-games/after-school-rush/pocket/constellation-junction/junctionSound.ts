import {nativeDestination,type PocketNativeAudio} from '../nativeAudio';
import {registerGameAudio,resumeGameAudio} from '../../../../services/webAudioSession';
const chimes:Record<number,readonly number[]>={1:[205,165],2:[166],3:[302,198],4:[348],5:[427,566,713],6:[573,764,955],7:[478,635,798,956],8:[420,293,219],9:[308,231,161],10:[368,552]};
export class JunctionSound{
 private audio?:AudioContext;private out?:GainNode;private unregister?:()=>void;private active=true;
 private tones=new Set<OscillatorNode>();
 constructor(private readonly scope:PocketNativeAudio|null){}
 prime(){
  if(!this.active)return;
  try{
   if(!this.audio){this.audio=new AudioContext();this.out=this.audio.createGain();this.out.gain.value=0;
    this.out.connect(nativeDestination(this.scope,this.audio));this.unregister=registerGameAudio(this.audio,()=>this.active);}
   if(this.audio.state!=='running')void resumeGameAudio(this.audio,true,()=>this.active);
  }catch{/* Distinct chimes are optional when audio is unavailable. */}
 }
 level(n:number){if(this.out)this.out.gain.value=n;if(!n)for(const t of this.tones)try{t.stop();}catch{}}
 play(cue:number){
  const a=this.audio,b=this.out;if(a?.state!=='running'||!b?.gain.value||document.hidden)return;
  const chord=cue===5||cue===6||cue===7;
  for(const [i,hz] of (chimes[cue]??[]).entries()){
   const o=a.createOscillator(),g=a.createGain(),at=a.currentTime+i*(chord?.043:.029),tail=chord?.135:.057;
   o.type=chord?'sine':cue===4?'triangle':'sine';o.frequency.setValueAtTime(hz,at);o.frequency.exponentialRampToValueAtTime(hz*(chord?1.009:.87),at+tail);
   g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(cue===4?.022:.064,at+.007);g.gain.exponentialRampToValueAtTime(.0001,at+tail);
   this.tones.add(o);o.connect(g).connect(b);o.onended=()=>{this.tones.delete(o);o.disconnect();g.disconnect();};o.start(at);o.stop(at+tail+.006);
  }
 }
 close(){this.active=false;this.level(0);this.out?.disconnect();this.unregister?.();void this.audio?.close().catch(()=>{}).finally(()=>this.scope?.refresh());}
}
