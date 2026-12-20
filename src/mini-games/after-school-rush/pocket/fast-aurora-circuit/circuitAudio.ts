import {nativeDestination,type PocketNativeAudio} from '../nativeAudio';
// Original synthesized traversal cues.
export function circuitCue(ctx:AudioContext,event:'gate'|'charge'|'boost'|'hit'|'win',volume:number,scope:PocketNativeAudio|null=null){
 if(ctx.state!=='running'||volume<=0)return;
 const arps={gate:[555],charge:[420,630],boost:[179,362,724],hit:[123],win:[523,659,784,1046]} as const;
 arps[event].forEach((freq,i)=>{
  const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+i*.042;
  o.type=event==='boost'?'sawtooth':event==='hit'?'sine':'triangle';
  o.frequency.setValueAtTime(freq,t);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.min(1,volume)*.035,t+.010);
  g.gain.exponentialRampToValueAtTime(.0001,t+.09);o.connect(g).connect(nativeDestination(scope,ctx));o.start(t);o.stop(t+.10);
 });
}
