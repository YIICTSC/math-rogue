export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field'|'complete';
export interface StairCore {
 stair_begin(stage:number,short:number,external:number):void;
 stair_tick(held:number):number;
 stair_get(field:number):number;
}
const first={phase:0,body:1,aim:2,boxes:3,marked:4,ink:5,rows:6,event:7,serial:8,left:9,age:10,goal:11,lo:12,hi:13,height:14,score:15};
const indices:Record<keyof typeof first|('floor'|'pile'|'goalx'|'goalh'),number>={...first,floor:20,pile:30,goalx:40,goalh:50};
type FloorField=`floor${0|1|2|3|4|5|6}`; type PileField=`pile${0|1|2|3|4|5|6}`;
type TargetField=`${'goalx'|'goalh'}${0|1|2}`;
export type StairFrame=Record<keyof typeof first|FloorField|PileField|TargetField,number>;
const extra=Object.entries({floor:7,pile:7,goalx:3,goalh:3}).flatMap(([stem,n])=>Array.from({length:n},(_,i)=>[stem+i,indices[stem as keyof typeof indices]+i] as const));
const all=[...Object.entries(first),...extra];
export const fields=all.map(([key])=>key) as (keyof StairFrame)[];
export function readStair(core:StairCore):StairFrame{
 return Object.fromEntries(all.map(([key,n])=>[key,core.stair_get(n)])) as StairFrame;
}
export async function openStair(url:string,signal:AbortSignal):Promise<StairCore>{
 const res=await fetch(url,{signal});
 if(!res.ok)throw Error('Model room: '+res.status);
 const {instance}=await WebAssembly.instantiate(await res.arrayBuffer());
 const core=instance.exports as unknown as StairCore;
 if(typeof core.stair_begin!=='function'||typeof core.stair_tick!=='function'||typeof core.stair_get!=='function')throw Error('Invalid model room');
 return core;
}
