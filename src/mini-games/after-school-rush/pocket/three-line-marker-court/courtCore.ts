export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field'|'complete';
export const fields=['phase','reason','age','stage','turn','pending','cursor','selected','reserve0','reserve1','count0','count1','played','moved','flew','retired0','retired1','placements0','placements1','turns','quiet','lastLines','lastOwnFrom','lastOwnTo','lastOwnRet','lastCpuFrom','lastCpuTo','lastCpuRet','dual','logN','score','mills0','mills1','short','untimed','historyN','remaining',...Array.from({length:18},(_,i)=>'p'+i),...Array.from({length:18},(_,i)=>'protected'+i),...Array.from({length:18},(_,i)=>'legal'+i),...Array.from({length:12},(_,i)=>'line'+i),'mode'];
export type CourtState=Record<string,number>;
export type CourtCore={court_begin(stage:number,short:number,untimed:number):number;court_tick(held:number,edge:number):number;court_get(n:number):number;court_fields():number;court_replay(n:number):number;court_restore_age(n:number):number;court_record(n:number):number;court_edge(f:number,d:number):number;court_line(i:number,j:number):number};
export async function openCourt(url:string,signal:AbortSignal):Promise<CourtCore>{
 const response=await fetch(url,{signal});if(!response.ok)throw Error('Board core HTTP '+response.status);
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer());const e=instance.exports as unknown as CourtCore;
 if(typeof e.court_begin!=='function'||typeof e.court_tick!=='function'||typeof e.court_get!=='function'||typeof e.court_replay!=='function'||typeof e.court_record!=='function'||typeof e.court_edge!=='function'||e.court_fields()!==fields.length)throw Error('Invalid board core');return e;
}
export function readCourt(e:CourtCore):CourtState{return Object.fromEntries(fields.map((name,i)=>[name,e.court_get(i)]));}
