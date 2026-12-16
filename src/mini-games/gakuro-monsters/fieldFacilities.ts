import type {Region} from './biology'

type Facade = Readonly<{x:number;y:number;offset:number;width:number;depth:number}>
const zToCell=Math.sqrt(.75)
export const rivalHall = {x:2,y:8,offset:.65,width:1.59,depth:.96} as const
const facades:Readonly<Partial<Record<Region,readonly Facade[]>>> = {
 school:[{x:2,y:2,offset:-.67,width:2.39,depth:.98},{x:6,y:2,offset:-.67,width:1.47,depth:.98},
  {x:12,y:2,offset:-.67,width:2.5,depth:.98},rivalHall],
 water:[{x:12,y:2,offset:-.64,width:1.61,depth:.91},{x:7,y:5,offset:-.72,width:1.08,depth:.42}],
 mine:[{x:12,y:2,offset:-.60,width:1.55,depth:.99},{x:7,y:4,offset:-.53,width:1.39,depth:.52}],
 city:[{x:12,y:2,offset:-.65,width:1.84,depth:1.11},{x:7,y:5,offset:-.61,width:1.52,depth:1.07}],
 volcano:[{x:12,y:1,offset:-.50,width:1.54,depth:.81},{x:7,y:6,offset:.49,width:1.39,depth:.88}],
 snow:[{x:12,y:1,offset:-.55,width:1.51,depth:.85},{x:7,y:3,offset:-.67,width:1.39,depth:.64}],
 stars:[{x:11,y:1,offset:-.48,width:1.46,depth:.88}],
 dragon:[{x:12,y:2,offset:-.51,width:1.52,depth:.95}],
}

/** Solid above-ground footprints behind the walkable approach tile.
 * Ruins with low floor carvings are intentionally not treated as walls.
 * Depth is authored in world units, while movement uses normalized map cells.
 */
export function facilityPenetration(region:Region,x:number,y:number,radius=0){
 let depth=0
 for(const site of facades[region]??[]){
  const dx=site.width*.5+radius-Math.abs(x-site.x)
  const dy=site.depth*.5*zToCell+radius-Math.abs(y-site.y-site.offset)
  depth=Math.max(depth,Math.min(dx,dy))
 }
 return depth
}

export function facilityWalkEdge(region:Region,from:{x:number;y:number},to:{x:number;y:number}){
 // Pathfinding samples a complete cell edge, not merely its endpoint. This
 // prevents click-to-walk from crossing the slim corner of a visible wall.
 let previous=facilityPenetration(region,from.x,from.y)
 for(let i=1;i<=8;i++){
  const t=i/8,inside=facilityPenetration(region,from.x+(to.x-from.x)*t,from.y+(to.y-from.y)*t)
  if(inside>previous+.001)return false
  previous=inside
 }
 return true
}
