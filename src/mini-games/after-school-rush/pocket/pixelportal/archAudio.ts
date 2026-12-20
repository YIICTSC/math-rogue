import { nativeDestination, type PocketNativeAudio } from '../nativeAudio';
// Original synthetic cues: two-note gate motions and a three-note clearance.
export function archCue(ctx:AudioContext,kind:'carry'|'flip'|'light'|'win',level:number,scope:PocketNativeAudio|null=null){
 if(ctx.state!=='running'||!(level>0))return;
 const scores={carry:[220,330],flip:[330,220],light:[392,523],win:[392,523,659]} as const;
 scores[kind].forEach((frequency,i)=>{
  const beep=ctx.createOscillator(),gain=ctx.createGain(),at=ctx.currentTime+i*.042;
  beep.type='triangle';beep.frequency.setValueAtTime(frequency,at);
  gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(Math.min(1,level)*.065,at+.008);
  gain.gain.exponentialRampToValueAtTime(.0001,at+.07);
  beep.connect(gain).connect(nativeDestination(scope,ctx));beep.start(at);beep.stop(at+.075);
 });
}
