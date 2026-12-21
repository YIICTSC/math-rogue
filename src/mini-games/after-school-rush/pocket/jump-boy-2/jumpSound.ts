import { nativeDestination, type PocketNativeAudio } from '../nativeAudio';
import type { PocketNote } from '../pocketSound';
// Original quiet sky-hall music & chimes.
export class JumpAudio{
 private ctx:AudioContext|undefined; private volume:GainNode|undefined;private musicVolume:GainNode|undefined;
 private timer:ReturnType<typeof setInterval>|undefined; private step=0;
 enabled=false;
 constructor(private readonly scope:PocketNativeAudio|null=null){}
 private note(i:number,d:number,v:number,type:OscillatorType='sine',wait=0,music=false){
  const c=this.ctx,g=music?this.musicVolume:this.volume;if(!c||!g||c.state!=='running')return;
  const at=c.currentTime+wait,o=c.createOscillator(),a=c.createGain();
  o.type=type;o.frequency.value=440*2**((i-69)/12);
  a.gain.setValueAtTime(0,at);a.gain.linearRampToValueAtTime(v,at+.014);a.gain.exponentialRampToValueAtTime(.0001,at+d);
  o.connect(a);a.connect(g);o.start(at);o.stop(at+d+.02);
 }
 async set(enabled:boolean){
  this.enabled=enabled;
  if(!enabled){this.suspend();return false;}
  try{
   this.ctx??=new AudioContext();
   if(!this.volume||!this.musicVolume){
    this.volume=this.ctx.createGain();this.volume.gain.value=.18;this.volume.connect(nativeDestination(this.scope,this.ctx));
    if(this.scope){this.musicVolume=this.ctx.createGain();this.musicVolume.gain.value=.18;this.musicVolume.connect(nativeDestination(this.scope,this.ctx,'bgm'));}
    else this.musicVolume=this.volume;
   }
   await this.resume();return this.ctx.state==='running';
  }catch{this.enabled=false;return false;}
 }
 async resume(){
  if(!this.enabled||!this.ctx)return;
  await this.ctx.resume().catch(()=>{});
  if(!this.enabled||this.ctx.state!=='running'||this.timer)return;
  const tune=[57,64,69,72,71,64,67,69,74,69,67,64,62,65,67,62];
  const low=[38,46,41,43];this.step=0;
  this.timer=setInterval(()=>{
   const i=this.step++%tune.length;
   this.note(tune[i],.58,.09,'sine',0,true);if(i%4===0)this.note(low[i/4],.78,.075,'triangle',0,true);
  },384);
 }
 suspend(){if(this.timer){clearInterval(this.timer);this.timer=undefined;}void this.ctx?.suspend().catch(()=>{});}
 dispose(){this.enabled=false;this.suspend();void this.ctx?.close().catch(()=>{});}
}

const hz=(pitch:number)=>440*2**((pitch-69)/12);
export function playCabinetEffect(what:number,notes:(...steps:PocketNote[])=>void){
 const note=(pitch:number,len:number,level:number,wave:OscillatorType='sine',delay=0)=>{
  notes([hz(pitch),hz(pitch),len,.18*level,delay,wave]);
 };
  if(what===1)note(74,.06,.035,'triangle');
  else if(what===2){note(76,.23,.28,'sine');note(83,.35,.25,'triangle',.12);}
  else if(what===5){note(43,.25,.30,'triangle');note(38,.32,.20,'triangle',.08);}
  else if(what===7)[62,69,74,81].forEach((n,i)=>note(n,.46,.23,'sine',i*.085));

}
