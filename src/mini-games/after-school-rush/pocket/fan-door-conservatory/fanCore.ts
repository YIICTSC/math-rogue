import type {PocketPalette} from '../appearance';
export type Palette=PocketPalette;
export type Lang=readonly [string,string,string];
export const W=15,H=9,TURN=4;
export const assetBase=import.meta.env.BASE_URL+'arcade/fan-door-conservatory/';
export const saveKey='learning-rogue:fan-door-conservatory:v1',soundKey='learning-rogue:fan-door-conservatory:sfx';
export const shortDeadline=38,fullDeadline=60;
export const label=(table:Lang,lang:string)=>table[lang==='ENGLISH'?1:lang==='HIRAGANA'?2:0];
export const objective=['扇戸を回し、苗を2つ届けよう。','Turn both doors; deliver both seedlings.','おうぎどを まわして、なえを ふたつ とどけよう。'] as const;
export const names=[
 ['光の育苗路','Sunlit Nursery','ひかりの いくびょうろ'],
 ['薬草の温室','Herb Conservatory','やくそうの おんしつ'],
 ['高窓の通路','Skylight Passage','たかまどの つうろ'],
 ['雨よけの回廊','Rain Shelter','あまよけの かいろう'],
 ['灯る土の棚','Glowing Soil Shelves','ひかる つちの たな'],
 ['薄明の育苗床','Twilight Nursery Beds','はくめいの なえどこ'],
 ['二枚ガラスの渡り','Twin Glass Walkway','にまい ガラスの わたり'],
 ['風待ちの中庭','Courtyard of Quiet Wind','かぜまちの なかにわ'],
 ['朝霧のガラス館','Morning Mist Glasshouse','あさぎりの ガラスかん'],
] as const satisfies readonly Lang[];
export type FanCore={fd_begin:(course:number,sec:number)=>void;fd_step:(key:number)=>void;fd_cell:(tile:number)=>number;fd_marker:(index:number)=>number;fd_gate:(i:number,k:number)=>number;fd_get:(k:number)=>number;fd_score:()=>number};
export type Gate={pivot:number;pad:number;angle:number;target:number;turn:number;corner:number;};
export type Field={cells:number[];markers:number[]};
export type FanState={phase:number;pos:number;held:number;planted:number;strain:number;time:number;active:number;left:number;event:number;square:number;stage:number;gates:Gate[];};
export function readField(e:FanCore):Field{return{cells:Array.from({length:W*H},(_,i)=>e.fd_cell(i)),markers:Array.from({length:4},(_,i)=>e.fd_marker(i))};}
export function readFan(e:FanCore):FanState{
 const n=(k:number)=>e.fd_get(k);
 return {phase:n(0),pos:n(1),held:n(2),planted:n(3),strain:n(4),time:n(5),active:n(6),left:n(7),event:n(8),square:n(9),stage:n(10),
 gates:[0,1].map(i=>({pivot:e.fd_gate(i,0),pad:e.fd_gate(i,1),angle:e.fd_gate(i,2),target:e.fd_gate(i,3),turn:e.fd_gate(i,4),corner:e.fd_gate(i,5)}))};
}
export async function openFan(signal:AbortSignal,url=assetBase+'core.wasm'){
 const res=await fetch(url,{signal});if(!res.ok)throw Error('Fan door engine '+res.status);
 const {instance}=await WebAssembly.instantiate(await res.arrayBuffer(),{});
 const e=instance.exports as unknown as FanCore;if(!e.fd_begin||!e.fd_step||!e.fd_cell||!e.fd_marker||!e.fd_gate||!e.fd_get||!e.fd_score)throw Error('Invalid fan door cabinet');
 return e;
}
export type RecordSave={open:number;best:number;last:number;};
const clip=(x:unknown,lo:number,hi:number)=>typeof x==='number'&&Number.isFinite(x)&&Number.isInteger(x)?Math.max(lo,Math.min(hi,x)):lo;
export function readSave():RecordSave{
 try{const o=JSON.parse(localStorage.getItem(saveKey)??'{}');const open=clip(o.open,1,8);return{open,best:clip(o.best,0,500),last:clip(o.last,1,open)};}catch{return{open:1,best:0,last:1};}
}
export function writeSave(s:RecordSave){try{localStorage.setItem(saveKey,JSON.stringify(s));}catch{/* Session still works. */}}
