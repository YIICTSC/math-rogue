export type Palette='original'|'pocket';export type Scene='title'|'halls'|'field'|'complete';
export interface PrismHallCore{prism_begin(stage:number,trial:number,host:number):void;prism_tick(mask:number,edge:number):number;prism_get(field:number):number;}
export interface PrismHallFrame{phase:number;t:number;x:number;lane:number;polarity:number;charge:number;marks:number;faults:number;blink:number;serial:number;event:number;denied:number;need:number;points:number;left:number;beams:number;}
export const HALLS=[{"kana":"あさの わたりろうか","en":"Morning Walkway","g":[[35,0,2],[73,2,0]]},{"kana":"あめの ほかんこ","en":"Rain Archive","g":[[29,2,1],[63,0,2],[95,1,0]]},{"kana":"あおばの かんそくしつ","en":"Leaf Observatory","g":[[31,1,0],[61,0,1],[91,2,1]]},{"kana":"かぜの がざいだな","en":"Wind Cabinet","g":[[27,2,0],[57,1,2],[87,0,1]]},{"kana":"ゆきあかりの ま","en":"Snowlight Hall","g":[[33,1,2],[63,0,2],[93,2,1]]},{"kana":"くもみの しょか","en":"Cloud Shelves","g":[[29,0,2],[59,2,0],[89,1,0]]},{"kana":"ゆうばえの おんしつ","en":"Dusk Conservatory","g":[[35,2,1],[65,0,1],[95,2,0]]},{"kana":"ほしうつしの とう","en":"Starlight Tower","g":[[31,1,2],[61,2,0],[93,0,1]]},{"kana":"おためし ろうか","en":"Practice Hall","g":[[35,0,2],[79,2,0]]}];
export function readPrismHall(c:PrismHallCore):PrismHallFrame{
 const g=(n:number)=>c.prism_get(n);
 return {phase:g(0),t:g(1),x:g(2),lane:g(3),polarity:g(4),charge:g(5),marks:g(6),faults:g(7),blink:g(8),serial:g(9),event:g(10),denied:g(11),need:g(12),points:g(13),left:g(14),beams:g(15)};
}
export async function openPrismHall(url:string,signal:AbortSignal):Promise<PrismHallCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Prism Hall core '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const c=instance.exports as unknown as PrismHallCore;
 if(typeof c.prism_begin!=='function'||typeof c.prism_tick!=='function'||typeof c.prism_get!=='function')throw Error('Missing Prism Hall core');
 return c;
}
