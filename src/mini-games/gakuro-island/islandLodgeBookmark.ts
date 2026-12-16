import type {IslandMode,IslandState} from './engine';
import {assessIslandLodgePlacement} from './islandLodgePlacement';
import {sameIslandLodgeBookmark,type IslandLodgeBookmark} from './islandLodgeBookmarkData';

export type LodgeBookmarkOwner=Readonly<{mode:IslandMode;seed:string;createdAt:number}>;
export type LodgeBookmarkChange=Readonly<{owner:LodgeBookmarkOwner;expected:IslandLodgeBookmark|null}> &
 (Readonly<{action:'remember';origin:IslandLodgeBookmark}>|Readonly<{action:'forget'}>);
export function lodgeBookmarkOwner(state:IslandState):LodgeBookmarkOwner{
 return {mode:state.mode,seed:state.seed,createdAt:state.createdAt};
}
type Prep=Readonly<{code:'stale'|'unavailable';state:IslandState}>|Readonly<{code:'ready';state:IslandState}>;
/** Caller commits the returned state via the ordinary island save. Preparing it
 * never confirms a write or changes the live state. */
export function prepareLodgeBookmarkChange(state:IslandState,change:LodgeBookmarkChange):Prep{
 if(state.mode!==change.owner.mode||state.seed!==change.owner.seed||state.createdAt!==change.owner.createdAt||
    !sameIslandLodgeBookmark(state.lodgeBookmark,change.expected))return {code:'stale',state};
 if(state.bambooExpedition.active)return {code:'unavailable',state};
 if(change.action==='forget'){
  if(!state.lodgeBookmark)return {code:'stale',state};
  const {lodgeBookmark:_,...next}=state;
  return {code:'ready',state:next};
 }
 const check=assessIslandLodgePlacement(state,change.origin);
 if(check.code!=='placeable')return {code:'unavailable',state};
 return {code:'ready',state:{...state,lodgeBookmark:check.plan.origin}};
}
