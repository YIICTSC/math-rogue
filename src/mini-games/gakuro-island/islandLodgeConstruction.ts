import type {IslandPoint,IslandState} from './engine';
import type {LodgeBookmarkOwner} from './islandLodgeBookmark';
import {sameIslandLodgeBookmark,type IslandLodgeBookmark} from './islandLodgeBookmarkData';
import {sameIslandLodgeConstruction,type IslandLodgeConstruction} from './islandLodgeConstructionData';
import {assessIslandLodgePlacement,recheckInstalledLodgePlacement,type IslandLodgePlacement,type IslandLodgeSurvey} from './islandLodgePlacement';

type Failure=Exclude<IslandLodgeSurvey,{code:'placeable'}>['code'];
type Preview=Readonly<{code:'none'}>|Readonly<{code:'blocked';reason:Failure;record:IslandLodgeConstruction}>|
 Readonly<{code:'active';record:IslandLodgeConstruction;plan:IslandLodgePlacement}>;
export type LodgeConstructionPreview=Preview;
export type LodgeConstructionConsent=Readonly<{owner:LodgeBookmarkOwner;expectedOrigin:IslandLodgeBookmark}>;
export type LodgeConstructionPreparation=Readonly<{code:'ready';state:IslandState;plan:IslandLodgePlacement}>|
 Readonly<{code:'stale'|'already-built'|'unbookmarked'|'away'|Failure;state:IslandState}>;

const sameOwner=(a:LodgeBookmarkOwner,b:LodgeBookmarkOwner)=>
 a.mode===b.mode&&a.seed===b.seed&&a.createdAt===b.createdAt;
export function prepareIslandLodgeConstruction(state:IslandState,claim:LodgeConstructionConsent):LodgeConstructionPreparation{
 if(!sameOwner(state,claim.owner))return {code:'stale',state};
 if(state.lodgeConstruction)return {code:'already-built',state};
 if(state.bambooExpedition.active)return {code:'away',state};
 if(!state.lodgeBookmark)return {code:'unbookmarked',state};
 if(!sameIslandLodgeBookmark(state.lodgeBookmark,claim.expectedOrigin))return {code:'stale',state};
 const check=assessIslandLodgePlacement(state,claim.expectedOrigin);
 if(check.code!=='placeable')return {code:check.code,state};
 return {code:'ready',plan:check.plan,state:{...state,lodgeConstruction:{version:1,origin:{...check.plan.origin}}}};
}

/** An explicit record can be blocked (and later recovered) without losing its
 * coordinate. Call once per meaningful terrain/slot change, not per frame. */
export function inspectIslandLodgeConstruction(state:IslandState):LodgeConstructionPreview{
 const record=state.lodgeConstruction;
 if(!record)return {code:'none'};
 const check=recheckInstalledLodgePlacement(state,record.origin);
 return check.code==='placeable'?{code:'active',record,plan:check.plan}:{code:'blocked',reason:check.code,record};
}

export type LodgeConstructionZone='footprint'|'front'|null;
/** Use only the supplied validated view, e.g. a UI/render or collision snapshot.
 * A blocked legacy record applies no collision and never relocates a player. */
export function lodgeConstructionZone(view:LodgeConstructionPreview,point:Readonly<IslandPoint>):LodgeConstructionZone{
 if(view.code!=='active')return null;
 if(sameIslandLodgeBookmark(view.plan.front,point))return 'front';
 return view.plan.footprint.some(cell=>sameIslandLodgeBookmark(cell,point))?'footprint':null;
}
export function isLodgeConstructionEntrance(view:LodgeConstructionPreview,point:Readonly<IslandPoint>):boolean{
 return lodgeConstructionZone(view,point)==='front';
}
/** Returns a valid exit location without applying it. On null, do not
 * substitute a spawn or alter the saved position. */
export function lodgeConstructionExit(view:LodgeConstructionPreview):IslandPoint|null{
 return view.code==='active'?{...view.plan.front}:null;
}

/** Intended only for atomic geometry edit commits, not movement/tick/save reads.
 * A previously blocked legacy site may be repaired in place and never freezes
 * unrelated edits. An active site may not be hidden/disconnected by an edit. */
export function lodgeConstructionEditIssue(before:IslandState,after:IslandState):'changed-record'|'would-block'|null{
 if(!sameOwner(before,after)||!sameIslandLodgeConstruction(before.lodgeConstruction,after.lodgeConstruction))
  return 'changed-record';
 if(!before.lodgeConstruction)return null;
 if(inspectIslandLodgeConstruction(before).code==='active'&&inspectIslandLodgeConstruction(after).code!=='active')
  return 'would-block';
 return null;
}
