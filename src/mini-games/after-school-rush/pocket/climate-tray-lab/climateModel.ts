import type {MapData} from './climateData';
export type Palette='original'|'pocket';
export const SAVE='learning-rogue:climate-tray-lab:v1';
export const SOUND='learning-rogue:climate-tray-lab:sfx';
export type Command=0|1|2|3|4|5|6|7;
export type ClimateWasm={climate_begin:(start:number,time:number,t:number,d:number)=>bigint;climate_step:(s:bigint,action:Command,at:number,to:number)=>bigint;climate_score:(s:bigint,level:number)=>number};
const tile:Record<string,number>={'#':0,'.':1,S:1,h:2,c:3,'~':4,B:5,G:6};
export const climateAssets=import.meta.env.BASE_URL+'arcade/climate-tray-lab/';
export async function openClimate(signal:AbortSignal,url=climateAssets+'climate-tray-lab.wasm'){
 const res=await fetch(url,{signal});if(!res.ok)throw Error('Climate engine '+res.status);
 const {instance}=await WebAssembly.instantiate(await res.arrayBuffer(),{});
 const f=instance.exports as unknown as ClimateWasm;
 if(!f.climate_begin||!f.climate_step||!f.climate_score)throw Error('Climate engine export mismatch');
 return f;
}
const take=(s:bigint,o:number,m:number)=>Number(s>>BigInt(o)&BigInt(m));
export function readClimate(s:bigint){
 return {pos:take(s,0,127),seed:take(s,7,3),moss:take(s,9,3),heat:take(s,11,3),dry:take(s,13,3),
  heatOn:take(s,15,1),dryOn:take(s,16,1),phase:take(s,17,3),ticks:take(s,20,4095),
  event:take(s,32,15),damage:take(s,36,7),absorbed:take(s,39,3)};
}
export type ClimateState=ReturnType<typeof readClimate>;
export function prepareRoute(e:ClimateWasm,route:MapData,time:number){
 const cells=route.rows.join('');
 return {cells,state:e.climate_begin(cells.indexOf('S'),time,route.t,route.d)};
}
const deltas=[0,-1,1,-13,13,0,0,0] as const;
export function moveClimate(e:ClimateWasm,cells:string,s:bigint,command:Command){
 const p=take(s,0,127),x=p%13,y=Math.floor(p/13);
 const edge=(command===1&&x===0)||(command===2&&x===12)||(command===3&&y===0)||(command===4&&y===4);
 return e.climate_step(s,command,tile[cells[p]]??0,edge?0:tile[cells[p+deltas[command]]]??0);
}
export function restoreClimate(){
 try{const o=JSON.parse(localStorage.getItem(SAVE)||'{}');
   const open=Number.isInteger(o.open)?Math.max(1,Math.min(8,o.open)):1;
   return {open,best:Number.isInteger(o.best)?Math.max(0,Math.min(500,o.best)):0,stage:Number.isInteger(o.stage)?Math.max(0,Math.min(open-1,o.stage)):open-1};
 }catch{return {open:1,best:0,stage:0};}
}
export function saveClimate(open:number,best:number,stage:number){
 try{localStorage.setItem(SAVE,JSON.stringify({open,best,stage}));}catch{}
}
