import {homeFinish,type HomeFinishTarget} from './islandHomeFinishCatalog';
import {isBlankDesign,islandDesignCanvasKey,parseIslandDesign,validDesignPixels,type DesignIdentity} from './islandDesignCanvasData';

export const HOME_DESIGN_TARGETS=['wall','floor','fabric'] as const;
export type HomeDesignTarget=typeof HOME_DESIGN_TARGETS[number];
export type HomeDesigns=Readonly<Partial<Record<HomeDesignTarget,string>>>;
type Store=Pick<Storage,'getItem'|'setItem'>;
export type HomeDesignRecord=Readonly<{code:'loaded'|'empty'|'damaged'|'unavailable';raw:string|null;designs:HomeDesigns}>;
export type HomeDesignAction={kind:'apply';target:HomeDesignTarget;expectedDesign:string|null}|{kind:'remove';target:HomeDesignTarget}|{kind:'preset';target:HomeFinishTarget;id:string};
export type HomeDesignResult={code:'applied'|'preset-applied'|'removed';record:HomeDesignRecord}|{code:'stale'|'no-design'|'damaged'|'unavailable'|'save-failed'};
const MAX_BYTES=12544;
const validIdentity=(id:DesignIdentity)=>
 (id.mode==='real'||id.mode==='play')&&typeof id.seed==='string'&&id.seed.length>0&&id.seed.length<=128&&Number.isSafeInteger(id.createdAt)&&id.createdAt>=0;
export const homeDesignKey=(id:DesignIdentity)=>'gakuro-island:home-design:v1:'+encodeURIComponent(JSON.stringify([id.mode,id.seed,id.createdAt]));
export function parseHomeDesigns(raw:string):HomeDesigns|null{
 if(raw.length>MAX_BYTES)return null;
 try{
  const row=JSON.parse(raw);
  if(row?.version!==1||!row.designs||typeof row.designs!=='object'||Array.isArray(row.designs)||
     Object.keys(row.designs).some(k=>!(HOME_DESIGN_TARGETS as readonly string[]).includes(k)))return null;
  const out:Partial<Record<HomeDesignTarget,string>>={};
  for(const key of HOME_DESIGN_TARGETS){
   if(!Object.hasOwn(row.designs,key))continue;
   const p:unknown=row.designs[key];
   if(!validDesignPixels(p)||isBlankDesign(p))return null;
   out[key]=p;
  }
  return out;
 }catch{return null;}
}
export function loadHomeDesigns(storage:Pick<Store,'getItem'>,id:DesignIdentity):HomeDesignRecord{
 try{
  if(!validIdentity(id))return {code:'unavailable',raw:null,designs:{}};
  const raw=storage.getItem(homeDesignKey(id));
  if(raw===null)return {code:'empty',raw,designs:{}};
  const designs=parseHomeDesigns(raw);
  return designs?{code:'loaded',raw,designs}:{code:'damaged',raw,designs:{}};
 }catch{return {code:'unavailable',raw:null,designs:{}};}
}
export function updateHomeDesigns(storage:Store,id:DesignIdentity,expected:string|null,action:HomeDesignAction):HomeDesignResult{
 try{
  if(!validIdentity(id)||!HOME_DESIGN_TARGETS.includes(action.target))return {code:'unavailable'};
  const key=homeDesignKey(id),raw=storage.getItem(key);
  if(raw!==expected)return {code:'stale'};
  const current=raw===null?{}:parseHomeDesigns(raw);
  if(!current)return {code:'damaged'};
  const designs={...current};
  if(action.kind==='apply'){
   const source=storage.getItem(islandDesignCanvasKey(id));
   if(source!==action.expectedDesign)return {code:'stale'};
   const pixels=parseIslandDesign(source);
   if(!pixels||isBlankDesign(pixels))return {code:'no-design'};
   designs[action.target]=pixels;
  }else if(action.kind==='preset'){
   const finish=homeFinish(action.id);if(!finish||finish.target!==action.target)return {code:'no-design'};
   designs[action.target]=finish.pixels();
  }else delete designs[action.target];
  const next=JSON.stringify({version:1,designs});
  if(next!==raw)storage.setItem(key,next);
  return {code:action.kind==='apply'?'applied':action.kind==='preset'?'preset-applied':'removed',record:{code:'loaded',raw:next,designs}};
 }catch{return {code:'save-failed'};}
}
