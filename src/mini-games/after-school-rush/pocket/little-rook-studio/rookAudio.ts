import {nativeDestination,type PocketNativeAudio} from '../nativeAudio';
const notes={1:[366],2:[219,184],3:[330,246],4:[438,543,683],5:[392,493,659,880]} as const;
export function rookSfx(ctx:AudioContext,e:number,volume:number,scope:PocketNativeAudio|null){
 if(ctx.state!=='running'||volume<=0||!Object.hasOwn(notes,e))return;
 notes[e as keyof typeof notes].forEach((hz,i)=>{
  const o=ctx.createOscillator(),g=ctx.createGain(),at=ctx.currentTime+i*.052;
  o.frequency.setValueAtTime(hz,at);o.type=e===2?'sine':'triangle';
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(Math.min(volume,1)*.05,at+.011);
  g.gain.exponentialRampToValueAtTime(.0001,at+.098);
  o.connect(g).connect(nativeDestination(scope,ctx));o.start(at);o.stop(at+.105);
 });
}
