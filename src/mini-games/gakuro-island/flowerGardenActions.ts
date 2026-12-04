import {getConditions,type IslandPoint,type IslandState} from './engine';
import {freePositionAllowed,movementCell} from './freeMovement';
import {orchardEntrance} from './orchardActions';
import {BASE_COLORS,FLOWER_POTS,GARDEN_PRICE,gardenKey,isSpecies,parseFlowerGarden,type BaseColor,type FlowerGarden,type GardenColor,type GardenPlant,type GardenSpecies} from './flowerGardenData';

const dist=(a:IslandPoint,b:IslandPoint)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
export const gardenWalkable=(p:IslandPoint)=>Number.isInteger(p.x)&&Number.isInteger(p.z)&&p.x>=0&&p.x<7&&p.z>=0&&p.z<7&&!FLOWER_POTS.some(k=>dist(k,p)===0);
export const gardenNearby=(p:IslandPoint)=>freePositionAllowed(p,gardenWalkable)?FLOWER_POTS.flatMap((k,i)=>dist(k,movementCell(p))===1?[i]:[]):[];
export function flowerBloomed(p:GardenPlant,day:number){return p.firstWater>0&&day>p.firstWater;}
export function gardenPreview(g:FlowerGarden|undefined,site:number,day:number){
 if(!Number.isInteger(site)||!FLOWER_POTS[site]||g?.plants[site])return [];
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
export type GardenAction=({kind:'plant';species:GardenSpecies;color:BaseColor}|{kind:'water'|'remove'}|{kind:'cross';a:number;b:number;species:GardenSpecies;child:GardenColor})&{day:number;site:number};
export type GardenResult='done'|'unavailable'|'far'|'tool'|'money'|'wait'|'stale'|'save-failed';
export function workFlowerGarden(s:IslandState,p:IslandPoint,a:GardenAction):{code:GardenResult;state?:IslandState}{
 const {day}=getConditions(s);
 if(!orchardEntrance(s)||a.day!==day||day<1||day>100_000||s.flowerGarden&&(!parseFlowerGarden(s.flowerGarden)||day<s.flowerGarden.maxDay))return {code:'unavailable'};
 if(!gardenNearby(p).includes(a.site))return {code:'far'};
 const plants={...s.flowerGarden?.plants},discovered=new Set(s.flowerGarden?.discovered??[]),here=plants[a.site];
 let coins=s.coins;
 if(a.kind==='plant'){
  if(here||!isSpecies(a.species)||!BASE_COLORS.includes(a.color))return {code:'unavailable'};
  if(s.coins<GARDEN_PRICE)return {code:'money'};
  coins-=GARDEN_PRICE;
  plants[a.site]={species:a.species,color:a.color,planted:day,watered:0,firstWater:0,parent:false};
 }else if(a.kind==='water'){
  if(!here)return {code:'unavailable'};
  if(!s.inventory.wateringCan)return {code:'tool'};
  if(here.watered===day)return {code:'wait'};
  plants[a.site]={...here,watered:day,firstWater:here.firstWater||day};
  // A watered bud can be logged when subsequently seen in bloom. Rewatering
  // a mature flower is part of the crossing action, not a second discovery.
  if(flowerBloomed(plants[a.site],day))discovered.add(gardenKey(here.species,here.color));
 }else if(a.kind==='remove'){
  if(!here)return {code:'unavailable'};
  if(flowerBloomed(here,day))discovered.add(gardenKey(here.species,here.color));
  delete plants[a.site];
 }else if(a.kind==='cross'){
  const cross=gardenPreview(s.flowerGarden,a.site,day).find(c=>c.a===a.a&&c.b===a.b&&c.species===a.species&&c.child===a.child);
  if(!cross)return {code:'unavailable'};
  if(!cross.ready)return {code:'wait'};
  plants[a.site]={species:cross.species,color:cross.child,planted:day,watered:0,firstWater:0,parent:true};
  for(const i of [cross.a,cross.b]){
   const parent=plants[i];discovered.add(gardenKey(parent.species,parent.color));
  }
 }else return {code:'unavailable'};
 const flowerGarden:FlowerGarden={version:1,maxDay:day,plants,discovered:[...discovered].sort()};
 return {code:'done',state:{...s,coins,flowerGarden}};
}
