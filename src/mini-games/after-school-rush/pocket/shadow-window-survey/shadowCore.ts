export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field'|'complete';
export interface ShadowCore { shadow_begin(stage:number,short:number,external:number):void;shadow_tick(edge:number):number;shadow_get(i:number):number; }
export const rooms=[{"en":"West Hall","ka":"にしの ろうか","rows":["..###..2....","...#...b#...","...#...l#...","..1...a*....","...s##...#..",".##......##."]},{"en":"Lantern Loft","ka":"あかりの やねうら","rows":["............","..##.##.#...","....*..b.2..","....l.#..#..",".###a..s.##.","....1......."]},{"en":"Rain Terrace","ka":"あまおとの テラス","rows":["...#.##.1#..",".#.#....a##.","..2..b..*...","..#....l....","..#s###.....","............"]},{"en":"Lower Archive","ka":"したの しりょうしつ","rows":["...#2.#.....","..##..#..s..","....b..l....","..##.###.##.","....*..a.1..",".#.#..#....."]},{"en":"Gallery of Gears","ka":"はぐるまの かいろう","rows":[".###.....#..","...1.a.*.#..","...###...#..","..l....b.s..","....##..###.",".....#.2...."]},{"en":"North Garden","ka":"きたの にわ","rows":[".....1......",".####.###s..","...#.a.##...","...l#.###.#.",".....*.b..2.","....#...##.."]},{"en":"Mirror Bridge","ka":"かがみの はし","rows":[".##...1..s..","..###..#..#.","......a#..#.",".2.b..*...l.","....#.#####.","......#....."]},{"en":"Star Observatory","ka":"ほしの かんそくしつ","rows":[".s#.###.###.","...*...a..1.",".##..###....","...b....l...",".##.##..###.","...2........"]},{"en":"First Window","ka":"さいしょの まど","rows":["####...####.","........#...","..1.a*..###.",".sl..b......",".....2......",".###..##..#."]}] as const;
export const fields=["phase","age","pos","marker","gate","marked","ink","left","event","serial","steps","score","room","view","range","blocked","used","station","lever"] as const;
export const readShadow=(c:ShadowCore)=>Object.fromEntries(fields.map((name,i)=>[name,c.shadow_get(i)])) as Record<typeof fields[number],number>;
export type ShadowFrame=ReturnType<typeof readShadow>;
export async function openShadow(url:string,signal:AbortSignal):Promise<ShadowCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Shadow Window '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const c=instance.exports as unknown as ShadowCore;
 if(typeof c.shadow_begin!=='function'||typeof c.shadow_tick!=='function'||typeof c.shadow_get!=='function')throw Error('Invalid Shadow Window engine');
 return c;
}
