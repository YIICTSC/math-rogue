import {nativeDestination,type PocketNativeAudio} from '../nativeAudio';
// Original Breeze Mail cloth touches and rooftop post chimes.
export class BreezeSound {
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
  const melody=[64,67,71,76,74,71,69,67,62,66,69,74,72,69,67,62],bass=[36,41,38,43];let i=0;
  this.timer=setInterval(()=>{const n=i++%16;this.tone(melody[n],.14,.51,'triangle',0,'bgm');if(n%4===0)this.tone(bass[n>>2],.08,.66,'sine',0,'bgm');},365);
 }
 pause(){
  if(this.timer)clearInterval(this.timer);
  this.timer=undefined;
  // In Rush only stop the melody: a final one-shot SFX may ring over the visible result.
  if(this.scope){if(this.musicOut)this.musicOut.gain.value=0;}
  else void this.c?.suspend().catch(()=>{});
 }
 effect(k:number){
  if(k===1)[72,76,79].forEach((n,i)=>this.tone(n,.19,.38,'triangle',i*.051));
  else if(k===2)this.tone(46,.09,.11,'triangle');
  else if(k===3)[60,65,69,74].forEach((n,i)=>this.tone(n,.23,.53,'sine',i*.087));
  else if(k===4)this.tone(55,.12,.23,'triangle');
  else if(k===5)this.tone(65,.08,.13,'sine');
  else if(k===6)[59,53,48].forEach((n,i)=>this.tone(n,.12,.39,'triangle',i*.10));
  else if(k===7)[64,67,74,76].forEach((n,i)=>this.tone(n,.20,.49,'triangle',i*.07));
 }
 dispose(){this.enabled=false;this.pause();void this.c?.close().catch(()=>{});}
}
