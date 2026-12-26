export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field'|'complete';
export const fields=["phase","stage","age","ready","preview","host","px","py","pv","wind","attempts","marks","tags","flaps","misses","releases","revives","lowHits","equalHits","contacts","score","reason","lastGap","lastDx","lastDy","lastTarget","cool","peakY","hint","markerBits","settles","drift","maxWind","maxAttempts","r0State","r0X","r0Y","r0Vx","r0Vy","r0Life","r0Dir","r0Kind","r0Tags","r0Collected","r0Revived","r0Cool","r1State","r1X","r1Y","r1Vx","r1Vy","r1Life","r1Dir","r1Kind","r1Tags","r1Collected","r1Revived","r1Cool"] as const;
export type TagField=typeof fields[number];
export type TagState=Record<TagField,number>;
export type TagCore={tag_begin(stage:number,short:number,host:number):void;tag_tick(held:number,edge:number):number;tag_get(field:number):number;tag_fields():number};
export async function openTag(url:string,signal:AbortSignal):Promise<TagCore>{
 const response=await fetch(url,{signal});if(!response.ok)throw Error('Air tag core HTTP '+response.status);
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer());const e=instance.exports as unknown as TagCore;
 if(typeof e.tag_begin!=='function'||typeof e.tag_tick!=='function'||typeof e.tag_get!=='function'||e.tag_fields()!==fields.length)throw Error('Invalid air tag core');
 return e;
}
export function readTag(e:TagCore):TagState{return Object.fromEntries(fields.map((name,i)=>[name,e.tag_get(i)])) as TagState;}
export const rival=(s:TagState,i:number,key:string)=>s[('r'+i+key) as TagField]??0;
