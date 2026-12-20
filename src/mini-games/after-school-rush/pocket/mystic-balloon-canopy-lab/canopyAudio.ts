import {nativeDestination,type PocketNativeAudio} from '../nativeAudio';
// Fresh synth tones for air, seeds and plant terraces.
export function canopyCue(ctx:AudioContext,event:'air'|'seed'|'land'|'miss'|'win',volume:number,scope:PocketNativeAudio|null=null){
 if(ctx.state!=='running'||volume<=0)return;
 const pack={air:[463,532],seed:[615,820,1035],land:[220],miss:[267,193],win:[497,658,835,987]} as const;
 pack[event].forEach((n,i)=>{
  const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+i*.047;
  o.type=event==='land'||event==='miss'?'sine':'triangle';o.frequency.setValueAtTime(n,t);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.min(volume,1)*.048,t+.009);
  g.gain.exponentialRampToValueAtTime(.0001,t+.112);o.connect(g).connect(nativeDestination(scope,ctx));o.start(t);o.stop(t+.12);
 });
}
