import {nativeDestination,type PocketNativeAudio} from '../nativeAudio';
import {registerGameAudio,runWhenGameAudioReady} from '../../../../services/webAudioSession';
const cues:Readonly<Record<string,readonly number[]>>={paper:[490,610],feather:[580,720],straw:[365,505],complete:[450,563,675],pause:[345],notice:[289,238]};
export class ParkSound {
 private ctx?:AudioContext;
 private disconnect?:()=>void;
 private live=true;
 constructor(private readonly scope:PocketNativeAudio|null){}
 wake(){
  if(!this.live)return;
  try{
   if(!this.ctx){this.ctx=new AudioContext();this.disconnect=registerGameAudio(this.ctx,()=>this.live);}
   if(this.ctx.state!=='running')void this.ctx.resume().catch(()=>{});
  }catch{/* No audio device required to play. */}
 }
 cue(kind:string,volume:number,canPlay:()=>boolean){
  const ctx=this.ctx,notes=cues[kind];if(!ctx||!notes||volume<=0||!canPlay())return;
  runWhenGameAudioReady(ctx,()=>{
   notes.forEach((hz,i)=>{
    const src=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime+i*.043;
    src.type='sine';src.frequency.setValueAtTime(hz,t);
    gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime((this.scope?1:Math.min(volume,1))*.053,t+.01);
    gain.gain.exponentialRampToValueAtTime(.0001,t+.112);
    src.connect(gain).connect(nativeDestination(this.scope,ctx));
    src.onended=()=>{src.disconnect();gain.disconnect();};
    src.start(t);src.stop(t+.12);
   });
  },()=>this.live&&canPlay());
 }
 close(){this.live=false;this.disconnect?.();if(this.ctx)void this.ctx.close().catch(()=>{});}
}
