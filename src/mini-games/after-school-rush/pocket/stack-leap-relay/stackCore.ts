export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field'|'complete';
export const fields=["phase","stage","age","gate","passed","gateX","gateHeight","gateSpeed","delay","alive","lost","launches","supportedJumps","maxAltitude","supportCount","landings","offset","preview","score","reason","host","hint","quota","isolatedMax","lastJump","highestOrigin","ready","r0X","r0Feet","r0V","r0Support","r0Alive","r0Origin","r0Clears","r0Kind","r1X","r1Feet","r1V","r1Support","r1Alive","r1Origin","r1Clears","r1Kind","r2X","r2Feet","r2V","r2Support","r2Alive","r2Origin","r2Clears","r2Kind","r3X","r3Feet","r3V","r3Support","r3Alive","r3Origin","r3Clears","r3Kind"] as const;
export type StackField=typeof fields[number];
export type StackState=Record<StackField,number>;
export type StackCore={stack_begin(stage:number,short:number,host:number):void;stack_tick(held:number,edge:number):number;stack_get(field:number):number;stack_fields():number};
export async function openStack(url:string,signal:AbortSignal):Promise<StackCore>{
 const response=await fetch(url,{signal});if(!response.ok)throw Error('Stack core HTTP '+response.status);
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer());const e=instance.exports as unknown as StackCore;
 if(typeof e.stack_begin!=='function'||typeof e.stack_tick!=='function'||typeof e.stack_get!=='function'||e.stack_fields()!==fields.length)throw Error('Invalid stack core');
 return e;
}
export function readStack(e:StackCore):StackState{return Object.fromEntries(fields.map((name,i)=>[name,e.stack_get(i)])) as StackState;}
export const bot=(s:StackState,i:number,key:string)=>s[('r'+i+key) as StackField]??0;
