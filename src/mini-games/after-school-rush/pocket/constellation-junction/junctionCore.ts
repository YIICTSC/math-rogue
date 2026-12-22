export type Palette='original'|'pocket';
export type Scene='title'|'routes'|'field'|'complete';
export type JunctionCore={junction_begin(stage:number,trial:number,hostDeadline:number):void;junction_tick(mask:number,edge:number):number;junction_get(k:number):number;};
export async function openJunction(url:string,signal:AbortSignal):Promise<JunctionCore>{
 const response=await fetch(url,{signal});if(!response.ok)throw new Error('Junction download failed: '+response.status);
 const bytes=await response.arrayBuffer();const {instance}=await WebAssembly.instantiate(bytes,{});
 const result=instance.exports as unknown as Partial<JunctionCore>;
 if(typeof result.junction_begin!=='function'||typeof result.junction_tick!=='function'||typeof result.junction_get!=='function')throw new Error('Missing Junction ABI');
 return result as JunctionCore;
}
export function readJunction(c:JunctionCore){
 const g=c.junction_get;
 const goal=Array.from({length:g(13)},(_,i)=>g(250+i)),tiles=Array.from({length:g(14)},(_,i)=>g(260+i));
 const ports=Array.from({length:g(15)},(_,i)=>g(200+i)),board=Array.from({length:63},(_,i)=>g(100+i));
 const links=ports.filter(p=>p&8192).length;
 return {phase:g(0),stage:g(1),ticks:g(2),left:g(3),lights:g(4),placed:g(5),serial:g(6),cue:g(7),stock:g(8),selected:g(9),port:g(10),flipped:g(11),report:g(12),
  total:g(13),nTiles:g(14),nPorts:g(15),rootX:g(16),rootY:g(17),trial:g(18),used:g(19),count:goal.filter(t=>t&2048).length,links,goal,tiles,ports,board};
}
export type JunctionFrame=ReturnType<typeof readJunction>;
