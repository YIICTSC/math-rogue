export const PackerPhase={Choose:0,Place:1,Clear:2} as const;
export type PackerCore={
 sp_start(level:number,trial:number):number;sp_tick(mask:number):number;sp_release():number;
 sp_get(field:number):number;sp_gift(index:number,field:number):number;sp_pattern(index:number,x:number,y:number):number;sp_cell(x:number,y:number):number;
};
export type PackerPalette='original'|'pocket';
export type PackerGift={w:number;h:number;used:boolean;tiles:boolean[]};
export type PackerScreen={l:number;trial:boolean;phase:number;w:number;h:number;selection:number;active:number;x:number;y:number;
 filled:number;left:number;notice:number;event:number;canPlace:boolean;moves:number;gifts:PackerGift[];grid:number[]};
export const PACKER_BOARDS=12;
export function readPacker(c:PackerCore):PackerScreen{
 const g=c.sp_get,w=g(3),h=g(4),nc=g(5);
 return {l:g(0),trial:!!g(1),phase:g(2),w,h,selection:g(6),active:g(7),x:g(8),y:g(9),filled:g(10),left:g(11),notice:g(12),
  event:g(13),canPlace:!!g(15),moves:g(16),grid:Array.from({length:w*h},(_,i)=>c.sp_cell(i%w,Math.floor(i/w))),
  gifts:Array.from({length:nc},(_,i)=>{const w=c.sp_gift(i,0),h=c.sp_gift(i,1);return {w,h,used:!!c.sp_gift(i,2),tiles:Array.from({length:w*h},(_,n)=>!!c.sp_pattern(i,n%w,Math.floor(n/w)))};})};
}
export async function loadPacker(url:string,signal?:AbortSignal):Promise<PackerCore>{
 const response=await fetch(url,{signal});if(!response.ok)throw Error('Packer rules could not be loaded.');
 const c=(await WebAssembly.instantiate(await response.arrayBuffer())).instance.exports as unknown as PackerCore;
 if(![c.sp_start,c.sp_tick,c.sp_release,c.sp_get,c.sp_gift,c.sp_pattern,c.sp_cell].every(fn=>typeof fn==='function'))throw Error('Invalid Packer core.');
 return c;
}
