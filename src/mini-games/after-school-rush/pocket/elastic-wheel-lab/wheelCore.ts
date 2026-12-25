export const fields=["phase","age","mode","row","material","air","slope","charge","chargeDir","spent","x","y","vx","vy","peak","hits","target","p1","lo1","hi1","p2","lo2","hi2","score","reason","stage","short","host","runTicks","bounces","bumps","launchCharge","perfect","bestDistance","lastY1","lastY2","attemptsLeft"] as const;
export type State=Record<typeof fields[number],number>;
export type WheelCore={wheel_begin:(stage:number,short:number,host:number)=>void;wheel_tick:(held:number,edge:number)=>number;wheel_get:(i:number)=>number};
export type Scene='title'|'levels'|'field'|'complete';
export type Palette='original'|'pocket';
export async function openWheel(url:string,signal:AbortSignal):Promise<WheelCore>{
  const response=await fetch(url,{signal});if(!response.ok)throw new Error('Missing wheel lab core');
  const out=await WebAssembly.instantiate(await response.arrayBuffer(),{});
  const x=out.instance.exports as unknown as WheelCore;
  if(typeof x.wheel_begin!=='function'||typeof x.wheel_tick!=='function'||typeof x.wheel_get!=='function'||x.wheel_get(-1)!==-1)throw new Error('Invalid wheel lab core');
  return x;
}
export function readWheel(x:WheelCore):State{
  return Object.fromEntries(fields.map((k,i)=>[k,x.wheel_get(i)])) as State;
}
