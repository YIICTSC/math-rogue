import {jikkuriCoreUrl} from '../jikkuriCoreVersion';
export const RALLY_KEYS={left:1,right:2,a:4,b:8,up:16,down:32} as const;
export type Track={points:readonly [number,number][];road:number;gate:number;laps:number};
type Fn=(...args:number[])=>number;
type Kernel={ar_start:Fn;ar_step:Fn;ar_get:Fn;ar_route:Fn};
export type RallyFrame={x:number;y:number;heading:number;speed:number;offRoad:boolean;ms:number;stage:number;phase:number;
 gate:number;total:number;lap:number;best:number;finished:number};
export type RallyPort={tracks:readonly Track[];start:(id:number,trial:boolean,untimedTrial?:boolean)=>RallyFrame;update:(bits:number)=>RallyFrame};
export const rallyAsset=(path:string)=>new URL(path,new URL(import.meta.env.BASE_URL,window.location.href)).href;
export async function loadRally(bytes?:BufferSource,untimedTrial=false):Promise<RallyPort>{
 let src:BufferSource;
 if(bytes!==undefined)src=bytes;
 else{
  const response=await fetch(jikkuriCoreUrl('ardu-racer',untimedTrial)??rallyAsset('arcade/ardu-racer/core.wasm'));
  if(!response.ok)throw Error('Research Rally vehicle code is not available');
  src=await response.arrayBuffer();
 }
 const {instance}=await WebAssembly.instantiate(src,{});
 const k=instance.exports as unknown as Kernel;
 if((['ar_start','ar_step','ar_get','ar_route'] as const).some(n=>typeof k[n]!=='function'))throw Error('Unknown Research Rally vehicle format');
 const read=k.ar_get,track=(id:number,i:number,a:number)=>k.ar_route(id,i,a);
 const tracks:Track[]=Array.from({length:read(13)},(_,id)=>({
  points:Array.from({length:track(id,-1,0)},(_,n)=>[track(id,n,0),track(id,n,1)]),
  road:track(id,-1,1),gate:track(id,-1,2),laps:track(id,-1,3),
 }));
 if(tracks.length!==6||tracks.some(t=>t.points.length<3))throw Error('Unknown Research Rally map format');
 const frame=():RallyFrame=>({x:read(0)/65536,y:read(1)/65536,heading:read(2)/1e6,speed:read(3)/65536,
  offRoad:!!read(4),ms:read(5),stage:read(6),phase:read(7),gate:read(8),total:read(9),lap:read(10),best:read(11),finished:read(12)});
 return {tracks,start(id,trial,untimedTrial){k.ar_start(id,trial&&untimedTrial?2:Number(trial));return frame();},update(bits){k.ar_step(bits,30);return frame();}};
}
