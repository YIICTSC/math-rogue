export interface CyberCore {
 sg_begin(level:number,shortMode:number,timed:number):void;
 sg_press(bit:number):number;sg_clock():number;sg_cut():number;sg_get(i:number):number;
}
export type CyberView=ReturnType<typeof readCyber>;
export async function loadCyber(url:string,signal:AbortSignal){
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Missing symbol cabinet');
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());
 const c=instance.exports as unknown as CyberCore;
 if(!c.sg_begin||!c.sg_press||!c.sg_clock||!c.sg_cut||!c.sg_get)throw Error('Incorrect symbol core');return c;
}
export const fields=['phase','level','age','size','axis','cursor','review','count','capacity','score','target','mask','goalcount','event','serial','left','slow','focus','matched','symbols'] as const;
export function readCyber(c:CyberCore){
 const state=Object.fromEntries(fields.map((k,i)=>[k,c.sg_get(i)])) as Record<(typeof fields)[number],number>;
 const grid=Array.from({length:state.size*state.size},(_,i)=>c.sg_get(32+i));
 const used=Array.from({length:state.size*state.size},(_,i)=>c.sg_get(68+i));
 const buffer=Array.from({length:state.capacity},(_,i)=>c.sg_get(104+i));
 const goals=Array.from({length:state.goalcount},(_,i)=>({symbols:Array.from({length:c.sg_get(112+i)},(_,j)=>c.sg_get(116+i*4+j)),weight:c.sg_get(128+i),done:Boolean(state.mask&(1<<i))}));
 return {state,grid,used,buffer,goals};
}
