import type {IslandPoint} from './engine';
export type IslandLodgeBookmark=Readonly<IslandPoint>;

/** Coordinate-only v1 optional value. A structurally valid but now obstructed
 * site still decodes; only an explicit action may replace/remove that position. */
export function parseIslandLodgeBookmark(raw:unknown,width:number,height:number):IslandLodgeBookmark|undefined{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return;
 const {x,z}=raw as Partial<IslandPoint>;
 if(typeof x!=='number'||typeof z!=='number'||!Number.isSafeInteger(x)||!Number.isSafeInteger(z)||
    x<0||z<0||x+3>width||z+2>=height)return;
 return {x,z};
}
export function sameIslandLodgeBookmark(a:IslandLodgeBookmark|null|undefined,b:IslandLodgeBookmark|null|undefined){
 return !a&&!b||!!a&&!!b&&a.x===b.x&&a.z===b.z;
}
