import {rivalHall} from './fieldFacilities'

export const schoolDoorwaySites={
 lab:[2,2],
 shop:[6,2],
} as const

/** The mesh's south face opens into the marker's own logical tile. */
export const schoolDoorOffsetY=-.23

export const circuitDoorOffsetY=-.101
export const thermalDoorOffsetY=.093

type Site=readonly [number,number]
type Location={x:number;y:number;region:string;active:boolean}

/**
 * Only a real, adjacent 3D movement step into a front threshold opens an
 * interior. Loading the threshold, returning from inside, walking behind it
 * or just enabling 3D at that spot must not trigger an entry.
 */
export function schoolDoorwayOnStep(from:Location|undefined,to:Location,research:{circuit:Site;thermal:Site}){
 if(!from?.active||!to.active||from.region!==to.region||Math.abs(from.x-to.x)>1)return undefined
 const is=(site:Site)=>to.x===site[0]&&to.y===site[1]
 const south=from.y===to.y+1,north=from.y===to.y-1
 if(to.region==='school'&&south){
  if(is(schoolDoorwaySites.lab))return 'lab'
  if(is(schoolDoorwaySites.shop))return 'shop'
 }
 if(to.region==='school'&&north&&is([rivalHall.x,rivalHall.y]))return 'rival'
 if(to.region==='city'&&south&&is(research.circuit))return 'circuit'
 // The observation station is on the south side of the road, facing north.
 if(to.region==='volcano'&&north&&is(research.thermal))return 'thermal'
 return undefined
}
