import { nativeDestination, type PocketNativeAudio } from '../nativeAudio';
export const enum FloorPhase{Title,Shelf,Playing,Won,Fell,Ending}
export type FloorPalette='original'|'pocket';
export type FloorCore={
 floor_reset:(unlocked:number,trial:number)=>void; floor_tick:(mask:number)=>void;
 floor_release:()=>void; floor_read:(field:number)=>number;
};
export type FloorScreen={
 phase:FloorPhase;stage:number;unlocked:number;x:number;y:number;moves:number;time:number;
 lit:number;total:number;trial:boolean;cue:number;beat:number;levels:number;w:number;h:number;tiles:number[];
};
export function readFloor(c:FloorCore):FloorScreen{
 const r=c.floor_read, w=r(13), h=r(14);
 return {phase:r(0),stage:r(1),unlocked:r(2),x:r(3),y:r(4),moves:r(5),time:r(6),
 lit:r(7),total:r(8),trial:!!r(9),cue:r(10),beat:r(11),levels:r(12),w,h,
 tiles:Array.from({length:w*h},(_,i)=>r(16+i))};
}
export async function loadFloor(url:string,signal:AbortSignal):Promise<FloorCore>{
 const response=await fetch(url,{signal});
 if(!response.ok)throw Error('FloorFall rules unavailable');
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer(),{});
 const c=instance.exports as unknown as FloorCore;
 if([c.floor_reset,c.floor_tick,c.floor_release,c.floor_read].some(f=>typeof f!=='function'))throw Error('Unexpected FloorFall rules');
 return c;
}

/** Owned synth only. Call unlock in a gesture; no sample, music or network data. */
export function floorAudio(scope:PocketNativeAudio|null=null){
 let ctx:AudioContext|undefined;
 return {
  open(){try{
   const C=window.AudioContext??(window as typeof window&{webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
   if(!ctx&&C)ctx=new C();
   if(ctx?.state==='suspended')void ctx.resume().catch(()=>{});
  }catch{}},
  play(cue:number,volume=1){
   if(!ctx||ctx.state!=='running'||!Number.isFinite(volume)||volume<=0)return;
   const peak=.054*Math.min(1,volume),lowest=Math.min(.0001,peak/8);
   const riff=[[],[480],[330,230],[620,920],[710,400],[620,784,1047],[220,90],[390]][cue]??[];
   const time=ctx.currentTime;
   riff.forEach((hz,i)=>{
    const signal=ctx!.createOscillator(),gain=ctx!.createGain();
    const at=time+i*.067;
    signal.type=cue===2||cue===6?'triangle':'sine';
    signal.frequency.setValueAtTime(hz,at);
    if(cue===6)signal.frequency.exponentialRampToValueAtTime(hz*.58,at+.08);
    gain.gain.setValueAtTime(lowest,at);gain.gain.exponentialRampToValueAtTime(peak,at+.01);
    gain.gain.exponentialRampToValueAtTime(lowest,at+(cue===5?.16:.08));
    signal.connect(gain);gain.connect(nativeDestination(scope,ctx!));
    signal.start(at);signal.stop(at+(cue===5?.17:.09));signal.onended=()=>{signal.disconnect();gain.disconnect();};
   });
  },
  close(){if(ctx){void ctx.close().catch(()=>{});ctx=undefined;}},
 };
}
