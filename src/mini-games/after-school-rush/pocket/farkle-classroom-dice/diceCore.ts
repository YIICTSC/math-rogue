export const DICE_LEVELS=6, DICE_TRIAL_SECONDS=18;
export type DiceCore={dk_begin:(level:number,trial:number)=>void;dk_tick:(edge:number)=>void;dk_get:(field:number)=>number;dk_score:(dice:number,strict:number)=>number};
export const enum P { Roll,Pick,Banked,Blank,Clear,Miss }
export async function loadDice(url:string,signal:AbortSignal):Promise<DiceCore>{
 const res=await fetch(url,{signal});
 if(!res.ok)throw Error('Dice core unavailable');
 const mod=await WebAssembly.compile(await res.arrayBuffer());
 if(WebAssembly.Module.imports(mod).length)throw Error('Invalid dice core import');
 const e=await WebAssembly.instantiate(mod);
 const core=e.exports as unknown as DiceCore;
 if(![core.dk_begin,core.dk_tick,core.dk_get,core.dk_score].every(v=>typeof v==='function'))throw Error('Invalid dice core API');
 return core;
}
export function diceFrame(core:DiceCore){
 const v=Array.from({length:22},(_,i)=>core.dk_get(i));
 return {phase:v[0],brief:v[1],level:v[2],round:v[3],turns:v[4],cursor:v[5],bits:v[6],held:v[7],used:v[8],preview:v[9],
  carry:v[10],score:v[11],goal:v[12],age:v[13],limit:v[14],qualified:v[15],cue:v[16],event:v[17],last:v[18],hot:v[19],beat:v[20],canBank:v[21]};
}
export type DiceFrame=ReturnType<typeof diceFrame>;
