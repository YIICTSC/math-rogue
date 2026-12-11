import {getConditions,INVENTORY_LIMIT,type IslandPoint,type IslandState} from './engine';
import {freePositionAllowed,movementCell} from './freeMovement';
import {orchardEntrance} from './orchardActions';
import {BASE_COLORS,FLOWER_POTS,GARDEN_PRICE,GARDEN_GROWTH_DAYS,GARDEN_SHRUB_PRICE,SHRUB_SEASONS,isShrub,shrubBloomed,gardenKey,isSpecies,parseFlowerGarden,type BaseColor,type FlowerGarden,type GardenColor,type GardenPlant,type GardenSpecies,type GardenShrubId} from './flowerGardenData';

const dist=(a:IslandPoint,b:IslandPoint)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
export const gardenWalkable=(p:IslandPoint)=>Number.isInteger(p.x)&&Number.isInteger(p.z)&&p.x>=0&&p.x<7&&p.z>=0&&p.z<7&&!FLOWER_POTS.some(k=>dist(k,p)===0);
export const gardenNearby=(p:IslandPoint)=>freePositionAllowed(p,gardenWalkable)?FLOWER_POTS.flatMap((k,i)=>dist(k,movementCell(p))===1?[i]:[]):[];
export function flowerBloomed(p:GardenPlant,day:number){return p.firstWater>0&&day-p.firstWater>=GARDEN_GROWTH_DAYS[p.species];}
export function gardenPreview(g:FlowerGarden|undefined,site:number,day:number){
 if(!Number.isInteger(site)||!FLOWER_POTS[site]||g?.plants[site]||g?.shrubs?.[site])return [];
 const p=FLOWER_POTS[site],byPoint=(x:number,z:number)=>FLOWER_POTS.findIndex(k=>k.x===x&&k.z===z);
 const pairs=[[byPoint(p.x-2,p.z),byPoint(p.x+2,p.z)],[byPoint(p.x,p.z-2),byPoint(p.x,p.z+2)]];
 return pairs.flatMap(([a,b])=>{
  const l=g?.plants[a],r=g?.plants[b];
  if(!l||!r||l.species!==r.species||!flowerBloomed(l,day)||!flowerBloomed(r,day))return [];
  const colors=[l.color,r.color].sort().join(':');
  const child:GardenColor|undefined=colors==='red:white'?'pink':colors==='red:yellow'?'orange':colors==='orange:pink'?'violet':undefined;
  return child?[{a,b,species:l.species,child,ready:l.watered===day&&r.watered===day}]:[];
 });
}
export type GardenAction=({kind:'plant';species:GardenSpecies;color:BaseColor}|{kind:'plant-shrub';species:GardenShrubId}|{kind:'water'|'remove'|'harvest'|'observe-shrub'}|{kind:'cross';a:number;b:number;species:GardenSpecies;child:GardenColor})&{day:number;site:number};
export type GardenResult='stamped'|'harvested'|'done'|'unavailable'|'far'|'tool'|'money'|'full'|'wait'|'stale'|'save-failed';
export function workFlowerGarden(s:IslandState,p:IslandPoint,a:GardenAction):{code:GardenResult;state?:IslandState}{
 const {day,season}=getConditions(s);
 if(!orchardEntrance(s)||a.day!==day||day<1||day>100_000||s.flowerGarden&&(!parseFlowerGarden(s.flowerGarden)||day<s.flowerGarden.maxDay))return {code:'unavailable'};
 if(!gardenNearby(p).includes(a.site))return {code:'far'};
 const plants={...s.flowerGarden?.plants},discovered=new Set(s.flowerGarden?.discovered??[]),here=plants[a.site];
 const shrubs={...s.flowerGarden?.shrubs},shrub=shrubs[a.site];
 const stamps=new Set(s.flowerGarden?.stamps);
 let coins=s.coins,inventory=s.inventory,code:GardenResult='done';
 if(a.kind==='plant-shrub'){
  if(here||shrub||!isShrub(a.species))return {code:'unavailable'};
  if(s.coins<GARDEN_SHRUB_PRICE)return {code:'money'};
  coins-=GARDEN_SHRUB_PRICE;
  shrubs[a.site]={species:a.species,planted:day,firstWater:0,watered:0};
 }else if(a.kind==='observe-shrub'){
  if(!shrub||!shrubBloomed(shrub,day,season)||stamps.has(season))return {code:'wait'};
  stamps.add(season);code='stamped';
 }else if(a.kind==='plant'){
  if(here||shrub||!isSpecies(a.species)||!BASE_COLORS.includes(a.color))return {code:'unavailable'};
  if(s.coins<GARDEN_PRICE)return {code:'money'};
  coins-=GARDEN_PRICE;
  plants[a.site]={species:a.species,color:a.color,planted:day,watered:0,firstWater:0,parent:false};
 }else if(a.kind==='water'){
  if(!here&&!shrub)return {code:'unavailable'};
  if(!s.inventory.wateringCan)return {code:'tool'};
  if(shrub){
   if(shrub.watered===day)return {code:'wait'};
   shrubs[a.site]={...shrub,watered:day,firstWater:shrub.firstWater||day};
  }else{
   if(here.watered===day)return {code:'wait'};
   plants[a.site]={...here,watered:day,firstWater:here.firstWater||day};
   // A mature flower can be rewatered for crossing without a second discovery.
   if(flowerBloomed(plants[a.site],day))discovered.add(gardenKey(here.species,here.color));
  }
 }else if(a.kind==='harvest'){
  if(!here)return {code:'unavailable'};
  if(!flowerBloomed(here,day))return {code:'wait'};
  if(s.inventory.flower>=INVENTORY_LIMIT)return {code:'full'};
  inventory={...s.inventory,flower:s.inventory.flower+1};
  discovered.add(gardenKey(here.species,here.color));
  delete plants[a.site];code='harvested';
 }else if(a.kind==='remove'){
  if(!here&&!shrub)return {code:'unavailable'};
  if(here&&flowerBloomed(here,day))discovered.add(gardenKey(here.species,here.color));
  delete plants[a.site];delete shrubs[a.site];
 }else if(a.kind==='cross'){
  const cross=gardenPreview(s.flowerGarden,a.site,day).find(c=>c.a===a.a&&c.b===a.b&&c.species===a.species&&c.child===a.child);
  if(!cross)return {code:'unavailable'};
  if(!cross.ready)return {code:'wait'};
  plants[a.site]={species:cross.species,color:cross.child,planted:day,watered:0,firstWater:0,parent:true};
  for(const i of [cross.a,cross.b]){
   const parent=plants[i];discovered.add(gardenKey(parent.species,parent.color));
  }
 }else return {code:'unavailable'};
 const flowerGarden:FlowerGarden={version:1,maxDay:day,plants,discovered:[...discovered].sort(),
  ...(Object.keys(shrubs).length?{shrubs}:{}),...(stamps.size?{stamps:SHRUB_SEASONS.filter(s=>stamps.has(s))}:{})};
 return {code,state:{...s,coins,inventory,flowerGarden}};
}
