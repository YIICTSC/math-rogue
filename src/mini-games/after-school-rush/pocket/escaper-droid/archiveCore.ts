export const enum ArchivePhase {Title,Shelf,Play,Pause,Clear,Time,Finish}
export type ArchivePalette='original'|'pocket';
export type ArchiveCore={ed_reset:(open:number,trial:number,host:number)=>void;ed_tick:(mask:number)=>void;ed_release:()=>void;ed_read:(key:number)=>number};
export type ArchiveScreen={phase:number;stage:number;selected:number;open:number;x:number;y:number;ordinary:number;exitKey:number;
 ordinaryOpened:number;exitOpened:number;notes:number;qualified:boolean;frame:number;moves:number;blocked:number;inspection:number;
 restarts:number;feedback:number;width:number;height:number;trial:boolean;grid:string[]};
export async function loadArchive(url:string,signal?:AbortSignal):Promise<ArchiveCore>{
 const res=await fetch(url,{signal});if(!res.ok)throw Error('Mirror archive module: '+res.status);
 const {instance}=await WebAssembly.instantiate(await res.arrayBuffer()),c=instance.exports as unknown as ArchiveCore;
 if(typeof c.ed_reset!=='function'||typeof c.ed_tick!=='function'||typeof c.ed_release!=='function'||typeof c.ed_read!=='function')throw Error('Invalid mirror archive module');
 return c;
}
export function readArchive(c:ArchiveCore):ArchiveScreen{
 const r=c.ed_read,width=r(18),height=r(19);
 return {phase:r(0),stage:r(1),selected:r(2),open:r(3),x:r(4),y:r(5),ordinary:r(6),exitKey:r(7),ordinaryOpened:r(8),exitOpened:r(9),
  notes:r(10),qualified:!!r(11),frame:r(12),moves:r(13),blocked:r(14),inspection:r(15),restarts:r(16),feedback:r(17),width,height,trial:!!r(20),
  grid:Array.from({length:height},(_,j)=>Array.from({length:width},(_,i)=>String.fromCharCode(r(40+j*13+i))).join(''))};
}
