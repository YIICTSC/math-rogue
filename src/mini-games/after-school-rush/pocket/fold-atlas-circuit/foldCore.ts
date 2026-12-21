export type Palette='original'|'pocket';export type Scene='title'|'halls'|'field'|'complete';
export interface FoldAtlasCore{fold_begin(stage:number,trial:number,host:number):void;fold_tick(mask:number,edge:number):number;fold_get(field:number):number;}
export interface FoldAtlasFrame{phase:number;t:number;room:number;from:number;used:number;need:number;chart:number;wrong:number;stage:number;serial:number;event:number;cross:number;home:number;points:number;left:number;age:number;}
export const ATLAS=[{"kana":"ひだまりの うらにわ","en":"Sunlit Courtyard","edges":[[0,1],[0,4],[1,2],[2,6],[4,5],[5,6]],"home":0},{"kana":"かざみの さかみち","en":"Windward Lane","edges":[[0,1],[0,4],[1,2],[2,6],[4,8],[5,6],[5,9],[8,9]],"home":0},{"kana":"ふたつの おか","en":"Twin Hills","edges":[[1,2],[1,5],[2,6],[4,5],[4,8],[5,6],[5,9],[8,9]],"home":1},{"kana":"くもを わたる","en":"Cloud Crossing","edges":[[1,2],[1,5],[2,3],[3,7],[4,5],[4,8],[5,6],[5,9],[6,7],[8,9]],"home":1},{"kana":"みずいろの みち","en":"Bluefold Walk","edges":[[0,1],[0,4],[1,5],[2,3],[2,6],[3,7],[4,8],[5,6],[6,7],[6,10],[8,9],[9,10]],"home":0},{"kana":"あさひの りょうせん","en":"Dawn Ridge","edges":[[1,2],[1,5],[2,3],[3,7],[4,5],[4,8],[6,7],[6,10],[8,9],[9,10]],"home":1},{"kana":"ほしぞら ひろば","en":"Starfold Plaza","edges":[[0,1],[0,4],[1,2],[2,3],[3,7],[4,8],[5,6],[5,9],[6,10],[7,11],[8,9],[10,11]],"home":0},{"kana":"つぎはぎの おうこく","en":"Patchwork Kingdom","edges":[[0,1],[0,4],[1,5],[2,3],[2,6],[3,7],[4,5],[5,6],[5,9],[6,7],[6,10],[9,10]],"home":0},{"kana":"おためし ひろば","en":"Practice Square","edges":[[0,1],[0,4],[1,5],[4,5]],"home":0}];
export function readFoldAtlas(c:FoldAtlasCore):FoldAtlasFrame{
 const g=(n:number)=>c.fold_get(n);
 return {phase:g(0),t:g(1),room:g(2),from:g(3),used:g(4),need:g(5),chart:g(6),wrong:g(7),stage:g(8),serial:g(9),event:g(10),cross:g(11),home:g(12),points:g(13),left:g(14),age:g(15)};
}
export async function openFoldAtlas(url:string,signal:AbortSignal):Promise<FoldAtlasCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Fold Atlas core '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const c=instance.exports as unknown as FoldAtlasCore;
 if(typeof c.fold_begin!=='function'||typeof c.fold_tick!=='function'||typeof c.fold_get!=='function')throw Error('Missing Fold Atlas core');
 return c;
}
