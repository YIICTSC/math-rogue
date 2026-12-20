export const ARCHIVE_LEVELS=8;
export type ArchiveInk='original'|'pocket';
export type ArchiveCore={ca_begin:(level:number,trial:number)=>number;ca_tick:(keys:number)=>number;ca_cancel:()=>number;ca_get:(n:number)=>number;ca_cell:(x:number,y:number)=>number;ca_find:(i:number,v:number)=>number;};
export type ArchiveFrame={a:number[];grid:string[];finds:number[][]};
export const snapshot=(q:ArchiveCore):ArchiveFrame=>({a:Array.from({length:23},(_,i)=>q.ca_get(i)),
 grid:Array.from({length:9},(_,y)=>Array.from({length:15},(_,x)=>q.ca_cell(x,y)).join('')),
 finds:Array.from({length:q.ca_get(14)},(_,i)=>[0,1,2,3].map(j=>q.ca_find(i,j)))});
export async function loadArchive(url:string,signal:AbortSignal):Promise<ArchiveCore>{
 const response=await fetch(url,{signal});if(!response.ok)throw Error('Cannot load Archive Trace');
 const q=(await WebAssembly.instantiate(await response.arrayBuffer())).instance.exports as unknown as ArchiveCore;
 if(![q.ca_begin,q.ca_tick,q.ca_cancel,q.ca_get,q.ca_cell,q.ca_find].every(f=>typeof f==='function'))throw Error('Invalid Archive Trace simulation');
 return q;
}
