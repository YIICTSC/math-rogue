export type SoilPalette='original'|'pocket';
export type SoilScene='title'|'guide'|'levels'|'field'|'complete';
export const SOIL_W=14,SOIL_H=6,SOIL_N=84;
const names=["phase","ticks","level","trial","untimed","left","motion","head","tail","moves","limit","got","exit","sample1","sample2","detach","dug","fallRounds","fallCells","crawlerFalls","groups","looseGroups","looseCount","lastFallGroups","lastFallCells","event","reason","overlay","preview","face","blocked","started","score","lastCut","committed","resumed","initialSoil","legal","previewCount","sampleCount","detachGroups","lastDetachCount","lastDetachGroups"] as const;
export type SoilState=Record<typeof names[number],number>&{rock:number[];earth:number[];support:number[];predict:number[]};
export type SoilSave={stage:number;head:number;tail:number;moves:number;got:number;detach:number;dug:number;fallRounds:number;fallCells:number;crawlerFalls:number;face:number;detachGroups:number;earth:number[]};
export type SoilCore={soil_begin:(stage:number,trial:number,untimed:number)=>void;soil_tick:(mask:number)=>number;soil_get:(i:number)=>number;soil_restore_begin:(h:number,t:number,m:number,g:number,d:number,du:number,rounds:number,cells:number,crawl:number,dir:number,dg:number)=>void;soil_restore_cell:(i:number,v:number)=>void;soil_restore_finish:()=>number};
export async function openSoil(url:string,signal:AbortSignal):Promise<SoilCore>{
 const response=await fetch(url,{signal});if(!response.ok)throw Error('Soil core unavailable');
 const result=await WebAssembly.instantiate(await response.arrayBuffer());
 const core=result.instance.exports as unknown as SoilCore;
 for(const k of ['soil_begin','soil_tick','soil_get','soil_restore_begin','soil_restore_cell','soil_restore_finish'] as const)if(typeof core[k]!=='function')throw Error('Soil core export '+k);
 return core;
}
export function readSoil(c:SoilCore):SoilState{
 const s=Object.fromEntries(names.map((k,i)=>[k,c.soil_get(i)]));
 const arrays=Object.fromEntries(['rock','earth','support','predict'].map((k,i)=>[k,Array.from({length:SOIL_N},(_,j)=>c.soil_get(names.length+i*SOIL_N+j))]));
 return {...s,...arrays} as SoilState;
}
export function checkpointSoil(s:SoilState):SoilSave|null{
 if(s.phase||s.motion||s.committed!==s.moves||!s.moves)return null;
 const {level,head,tail,moves,got,detach,dug,fallRounds,fallCells,crawlerFalls,face,detachGroups,earth}=s;
 return {stage:level,head,tail,moves,got,detach,dug,fallRounds,fallCells,crawlerFalls,face,detachGroups,earth:earth.slice()};
}
export function restoreSoil(c:SoilCore,s:SoilSave,level:number){
 if(s.stage!==level||!Array.isArray(s.earth)||s.earth.length!==SOIL_N||!s.earth.every(v=>v===0||v===1))return false;
 const fields=[s.head,s.tail,s.moves,s.got,s.detach,s.dug,s.fallRounds,s.fallCells,s.crawlerFalls,s.face,s.detachGroups];
 if(!fields.every(v=>Number.isInteger(v)&&v>=0&&v<100000))return false;
 c.soil_restore_begin(s.head,s.tail,s.moves,s.got,s.detach,s.dug,s.fallRounds,s.fallCells,s.crawlerFalls,s.face,s.detachGroups);
 s.earth.forEach((v,i)=>c.soil_restore_cell(i,v));return c.soil_restore_finish()===1;
}
