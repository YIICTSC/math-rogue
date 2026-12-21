export type Palette='original'|'pocket';export type Scene='title'|'halls'|'field'|'complete';
export interface EbbtideCore{ebbtide_begin(stage:number,trial:number,host:number):void;ebbtide_tick(mask:number,edge:number):number;ebbtide_get(field:number):number;}
export interface EbbtideFrame{phase:number;t:number;pos:number;closed:number;marks:number;need:number;chart:number;attempts:number;stage:number;serial:number;event:number;cross:number;dir:number;points:number;left:number;repeat:number;}
export const TIDES=[
 {
  "kana": "しおの いりえ",
  "en": "Ebbtide Inlet",
  "rows": [
   "###########",
   "#.1.#.2.#.#",
   "#S..>...>.E",
   "#...#...#.#",
   "###########"
  ]
 },
 {
  "kana": "あめの はしけ",
  "en": "Rain Jetty",
  "rows": [
   "###########",
   "#..#..2..E#",
   "#S.>.#^####",
   "#.1#....3.#",
   "###########"
  ]
 },
 {
  "kana": "ゆうぐれ みさき",
  "en": "Dusk Cape",
  "rows": [
   "###########",
   "#E.#.2..1.#",
   "#..<..#.S.#",
   "#..#<....##",
   "###########"
  ]
 },
 {
  "kana": "あおぞら みなと",
  "en": "Clear Harbor",
  "rows": [
   "###########",
   "#1..#..#..#",
   "#S#.>2.>.E#",
   "#...#..#3.#",
   "###########"
  ]
 },
 {
  "kana": "あさひの なぎさ",
  "en": "Sunrise Shore",
  "rows": [
   "###########",
   "#.E.#.2..S#",
   "#3..<...#.#",
   "#...#...1.#",
   "###########"
  ]
 },
 {
  "kana": "ゆきの いわば",
  "en": "Snow Rocks",
  "rows": [
   "###########",
   "#1...#..2E#",
   "#S##.>...##",
   "#...3#...##",
   "###########"
  ]
 },
 {
  "kana": "なみの みちはし",
  "en": "Wave Causeway",
  "rows": [
   "###########",
   "#S..1##.3E#",
   "#.#v#..^.##",
   "#..2.>...##",
   "###########"
  ]
 },
 {
  "kana": "ほしみの すいろ",
  "en": "Starlight Cut",
  "rows": [
   "###########",
   "#.2..>.#..#",
   "#E##^#.#3S#",
   "#.1.<....##",
   "###########"
  ]
 },
 {
  "kana": "おためし すいろ",
  "en": "Practice Cut",
  "rows": [
   "###########",
   "#.1.#######",
   "#S..>..2.E#",
   "###########",
   "###########"
  ]
 }
];
export function readEbbtide(c:EbbtideCore):EbbtideFrame{
 const g=(n:number)=>c.ebbtide_get(n);
 return {phase:g(0),t:g(1),pos:g(2),closed:g(3),marks:g(4),need:g(5),chart:g(6),attempts:g(7),stage:g(8),serial:g(9),event:g(10),cross:g(11),dir:g(12),points:g(13),left:g(14),repeat:g(15)};
}
export async function openEbbtide(url:string,signal:AbortSignal):Promise<EbbtideCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Ebbtide core '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const c=instance.exports as unknown as EbbtideCore;
 if(typeof c.ebbtide_begin!=='function'||typeof c.ebbtide_tick!=='function'||typeof c.ebbtide_get!=='function')throw Error('Missing Ebbtide core');
 return c;
}
