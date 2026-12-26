export type DicePalette='original'|'pocket';
export type DiceScene='title'|'levels'|'guide'|'field'|'complete';
export type DiceCore={dice_begin:(stage:number,trial:number,untimed:number)=>void;dice_tick:(input:number)=>number;dice_get:(index:number)=>number;dice_restore_begin:(moves:number,mixed:number)=>number;dice_restore_row:(...args:number[])=>number;dice_restore_finish:()=>number};
export const diceFields=['phase','ticks','level','trial','untimed','left','row','col','load','source','sourcePos','moves','limit','archives','pickups','cancels','rejects','started','score','event','reason','mixed','from','to','legal','active','lastCollapse','resumed','badArchive','badMismatch','badCapacity'] as const;
export type DiceState=Record<typeof diceFields[number],number>&{marks:number[];sizes:number[];piles:number[][];held:number[]};
export type DiceSave={stage:number;moves:number;mixed:number;marks:number[];piles:number[][]};
export async function openDice(url:string,signal:AbortSignal):Promise<DiceCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Dice archive core unavailable');
 const w=await WebAssembly.instantiate(await r.arrayBuffer(),{}),c=w.instance.exports as unknown as DiceCore;
 for(const key of ['dice_begin','dice_tick','dice_get','dice_restore_begin','dice_restore_row','dice_restore_finish'] as const)if(typeof c[key]!=='function')throw Error('Invalid dice core');
 return c;
}
export function readDice(c:DiceCore):DiceState{
 const s=Object.fromEntries(diceFields.map((key,i)=>[key,c.dice_get(i)])) as Record<typeof diceFields[number],number>;
 const sizes=Array.from({length:5},(_,i)=>c.dice_get(37+i));
 return {...s,sizes,marks:Array.from({length:5},(_,i)=>c.dice_get(32+i)),piles:sizes.map((n,i)=>Array.from({length:n},(_,j)=>c.dice_get(42+i*8+j))),held:Array.from({length:s.load},(_,i)=>c.dice_get(82+i))};
}
export function checkpointDice(s:DiceState):DiceSave|null{return s.phase||s.load||!s.moves?null:{stage:s.level,moves:s.moves,mixed:s.mixed,marks:s.marks,piles:s.piles};}
function ints(values:unknown):values is number[]{return Array.isArray(values)&&values.every(n=>Number.isSafeInteger(n));}
export function restoreDice(c:DiceCore,s:unknown,stage:number){
 if(!s||typeof s!=='object')return false;const v=s as Partial<DiceSave>;
 if(v.stage!==stage||!Number.isSafeInteger(v.moves)||!Number.isSafeInteger(v.mixed)||!ints(v.marks)||v.marks.length!==5||!Array.isArray(v.piles)||v.piles.length!==5||!v.piles.every(row=>ints(row)&&row.length<=8))return false;
 if(!c.dice_restore_begin(v.moves!,v.mixed!))return false;
 for(let i=0;i<5;i++){const a=v.piles[i];if(!c.dice_restore_row(i,v.marks[i],a.length,...a,...Array(8-a.length).fill(0)))return false;}
 return !!c.dice_restore_finish();
}
