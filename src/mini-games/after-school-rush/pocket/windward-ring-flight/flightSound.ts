import {nativeDestination,type PocketNativeAudio} from '../nativeAudio';
import {registerGameAudio,resumeGameAudio} from '../../../../services/webAudioSession';
export class FlightSound{
 private ctx:AudioContext|null=null;
 private cleanup?:()=>void;
 private live=true;
 constructor(private readonly scope:PocketNativeAudio|null){}
 wake(){try{
  if(!this.live)return;
  if(!this.ctx){this.ctx=new AudioContext({latencyHint:'interactive'});this.cleanup=registerGameAudio(this.ctx,()=>this.live);}
  if(this.ctx.state==='suspended')void resumeGameAudio(this.ctx,true,()=>this.live);
 }catch{/* Sounds are optional */}}
 cue(event:number,volume:number){
  if(volume<=0)return;
  const ctx=this.ctx;if(!ctx||ctx.state!=='running'||document.hidden)return;
  const tone=(hz:number,start:number,duration:number,level:number)=>{
   const n=ctx.createOscillator(),g=ctx.createGain(),at=ctx.currentTime+start;
   n.type=event>=5?'triangle':'square';n.frequency.setValueAtTime(hz,at);
   g.gain.setValueAtTime(Math.max(.0001,level*volume),at);
   g.gain.exponentialRampToValueAtTime(.0001,at+duration);
   n.connect(g);g.connect(nativeDestination(this.scope,ctx,'sfx'));n.start(at);n.stop(at+duration+.02);
   n.onended=()=>{n.disconnect();g.disconnect();};
  };
  if(event===1)tone(390,0,.045,.022);
  else if(event===2)tone(250,0,.09,.025);
  else if(event===3||event===4){tone(580,0,.09,.037);tone(event===4?990:780,.075,.15,.038);}
  else if(event>=5){tone(240,0,.11,.04);tone(160,.075,.1,.02);}
 }
 close(){this.live=false;this.cleanup?.();if(this.ctx&&this.ctx.state!=='closed')void this.ctx.close().catch(()=>{});this.ctx=null;}
}
