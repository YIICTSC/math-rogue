export type Palette='original'|'pocket';
export type Scene='title'|'harbors'|'field'|'complete';
export interface SaltwindCore{salt_begin(stage:number,trial:number,host:number):void;salt_tick(mask:number,edge:number):number;salt_get(field:number):number;}
export const WATERS=[{"en":"Gulls at Dawn","ka":"あさの カモメ","map":["..L.....",".0..1.2.",".##..##.","...3...."]},{"en":"Reedwater Reach","ka":"あしの いりえ","map":["...#..3.","0..>.##L","...#2...","..1...<."]},{"en":"Glass Islet","ka":"ガラスの こじま","map":["..2..#..",".<....3.","L.###...",".0...1.."]},{"en":"Twin Bell Cove","ka":"ふたつの すず","map":["0...#.1<",".>.#....","...3#.L.","2......."]},{"en":"Low Tide Market","ka":"ひきしおの いち","map":["...L.#..","1..>...3","..###...",".0...2.."]},{"en":"Northwind Harbor","ka":"きたかぜの みなと","map":["...0..2.","3...##..","...>.1.L",".#......"]},{"en":"Catkin Sandbar","ka":"ねこの すなはま","map":["1....L..","..##.<2.","3..>....","..0.##.."]},{"en":"Lantern Estuary","ka":"あかりの かわぐち","map":["0..#..L.","...2>...","..##..1.","..3...<."]},{"en":"First Barter","ka":"はじめの こうかん","map":["......L.",".0..1.2.",".##..##.","...3...."]}];
export function readSaltwind(c:SaltwindCore){
 const g=(i:number)=>c.salt_get(i);return {phase:g(0),tick:g(1),pos:g(2),active:g(3),cargo0:g(4),cargo1:g(5),dock:g(6),ask:g(7),give:g(8),need0:g(9),need1:g(10),steps:g(11),limit:g(12),left:g(13),serial:g(14),evt:g(15),score:g(16),stage:g(17),trades:g(18),denied:g(19),drift:g(20),posts:g(21),pair:g(22),light:g(23),stock:g(24)};
}
export type SaltwindFrame=ReturnType<typeof readSaltwind>;
export async function openSaltwind(url:string,signal:AbortSignal):Promise<SaltwindCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Saltwind core '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const c=instance.exports as unknown as SaltwindCore;
 if(typeof c.salt_begin!=='function'||typeof c.salt_tick!=='function'||typeof c.salt_get!=='function')throw Error('Missing Saltwind core');
 return c;
}
