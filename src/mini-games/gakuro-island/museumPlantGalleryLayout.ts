import type {IslandPoint,IslandState} from './engine';
import {CROP_IDS,type CropId} from './farmCatalog';
import {freePositionAllowed,limitMoveVector,sweepFreeMovement} from './freeMovement';

export const PLANT_GALLERY_SIZE={width:9,height:9} as const;
export const PLANT_GALLERY_ENTRY={x:4,z:8} as const;
export const PLANT_GALLERY_DESK={x:2,z:7} as const;
export const PLANT_GALLERY_PEDESTALS:readonly (IslandPoint&{id:CropId})[]=CROP_IDS.map((id,i)=>({
 id,...(i===8?{x:4,z:1}:{x:i<4?1:7,z:2+i%4}),
}));

export function plantGalleryWalkable({x,z}:IslandPoint){
 return Number.isInteger(x)&&Number.isInteger(z)&&x>=0&&x<PLANT_GALLERY_SIZE.width&&z>=0&&z<PLANT_GALLERY_SIZE.height&&
  !(x===PLANT_GALLERY_DESK.x&&z===PLANT_GALLERY_DESK.z)&&!PLANT_GALLERY_PEDESTALS.some(p=>p.x===x&&p.z===z);
}

export function plantGalleryHasSpace(point:IslandPoint){
 return Number.isFinite(point.x)&&Number.isFinite(point.z)&&point.x>=-.5&&point.x<PLANT_GALLERY_SIZE.width-.5&&
  point.z>=-.5&&point.z<PLANT_GALLERY_SIZE.height-.5&&freePositionAllowed(point,plantGalleryWalkable);
}

export function moveInPlantGallery(point:IslandPoint,x:number,z:number,deltaSeconds:number){
 if(!plantGalleryHasSpace(point)||!Number.isFinite(deltaSeconds)||deltaSeconds<=0)return point;
 const v=limitMoveVector(x,z),d=Math.min(deltaSeconds,.05)*3.1;
 return sweepFreeMovement(point,v.x*d,v.z*d,plantGalleryWalkable);
}

export type PlantGalleryInteraction={kind:'desk'}|{kind:'exit'}|{kind:'specimen';id:CropId};

export function plantGalleryNearby(point:IslandPoint,donated:IslandState['plantDonations']):PlantGalleryInteraction|null{
 if(!plantGalleryHasSpace(point))return null;
 const distance=(at:IslandPoint)=>Math.hypot(at.x-point.x,at.z-point.z);
 if(distance(PLANT_GALLERY_ENTRY)<=.55)return {kind:'exit'};
 if(distance(PLANT_GALLERY_DESK)<=1.24)return {kind:'desk'};
 let nearest:CropId|undefined,min=1.24;
 for(const station of PLANT_GALLERY_PEDESTALS){
  if(!donated||!Object.hasOwn(donated,station.id)||donated[station.id]!==true)continue;
  const d=distance(station);
  if(d<=min){nearest=station.id;min=d;}
 }
 return nearest?{kind:'specimen',id:nearest}:null;
}
