import {nativeDestination,type PocketNativeAudio} from '../nativeAudio';
const tones={1:[523,661],2:[293,392],3:[246,184],4:[493,659,880],5:[440,587,740,880,1175]} as const;
export function bangiSound(ctx:AudioContext,event:number,volume:number,scope:PocketNativeAudio|null){
 if(ctx.state!=='running'||volume<=0||!Object.hasOwn(tones,event))return;
 const chord=tones[event as keyof typeof tones];
 chord.forEach((note,i)=>{
  const osc=ctx.createOscillator(),env=ctx.createGain(),t=ctx.currentTime+i*.046;
  osc.type=event===3?'sine':'triangle';osc.frequency.setValueAtTime(note,t);
  env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(Math.min(volume,1)*.059,t+.012);
  env.gain.exponentialRampToValueAtTime(.0001,t+.101);
  osc.connect(env).connect(nativeDestination(scope,ctx));osc.start(t);osc.stop(t+.108);
 });
}
