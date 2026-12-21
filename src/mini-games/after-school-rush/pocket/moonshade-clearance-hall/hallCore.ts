export type Palette='original'|'pocket';
export type Scene='title'|'halls'|'field'|'complete';
export interface MoonshadeCore{hall_begin(stage:number,trial:number,host:number):void;hall_tick(mask:number,edge:number):number;hall_get(field:number):number;}
export interface MoonshadeFrame{phase:number;tick:number;pos:number;low:number;arch:number;marks:number;required:number;passes:number;left:number;steps:number;limit:number;serial:number;evt:number;score:number;stage:number;blocked:number;standno:number;crawl:number;wrong:number;}
export const HALLS=[{"rows":["...#...#.","..aa..bb.","..##..##.","..#...#.."],"en":"Sunken Skylight","kana":"しずかな あかりまど","start":9,"mark":[13,17],"limit":20},{"rows":["..##..##.","...#..bb.","..aa...#.","..#...##."],"en":"Comet Stairwell","kana":"ほしの かいだん","start":17,"mark":[4,18],"limit":25},{"rows":["..aa..##.","...#...#.","..##..bb.","..#...#.."],"en":"Rose Key Gallery","kana":"ばらの ろうか","start":1,"mark":[32,35,9],"limit":34},{"rows":["..##..bb.","..#...#..","...#...#.","..aa..##."],"en":"Whispered Arches","kana":"ひそひその アーチ","start":35,"mark":[27,13,8],"limit":40},{"rows":["...#..##.","..aa..#..","..#....#.","..##..bb."],"en":"Willow Lantern Room","kana":"やなぎの ともしび","start":27,"mark":[0,5,26],"limit":40},{"rows":["..##..bb.","..#....#.","..aa..##.","...#..#.."],"en":"Hollow Moon Window","kana":"つきの まどべ","start":26,"mark":[9,5,35],"limit":42},{"rows":["..#...##.","..aa...#.","...#..bb.","..##..#.."],"en":"Dawn Clock Vault","kana":"よあけの とけいべや","start":28,"mark":[0,31,8],"limit":42},{"rows":["..aa..##.","..#....#.","...#..#..","..##..bb."],"en":"Silver Trail Vault","kana":"ぎんの みちべや","start":8,"mark":[18,13,32],"limit":43},{"rows":["..##..##.","..aa..bb.","..##..##.","..##..##."],"en":"First Hall","kana":"はじめの ろうか","start":10,"mark":[13,17],"limit":20}];
export function readMoonshade(core:MoonshadeCore):MoonshadeFrame{
 const g=(n:number)=>core.hall_get(n);return {phase:g(0),tick:g(1),pos:g(2),low:g(3),arch:g(4),marks:g(5),required:g(6),passes:g(7),left:g(8),steps:g(9),limit:g(10),serial:g(11),evt:g(12),score:g(13),stage:g(14),blocked:g(15),standno:g(16),crawl:g(17),wrong:g(18)};
}
export async function openMoonshade(url:string,signal:AbortSignal):Promise<MoonshadeCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Moonshade core '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const c=instance.exports as unknown as MoonshadeCore;
 if(typeof c.hall_begin!=='function'||typeof c.hall_tick!=='function'||typeof c.hall_get!=='function')throw Error('Missing Moonshade core');
 return c;
}
