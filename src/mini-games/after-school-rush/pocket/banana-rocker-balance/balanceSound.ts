// Independent wooden lab percussion and resolved balance notes.
export class BalanceSound {
 private c?:AudioContext;private out?:GainNode;private timer?:ReturnType<typeof setInterval>;enabled=false;
 private tone(note:number,volume:number,sec:number,shape:OscillatorType,offset=0){
  const c=this.c,out=this.out;if(!c||!out||c.state!=='running')return;
  const o=c.createOscillator(),g=c.createGain(),at=c.currentTime+offset;
  o.type=shape;o.frequency.value=440*2**((note-69)/12);
  g.gain.setValueAtTime(.001,at);g.gain.linearRampToValueAtTime(volume,at+.016);g.gain.exponentialRampToValueAtTime(.0001,at+sec);
  o.connect(g);g.connect(out);o.start(at);o.stop(at+sec+.02);
 }
 async set(enabled:boolean){
  this.enabled=enabled;
  if(!enabled){this.pause();return false;}
  try{this.c??=new AudioContext();
   if(!this.out){this.out=this.c.createGain();this.out.gain.value=.14;this.out.connect(this.c.destination);}
   await this.resume();return this.c.state==='running';
  }catch{this.enabled=false;return false;}
 }
 async resume(){
  if(!this.enabled||!this.c)return;await this.c.resume().catch(()=>{});
  if(!this.enabled||this.timer||this.c.state!=='running')return;
  const melody=[60,67,72,67,62,69,74,69,64,67,76,67,65,72,77,72],bass=[36,38,40,41];let i=0;
  this.timer=setInterval(()=>{const n=i++%16;this.tone(melody[n],.14,.51,'triangle');if(n%4===0)this.tone(bass[n>>2],.08,.66,'sine');},365);
 }
 pause(){if(this.timer)clearInterval(this.timer);this.timer=undefined;void this.c?.suspend().catch(()=>{});}
 effect(k:number){
  if(k===1)this.tone(65,.12,.10,'triangle');
  else if(k===2)[68,75,80].forEach((n,i)=>this.tone(n,.22,.28,'sine',i*.055));
  else if(k===3)this.tone(45,.22,.18,'square');
  else if(k===4)this.tone(42,.22,.27,'triangle');
  else if(k===5)[60,64,67,72].forEach((n,i)=>this.tone(n,.19,.38,'triangle',i*.08));
  else if(k===6)this.tone(36,.17,.50,'sine');else if(k===7)this.tone(81,.16,.12,'sine');
 }
 dispose(){this.enabled=false;this.pause();void this.c?.close().catch(()=>{});}
}
