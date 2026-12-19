export const POCKETCHI_HZ=15;
export const enum PetPhase { Title, Home, Meal, Approach, Aim, Feedback, Clash, Report, Rest, Journey, Confirm }
export const enum PetResult { None, Miss, Hit, Won, Lost, Grew, Fed }
export type PetCore={
 pet_reset(seed:number):void;pet_restore(seed:number,level:number,hp:number,distance:number,enemy:number,wins:number):number;
 pet_tick(mask:number):void;pet_read(index:number):number;pet_release():void;
};
export type PetPalette='original'|'pocket';
export type PetScreen={
 phase:PetPhase;hp:number;cap:number;level:number;distance:number;enemyHp:number;cursor:number;targets:number;frames:number;result:PetResult;
 wins:number;info:number;stamp:number;enemy:number;time:number;seed:number;medicine:boolean;hasSave:boolean;
};
export function readPocketchi(c:PetCore):PetScreen{
 const r=c.pet_read;
 return {phase:r(0),hp:r(1),cap:r(2),level:r(3),distance:r(4),enemyHp:r(5),cursor:r(6),targets:r(7),frames:r(8),result:r(9),
   wins:r(10),info:r(11),stamp:r(12),enemy:r(13),time:r(14),seed:r(15)>>>0,medicine:!!r(16),hasSave:!!r(17)};
}
export async function loadPocketchi(url:string,signal?:AbortSignal):Promise<PetCore>{
 const r=await fetch(url,{signal});
 if(!r.ok)throw new Error('Care rules unavailable.');
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer(),{});
 const core=instance.exports as unknown as PetCore;
 for(const v of [core.pet_reset,core.pet_restore,core.pet_tick,core.pet_read,core.pet_release])if(typeof v!=='function')throw new Error('Unexpected care rules.');
 return core;
}
