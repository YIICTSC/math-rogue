import type { Point } from './world.ts';

export const ORRERY_CONSOLES: readonly Point[] = [{x:316,y:385},{x:622,y:224}];
export const STAR_CHART: Point = {x:952,y:151};
export const STAR_TIDE_COLUMNS = [
  {x:430,width:123,top:189,bottom:385},
  {x:681,width:129,top:108,bottom:385},
] as const;

export type StarTide = 0 | 1 | 2;

export function starTideAt(active: StarTide, p: Point) {
  if (!active) return undefined;
  const shaft = STAR_TIDE_COLUMNS[active-1];
  return p.x>=shaft.x && p.x<shaft.x+shaft.width && p.y>=shaft.top && p.y<=shaft.bottom ? shaft : undefined;
}
