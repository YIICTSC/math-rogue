import type { Block } from './world.ts';

export const CLASSROOM_WIDTH = 1540;
export const CLASSROOM_FLOOR = 392;
export const CLASSROOM_SWITCHES = [
  { x:244, y:CLASSROOM_FLOOR },
  { x:668, y:CLASSROOM_FLOOR },
] as const;
export const CLASSROOM_NOTEBOOK = { x:1268, y:CLASSROOM_FLOOR };
export const CLASSROOM_DESKS: readonly Block[] = [[333,338,110,15],[427,309,105,16]];
export const CLASSROOM_WRECKAGE: readonly Block[] = [[810,341,105,16],[923,302,146,14]];
export const CLASSROOM_WEST_VEIL: Block = [520,0,22,468];
export const CLASSROOM_EAST_VEIL: Block = [1069,0,22,468];
export type ClassroomPhase = 'ruin' | 'dusk';
