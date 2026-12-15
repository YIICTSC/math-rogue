export const schoolDoorwaySites={
 lab:[2,2],
 shop:[6,2],
} as const

/** The mesh's south face opens into the marker's own logical tile. */
export const schoolDoorOffsetY=-.23

type Location={x:number;y:number;active:boolean}

/**
 * Only a real, adjacent 3D movement step into a front threshold opens an
 * interior. Loading the threshold, returning from inside, walking behind it
 * or just enabling 3D at that spot must not trigger an entry.
 */
export function schoolDoorwayOnStep(from:Location|undefined,to:Location){
 if(!from?.active||!to.active||from.y!==to.y+1||Math.abs(from.x-to.x)>1)return undefined
 if(to.x===schoolDoorwaySites.lab[0]&&to.y===schoolDoorwaySites.lab[1])return 'lab'
 if(to.x===schoolDoorwaySites.shop[0]&&to.y===schoolDoorwaySites.shop[1])return 'shop'
 return undefined
}
