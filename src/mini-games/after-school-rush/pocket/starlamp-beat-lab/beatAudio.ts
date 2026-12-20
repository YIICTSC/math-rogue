import {nativeDestination,type PocketNativeAudio} from '../nativeAudio';
import {registerGameAudio,resumeGameAudio} from '../../../../services/webAudioSession';
type AudioKind='bgm'|'sfx';
// Original short music themes. No upstream samples, melodies, notation or engine.
const melody=[
 [0,4,7,9,7,4,2,7, 0,4,9,12,11,7,4,2],
 [0,7,9,7,4,2,4,7, 9,12,11,7,4,7,2,0],
 [7,11,14,16,14,11,9,7, 9,11,14,17,16,12,11,9],
 [0,3,7,10,12,10,7,3, 5,7,8,12,10,7,3,5],
 [0,4,7,11,14,11,7,4, 2,6,9,13,16,13,9,6],
 [0,5,9,12,9,5,4,0, 2,5,9,14,12,9,7,5]
] as const;
const roots=[55,48,53,60,50,57], lanes=[1,4,8,2,16,32];
const gain=(x:number)=>Number.isFinite(x)?Math.max(0,Math.min(1,x)):0;
const hz=(midi:number)=>440*2**((midi-69)/12);
export class StarlampAudio {
 private ctx?:AudioContext;
 private buses?:Record<AudioKind,GainNode>;
 private nodes=new Set<OscillatorNode>();
 private detach?:()=>void;
 private enabled=true;
 private resumed=false;
 constructor(private readonly scope:PocketNativeAudio|null){}
 private ensure(){
  if(this.ctx)return this.ctx;
  try{
   const c=new AudioContext();this.ctx=c;
   const bgm=c.createGain(),sfx=c.createGain();bgm.gain.value=0;sfx.gain.value=0;
   bgm.connect(nativeDestination(this.scope,c,'bgm'));sfx.connect(nativeDestination(this.scope,c,'sfx'));
   this.buses={bgm,sfx};
   this.detach=registerGameAudio(c,()=>this.ctx===c&&this.enabled);
   return c;
  }catch{return undefined;}
 }
 unlock(gesture:boolean){
  this.enabled=true;
  const c=this.ensure();if(!c)return;
  if(gesture&&(!this.resumed||c.state!=='running')){this.resumed=true;void resumeGameAudio(c,true,()=>c===this.ctx&&this.enabled);}
  else if(c.state!=='running')void resumeGameAudio(c,false,()=>c===this.ctx&&this.enabled);
 }
 sync(music:number,sfx:number,allow:boolean){
  this.enabled=allow;
  if(!this.buses)return;
  this.buses.bgm.gain.value=allow?gain(music):0;
  this.buses.sfx.gain.value=allow?gain(sfx):0;
 }
 private note(kind:AudioKind,frequency:number,length:number,volume:number,type:OscillatorType='sine',offset=0){
  const c=this.ctx,b=this.buses?.[kind];if(!c||!b||c.state!=='running'||b.gain.value<=0||!this.enabled||document.hidden)return;
  const o=c.createOscillator(),g=c.createGain(),at=c.currentTime+offset;tone();
  function tone(){o.type=type;o.frequency.value=frequency;g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(volume,at+.012);g.gain.exponentialRampToValueAtTime(.0001,at+length);}
  o.connect(g).connect(b);this.nodes.add(o);
  o.onended=()=>{this.nodes.delete(o);o.disconnect();g.disconnect();};
  o.start(at);o.stop(at+length+.008);
 }
 pulse(level:number,index:number){
  const root=roots[level%6],chart=melody[level%6];
  if(index<0){if(index%2===0)this.note('bgm',hz(root+24),.095,.10,'triangle');return;}
  const tune=chart[index%chart.length];this.note('bgm',hz(root+12+tune),.155,.075,'triangle');
  if(index%2===0){const bass=[0,0,-3,-5][Math.floor(index/8)%4];this.note('bgm',hz(root-12+bass),.23,.11);}
  if(index%4===2)this.note('bgm',hz(root+26+tune%4),.06,.028,'triangle');
 }
 feedback(mask:number,grade:number){
  if(grade<0){this.note('sfx',155,.11,.075);return;}
  const pitch=500+Math.max(0,lanes.indexOf(mask))*53;
  this.note('sfx',pitch,.085,.10,'triangle');
  if(grade===2)this.note('sfx',pitch*1.5,.095,.06,'sine',.033);
 }
 result(win:boolean){for(const [i,n] of (win?[0,4,7,12]:[5,2,0]).entries())this.note('sfx',hz(62+n),.16,.075,'triangle',i*.072);}
 quiet(){for(const o of this.nodes)try{o.stop();}catch{/* ended */}}
 end(){this.enabled=false;this.quiet();this.detach?.();void this.ctx?.close().catch(()=>{});this.ctx=undefined;this.buses=undefined;}
}
