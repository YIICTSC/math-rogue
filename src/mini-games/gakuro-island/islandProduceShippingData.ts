import {CROP_IDS,type CropId} from './farmCatalog';
export const MAX_PRODUCE_PARCEL_REVISION=1_000_000;
export type ProduceParcel=Readonly<{revision:number;crop:CropId;day:number;status:'pending'}>|
 Readonly<{revision:number;crop:CropId;day:number;status:'paid'|'recalled';closedDay:number}>;
export const isShippableCrop=(value:unknown):value is CropId=>CROP_IDS.some(crop=>value===crop);
export function isProduceShippingDay(value:unknown):value is number{
 return typeof value==='number'&&Number.isSafeInteger(value)&&value>=1&&value<=70_000;
}
export function parseProduceParcel(value:unknown):ProduceParcel|undefined{
 if(!value||typeof value!=='object'||Array.isArray(value))return undefined;
 const v=value as Record<string,unknown>,{revision,crop,day,status,closedDay}=v;
 if(typeof revision!=='number'||!Number.isSafeInteger(revision)||revision<1||revision>MAX_PRODUCE_PARCEL_REVISION||
    !isShippableCrop(crop)||!isProduceShippingDay(day))return undefined;
 if(status==='pending')return {revision,crop,day,status};
 if(!isProduceShippingDay(closedDay))return undefined;
 if(status==='paid'&&closedDay>day||status==='recalled'&&closedDay===day)return {revision,crop,day,status,closedDay};
 return undefined;
}
export function sameProduceParcel(a:ProduceParcel|undefined,b:ProduceParcel|undefined):boolean{
 return a===b||Boolean(a&&b&&a.revision===b.revision&&a.crop===b.crop&&a.day===b.day&&a.status===b.status&&
   (a.status==='pending'?'':a.closedDay)===(b.status==='pending'?'':b.closedDay));
}
