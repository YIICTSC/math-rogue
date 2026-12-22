export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field'|'complete';
export interface CompassCore {turn_begin(stage:number,short:number,host:number):void;turn_tick(edge:number):number;turn_get(i:number):number}
export const rooms=[{"en":"Copper Steps","ka":"どうの かいだん","rows":["#########","#S.>..a.#","#.##..#.#","#..*..b.#","#...#c..#","#########"],"need":[1,3,2]},{"en":"Twin Columns","ka":"ふたつの はしら","rows":["#########","#a.<.#..#","#.#..>b.#","#.S.#...#","#...c*..#","#########"],"need":[3,0,2]},{"en":"West Gallery","ka":"にしの かいろう","rows":["#########","#S#*...a#","#...#...#","#>b..#.<#","#.#...c.#","#########"],"need":[2,1,0]},{"en":"Gale Crossing","ka":"かぜの わたり","rows":["#########","#..a..b.#","#S#.#.#.#","#>..<...#","#...*.c.#","#########"],"need":[1,0,2]},{"en":"Chalk Veranda","ka":"チョークの えんがわ","rows":["#########","#a..#...#","#.#>..b.#","#S*.##..#","#..<..c.#","#########"],"need":[3,1,2]},{"en":"Night Map","ka":"よるの ちず","rows":["#########","#S>...#a#","#..#b.#.#","##*...<.#","#....c..#","#########"],"need":[1,2,3]},{"en":"Glass Study","ka":"ガラスの へや","rows":["#########","#.S.<.a.#","#*#.#...#","#..b.#>.#","#.....c.#","#########"],"need":[3,1,0]},{"en":"North Observatory","ka":"きたの かんそくじょ","rows":["#########","#a..>..S#","#..#.#..#","#.<b*.#.#","#.....c.#","#########"],"need":[1,0,2]},{"en":"First Compass","ka":"はじめの ほうい","rows":["#########","#S>..a..#","#.#.##b.#","#.......#","#..##...#","#########"],"need":[1,2]}] as const;
export const fields=["phase","age","pos","bearing","turns","marked","ink","left","preview","event","serial","steps","required","tile","score","room","goal","denied","from","old","new"] as const;
export type CompassField=typeof fields[number];
export type CompassFrame=Record<CompassField,number>;
export function readCompass(core:CompassCore):CompassFrame {
 return Object.fromEntries(fields.map((k,n)=>[k,core.turn_get(n)])) as CompassFrame;
}
export async function openCompass(url:string,signal:AbortSignal):Promise<CompassCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Compass '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const c=instance.exports as unknown as CompassCore;
 if(typeof c.turn_begin!=='function'||typeof c.turn_tick!=='function'||typeof c.turn_get!=='function')throw Error('Invalid compass engine');
 return c;
}
