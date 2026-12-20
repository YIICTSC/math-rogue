const fields=['phase','x','y','tick','limit','goal','cap','spawned','pending','clean','steps','qualified','event','lastX','lastY','chain','bestChain','peak','level','brief','total','face','lastPick','score'] as const;
export type ParkValues=Record<typeof fields[number],number>;
export type Patch={x:number;y:number;kind:number;live:boolean};
export type ParkFrame=ParkValues&{items:readonly Patch[]};
export type ParkCore={
 cp_begin(level:number,brief:number):void;cp_tick(mask:number):void;cp_get(field:number):number;
 cp_item(index:number,field:number):number;cp_near(x:number,y:number):number;
};
export const PARK_LEVELS=6;
export function parkFrame(w:ParkCore):ParkFrame{
 const v=Object.fromEntries(fields.map((k,i)=>[k,w.cp_get(i)])) as ParkValues;
 return {...v,items:Array.from({length:v.spawned},(_,i)=>({x:w.cp_item(i,0),y:w.cp_item(i,1),kind:w.cp_item(i,2),live:w.cp_item(i,3)===1}))};
}
export async function loadPark(url:string,signal:AbortSignal):Promise<ParkCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Park core '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer(),{});
 const api=instance.exports as unknown as ParkCore;
 if(typeof api.cp_get!=='function'||typeof api.cp_near!=='function')throw Error('Park core format');
 return api;
}
