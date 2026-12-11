import {isBlankDesign,islandDesignCanvasKey,parseIslandDesign,validDesignPixels,type DesignIdentity} from './islandDesignCanvasData';
import {LOOK_IDS,type Look} from './islandClothesData';

export const WEARABLE_TARGETS=[...LOOK_IDS,'umbrella'] as const;
export type WearableTarget=typeof WEARABLE_TARGETS[number];
export type WearableDesigns=Readonly<{patterns:Readonly<Partial<Record<WearableTarget,string>>>;umbrellaOpen:boolean}>;
export type WearableRecord=Readonly<{code:'empty'|'loaded'|'damaged'|'unavailable';raw:string|null;designs:WearableDesigns}>;
export type WearableAction={kind:'apply';target:WearableTarget;expectedDesign:string|null}|
 {kind:'remove';target:WearableTarget}|{kind:'umbrella';open:boolean};
export type WearableResult={code:'applied'|'removed'|'opened'|'closed';record:WearableRecord}|{code:'no-design'|'stale'|'damaged'|'unavailable'|'save-failed'};
export const WEARABLE_EVENT='island-wearable-design-changed';
const EMPTY=Object.freeze({patterns:Object.freeze({}),umbrellaOpen:false});
const MAX_BYTES=16640;
type Store=Pick<Storage,'getItem'|'setItem'>;
const validIdentity=(id:DesignIdentity)=>(id.mode==='real'||id.mode==='play')&&typeof id.seed==='string'&&id.seed.length>0&&id.seed.length<=128&&Number.isSafeInteger(id.createdAt)&&id.createdAt>=0;
export const wearableKey=(id:DesignIdentity)=>'gakuro-island:wearable-design:v1:'+encodeURIComponent(JSON.stringify([id.mode,id.seed,id.createdAt]));
export function parseWearableDesigns(raw:string):WearableDesigns|null{
 if(raw.length>MAX_BYTES)return null;
 try{
  const row=JSON.parse(raw);
  if(row?.version!==1||typeof row.umbrellaOpen!=='boolean'||!row.patterns||typeof row.patterns!=='object'||Array.isArray(row.patterns)||
     Object.keys(row.patterns).some(k=>!(WEARABLE_TARGETS as readonly string[]).includes(k)))return null;
  const patterns:Partial<Record<WearableTarget,string>>={};
  for(const target of WEARABLE_TARGETS){
   if(!Object.hasOwn(row.patterns,target))continue;
   const p:unknown=row.patterns[target];
   if(!validDesignPixels(p)||isBlankDesign(p))return null;
   patterns[target]=p;
  }
  return {patterns,umbrellaOpen:row.umbrellaOpen};
 }catch{return null;}
}
export function loadWearableDesigns(storage:Pick<Store,'getItem'>,id:DesignIdentity):WearableRecord{
 try{
  if(!validIdentity(id))return {code:'unavailable',raw:null,designs:EMPTY};
  const raw=storage.getItem(wearableKey(id));
  if(raw===null)return {code:'empty',raw,designs:EMPTY};
  const designs=parseWearableDesigns(raw);
  return designs?{code:'loaded',raw,designs}:{code:'damaged',raw,designs:EMPTY};
 }catch{return {code:'unavailable',raw:null,designs:EMPTY};}
}
export function updateWearableDesigns(storage:Store,id:DesignIdentity,expected:string|null,action:WearableAction):WearableResult{
 try{
  if(!validIdentity(id)||(action.kind!=='umbrella'&&!WEARABLE_TARGETS.includes(action.target)))return {code:'unavailable'};
  const key=wearableKey(id),raw=storage.getItem(key);
  if(raw!==expected)return {code:'stale'};
  const before=raw===null?EMPTY:parseWearableDesigns(raw);
  if(!before)return {code:'damaged'};
  const patterns={...before.patterns};
  let umbrellaOpen=before.umbrellaOpen;
  let code:'applied'|'removed'|'opened'|'closed';
  if(action.kind==='apply'){
   const source=storage.getItem(islandDesignCanvasKey(id));
   if(source!==action.expectedDesign)return {code:'stale'};
   const pixels=parseIslandDesign(source);
   if(!pixels||isBlankDesign(pixels))return {code:'no-design'};
   patterns[action.target]=pixels;code='applied';
  }else if(action.kind==='remove'){
   if(!Object.hasOwn(patterns,action.target))return {code:'no-design'};
   delete patterns[action.target];code='removed';
  }else{
   if(typeof action.open!=='boolean')return {code:'unavailable'};
   umbrellaOpen=action.open;code=umbrellaOpen?'opened':'closed';
  }
  const next=JSON.stringify({version:1,patterns,umbrellaOpen});
  if(next!==raw)storage.setItem(key,next);
  return {code,record:{code:'loaded',raw:next,designs:{patterns,umbrellaOpen}}};
 }catch{return {code:'save-failed'};}
}
export function wearableAppearance(designs:WearableDesigns,look?:Look,hide=false){
 return hide?{look:undefined,pattern:undefined,umbrella:false,umbrellaPattern:undefined}:
 {look,pattern:look?designs.patterns[look]:undefined,umbrella:designs.umbrellaOpen,umbrellaPattern:designs.patterns.umbrella};
}
