export const mazeRiderAsset=(path:string)=>(import.meta.env.BASE_URL||'/').replace(/\/?$/,'/')+path;
export const MAZE_KEYS={up:1,left:2,down:4,right:8,a:16,b:32} as const;
export const M_SELECT=2,M_PLAY=3,M_PAUSE=4,M_NEXT=7;
export type MazeFrame={state:number;level:number;floor:number;pos:number;steps:number;parts:number;switchOn:boolean;unlocked:number;
 clears:number;lastSteps:number;won:boolean;tick:number;floorCount:number;lastStage:number;stages:number;tiles:readonly string[];best:readonly number[]};
type Native={mr_boot():void;mr_start(stage:number):void;mr_tick(keys:number):void;mr_read(i:number):number};
let cache:Promise<WebAssembly.Module>|undefined;
export async function loadMazeRider(bytes?:BufferSource){
 const module=bytes?await WebAssembly.compile(bytes):await(cache??=fetch(mazeRiderAsset('arcade/maze-rider/core.wasm')).then(r=>{
  if(!r.ok)throw Error('Maze-Rider could not load ('+r.status+')');return r.arrayBuffer();
 }).then(data=>WebAssembly.compile(data)).catch(e=>{cache=undefined;throw e;}));
 if(WebAssembly.Module.imports(module).length)throw Error('Unexpected Maze-Rider imports');
 const n=(await WebAssembly.instantiate(module)).exports as unknown as Native;
 if(typeof n.mr_boot!=='function'||typeof n.mr_start!=='function'||typeof n.mr_tick!=='function'||typeof n.mr_read!=='function')throw Error('Invalid Maze-Rider kernel');
 const snapshot=():MazeFrame=>{
  const r=n.mr_read;
  return {state:r(0),level:r(1),floor:r(2),pos:r(3),steps:r(4),parts:r(5),switchOn:r(6)===1,unlocked:r(7),
    clears:r(8),lastSteps:r(9),won:r(10)===1,tick:r(11),floorCount:r(12),lastStage:r(13),stages:r(14),
    tiles:Array.from({length:189},(_,i)=>String.fromCharCode(r(i+24))),best:Array.from({length:8},(_,i)=>r(i+214))};
 };
 return {boot(){n.mr_boot();return snapshot();},start(stage=0){n.mr_start(stage);return snapshot();},
   tick(bits=0){n.mr_tick(bits);return snapshot();}};
}
export type MazeRiderPort=Awaited<ReturnType<typeof loadMazeRider>>;
