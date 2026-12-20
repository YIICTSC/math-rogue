export const BEACON_COURSES=8;
export type BeaconInk='original'|'pocket';
export type BeaconCore={ut_begin:(room:number,trial:number)=>number;ut_input:(command:number)=>number;ut_tick:()=>number;ut_get:(i:number)=>number;
 ut_terrain:(x:number,y:number)=>number;ut_cost:(x:number,y:number)=>number;ut_unit:(i:number,k:number)=>number;};
export type BeaconFrame={a:number[];terrain:number[];cost:number[];units:number[][];};
export const readBeacon=(c:BeaconCore):BeaconFrame=>({
 a:Array.from({length:25},(_,i)=>c.ut_get(i)),terrain:Array.from({length:63},(_,i)=>c.ut_terrain(i%9,Math.floor(i/9))),
 cost:Array.from({length:63},(_,i)=>c.ut_cost(i%9,Math.floor(i/9))),units:Array.from({length:4},(_,i)=>Array.from({length:6},(_,j)=>c.ut_unit(i,j))),
});
export async function loadBeacon(url:string,signal:AbortSignal):Promise<BeaconCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Cannot load canal rules.');
 const x=(await WebAssembly.instantiate(await r.arrayBuffer())).instance.exports as unknown as BeaconCore;
 if(![x.ut_begin,x.ut_input,x.ut_tick,x.ut_get,x.ut_terrain,x.ut_cost,x.ut_unit].every(e=>typeof e==='function'))throw Error('Invalid canal rules.');
 return x;
}
