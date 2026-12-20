// Original Glowlane original relay chimes and distant observatory pulse.
export class GlowSound {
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
  const melody=[57,64,69,72,67,62,65,71,59,66,69,76,64,67,62,57],bass=[33,36,35,31];let i=0;
  this.timer=setInterval(()=>{const n=i++%16;this.tone(melody[n],.14,.51,'triangle');if(n%4===0)this.tone(bass[n>>2],.08,.66,'sine');},410);
 }
 pause(){if(this.timer)clearInterval(this.timer);this.timer=undefined;void this.c?.suspend().catch(()=>{});}
 effect(k:number){
  if(k===2)this.tone(49,.14,.19,'triangle');
  else if(k===3)[64,71,76].forEach((n,i)=>this.tone(n,.19,.48,'sine',i*.066));
  else if(k===4)[62,69,74,81].forEach((n,i)=>this.tone(n,.23,.53,'triangle',i*.082));
  else if(k===5)this.tone(42,.12,.54,'sine');
 }
 dispose(){this.enabled=false;this.pause();void this.c?.close().catch(()=>{});}
}
