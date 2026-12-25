export type BalloonPalette='original'|'pocket'|'mono';
export type BalloonScene='title'|'info'|'levels'|'field'|'complete';
export type BalloonCore={balloon_begin(lv:number,trial:number,seed:number):void;balloon_tick(edge:number):number;balloon_get(i:number):number};
export const balloonFields=['phase','level','trial','variant','limit','spring','pressrate','leak','goal','plate','jumpY','jumpV','air','strokes','quality','streak','bottomAge','fraction','strokeAir','flightY','flightV','peak','fuel','score','stars','perfect','frame','launchFrame','lastKey','event','landings','fullStrokes','remaining','capacity','top','landPlate'] as const;
export type BalloonState=Record<(typeof balloonFields)[number],number>;
export function readBalloon(core:BalloonCore):BalloonState{return Object.fromEntries(balloonFields.map((name,i)=>[name,core.balloon_get(i)])) as BalloonState;}
export async function openBalloon(url:string,signal?:AbortSignal):Promise<BalloonCore>{
 const response=await fetch(url,{signal,cache:'no-cache'});if(!response.ok)throw Error('observatory core '+response.status);
 const bytes=await response.arrayBuffer();if(signal?.aborted)throw new DOMException('Canceled','AbortError');
 const {instance}=await WebAssembly.instantiate(bytes,{});const core=instance.exports as unknown as BalloonCore;
 if(typeof core.balloon_begin!=='function'||typeof core.balloon_tick!=='function'||typeof core.balloon_get!=='function')throw Error('Wrong core exports');
 return core;
}
