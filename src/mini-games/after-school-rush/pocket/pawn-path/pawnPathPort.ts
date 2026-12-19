export const pawnPathAsset=(path:string)=>(import.meta.env.BASE_URL||'/').replace(/\/?$/,'/')+path;
export const PP={up:1,left:2,down:4,right:8} as const;
export type PawnMode=0|1|2;
export type PawnFrame={
 mode:PawnMode;level:number;hp:number;score:number;rawScore:number;x:number;y:number;unlit:number;
 result:number;lastAction:number;falls:number;moves:number;limit:number;hurt:number;cue:number;originalGenerated:boolean;cells:readonly number[];
};
type Native={pp_boot(mode:number,seed:number):void;pp_tick(mask:number):void;pp_read(index:number):number};
let cache:Promise<WebAssembly.Module>|undefined;
export async function loadPawnPath(bytes?:BufferSource){
 const mod=bytes?await WebAssembly.compile(bytes)
   :await(cache??=fetch(pawnPathAsset('arcade/pawn-path/core.wasm')).then(r=>{
     if(!r.ok)throw Error('Pawn Path asset could not load ('+r.status+')');
     return r.arrayBuffer();
   }).then(data=>WebAssembly.compile(data)).catch(error=>{cache=undefined;throw error;}));
 if(WebAssembly.Module.imports(mod).length)throw Error('Unexpected Pawn Path imports');
 const n=(await WebAssembly.instantiate(mod)).exports as unknown as Native;
 if(typeof n.pp_boot!=='function'||typeof n.pp_tick!=='function'||typeof n.pp_read!=='function')throw Error('Invalid Pawn Path core');
 const snapshot=():PawnFrame=>{
   const r=n.pp_read;
   return {mode:r(0) as PawnMode,level:r(1),hp:r(2),score:r(3),x:r(4),y:r(5),unlit:r(6),result:r(7),
     lastAction:r(8),falls:r(9),moves:r(10),limit:r(11),hurt:r(12),cue:r(13),originalGenerated:r(14)!==0,
     rawScore:r(15),cells:Array.from({length:160},(_,i)=>r(20+i))};
 };
 return {boot(mode:PawnMode,seed:number){n.pp_boot(mode,seed>>>0);return snapshot();},
   tick(keys=0){n.pp_tick(keys);return snapshot();}};
}
export type PawnPort=Awaited<ReturnType<typeof loadPawnPath>>;
