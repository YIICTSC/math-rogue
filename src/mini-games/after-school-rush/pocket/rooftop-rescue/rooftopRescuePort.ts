export const rooftopAsset=(path:string)=>(import.meta.env.BASE_URL||'/').replace(/\/?$/,'/')+path;
export const ROOF={up:1,left:2,down:4,right:8,a:16,b:32} as const;
export const ROOF_TITLE=2,ROOF_INTRO=3,ROOF_ACTIVE=4,ROOF_WAIT_END=5,ROOF_OVER=6;
export type RoofFrame={
 state:number;score:number;best:number;level:number;frame:number;event:number;finished:boolean;
 aircraft:{x:number;y:number;stop:number;target:number;moving:boolean;active:boolean;disabled:boolean;onboard:number;counter:number};
 rope:{x:number;y:number;length:number;target:number;moving:boolean;occupied:boolean};
 sky:{x:number;y:number;active:boolean};
 buildings:readonly {x:number;y:number;sink:number;phase:number;fire:number;waiting:number}[];
 people:readonly {x:number;y:number;state:number;roof:number}[];
};
type Native={rr_boot(seed:number,best:number):void;rr_start():void;rr_end():void;rr_tick(mask:number):void;rr_read(i:number):number};
let cached:Promise<WebAssembly.Module>|undefined;
export async function loadRooftopRescue(bytes?:BufferSource){
 const mod=bytes?await WebAssembly.compile(bytes):await(cached??=fetch(rooftopAsset('arcade/rooftop-rescue/core.wasm')).then(r=>{
   if(!r.ok)throw Error('Rooftop Rescue load failed ('+r.status+')');
   return r.arrayBuffer();
 }).then(raw=>WebAssembly.compile(raw)).catch(e=>{cached=undefined;throw e;}));
 if(WebAssembly.Module.imports(mod).length)throw Error('Unexpected Rooftop Rescue core imports');
 const n=(await WebAssembly.instantiate(mod)).exports as unknown as Native;
 if(typeof n.rr_boot!=='function'||typeof n.rr_tick!=='function'||typeof n.rr_read!=='function'||typeof n.rr_start!=='function'||typeof n.rr_end!=='function')throw Error('Invalid Rooftop Rescue kernel');
 const snapshot=():RoofFrame=>{
   const r=n.rr_read;
   return {
    state:r(0),score:r(1),best:r(2),level:r(3),frame:r(4),event:r(23),finished:!!r(28),
    aircraft:{x:r(5),y:r(6),stop:r(8),target:r(7),moving:!!r(9),active:!!r(10),disabled:!!r(11),onboard:r(18),counter:r(30)},
    rope:{x:r(12),y:r(13),length:r(14)/2,target:r(15)/2,moving:!!r(16),occupied:!!r(17)},
    sky:{active:!!r(20),x:r(21),y:r(22)},
    buildings:Array.from({length:5},(_,j)=>{const i=32+j*6;
      return {x:r(i),y:r(i+1),sink:r(i+2),phase:r(i+3),fire:r(i+4),waiting:r(i+5)};}),
    people:Array.from({length:16},(_,i)=>64+i*5).flatMap(i=>r(i)?[{x:r(i+1),y:r(i+2),state:r(i+3),roof:r(i+4)}]:[]),
   };
 };
 return {snapshot,boot(seed:number,best=0){n.rr_boot(seed>>>0,best);return snapshot();},
    start(){n.rr_start();return snapshot();},end(){n.rr_end();return snapshot();},
    tick(mask=0){n.rr_tick(mask);return snapshot();}};
}
export type RooftopPort=Awaited<ReturnType<typeof loadRooftopRescue>>;
