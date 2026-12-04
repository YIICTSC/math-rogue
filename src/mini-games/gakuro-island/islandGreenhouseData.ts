import type {IslandPoint} from './engine';
import {CROP_CATALOG,type CropId,type FarmPlant} from './farmCatalog';
import type {BedLedger} from './farmBed';

export const GREENHOUSE_COST={wood:6,stone:4,coins:40,energy:1} as const;
export const GREENHOUSE_SIZE={width:7,height:6} as const;
export const GREENHOUSE_ENTRY=Object.freeze({x:3,z:5});
export const GREENHOUSE_BEDS=[
 {id:'north-west',x:1,z:1},{id:'north-east',x:5,z:1},
 {id:'south-west',x:1,z:3},{id:'south-east',x:5,z:3},
] as const;
export type GreenhouseBedId=(typeof GREENHOUSE_BEDS)[number]['id'];
export type IslandGreenhouse=Readonly<BedLedger&{version:1}>;
const object=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
const count=(n:unknown,max=100_000):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0&&n<=max;
export function parseIslandGreenhouse(raw:unknown):IslandGreenhouse|undefined{
 if(!object(raw)||raw.version!==1||!count(raw.day)||raw.day<1||!object(raw.plants)||!object(raw.watered))return;
 const plants:Record<string,FarmPlant>={},watered:Record<string,number>={};
 let day=raw.day;
 for(const {id} of GREENHOUSE_BEDS){
  const input=Object.hasOwn(raw.plants,id)?raw.plants[id]:undefined;
  if(object(input)&&typeof input.crop==='string'&&Object.hasOwn(CROP_CATALOG,input.crop)){
   const crop=input.crop as CropId,{plantedDay,lastWaterDay,waterings}=input;
   if(count(plantedDay)&&plantedDay>=1&&count(lastWaterDay)&&count(waterings,CROP_CATALOG[crop].wateringDays)&&
      (waterings===0?lastWaterDay===0:lastWaterDay-plantedDay+1>=waterings)){
    plants[id]={crop,plantedDay,lastWaterDay,waterings};day=Math.max(day,plantedDay,lastWaterDay);
   }
  }
  const last=Object.hasOwn(raw.watered,id)?raw.watered[id]:undefined;
  const wet=Math.max(count(last)?last:0,plants[id]?.lastWaterDay??0);
  if(wet){watered[id]=wet;day=Math.max(day,wet);}
 }
 return {version:1,day,plants,watered};
}
export function sameGreenhouse(a:IslandGreenhouse|undefined,b:IslandGreenhouse|undefined):boolean{
 const x=parseIslandGreenhouse(a),y=parseIslandGreenhouse(b);
 return (a===undefined)===(b===undefined)&&JSON.stringify(x??null)===JSON.stringify(y??null);
}
export function greenhouseWalkable(p:IslandPoint){
 return Number.isInteger(p.x)&&Number.isInteger(p.z)&&p.x>=0&&p.z>=0&&p.x<GREENHOUSE_SIZE.width&&p.z<GREENHOUSE_SIZE.height&&
  !GREENHOUSE_BEDS.some(b=>b.x===p.x&&b.z===p.z);
}
export function greenhouseNearby(p:IslandPoint){
 return greenhouseWalkable(p)?GREENHOUSE_BEDS.filter(b=>Math.abs(b.x-p.x)+Math.abs(b.z-p.z)===1):[];
}
