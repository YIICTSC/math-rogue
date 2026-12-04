import {EMPTY_DESIGN,islandDesignCanvasKey,parseIslandDesign,validDesignPixels,type DesignIdentity} from './islandDesignCanvasData';

type FlagStore=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
type FlagReadStore=Pick<FlagStore,'getItem'>;
export type IslandDesignFlag=Readonly<{code:'loaded'|'empty'|'damaged'|'unavailable';pixels:string|null;raw:string|null}>;
const MAX_FLAG_BYTES=2048;

export function islandDesignFlagKey(identity:DesignIdentity):string{
 return 'gakuro-island:design-flag:v1:'+encodeURIComponent(JSON.stringify([identity.mode,identity.seed,identity.createdAt]));
}
const validIdentity=(identity:DesignIdentity)=>
 (identity.mode==='real'||identity.mode==='play')&&typeof identity.seed==='string'&&identity.seed.length>0&&identity.seed.length<=128&&
 Number.isSafeInteger(identity.createdAt)&&identity.createdAt>=0;

export function parseIslandDesignFlag(raw:string|null):string|null{
 if(!raw||raw.length>MAX_FLAG_BYTES)return null;
 try{const v=JSON.parse(raw);return v?.version===1&&validDesignPixels(v.pixels)&&v.pixels!==EMPTY_DESIGN?v.pixels:null;}
 catch{return null;}
}
export function loadIslandDesignFlag(storage:FlagReadStore,identity:DesignIdentity):IslandDesignFlag{
 try{
  if(!validIdentity(identity))return {code:'unavailable',pixels:null,raw:null};
  const raw=storage.getItem(islandDesignFlagKey(identity)),pixels=parseIslandDesignFlag(raw);
  return {code:pixels?'loaded':raw===null?'empty':'damaged',pixels,raw};
 }catch{return {code:'unavailable',pixels:null,raw:null};}
}

export type DesignFlagAction={kind:'apply';expectedDesign:string|null}|{kind:'remove'};
export type DesignFlagResult=
 Readonly<{code:'posted'|'removed';flag:IslandDesignFlag}>|
 Readonly<{code:'stale'|'no-design'|'damaged'|'unavailable'|'save-failed'}>;

/** Only durable saved design bytes can be copied. Source and destination
 * compare against snapshots so neither stale tab nor unsaved pixels win.
 * A corrupt destination is never overwritten; removing is always explicit. */
export function updateIslandDesignFlag(storage:FlagStore,identity:DesignIdentity,
 expectedFlag:string|null,action:DesignFlagAction):DesignFlagResult{
 try{
  if(!validIdentity(identity))return {code:'unavailable'};
  const key=islandDesignFlagKey(identity);
  const current=storage.getItem(key);
  if(current!==expectedFlag)return {code:'stale'};
  if(action.kind==='remove'){
   if(current!==null)storage.removeItem(key);
   return {code:'removed',flag:{code:'empty',pixels:null,raw:null}};
  }
  if(current!==null&&!parseIslandDesignFlag(current))return {code:'damaged'};
  const source=storage.getItem(islandDesignCanvasKey(identity));
  if(source!==action.expectedDesign)return {code:'stale'};
  const pixels=parseIslandDesign(source);
  if(!pixels||pixels===EMPTY_DESIGN)return {code:'no-design'};
  const raw=JSON.stringify({version:1,pixels});
  if(raw!==current)storage.setItem(key,raw);
  return {code:'posted',flag:{code:'loaded',pixels,raw}};
 }catch{return {code:'save-failed'};}
}
