import {nativeDestination,type PocketNativeAudio} from '../nativeAudio';
// Original mallet-like print shop cue and short felt music loop.
export class PostSound {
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
  const melody=[65,72,69,67,62,67,65,62,64,71,67,64,60,67,65,60],bass=[41,38,40,36];let i=0;
  this.timer=setInterval(()=>{const n=i++%16;this.tone(melody[n],.14,.51,'triangle',0,'bgm');if(n%4===0)this.tone(bass[n>>2],.08,.66,'sine',0,'bgm');},347);
 }
 pause(){
  if(this.timer)clearInterval(this.timer);
  this.timer=undefined;
  // In Rush only stop the melody: a final one-shot SFX may ring over the visible result.
  if(this.scope){if(this.musicOut)this.musicOut.gain.value=0;}
  else void this.c?.suspend().catch(()=>{});
 }
 effect(k:number){
  if(k===1)this.tone(58,.11,.15,'triangle');
  else if(k===2)[63,79].forEach((n,i)=>this.tone(n,.14,.24,'sine',i*.036));
  else if(k===3)this.tone(69,.16,.3,'sine');
  else if(k===4)this.tone(46,.12,.14,'triangle');
  else if(k===5)[52,59,67].forEach((n,i)=>this.tone(n,.20,.33,'triangle',i*.08));
  else if(k===6)[56,43].forEach((n,i)=>this.tone(n,.17,.22,'sine',i*.08));
  else if(k===7)[57,52,47].forEach((n,i)=>this.tone(n,.12,.36,'triangle',i*.12));
  else if(k===8)[60,67,76,81].forEach((n,i)=>this.tone(n,.18,.66,'sine',i*.1));
 }
 dispose(){this.enabled=false;this.pause();void this.c?.close().catch(()=>{});}
}
