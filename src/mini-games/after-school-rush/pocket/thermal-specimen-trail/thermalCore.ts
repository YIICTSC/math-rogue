export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field'|'complete';
export type Engine={thermal_begin(stage:number,shortMode:number):void;thermal_tick(input:number):number;thermal_get(i:number):number;};
export function snapshot(e:Engine){
 const n=(i:number)=>e.thermal_get(i);
 return {phase:n(0),room:n(1),cursor:n(2),heat:n(3),calibration:n(4),beacons:n(5),opened:n(6),route:n(7),
  actions:n(8),serial:n(9),event:n(10),score:n(11),flags:n(12),cells:Array.from({length:35},(_,i)=>n(16+i))};
}
export type Survey=ReturnType<typeof snapshot>;
export async function boot(url:string,signal:AbortSignal):Promise<Engine>{
 const response=await fetch(url,{signal});if(!response.ok)throw Error('Survey engine could not load');
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer());
 const e=instance.exports as unknown as Engine;
 if(typeof e.thermal_begin!=='function'||typeof e.thermal_tick!=='function'||typeof e.thermal_get!=='function')throw Error('Invalid survey engine');
 return e;
}
