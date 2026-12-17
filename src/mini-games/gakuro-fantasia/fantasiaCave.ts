// Bits 0/1 record the two independent sluices. 4 is a terminal souvenir,
// not a count: the pearl itself and the claim flag are one atomic save field.
export type CaveStage = 0 | 1 | 2 | 3 | 4;
type Point = Readonly<{ x: number; z: number }>;
export const CAVE_POINTS = {
  west: { x:-4, z:4 },
  east: { x:4, z:4 },
  reward: { x:0, z:-8 },
} as const;

export function isCaveStage(value: unknown): value is CaveStage {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 4;
}
export function normalizeCaveStage(value: unknown): CaveStage {
  return isCaveStage(value) ? value : 0;
}

export function caveAction(stage: CaveStage, position: Point): keyof typeof CAVE_POINTS | null {
  if (!isCaveStage(stage) || stage === 4) return null;
  const near = (p: Point) => Math.hypot(position.x - p.x, position.z - p.z) <= 2.4;
  if (stage === 3) return near(CAVE_POINTS.reward) ? 'reward' : null;
  if (!(stage & 1) && near(CAVE_POINTS.west)) return 'west';
  if (!(stage & 2) && near(CAVE_POINTS.east)) return 'east';
  return null;
}

export function advanceCave(stage: CaveStage, position: Point): CaveStage {
  switch (caveAction(stage, position)) {
    case 'west': return stage === 2 ? 3 : 1;
    case 'east': return stage === 1 ? 3 : 2;
    case 'reward': return 4;
    default: return stage;
  }
}
