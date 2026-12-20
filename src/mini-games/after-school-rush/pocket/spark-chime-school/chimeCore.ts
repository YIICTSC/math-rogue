export const SPARK_SAVE='learning-rogue:spark-chime-school:v1';
export type ChimeCore={sc_begin:(topic:number,mode:number,wide:number)=>void;sc_step:(keys:number)=>void;sc_get:(id:number)=>number};
export async function loadChime(url:string,signal:AbortSignal):Promise<ChimeCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Spark Chime core missing');
 const m=await WebAssembly.compile(await r.arrayBuffer());
 const e=(await WebAssembly.instantiate(m)).exports as unknown as ChimeCore;
 if(WebAssembly.Module.imports(m).length||![e.sc_begin,e.sc_step,e.sc_get].every(f=>typeof f==='function'))throw Error('Unexpected Spark Chime rules');
 return e;
}
export const chimeState=(core:ChimeCore)=>{
 const s=Array.from({length:18},(_,i)=>core.sc_get(i));
 return {phase:s[0],topic:s[1],mode:s[2],q:s[3],length:s[4],age:s[5],limit:s[6],owner:s[7],
  picked:s[8],right:s[9],p1:s[10],p2:s[11],qualified:s[12],submits:s[13],event:s[14],serial:s[15],wide:s[16],ticks:s[17]};
};
export type ChimeFrame=ReturnType<typeof chimeState>;
