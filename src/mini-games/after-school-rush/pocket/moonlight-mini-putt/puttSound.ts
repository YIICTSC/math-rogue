import {nativeDestination,type PocketNativeAudio} from '../nativeAudio';
// Newly authored wooden hit, stone tap, splash and own bell: no source tracks.
export class PuttSound{
 private ctx?:AudioContext;
 private node?:GainNode;
 private active=true;
 constructor(private readonly scope:PocketNativeAudio|null){}
 async wake(){
  if(!this.active)return;
  try{
   const ctx=this.ctx??=new AudioContext();
   if(!this.node){this.node=ctx.createGain();this.node.gain.value=.17;this.node.connect(nativeDestination(this.scope,ctx,'sfx'));}
   if(ctx.state==='suspended')await ctx.resume();
  }catch{/* Browser or mute policy may block sound. */}
 }
 effect(i:number){
  const c=this.ctx,n=this.node;
  if(!this.active||!c||!n||c.state!=='running')return;
  const tones:Record<number,readonly number[]>={1:[48,63],2:[85],3:[67,55],4:[74,81,86],5:[74,79,86,93],6:[59,54]};
  const own=tones[i];if(!own)return;
  own.forEach((note,j)=>{
   const osc=c.createOscillator(), g=c.createGain(),when=c.currentTime+j*.061;
   osc.type=i===2?'square':i===3?'sine':'triangle';osc.frequency.value=440*2**((note-69)/12);
   g.gain.setValueAtTime(.001,when);g.gain.linearRampToValueAtTime(i===2?.07:.18,when+.009);g.gain.exponentialRampToValueAtTime(.0001,when+(i>=4?.22:.11));
   osc.connect(g);g.connect(n);osc.start(when);osc.stop(when+(i>=4?.24:.13));
  });
 }
 dispose(){this.active=false;void this.ctx?.close().catch(()=>{});}
}
