/**
 * The 2×2 standing hero atlas uses NE/back-right, SE/front-right,
 * SW/front-left, NW/back-left. The 4×4 walking atlas has the same order
 * down its rows. For the local quarter-view projection (x-y,x+y), the
 * world directions north/east/south/west therefore map directly to 0..3.
 */
export type QuarterHeroFacing=0|1|2|3;
export function quarterHeroFacing(direction:number):QuarterHeroFacing{
 return direction===0?0:direction===1?1:direction===2?2:3;
}
export function quarterHeroScreenFacing(dx:number,dy:number):QuarterHeroFacing|undefined{
 return dx>0?dy<0?0:1:dx<0?dy>0?2:3:undefined;
}
export function quarterHeroFrame(facing:QuarterHeroFacing):string{
 return `${facing%2} ${Math.floor(facing/2)} 1 1`;
}
