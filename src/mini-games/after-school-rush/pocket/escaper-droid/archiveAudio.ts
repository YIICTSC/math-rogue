import {nativeDestination,type PocketNativeAudio} from '../nativeAudio';
// Original short book, glass and door cues. No game media.
export function archiveCue(ctx:AudioContext,mode:'key'|'door'|'blocked'|'note'|'finish',volume:number,scope:PocketNativeAudio|null=null){
 if(ctx.state!=='running'||volume<=0)return;
 const score={key:[541,765],door:[265,392,581],blocked:[160],note:[680],finish:[440,659,880]} as const;
 score[mode].forEach((hz,i)=>{
  const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+i*.043;
  o.type=mode==='blocked'?'sine':'triangle';o.frequency.setValueAtTime(hz,t);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.min(volume,1)*.045,t+.008);
  g.gain.exponentialRampToValueAtTime(.0001,t+.10);o.connect(g).connect(nativeDestination(scope,ctx));o.start(t);o.stop(t+.11);
 });
}
