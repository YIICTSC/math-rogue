import {nativeDestination,type PocketNativeAudio} from '../nativeAudio';
// Original Tide Lantern bell, echo, and muted diving motif.
export class TideSound {
 private c?:AudioContext;private musicOut?:GainNode;private effectOut?:GainNode;private timer?:ReturnType<typeof setInterval>;enabled=false;
 constructor(private readonly scope:PocketNativeAudio|null=null){}
 private output(channel:'bgm'|'sfx'){
  const ctx=this.c??=new AudioContext();
  if(channel==='sfx'&&!this.scope)return this.musicOut;
  let out=channel==='bgm'?this.musicOut:this.effectOut;
  if(!out){
   out=ctx.createGain();out.gain.value=.14;out.connect(nativeDestination(this.scope,ctx,channel));
   if(channel==='bgm')this.musicOut=out;else this.effectOut=out;
  }
  return out;
 }
 activateEffects(){
  if(!this.scope)return;
  try{this.output('sfx');if(this.c?.state==='suspended')void this.c.resume().catch(()=>{});}catch{/* blocked by gesture policy */}
 }
 private tone(note:number,volume:number,sec:number,shape:OscillatorType,offset=0,channel:'bgm'|'sfx'='sfx'){
  const c=this.c,out=channel==='bgm'||!this.scope?this.musicOut:this.effectOut;
  if(!c||!out||c.state!=='running')return;
  const o=c.createOscillator(),g=c.createGain(),at=c.currentTime+offset;
  o.type=shape;o.frequency.value=440*2**((note-69)/12);
  g.gain.setValueAtTime(.001,at);g.gain.linearRampToValueAtTime(volume,at+.016);g.gain.exponentialRampToValueAtTime(.0001,at+sec);
  o.connect(g);g.connect(out);o.start(at);o.stop(at+sec+.02);
 }
 async set(enabled:boolean){
  this.enabled=enabled;
  if(!enabled){this.pause();return false;}
  try{this.output('bgm');
   await this.resume();return this.c?.state==='running';
  }catch{this.enabled=false;return false;}
 }
 async resume(){
  if(!this.enabled||!this.c)return;await this.c.resume().catch(()=>{});
  if(!this.enabled||this.timer||this.c.state!=='running')return;
  if(this.musicOut)this.musicOut.gain.value=.14;
  const melody=[55,62,64,67,62,57,60,64,53,60,62,65,62,57,55,53],bass=[36,38,34,31];let i=0;
  this.timer=setInterval(()=>{const n=i++%16;this.tone(melody[n],.14,.51,'triangle',0,'bgm');if(n%4===0)this.tone(bass[n>>2],.08,.66,'sine',0,'bgm');},465);
 }
 pause(){
  if(this.timer)clearInterval(this.timer);
  this.timer=undefined;
  // In Rush only stop the melody: a final one-shot SFX may ring over the visible result.
  if(this.scope){if(this.musicOut)this.musicOut.gain.value=0;}
  else void this.c?.suspend().catch(()=>{});
 }
 effect(k:number){
  if(k===1)this.tone(65,.12,.10,'triangle');
  else if(k===2)[68,75,80].forEach((n,i)=>this.tone(n,.22,.28,'sine',i*.055));
  else if(k===3)[63,70,75].forEach((n,i)=>this.tone(n,.18,.31,'sine',i*.04));
  else if(k===4)this.tone(42,.22,.27,'triangle');
  else if(k===5)[60,64,67,72].forEach((n,i)=>this.tone(n,.19,.38,'triangle',i*.08));
  else if(k===6)this.tone(44,.13,.21,'sine');else if(k===7)this.tone(38,.15,.28,'triangle');else if(k===8)this.tone(79,.17,.18,'sine');else if(k===9)[65,72,77,84].forEach((n,i)=>this.tone(n,.18,.48,'sine',i*.08));else if(k===10)this.tone(34,.18,.45,'sine');
 }
 dispose(){this.enabled=false;this.pause();void this.c?.close().catch(()=>{});}
}
