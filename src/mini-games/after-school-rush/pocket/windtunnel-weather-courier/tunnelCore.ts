export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field'|'complete';
export interface TunnelCore {
 tunnel_begin(stage:number,short:number,external:number):void;
 tunnel_tick(held:number):number;
 tunnel_get(field:number):number;
 tunnel_wall(at:number,floor:number):number;
}
export type Ring={x:number;y:number};
export const fields=['phase','age','x','y','velocity','shields','mask','points','charge','guard','event','serial','active','trim','motor','passed','needed','finish','left','wind','room','front']as const;
export type TunnelFrame=Record<(typeof fields)[number],number>&{rings:Ring[]};
export function readTunnel(core:TunnelCore):TunnelFrame{
 const s=Object.fromEntries(fields.map((k,i)=>[k,core.tunnel_get(i)])) as Omit<TunnelFrame,'rings'>;
 return {...s,rings:Array.from({length:s.needed},(_,i)=>({x:core.tunnel_get(22+i*2),y:core.tunnel_get(23+i*2)}))};
}
export async function openTunnel(url:string,signal:AbortSignal):Promise<TunnelCore>{
 const res=await fetch(url,{signal});if(!res.ok)throw Error('Wind tunnel: '+res.status);
 const {instance}=await WebAssembly.instantiate(await res.arrayBuffer());
 const core=instance.exports as unknown as TunnelCore;
 if(typeof core.tunnel_begin!=='function'||typeof core.tunnel_tick!=='function'||typeof core.tunnel_get!=='function'||typeof core.tunnel_wall!=='function')throw Error('Invalid wind tunnel engine');
 return core;
}
