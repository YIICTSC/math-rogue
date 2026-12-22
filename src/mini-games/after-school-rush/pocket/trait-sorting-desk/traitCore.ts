export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field'|'complete';
export interface TraitCore {trait_begin(stage:number,short:number,external:number):void;trait_tick(edge:number):number;trait_get(i:number):number}
export const rooms=[{"en":"Glass Roots","ka":"ガラスの ね","pairs":[[0,6],[2,7],[4,7]],"pool":[1,6,4,0,5,3]},{"en":"Copper Leaves","ka":"どうの は","pairs":[[1,7],[2,6],[0,3]],"pool":[0,7,2,5,4,3]},{"en":"Hollow Ink","ka":"くぼみの インク","pairs":[[0,3],[7,6],[5,1]],"pool":[4,6,1,0,7,3]},{"en":"Dusk Quilt","ka":"ゆうぐれの ぬの","pairs":[[1,4],[3,2],[0,2]],"pool":[6,0,3,1,4,2]},{"en":"Sunlit Pairs","ka":"ひなたの ふたり","pairs":[[3,7],[1,3],[4,0]],"pool":[2,7,4,3,6,5]},{"en":"North Plaster","ka":"きたの かべ","pairs":[[5,7],[2,4],[2,3]],"pool":[0,6,5,2,1,7]},{"en":"Folded Lenses","ka":"おりたたみ レンズ","pairs":[[6,2],[0,4],[5,6]],"pool":[3,0,2,7,5,4]},{"en":"Quiet Cabinet","ka":"しずかな たな","pairs":[[0,1],[1,5],[2,6]],"pool":[5,1,0,2,3,6]},{"en":"First Tray","ka":"はじめの さら","pairs":[[0,2],[1,5]],"pool":[4,1,2,7,5,6]}] as const;
export const fields=["phase","age","row","token","left","ink","event","serial","score","room","groups","assigned","valid","used","fault","inserts","checks","tray0","tray1","tray2","tag0","tag1","tag2","shared0","shared1","shared2"] as const;
export type TraitField=typeof fields[number];
export type TraitFrame=Record<TraitField,number>;
export function readTrait(core:TraitCore):TraitFrame{
 return Object.fromEntries(fields.map((name,i)=>[name,core.trait_get(i)])) as TraitFrame;
}
export async function openTrait(url:string,signal:AbortSignal):Promise<TraitCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Trait '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const c=instance.exports as unknown as TraitCore;
 if(typeof c.trait_begin!=='function'||typeof c.trait_tick!=='function'||typeof c.trait_get!=='function')throw Error('Invalid trait engine');
 return c;
}
