import { nativeDestination, type PocketNativeAudio } from '../nativeAudio';
import type { PocketNote } from '../pocketSound';
// Independent wooden lab percussion and resolved balance notes.
export class BalanceSound {
 private c?:AudioContext;private out?:GainNode;private bgmOut?:GainNode;private timer?:ReturnType<typeof setInterval>;enabled=false;
 constructor(private readonly scope:PocketNativeAudio|null=null){}
 private tone(note:number,volume:number,sec:number,shape:OscillatorType,offset=0,music=false){
  const c=this.c,out=music?this.bgmOut:this.out;if(!c||!out||c.state!=='running')return;
  const o=c.createOscillator(),g=c.createGain(),at=c.currentTime+offset;
  o.type=shape;o.frequency.value=440*2**((note-69)/12);
  g.gain.setValueAtTime(.001,at);g.gain.linearRampToValueAtTime(volume,at+.016);g.gain.exponentialRampToValueAtTime(.0001,at+sec);
  o.connect(g);g.connect(out);o.start(at);o.stop(at+sec+.02);
 }
 async set(enabled:boolean){
  this.enabled=enabled;
  if(!enabled){this.pause();return false;}
  try{this.c??=new AudioContext();
   if(!this.out||!this.bgmOut){
    this.out=this.c.createGain();this.out.gain.value=.14;this.out.connect(nativeDestination(this.scope,this.c));
    if(this.scope){this.bgmOut=this.c.createGain();this.bgmOut.gain.value=.14;this.bgmOut.connect(nativeDestination(this.scope,this.c,'bgm'));}
    else this.bgmOut=this.out;
   }
   await this.resume();return this.c.state==='running';
  }catch{this.enabled=false;return false;}
 }
 async resume(){
  if(!this.enabled||!this.c)return;await this.c.resume().catch(()=>{});
  if(!this.enabled||this.timer||this.c.state!=='running')return;
  const melody=[60,67,72,67,62,69,74,69,64,67,76,67,65,72,77,72],bass=[36,38,40,41];let i=0;
  this.timer=setInterval(()=>{const n=i++%16;this.tone(melody[n],.14,.51,'triangle',0,true);if(n%4===0)this.tone(bass[n>>2],.08,.66,'sine',0,true);},365);
 }
 pause(){if(this.timer)clearInterval(this.timer);this.timer=undefined;void this.c?.suspend().catch(()=>{});}
 dispose(){this.enabled=false;this.pause();void this.c?.close().catch(()=>{});}
}

export function playCabinetEffect(k:number,notes:(...steps:PocketNote[])=>void){
 const note=(pitch:number,volume:number,sec:number,shape:OscillatorType,offset=0)=>{
  const hz=440*2**((pitch-69)/12);
  notes([hz,hz,sec,.14*volume,offset,shape]);
 };
  if(k===1)note(65,.12,.10,'triangle');
  else if(k===2)[68,75,80].forEach((n,i)=>note(n,.22,.28,'sine',i*.055));
  else if(k===3)note(45,.22,.18,'square');
  else if(k===4)note(42,.22,.27,'triangle');
  else if(k===5)[60,64,67,72].forEach((n,i)=>note(n,.19,.38,'triangle',i*.08));
  else if(k===6)note(36,.17,.50,'sine');else if(k===7)note(81,.16,.12,'sine');

}
