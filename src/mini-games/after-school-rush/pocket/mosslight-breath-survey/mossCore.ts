export type Palette='original'|'pocket';
export type Scene='title'|'halls'|'field'|'complete';
export interface MosslightCore{moss_begin(stage:number,trial:number,host:number):void;moss_tick(mask:number,edge:number):number;moss_get(field:number):number;}
export interface MosslightFrame{phase:number;t:number;room:number;from:number;air:number;pending:number;vents:number;readings:number;stage:number;serial:number;event:number;flow:number;goal:number;points:number;left:number;age:number;wet:number;need:number;stamp:number;origin:number;loss:number;}
export const MOSS_MAPS=[{"rows":["##.m.E","S~1~2~","m#..3#"],"kana":"ひかりだまり","en":"Light Pool","start":6},{"rows":["mS.###","~#1~mE","...~2."],"kana":"きりの みずみち","en":"Mist Channel","start":1},{"rows":["E~2.m#","##~#1.","#m~~S."],"kana":"もりの したみず","en":"Underwood","start":16},{"rows":["##1~mS","..~~##","E3.m2."],"kana":"ひとしずく さか","en":"Dewdrop Ridge","start":5},{"rows":["m~1~m#","S.#~2E",".3m..#"],"kana":"まがり そよかぜ","en":"Bending Zephyr","start":6},{"rows":[".2..mE","m~##~3","S.1~~."],"kana":"ゆうつゆ こみち","en":"Evening Dew","start":12},{"rows":["E.3~m#","~#.~#1","2m~.mS"],"kana":"ほしごけ の いわ","en":"Starmoss Rock","start":17},{"rows":["S.m1~#","##~#2m","E3m~~~"],"kana":"あけぼの の いずみ","en":"Dawn Spring","start":0},{"rows":[".m.###","S~1~2E","###m##"],"kana":"はじめの くぼみ","en":"First Hollow","start":6}];
export function readMosslight(c:MosslightCore):MosslightFrame{
 const g=(n:number)=>c.moss_get(n);return {phase:g(0),t:g(1),room:g(2),from:g(3),air:g(4),pending:g(5),vents:g(6),readings:g(7),stage:g(8),serial:g(9),event:g(10),flow:g(11),goal:g(12),points:g(13),left:g(14),age:g(15),wet:g(16),need:g(17),stamp:g(18),origin:g(19),loss:g(20)};
}
export async function openMosslight(url:string,signal:AbortSignal):Promise<MosslightCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Mosslight core '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const c=instance.exports as unknown as MosslightCore;
 if(typeof c.moss_begin!=='function'||typeof c.moss_tick!=='function'||typeof c.moss_get!=='function')throw Error('Missing Mosslight core');
 return c;
}
