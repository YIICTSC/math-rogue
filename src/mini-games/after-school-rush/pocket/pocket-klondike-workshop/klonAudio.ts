import {nativeDestination,type PocketNativeAudio} from '../nativeAudio';
const sounds={1:[260],2:[250,190],3:[368],4:[398,566],5:[364,476],6:[215],7:[392,494,587,784],8:[]} as const;
export function paperTone(ctx:AudioContext,event:number,volume:number,scope:PocketNativeAudio|null){
 if(ctx.state!=='running'||volume<=0||!Object.hasOwn(sounds,event))return;
 const output=nativeDestination(scope,ctx);
 sounds[event as keyof typeof sounds].forEach((hz,i)=>{
  const o=ctx.createOscillator(),g=ctx.createGain(),at=ctx.currentTime+i*.065;
  o.frequency.setValueAtTime(hz,at);o.type=event===6?'sine':'triangle';
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(Math.min(1,volume)*.046,at+.012);
  g.gain.exponentialRampToValueAtTime(.0001,at+.12);
  o.connect(g).connect(output);o.start(at);o.stop(at+.129);
 });
}
