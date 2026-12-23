export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field'|'complete';
export interface CartsCore {
 cart_begin(stage:number,short:number,external:number):void;
 cart_tick(held:number):number;
 cart_get(field:number):number;
}
const stateNames=['phase','red','blue','active','locks','fuses','event','serial','age','left','docka','dockb','needed','score'] as const;
export type CartsFrame=Record<(typeof stateNames)[number],number>&{tile:number[]};
export const fields=[...stateNames] as const;
export function readCarts(core:CartsCore):CartsFrame {
 const result=Object.fromEntries(stateNames.map((k,i)=>[k,core.cart_get(i)])) as Omit<CartsFrame,'tile'>;
 return {...result,tile:Array.from({length:35},(_,i)=>core.cart_get(20+i))};
}
export async function openCarts(url:string,signal:AbortSignal):Promise<CartsCore>{
 const res=await fetch(url,{signal});if(!res.ok)throw Error('Greenhouse: '+res.status);
 const {instance}=await WebAssembly.instantiate(await res.arrayBuffer());
 const core=instance.exports as unknown as CartsCore;
 if(typeof core.cart_begin!=='function'||typeof core.cart_tick!=='function'||typeof core.cart_get!=='function')throw Error('Invalid greenhouse');
 return core;
}
