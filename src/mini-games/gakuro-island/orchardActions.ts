import {canWalk,getConditions,getIslandForState,INVENTORY_LIMIT,type IslandPoint,type IslandState} from './engine';
import {freePositionAllowed,movementCell} from './freeMovement';
import {FRUIT,ORCHARD_COUNTER,ORCHARD_SITES,fruitStage,isFruit,parseOrchard,type Fruit,type Orchard} from './orchardData';

const distance=(a:IslandPoint,b:IslandPoint)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
export const orchardWalkable=(p:IslandPoint)=>Number.isInteger(p.x)&&Number.isInteger(p.z)&&p.x>=0&&p.z>=0&&p.x<7&&p.z<7&&
 distance(p,ORCHARD_COUNTER)!==0&&!ORCHARD_SITES.some(s=>distance(p,s)===0);
export const orchardNearby=(p:IslandPoint,target:IslandPoint)=>freePositionAllowed(p,orchardWalkable)&&distance(movementCell(p),target)===1;
export function orchardEntrance(s:IslandState){
 const world=getIslandForState(s),hall=world.entities.find(e=>e.id==='hall');
 return Boolean(hall&&!s.bambooExpedition.active&&canWalk(world,s.position)&&distance(hall,s.position)===1);
}
export type OrchardAction={kind:'buy'|'propagate';fruit:Fruit;day:number}|{kind:'plant';site:number;fruit:Fruit;day:number}|{kind:'water'|'harvest'|'clear';site:number;day:number};
export type OrchardCode='unavailable'|'far'|'money'|'stock'|'space'|'tool'|'wait'|'done'|'stale'|'save-failed';
export function tendOrchard(s:IslandState,p:IslandPoint,a:OrchardAction):{code:OrchardCode;state?:IslandState}{
 const {day}=getConditions(s);
 if(!orchardEntrance(s)||day!==a.day||day<1||day>100_000||
  s.orchard&&(!parseOrchard(s.orchard)||s.orchard.maxDay>day))return {code:'unavailable'};
 const target='site'in a&&Number.isInteger(a.site)?ORCHARD_SITES[a.site]:!('site'in a)?ORCHARD_COUNTER:undefined;
 if(!target||!orchardNearby(p,target))return {code:'far'};
 const trees={...s.orchard?.trees},inventory={...s.inventory};let coins=s.coins;
 if(a.kind==='buy'||a.kind==='propagate'){
  if(!isFruit(a.fruit))return {code:'unavailable'};
  const f=FRUIT[a.fruit];
  if(inventory[f.sapling]>=INVENTORY_LIMIT)return {code:'space'};
  if(a.kind==='buy'){if(coins<f.cost)return {code:'money'};coins-=f.cost;}
  else{if(inventory[a.fruit]<2)return {code:'stock'};inventory[a.fruit]-=2;}
  inventory[f.sapling]++;
 }else if('site'in a){
  const t=trees[a.site];
  if(a.kind==='plant'){
   if(t||!isFruit(a.fruit))return {code:'unavailable'};
   const key=FRUIT[a.fruit].sapling;
   if(inventory[key]<1)return {code:'stock'};
   inventory[key]--;trees[a.site]={fruit:a.fruit,planted:day,watered:0,lastWater:0,harvested:0};
  }else if(!t)return {code:'unavailable'};
  else if(a.kind==='water'){
   if(!inventory.wateringCan)return {code:'tool'};
   if(t.watered>=2||t.lastWater>=day)return {code:'wait'};
   trees[a.site]={...t,watered:t.watered+1,lastWater:day};
  }else if(a.kind==='harvest'){
   if(fruitStage(t,day)!=='ripe')return {code:'wait'};
   if(inventory[t.fruit]>INVENTORY_LIMIT-3)return {code:'space'};
   inventory[t.fruit]+=3;trees[a.site]={...t,harvested:day};
  }else if(a.kind==='clear')delete trees[a.site];
  else return {code:'unavailable'};
 }else return {code:'unavailable'};
 const orchard:Orchard={version:1,maxDay:day,trees};
 return {code:'done',state:{...s,inventory,coins,orchard}};
}
