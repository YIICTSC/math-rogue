import { nativeDestination, type PocketNativeAudio } from '../nativeAudio';
// Original short synthetic bells; no audio resources or source game's music.
export function courierCue(ctx:AudioContext,kind:'parcel'|'bonus'|'ability'|'clear',volume:number,scope:PocketNativeAudio|null=null){
 if(ctx.state!=='running'||volume<=0)return;
 const tunes={parcel:[523],bonus:[523,659,784],ability:[277,415],clear:[440,587,880]} as const;
 tunes[kind].forEach((freq,i)=>{
  const o=ctx.createOscillator(),g=ctx.createGain(),at=ctx.currentTime+i*.047;
  o.type='triangle';o.frequency.setValueAtTime(freq,at);
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(Math.min(1,volume)*.06,at+.008);
  g.gain.exponentialRampToValueAtTime(.0001,at+.075);
  o.connect(g).connect(nativeDestination(scope,ctx));o.start(at);o.stop(at+.08);
 });
}
