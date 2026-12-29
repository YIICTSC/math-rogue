import type {Biome} from './content';
import {propFor} from './plot';

/** Art-only variations on existing blocked terrain cells. It never changes a
 * field's available cells, movement, resource type, or a save's seeded world. */
const NATURAL_IDS={
 academy:[40,40,40,40,10000080,10000256,20000080,40],
 grove:[40,10000252,10000252,10000080,10000256,40,20000120,20000132,20000172,20000192],
 coast:[10000300,10000300,10000300,10000300,20000084,10000300,20000112,10000300],
 alpine:[10000276,10000276,10000276,10000276,20000084,20000140,20000156,10000284,10000276],
 ember:[10000280,10000280,10000280,20000084,10000280,20000088,20000116,10000280],
 sky:[10000284,10000284,10000284,10000252,10000256,20000084,20000136,20000144,20000148],
} as const satisfies Record<Biome,readonly number[]>;
export const trailSceneryIds=(biome:Biome)=>NATURAL_IDS[biome];
export function trailScenery(biome:Biome,tx:number,ty:number,cell:number){
 const types=NATURAL_IDS[biome];
 const seed=(Math.imul(cell+31,1103515245)^Math.imul(tx+127,374761393)^Math.imul(ty-93,668265263))>>>0;
 // Preserve recognizable regional silhouettes near the original starting
 // landmarks and vary the larger outskirts without a new random-state draw.
 const old=biome==='alpine'?10000276:biome==='coast'?10000300:biome==='ember'?10000280:biome==='sky'?10000284:biome==='grove'&&cell===19?10000292:40;
 const id=cell<25?old:types[(seed>>>16)%types.length];
 const p=propFor(id)??propFor(40)!;
 const orientation=cell%4,frame=p.order?.[orientation]??orientation;
 const anchor=p.anchorByDirection?.[frame]??p.anchor??[.5,1-11/p.size];
 // Similar orientation-specific contact to the placed garden furnishing.
 // Large trees are dominant; the smaller natural features occupy existing
 // obstacle cells, rather than masquerading as walkable decorations.
 const size=id===40?106:Math.min(112,p.size);
 return {id,file:p.file,frame,size,anchorX:anchor[0],anchorY:anchor[1]};
}
