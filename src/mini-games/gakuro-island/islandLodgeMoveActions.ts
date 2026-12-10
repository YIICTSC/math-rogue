import type {IslandState} from './engine';
import {orchardEntrance} from './orchardActions';
import {lodgeBookmarkOwner,type LodgeBookmarkOwner} from './islandLodgeBookmark';
import {sameIslandLodgeBookmark,type IslandLodgeBookmark} from './islandLodgeBookmarkData';
import {inspectIslandLodgeConstruction} from './islandLodgeConstruction';
import {assessIslandLodgePlacement,findIslandLodgeMoveSites,recheckInstalledLodgePlacement,type IslandLodgePlacement} from './islandLodgePlacement';

export type LodgeMoveStep=Readonly<{owner:LodgeBookmarkOwner;from:IslandLodgeBookmark;to:IslandLodgeBookmark}>;
export type LodgeMoveChoice=Readonly<{kind:'relocate'|'undo'|'redo';step:LodgeMoveStep}>;
export type LodgeMoveHistory=Readonly<{past:readonly LodgeMoveStep[];future:readonly LodgeMoveStep[]}>;
export type LodgeMoveCode='moved'|'undone'|'redone'|'stale'|'blocked'|'unavailable'|'save-failed';
const limit=12;
const owned=(s:IslandState,a:LodgeMoveStep)=>s.seed===a.owner.seed&&s.mode===a.owner.mode&&s.createdAt===a.owner.createdAt;
const sameStep=(a:LodgeMoveStep|undefined,b:LodgeMoveStep)=>a?.owner.seed===b.owner.seed&&a.owner.mode===b.owner.mode&&
 a.owner.createdAt===b.owner.createdAt&&sameIslandLodgeBookmark(a.from,b.from)&&sameIslandLodgeBookmark(a.to,b.to);
export const newLodgeMoveHistory=():LodgeMoveHistory=>({past:[],future:[]});
export function surveyIslandLodgeMoves(s:IslandState){
 if(!orchardEntrance(s))return null;
 const existing=inspectIslandLodgeConstruction(s);if(existing.code!=='active')return null;
 return {before:existing.plan,choices:findIslandLodgeMoveSites(s,existing.plan)};
}
export const lodgeMoveChoice=(s:IslandState,from:IslandLodgeBookmark,to:IslandLodgeBookmark):LodgeMoveChoice=>
 ({kind:'relocate',step:{owner:lodgeBookmarkOwner(s),from,to}});
export function prepareLodgeMove(s:IslandState,h:LodgeMoveHistory,c:LodgeMoveChoice):
 {code:'moved'|'undone'|'redone';next:IslandState;history:LodgeMoveHistory;before:IslandLodgePlacement;after:IslandLodgePlacement}|
 {code:'stale'|'blocked'|'unavailable'}{
 if(!orchardEntrance(s))return {code:'unavailable'};
 const a=c.step,existing=inspectIslandLodgeConstruction(s);
 if(existing.code!=='active')return {code:'unavailable'};
 if(!owned(s,a))return {code:'stale'};
 if(c.kind!=='relocate'&&c.kind!=='undo'&&c.kind!=='redo')return {code:'stale'};
 const from=c.kind==='undo'?a.to:a.from,to=c.kind==='undo'?a.from:a.to;
 if(!sameIslandLodgeBookmark(existing.record.origin,from)||sameIslandLodgeBookmark(from,to))return {code:'stale'};
 if((c.kind==='undo'&&!sameStep(h.past.at(-1),a))||(c.kind==='redo'&&!sameStep(h.future.at(-1),a)))return {code:'stale'};
 if(c.kind==='relocate'&&!findIslandLodgeMoveSites(s,existing.plan).some(p=>sameIslandLodgeBookmark(p.origin,to)))return {code:'blocked'};
 // Undo/redo restores a previously accepted site, including a legacy site
 // that residents now route around. It still rechecks all hard geometry.
 const inspect=c.kind==='relocate'?assessIslandLodgePlacement(s,to):recheckInstalledLodgePlacement(s,to);
 if(inspect.code!=='placeable')return {code:'blocked'};
 const next={...s,lodgeConstruction:{version:1 as const,origin:inspect.plan.origin}};
 const newHistory=c.kind==='undo'?{past:h.past.slice(0,-1),future:[...h.future,a]}:c.kind==='redo'?
  {past:[...h.past,a].slice(-limit),future:h.future.slice(0,-1)}:{past:[...h.past,a].slice(-limit),future:[]};
 return {code:c.kind==='undo'?'undone':c.kind==='redo'?'redone':'moved',next,history:newHistory,before:existing.plan,after:inspect.plan};
}
