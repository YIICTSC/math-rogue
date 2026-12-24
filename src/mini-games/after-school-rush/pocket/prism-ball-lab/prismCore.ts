export type PrismPalette='original'|'pocket';
export type PrismScene='title'|'levels'|'field'|'complete';
export type PrismCore={
 prism_begin:(stage:number,trial:number,hostOwnsDeadline:number)=>void;
 prism_tick:(held:number)=>number;
 prism_get:(i:number)=>number;
};
export const prismFields=['phase','age','x','y','vx','vy','mode','lives','remaining','initial','cleared','switches','blocked','sealHits','damage','score','left','untimed','course','event','serial','seal','trial','startLives','modes'] as const;
export type PrismState=Record<typeof prismFields[number],number>&{tiles:number[]};
export async function openPrism(url:string,signal:AbortSignal):Promise<PrismCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Prism core unavailable');
 const w=await WebAssembly.instantiate(await r.arrayBuffer(),{}),c=w.instance.exports as unknown as PrismCore;
 if(typeof c.prism_begin!=='function'||typeof c.prism_tick!=='function'||typeof c.prism_get!=='function')throw Error('Invalid prism core');
 return c;
}
export function readPrism(c:PrismCore):PrismState{
 return {...Object.fromEntries(prismFields.map((k,i)=>[k,c.prism_get(i)])) as Record<typeof prismFields[number],number>,
 tiles:Array.from({length:84},(_,i)=>c.prism_get(100+i))};
}
