export const MEMORY_ROUTE_COUNT=10;
export const MEMORY_POST_SAVE='learning-rogue:starlight-memory-post:v1';
export const MEMORY_POST_ASSET='arcade/starlight-memory-post/';
export type MemoryCore=WebAssembly.Exports&{
 sm_start:(stage:number,trial:number)=>void;
 sm_tick:(key:number)=>void;
 sm_get:(n:number)=>number;
 sm_route:(i:number)=>number;
};
export const asset=(f:string)=>new URL(MEMORY_POST_ASSET+f,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
export async function loadMemoryCore(url:string,signal:AbortSignal):Promise<MemoryCore>{
 const response=await fetch(url,{signal});
 if(!response.ok)throw new Error('Starlight Memory Post '+response.status);
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer());
 const core=instance.exports as MemoryCore;
 for(const name of ['sm_start','sm_tick','sm_get','sm_route'])if(typeof core[name]!=='function')throw Error('Memory core '+name);
 return core;
}
export const routes=[
 ['図書室への近道','Library Shortcut','としょしつへの ちかみち'],
 ['窓辺の往復便','Window Route','まどべの おうふくびん'],
 ['温室の曲がり角','Greenhouse Turns','おんしつの まがりかど'],
 ['夕焼けの連絡橋','Dusk Footbridge','ゆうやけの れんらくばし'],
 ['星見台の外周','Observatory Walk','ほしみだいの そとみち'],
 ['手紙の折り返し','Letter Switchbacks','てがみの おりかえし'],
 ['音楽室の裏口','Music Room Entrance','おんがくしつの うらぐち'],
 ['屋上の街灯','Rooftop Lanterns','おくじょうの がいとう'],
 ['風見鶏の路地','Weather-Vane Alley','かざみどりの ろじ'],
 ['最後の星明かり','Last Starlight','さいごの ほしあかり']
] as const;
