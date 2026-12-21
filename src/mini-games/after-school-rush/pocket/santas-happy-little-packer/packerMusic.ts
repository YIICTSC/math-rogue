import { nativeDestination, type PocketNativeAudio } from '../nativeAudio';
import type { PocketNote } from '../pocketSound';
// Original two-part winter motif. Opt-in for full edition; embedded Rush never starts another BGM.
export class WinterCargoMusic {
 private ctx:AudioContext|null=null;
 private interval:ReturnType<typeof setInterval>|null=null;
 private next=0;
 private index=0;
 enabled=false;
 constructor(private readonly scope:PocketNativeAudio|null=null){}
 private melody=[67,-1,74,76,69,-1,72,74,64,67,69,72,62,-1,67,-1];
 private bass=[48,48,55,55,53,53,50,50];
 private note(pitch:number,when:number,len:number,gainValue:number,type:OscillatorType='triangle',music=false){
  const ctx=this.ctx;if(!ctx||pitch<0)return;
  const osc=ctx.createOscillator(),gain=ctx.createGain();
  osc.type=type;osc.frequency.value=440*2**((pitch-69)/12);
  gain.gain.setValueAtTime(0,when);gain.gain.linearRampToValueAtTime(gainValue,when+.016);
  gain.gain.exponentialRampToValueAtTime(.0001,when+len);
  osc.connect(gain).connect(nativeDestination(this.scope,ctx,music?'bgm':'sfx'));osc.start(when);osc.stop(when+len+.02);
 }
 private pump(){
  const ctx=this.ctx;if(!this.enabled||!ctx||ctx.state!=='running')return;
  if(this.next<ctx.currentTime)this.next=ctx.currentTime+.04;
  while(this.next<ctx.currentTime+.18){
   const i=this.index++%this.melody.length;
   this.note(this.melody[i],this.next,.20,.023,'triangle',true);
   if(i%2===0)this.note(this.bass[i/2],this.next,.33,.013,'sine',true);
   this.next+=.25;
  }
 }
 async setEnabled(value:boolean){
  this.enabled=value;
  if(!value){this.suspend();return false;}
  const ctor=window.AudioContext??(window as unknown as {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
  if(!ctor){this.enabled=false;return false;}
  this.ctx??=new ctor();
  await this.resume();return this.ctx.state==='running';
 }
 async resume(){
  if(!this.enabled||!this.ctx)return;
  await this.ctx.resume().catch(()=>{});
  if(this.interval===null&&this.ctx.state==='running'){this.next=this.ctx.currentTime+.07;this.pump();this.interval=setInterval(()=>this.pump(),100);}
 }
 suspend(){
  if(this.interval!==null){clearInterval(this.interval);this.interval=null;}
  void this.ctx?.suspend().catch(()=>{});
 }
 dispose(){this.enabled=false;this.suspend();void this.ctx?.close().catch(()=>{});this.ctx=null;}
}

const hz=(pitch:number)=>440*2**((pitch-69)/12);
export function playCabinetEffect(n:number,notes:(...steps:PocketNote[])=>void){
 const note=(pitch:number,delay:number,len:number,level:number,wave:OscillatorType='triangle')=>{
  notes([hz(pitch),hz(pitch),len,level,delay,wave]);
 };
  if(n===1)note(48, 0,.11,.025);
  else if(n===2){note(76, 0,.11,.022);note(81, .057,.15,.02);}
  else if(n===4){note(72, 0,.24,.015);note(76, .05,.34,.02);note(84, .11,.29,.024);}

}
