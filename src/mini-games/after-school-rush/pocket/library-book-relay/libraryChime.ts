import {nativeDestination,type PocketNativeAudio} from '../nativeAudio';
// Original woodblock, folio and destination cues; never starts any shell music.
export class LibraryChime {
 private c?:AudioContext;
 private bus?:GainNode;
 constructor(private readonly scope:PocketNativeAudio|null){}
 activate(){
  try{
   const c=this.c??=new AudioContext();
   if(!this.bus){this.bus=c.createGain();this.bus.connect(nativeDestination(this.scope,c,'sfx'));}
   if(c.state==='suspended')void c.resume().catch(()=>{});
  }catch{/* sound is optional */}
 }
 effect(event:number){
  const c=this.c,bus=this.bus;if(!c||!bus||c.state!=='running')return;
  const tones: Record<number,readonly number[]>={1:[55,64],2:[65,72,76],3:[65,69,72,77],4:[47],5:[60,54],6:[52,46]};
  (tones[event]??[]).forEach((note,i)=>{
   const start=c.currentTime+.043*i,osc=c.createOscillator(),g=c.createGain();
   osc.type=i%2?'sine':'triangle';osc.frequency.value=440*2**((note-69)/12);
   g.gain.setValueAtTime(.001,start);g.gain.linearRampToValueAtTime(event===4?.065:.115,start+.012);g.gain.exponentialRampToValueAtTime(.00015,start+.15);
   osc.connect(g);g.connect(bus);osc.start(start);osc.stop(start+.166);
  });
 }
 dispose(){void this.c?.close().catch(()=>{});}
}
