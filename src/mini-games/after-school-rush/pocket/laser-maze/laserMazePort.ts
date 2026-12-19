export const LIGHT_KEYS={up:1,left:2,down:4,right:8,a:16,b:32} as const;
type Fn=(...a:number[])=>number;
type Kernel={lm_reset:Fn;lm_press:Fn;lm_meta:Fn;lm_lock:Fn;lm_cell:Fn;lm_hit:Fn;lm_ray:Fn};
export type GreenhouseFrame={chapter:number;cursor:number;selected:number;lit:boolean;solved:boolean;finished:boolean;
 remaining:number;moves:number;checks:number;chapters:number;targets:number;tiles:number[];hits:boolean[];solid:string;dotted:string};
export type GreenhousePort={boot:(onlyFirst:boolean)=>GreenhouseFrame;press:(k:number)=>GreenhouseFrame};
export const greenhouseAsset=(path:string)=>new URL(path,new URL(import.meta.env.BASE_URL,window.location.href)).href;

export async function loadGreenhouse(bytes?:BufferSource):Promise<GreenhousePort>{
 const source=bytes??await fetch(greenhouseAsset('arcade/laser-maze/core.wasm')).then(r=>{
   if(!r.ok)throw Error('Greenhouse rules are not available');return r.arrayBuffer();
 });
 const {instance}=await WebAssembly.instantiate(source,{});
 const h=instance.exports as unknown as Kernel;
 const abi=['lm_reset','lm_meta','lm_lock','lm_cell','lm_hit','lm_ray','lm_press'] as const;
 if(abi.some(k=>typeof h[k]!=='function'))throw Error('Unsupported Greenhouse rules');
 const meta=h.lm_meta;
 const array=<T,>(n:number,f:(i:number)=>T)=>Array.from({length:n},(_,i)=>f(i));
 function ink(channel:number){
  const segments:string[]=[];
  for(let y=0;y<61;y++)for(let x=0;x<61;){
   if(!h.lm_ray(channel,y*64+x)){x++;continue;}
   const start=x++;while(x<61&&h.lm_ray(channel,y*64+x))x++;
   segments.push('M'+(42+start)+','+(3+y)+'h'+(x-start)+'v1h-'+(x-start)+'z');
  }
  return segments.join('');
 }
 function current():GreenhouseFrame{
  const lit=!!meta(3);
  return {chapter:meta(0),cursor:meta(1),selected:meta(2),lit,solved:!!meta(4),finished:!!meta(5),
   remaining:meta(6),moves:meta(7),checks:meta(8),chapters:meta(9),targets:meta(10),tiles:array(30,h.lm_cell),
   hits:array(25,i=>lit&&!!h.lm_hit(i)),solid:lit?ink(0):'',dotted:lit?ink(1):''};
 }
 return {boot(onlyFirst){h.lm_reset(0);h.lm_lock(Number(onlyFirst));return current();},press(k){h.lm_press(k);return current();}};
}
