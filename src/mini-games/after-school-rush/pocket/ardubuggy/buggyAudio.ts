import { nativeDestination, type PocketNativeAudio } from '../nativeAudio';
// Original quiet survey pings and drivetrain cues.
export function buggyCue(ctx:AudioContext,kind:'measure'|'hop'|'hit'|'clear',volume:number,scope:PocketNativeAudio|null=null){
 if(ctx.state!=='running'||volume<=0)return;
 const rings={measure:[644,991],hop:[337,515],hit:[164],clear:[515,686,905]} as const;
 rings[kind].forEach((hz,n)=>{
  const tone=ctx.createOscillator(),gain=ctx.createGain(),time=ctx.currentTime+n*.048;
  tone.type=kind==='hit'?'sine':'triangle';tone.frequency.setValueAtTime(hz,time);
  gain.gain.setValueAtTime(.0001,time);gain.gain.exponentialRampToValueAtTime(Math.min(1,volume)*.06,time+.009);
  gain.gain.exponentialRampToValueAtTime(.0001,time+.085);
  tone.connect(gain).connect(nativeDestination(scope,ctx));tone.start(time);tone.stop(time+.09);
 });
}
