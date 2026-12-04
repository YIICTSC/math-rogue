import {parseIslandLodgeBookmark,sameIslandLodgeBookmark,type IslandLodgeBookmark} from './islandLodgeBookmarkData';
export type IslandLodgeConstruction=Readonly<{version:1; origin:IslandLodgeBookmark}>;

/** Structural decoder only. Later collisions cannot erase or relocate a built
 * site. A malformed record is ignored without changing the surrounding save. */
export function parseIslandLodgeConstruction(raw:unknown,width:number,height:number):IslandLodgeConstruction|undefined{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return;
 const record=raw as Partial<IslandLodgeConstruction>;
 if(record.version!==1)return;
 const origin=parseIslandLodgeBookmark(record.origin,width,height);
 return origin?{version:1,origin}:undefined;
}
export function sameIslandLodgeConstruction(a:IslandLodgeConstruction|null|undefined,b:IslandLodgeConstruction|null|undefined){
 return !a&&!b||!!a&&!!b&&a.version===b.version&&sameIslandLodgeBookmark(a.origin,b.origin);
}
