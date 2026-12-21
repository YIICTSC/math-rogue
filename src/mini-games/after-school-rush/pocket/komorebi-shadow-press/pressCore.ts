export type PressPalette='original'|'pocket';
export const F=['phase','trial','stage','x','y','brush','ink','goal','left','moves','cap','matched','event','serial','time','preview','used','score'] as const;
export type PressFrame=Record<(typeof F)[number],number>;
export interface PressCore{press_begin:(stage:number,trial:number)=>void;press_tick:(held:number,edge:number)=>number;press_get:(field:number)=>number;}
export async function openPress(url:string,signal?:AbortSignal):Promise<PressCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Shadow Press engine '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const v=instance.exports as unknown as PressCore;
 if(typeof v.press_begin!=='function'||typeof v.press_tick!=='function'||typeof v.press_get!=='function')throw Error('Shadow Press engine missing');
 return v;
}
export function readPress(e:PressCore):PressFrame{return Object.fromEntries(F.map((k,i)=>[k,e.press_get(i)])) as PressFrame;}
