import {nativeDestination,type PocketNativeAudio} from '../nativeAudio';
const notes={bridge:[375,520],bell:[440,588,784],undo:[405,315],reject:[183,170],clear:[390,527,668,784,1047]} as const;
export function waterwaySound(ctx:AudioContext,kind:keyof typeof notes,volume:number,scope:PocketNativeAudio|null){
 if(ctx.state!=='running'||volume<=0)return;
 notes[kind].forEach((frequency,i)=>{
  const wave=ctx.createOscillator(),level=ctx.createGain(),at=ctx.currentTime+i*.042;
  wave.frequency.setValueAtTime(frequency,at);wave.type=kind==='reject'?'sine':'triangle';
  level.gain.setValueAtTime(.0001,at);level.gain.exponentialRampToValueAtTime(Math.min(volume,1)*.052,at+.012);
  level.gain.exponentialRampToValueAtTime(.0001,at+.102);wave.connect(level).connect(nativeDestination(scope,ctx));
  wave.start(at);wave.stop(at+.11);
 });
}
