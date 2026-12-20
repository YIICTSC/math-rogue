import {nativeDestination,type PocketNativeAudio} from '../nativeAudio';
const NOTES:Readonly<Record<number,readonly number[]>>={1:[72,65],2:[61],3:[54,47],4:[57,69],5:[65,72,77],6:[65,72,77,81],7:[55,48]};
export class MemoryPostSound{
 private context?:AudioContext;
 private bus?:GainNode;
 private active=true;
 constructor(private readonly scope:PocketNativeAudio|null){}
 async wake(){
  if(!this.active)return;
  try{
   const ctx=this.context??=new AudioContext();
   if(!this.bus){this.bus=ctx.createGain();this.bus.gain.value=.16;this.bus.connect(nativeDestination(this.scope,ctx,'sfx'));}
   if(ctx.state==='suspended')await ctx.resume();
  }catch{/* Audio availability is independent of the game. */}
 }
 effect(event:number){
  const c=this.context,b=this.bus,notes=NOTES[event];
  if(!this.active||!c||!b||!notes||c.state!=='running')return;
  for(const [i,n] of notes.entries()){
   const o=c.createOscillator(),g=c.createGain(),time=c.currentTime+i*.064,length=event===2?.075:.18;
   o.type=event===3?'sine':'triangle';o.frequency.value=440*2**((n-69)/12);
   g.gain.setValueAtTime(.001,time);g.gain.linearRampToValueAtTime(event===2?.115:.28,time+.008);
   g.gain.exponentialRampToValueAtTime(.0001,time+length);
   o.connect(g);g.connect(b);o.start(time);o.stop(time+length+.014);
  }
 }
 dispose(){this.active=false;void this.context?.close().catch(()=>{});}
}
