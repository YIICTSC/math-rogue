import {newChronicleProgress} from './save.ts';
import {ROOMS,type Point} from './world.ts';

/** A transient route in the original hall; it does not add an atlas room or a save field. */
export type PrologueStep='move'|'jump'|'land'|'inspect'|'done';
type Feet=Point&{grounded:boolean};
export const prologueProgress=()=>newChronicleProgress();
export const prologueCanInspect=(step:PrologueStep,feet:Feet)=>step==='inspect'&&feet.grounded;
export function advancePrologue(step:PrologueStep,feet:Feet,inspect:boolean):PrologueStep{
  if(step==='move'&&feet.x>=185)return 'jump';
  // A short jump or a jump with any heading is sufficient. In particular,
  // teaching the action must not require two simultaneous touch inputs.
  if(step==='jump'&&!feet.grounded&&feet.y<ROOMS.hall.floor)return 'land';
  if(step==='land'&&feet.grounded)return 'inspect';
  if(inspect&&prologueCanInspect(step,feet))return 'done';
  return step;
}
