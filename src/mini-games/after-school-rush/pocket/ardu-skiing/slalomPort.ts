export const SKI_KEYS={left:1,right:2,up:4,down:8,a:16,b:32} as const;
type Fn=(...v:number[])=>number;
type Kernel={sk_start:Fn;sk_step:Fn;sk_get:Fn};
export type SlalomFrame={course:number;trial:boolean;finished:boolean;ticks:number;x:number;gate:number;depth:number;points:number;
 pulse:number;passes:number;attempts:number;turn:number;pole:number;event:number;lastPole:number;courses:number;duration:number};
export type SlalomPort={start:(course:number,rush:boolean)=>SlalomFrame;step:(n:number)=>SlalomFrame};
export const skiAsset=(path:string)=>new URL(path,new URL(import.meta.env.BASE_URL,window.location.href)).href;
export async function loadSlalom(bytes?:BufferSource):Promise<SlalomPort>{
 let bin:BufferSource;
 if(bytes!==undefined)bin=bytes;
 else{
  const response=await fetch(skiAsset('arcade/ardu-skiing/core.wasm'));
  if(!response.ok)throw Error('Unable to get the slalom rule engine');
  bin=await response.arrayBuffer();
 }
 const {instance}=await WebAssembly.instantiate(bin,{});
 const k=instance.exports as unknown as Kernel;
 if((['sk_start','sk_step','sk_get'] as const).some(n=>typeof k[n]!=='function'))throw Error('Unknown slalom rule engine');
 const r=k.sk_get;
 const read=():SlalomFrame=>({course:r(0),trial:!!r(1),finished:!!r(2),ticks:r(3),x:r(4),gate:r(5),depth:r(6),points:r(7),
  pulse:r(8),passes:r(9),attempts:r(10),turn:r(11),pole:r(12),event:r(13),lastPole:r(14),courses:r(15),duration:r(16)});
 return {start(course,rush){if(!k.sk_start(course,Number(rush)))throw Error('Invalid slope');return read();},step(n){k.sk_step(n);return read();}};
}
