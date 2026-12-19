import {newChronicleProgress} from './save.ts';
import type {Point} from './world.ts';

/** A transient route in the original hall; it does not add an atlas room or a save field. */
export const PROLOGUE_BENCH=[232,254,64,11] as const;
export type PrologueStep='move'|'jump'|'inspect'|'done';
type Feet=Point&{grounded:boolean};
const onBench=(feet:Feet)=>feet.grounded&&feet.y===PROLOGUE_BENCH[1]&&
  feet.x>=PROLOGUE_BENCH[0]+7&&feet.x<=PROLOGUE_BENCH[0]+PROLOGUE_BENCH[2]-7;
export const prologueProgress=()=>newChronicleProgress();
export const prologueCanInspect=(step:PrologueStep,feet:Feet)=>step==='inspect'&&onBench(feet);
export function advancePrologue(step:PrologueStep,feet:Feet,inspect:boolean):PrologueStep{
  if(step==='move'&&feet.x>=185)return 'jump';
  if(step==='jump'&&onBench(feet))return 'inspect';
  if(inspect&&prologueCanInspect(step,feet))return 'done';
  return step;
}
