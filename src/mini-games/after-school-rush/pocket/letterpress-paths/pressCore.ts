export type PostInk='original'|'pocket';
export const POST_ROUTES=8;
export type PostCore={lp_begin:(stage:number,trial:number)=>number;lp_tick:(mask:number)=>number;lp_cancel:()=>number;lp_get:(i:number)=>number;lp_deck:(i:number,j:number,time:number)=>number;};
export type PostFrame={a:number[];walks:number[][];targets:number[][];};
export function getPost(w:PostCore):PostFrame{
 const a=Array.from({length:32},(_,i)=>w.lp_get(i));
 const walks=[0,1].map(l=>Array.from({length:8},(_,i)=>w.lp_deck(l,i,0)));
 const targets=[0,1].map(l=>Array.from({length:8},(_,i)=>w.lp_deck(l,i,a[10]?7:5)));
 return {a,walks,targets};
}
export async function loadPost(uri:string,signal:AbortSignal):Promise<PostCore>{
 const res=await fetch(uri,{signal});if(!res.ok)throw Error('Letterpress Paths failed to load');
 const {instance}=await WebAssembly.instantiate(await res.arrayBuffer());
 const w=instance.exports as unknown as PostCore;
 if(typeof w.lp_get!=='function'||typeof w.lp_deck!=='function'||typeof w.lp_begin!=='function'||typeof w.lp_tick!=='function'||typeof w.lp_cancel!=='function')throw Error('Letterpress core ABI incompatible');
 return w;
}
