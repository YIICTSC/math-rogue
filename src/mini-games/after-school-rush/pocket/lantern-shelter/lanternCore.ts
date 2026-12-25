export type LanternCore={lantern_begin:(trial:number,stage:number)=>void;lantern_tick:(mask:number,expired:number)=>number;lantern_get:(index:number)=>number};
export const scalarFields=['status','stage','trial','endless','started','age','clock','total','spawned','resolved','purified','unpurified','living','mask','activeglow','slots','cx','cy','score','event','reason','casts','expiredglow','denied','landed','gap','lastlane','serial','lastpollen','stations'] as const;
export type LanternView={values:number[];glows:{active:boolean;x:number;y:number;age:number}[];pollen:{active:boolean;x:number;y:number;lane:number;speed:number}[];shelters:number[]};
export async function loadLanternCore(url:string,signal:AbortSignal):Promise<LanternCore>{
 const res=await fetch(url,{signal});if(!res.ok)throw Error('Lantern shelter unavailable');
 const r=await WebAssembly.instantiate(await res.arrayBuffer(),{}),c=r.instance.exports as unknown as LanternCore;
 if(typeof c.lantern_begin!=='function'||typeof c.lantern_tick!=='function'||typeof c.lantern_get!=='function')throw Error('Invalid lantern core');return c;
}
export function lanternRadius(age:number){return age<14?2+age:age<29?15:Math.max(2,Math.min(15,44-age))}
export function readLantern(c:LanternCore):LanternView{
 const values=Array.from({length:157},(_,i)=>c.lantern_get(i)),n=(k:number)=>values[k]??0;
 return {values,glows:Array.from({length:5},(_,i)=>{const k=30+i*4;return {active:!!n(k),x:n(k+1)/256,y:n(k+2)/256,age:n(k+3)}}),
 pollen:Array.from({length:20},(_,i)=>{const k=50+i*5;return {active:!!n(k),x:n(k+1)/256,y:n(k+2)/256,lane:n(k+3),speed:n(k+4)}}),shelters:Array.from({length:n(29)},(_,i)=>n(150+i))};
}
