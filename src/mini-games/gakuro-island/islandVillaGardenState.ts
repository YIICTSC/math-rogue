import type {IslandPoint} from './engine';

export const VILLA_GARDEN_SIZE=5;
export const VILLA_GARDEN_GATE=Object.freeze({x:2,z:4});
export const VILLA_GARDEN_BENCH=Object.freeze({x:1,z:1});
export const VILLA_GARDEN_PLANTER=Object.freeze({x:2,z:1});
export const VILLA_GARDEN_APPROACH=Object.freeze({x:1,z:2});
export const VILLA_GARDEN_FIXTURES={
 bench:{asset:'models/gakuro-island/outdoor/island-outdoor-cedar-bench.glb',x:1,z:.93,scale:1},
 planter:{asset:'models/gakuro-island/landscape/island-landscape-flower-planter.glb',x:2,z:.979,scale:.92},
} as const;
export type GardenDirection='up'|'right'|'down'|'left';
export type VillaGardenSession=Readonly<{position:Readonly<IslandPoint>;mode:'walking'|'seated'|'reading'}>;
export type VillaGardenAction={kind:'move';direction:GardenDirection}|{kind:'sit'|'read'|'stand'};
const DELTAS={up:[0,-1],right:[1,0],down:[0,1],left:[-1,0]} as const;
export const sameVillaGardenPoint=(a:Readonly<IslandPoint>,b:Readonly<IslandPoint>)=>a.x===b.x&&a.z===b.z;
export const openVillaGarden=():VillaGardenSession=>({position:{...VILLA_GARDEN_GATE},mode:'walking'});
export function canWalkVillaGarden(p:Readonly<IslandPoint>):boolean{
 return Number.isInteger(p.x)&&Number.isInteger(p.z)&&p.x>=0&&p.z>=0&&p.x<VILLA_GARDEN_SIZE&&p.z<VILLA_GARDEN_SIZE&&
  !sameVillaGardenPoint(p,VILLA_GARDEN_BENCH)&&!sameVillaGardenPoint(p,VILLA_GARDEN_PLANTER);
}
export function useVillaGarden(s:VillaGardenSession,action:VillaGardenAction):VillaGardenSession{
 if(!canWalkVillaGarden(s.position))return s;
 if(action.kind==='move'){
  if(s.mode!=='walking'||!Object.hasOwn(DELTAS,action.direction))return s;
  const [dx,dz]=DELTAS[action.direction],p={x:s.position.x+dx,z:s.position.z+dz};
  return canWalkVillaGarden(p)?{...s,position:p}:s;
 }
 if(!sameVillaGardenPoint(s.position,VILLA_GARDEN_APPROACH))return s;
 if(action.kind==='sit'&&s.mode==='walking')return {...s,mode:'seated'};
 if(action.kind==='read'&&s.mode==='seated')return {...s,mode:'reading'};
 if(action.kind==='stand'&&s.mode!=='walking')return {...s,mode:'walking'};
 return s;
}
