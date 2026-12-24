import {nativeDestination,type PocketNativeAudio} from '../nativeAudio';
import {registerGameAudio,resumeGameAudio,isGameAudioInterrupted} from '../../../../services/webAudioSession';
const motifs:Readonly<Record<number,readonly number[]>>={2:[536,704],3:[460],4:[313,290],5:[245,192],6:[523,740,880,1047],7:[260,191,151]};
export class ShelfSound {
  private audio?:AudioContext;
  private forget?:()=>void;
  private bus?:GainNode;
  constructor(private scope:PocketNativeAudio|null,private allows:()=>boolean){}
  prime(){
    if(!this.allows()||isGameAudioInterrupted())return;
    const WebAudio=globalThis.AudioContext;
    if(!this.audio&&WebAudio){
      this.audio=new WebAudio();
      this.bus=this.audio.createGain();this.bus.connect(nativeDestination(this.scope,this.audio,'sfx'));
      this.forget=registerGameAudio(this.audio,this.allows);
    }
    if(this.audio)void resumeGameAudio(this.audio,true,this.allows);
  }
  hush(on:boolean){if(this.bus)this.bus.gain.value=on?0:1;}
  play(ev:number,volume:number){
    const a=this.audio, output=this.bus, notes=motifs[ev];
    if(!a||a.state!=='running'||!output||!notes||!this.allows()||isGameAudioInterrupted())return;
    const local=this.scope?1:Math.max(0,Math.min(1,volume));
    notes.forEach((f,i)=>{
      const o=a.createOscillator(),g=a.createGain(),t=a.currentTime+i*.06;
      o.type=ev===4?'triangle':'square';o.frequency.value=f;
      g.gain.setValueAtTime(.037*local,t);g.gain.exponentialRampToValueAtTime(.0001,t+.105);
      o.connect(g);g.connect(output);o.start(t);o.stop(t+.11);
    });
  }
  close(){this.forget?.();this.bus?.disconnect();void this.audio?.close().catch(()=>{});}
}
