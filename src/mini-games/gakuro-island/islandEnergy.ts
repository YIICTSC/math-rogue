export const STARTING_ISLAND_ENERGY=20;
export const ENERGY_PER_ANSWER=3;
export const ENERGY_PER_ACTION=1;
export function readIslandEnergy(value:unknown):number {
 return typeof value==='number'&&Number.isSafeInteger(value)&&value>=0?value:STARTING_ISLAND_ENERGY;
}
export function refillIslandEnergy<T extends {energy:number}>(state:T):T {
 return {...state,energy:Math.min(Number.MAX_SAFE_INTEGER,state.energy+ENERGY_PER_ANSWER)};
}
export function spendIslandEnergy<T extends {energy:number}>(state:T):T|null {
 if(state.energy<ENERGY_PER_ACTION)return null;
 return {...state,energy:state.energy-ENERGY_PER_ACTION};
}
