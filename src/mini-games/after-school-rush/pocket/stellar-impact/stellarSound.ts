import { nativeDestination, type PocketNativeAudio } from '../nativeAudio';
// Independent two-voice mission signal: original sequences and oscillator timbres.
export class StarSignalAudio {
 private ctx:AudioContext|null=null;
 private task:ReturnType<typeof setInterval>|null=null;
 private next=0;
 private step=0;
 enabled=false;
 constructor(private readonly scope:PocketNativeAudio|null=null){}
 private signal=[64,71,-1,76,67,74,79,-1,69,76,81,79,67,-1,74,71];
 private roots=[40,43,45,43];
 private tone(note:number,start:number,length:number,loud:number,wave:OscillatorType='triangle',music=false){
  const c=this.ctx;if(!c||note<0)return;
  const osc=c.createOscillator(),gain=c.createGain();
  osc.type=wave;osc.frequency.value=440*2**((note-69)/12);
  gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(loud,start+.012);
  gain.gain.exponentialRampToValueAtTime(.0001,start+length);
  osc.connect(gain).connect(nativeDestination(this.scope,c,music?'bgm':'sfx'));osc.start(start);osc.stop(start+length+.012);
 }
 private pump(){
  const c=this.ctx;if(!c||c.state!=='running'||!this.enabled)return;
  if(this.next<c.currentTime)this.next=c.currentTime+.05;
  while(this.next<c.currentTime+.17){
   const tick=this.step++%16, root=this.roots[Math.floor(tick/4)];
   this.tone(this.signal[tick],this.next,.21,.018,'triangle',true);
   if(tick%4===0)this.tone(root,this.next,.44,.019,'sine',true);
   if(tick%4===2)this.tone(root+7,this.next,.13,.009,'sine',true);
   this.next+=.245;
  }
 }
 async set(value:boolean){
  this.enabled=value;
  if(!value){this.suspend();return false;}
  const API=window.AudioContext??(window as unknown as {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
  if(!API){this.enabled=false;return false;}
  this.ctx??=new API();
  await this.resume();return this.ctx.state==='running';
 }
 async resume(){
  if(!this.enabled||!this.ctx)return;
  await this.ctx.resume().catch(()=>{});
  if(this.ctx.state==='running'&&this.task===null){this.next=this.ctx.currentTime+.035;this.pump();this.task=setInterval(()=>this.pump(),100);}
 }
 suspend(){if(this.task!==null){clearInterval(this.task);this.task=null;}void this.ctx?.suspend().catch(()=>{});}
 effect(event:number){
  const c=this.ctx;if(!this.enabled||!c||c.state!=='running')return;const t=c.currentTime+.006;
  if(event===1){this.tone(76,t,.068,.015,'sine');}
  if(event===2){this.tone(69,t,.21,.024);this.tone(81,t+.07,.35,.026);this.tone(88,t+.13,.31,.018);}
  if(event===3){this.tone(82,t,.1,.025);this.tone(86,t+.056,.18,.019);}
  if(event===4){this.tone(47,t,.21,.023);}
  if(event===5){this.tone(67,t,.2,.02);this.tone(74,t+.075,.22,.025);this.tone(83,t+.16,.33,.023);}
  if(event===7){this.tone(62,t,.17,.022);this.tone(47,t+.1,.24,.02);}
 }
 dispose(){this.enabled=false;this.suspend();void this.ctx?.close().catch(()=>{});this.ctx=null;}
}
