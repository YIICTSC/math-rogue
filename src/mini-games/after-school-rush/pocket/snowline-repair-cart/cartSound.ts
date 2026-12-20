import {nativeDestination,type PocketNativeAudio} from '../nativeAudio';
// New ice-crystal celesta, muted doorstep cues and winter service melody.
export class SnowSound {
 private c?:AudioContext;private musicOut?:GainNode;private effectOut?:GainNode;private timer?:ReturnType<typeof setInterval>;enabled=false;
 constructor(private readonly scope:PocketNativeAudio|null=null){}
 private output(channel:'bgm'|'sfx'){
  const ctx=this.c??=new AudioContext();
  let out=channel==='bgm'?this.musicOut:this.effectOut;
  if(!out){
   out=ctx.createGain();out.gain.value=.14;out.connect(nativeDestination(this.scope,ctx,channel));
   if(channel==='bgm')this.musicOut=out;else this.effectOut=out;
  }
  return out;
 }
 activateEffects(){
  try{this.output('sfx');if(this.c?.state==='suspended')void this.c.resume().catch(()=>{});}catch{/* blocked by gesture policy */}
 }
 private tone(note:number,volume:number,sec:number,shape:OscillatorType,offset=0,channel:'bgm'|'sfx'='sfx'){
  const c=this.c,out=channel==='bgm'?this.musicOut:this.effectOut;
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
  const melody=[79,74,71,67,78,74,69,66,76,72,69,64,74,71,67,62],bass=[43,38,40,38];let i=0;
  this.timer=setInterval(()=>{const n=i++%16;this.tone(melody[n],.14,.51,'triangle',0,'bgm');if(n%4===0)this.tone(bass[n>>2],.08,.66,'sine',0,'bgm');},391);
 }
 pause(){
  if(this.timer)clearInterval(this.timer);
  this.timer=undefined;
  // In Rush only stop the melody: a final one-shot SFX may ring over the visible result.
  if(this.musicOut)this.musicOut.gain.value=0;
 }
 effect(k:number){
  if(k===1)this.tone(61,.10,.13,'triangle');
  else if(k===2)[79,88].forEach((n,i)=>this.tone(n,.13,.22,'sine',i*.045));
  else if(k===3)[84,86,91].forEach((n,i)=>this.tone(n,.13,.41,'triangle',i*.063));
  else if(k===4)this.tone(73,.11,.21,'sine');
  else if(k===5)this.tone(54,.10,.32,'triangle');
  else if(k===6)[67,72,79].forEach((n,i)=>this.tone(n,.16,.37,'sine',i*.085));
  else if(k===7)[74,79,83,86].forEach((n,i)=>this.tone(n,.17,.62,'triangle',i*.12));
  else if(k===8)[65,60].forEach((n,i)=>this.tone(n,.10,.17,'triangle',i*.071));
  else if(k===9)[63,60,55].forEach((n,i)=>this.tone(n,.11,.28,'triangle',i*.083));
 }
 dispose(){this.enabled=false;this.pause();void this.c?.close().catch(()=>{});}
}
