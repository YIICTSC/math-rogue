import {nativeDestination,type PocketNativeAudio} from '../nativeAudio';
import {registerGameAudio,resumeGameAudio} from '../../../../services/webAudioSession';
const notes=[
 [],[[220,0,.09],[360,.05,.10]],[[500,0,.035]],[[650,0,.065],[880,.045,.07]],
 [[480,0,.08],[660,.06,.09],[880,.12,.10]],[[523,0,.12],[698,.07,.12],[880,.14,.15]],
 [[277,0,.12],[208,.085,.12]],[[390,0,.07],[520,.05,.08],[780,.10,.12]]
] as const;
export class DiceSound{
 private context?:AudioContext;
 private transient=new Set<OscillatorNode>();
 private disconnect?:()=>void;
 constructor(private readonly scope:PocketNativeAudio|null){}
 wake(){
  if(this.context?.state==='closed')this.context=undefined;
  if(!this.context)try{this.context=new AudioContext();this.disconnect=registerGameAudio(this.context,()=>!!this.context);}catch{return;}
  if(this.context.state!=='running')void resumeGameAudio(this.context,true,()=>!!this.context);
 }
 play(code:number,level:number,allow:boolean){
  const ctx=this.context;if(!ctx||ctx.state!=='running'||!(level>0)||!allow)return;
  const destination=nativeDestination(this.scope,ctx,'sfx'),t=ctx.currentTime,vol=this.scope?1:Math.min(level,1);
  for(const [freq,delay,life] of notes[code]??[]){
   const node=ctx.createOscillator(),g=ctx.createGain();node.type='sine';node.frequency.value=freq;
   const at=t+delay,end=at+life;g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(.09*vol,at+.009);g.gain.exponentialRampToValueAtTime(.0001,end);
   node.connect(g).connect(destination);this.transient.add(node);
   node.onended=()=>{this.transient.delete(node);node.disconnect();g.disconnect();};
   node.start(at);node.stop(end+.005);
  }
 }
 quiet(){for(const node of this.transient)try{node.stop();}catch{/* already ended */}}
 close(){this.quiet();void this.context?.close().catch(()=>{});this.context=undefined;this.disconnect?.();this.disconnect=undefined;}
}
