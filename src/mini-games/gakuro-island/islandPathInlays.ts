import {DESIGN_SIZE,isBlankDesign,validDesignPixels} from './islandDesignCanvasData';

export const MAX_PATH_INLAY_DESIGNS=24;
// Preserve the old worst-case design footprint inside the 64 kB island save.
export const MAX_PATH_INLAY_PIXELS=MAX_PATH_INLAY_DESIGNS*DESIGN_SIZE**2;
export type PathInlays=readonly Readonly<{pixels:string;tiles:readonly string[]}>[];
export const validPathInlay=(value:unknown):value is string=>validDesignPixels(value)&&!isBlankDesign(value);
const byPixels=(a:{pixels:string},b:{pixels:string})=>a.pixels<b.pixels?-1:a.pixels>b.pixels?1:0;

export function findPathInlay(inlays:PathInlays|undefined,id:string){
 return inlays?.find(entry=>entry.tiles.includes(id))?.pixels;
}

export function canAddPathInlay(inlays:PathInlays|undefined,id:string,pixels:string){
 if(!validPathInlay(pixels))return false;
 const retained=(inlays??[]).filter(entry=>entry.tiles.length!==1||entry.tiles[0]!==id);
 if(retained.some(entry=>entry.pixels===pixels))return true;
 return retained.length<MAX_PATH_INLAY_DESIGNS&&retained.reduce((sum,entry)=>sum+entry.pixels.length,0)+pixels.length<=MAX_PATH_INLAY_PIXELS;
}

export function replacePathInlay(inlays:PathInlays|undefined,id:string,pixels?:string):PathInlays|undefined{
 if(findPathInlay(inlays,id)===pixels)return inlays;
 const next=(inlays??[]).map(entry=>({...entry,tiles:entry.tiles.filter(tile=>tile!==id)})).filter(entry=>entry.tiles.length);
 if(pixels!==undefined){
  const item=next.find(entry=>entry.pixels===pixels);
  if(item)item.tiles.push(id);
  else next.push({pixels,tiles:[id]});
 }
 for(const entry of next)entry.tiles.sort();
 return next.length?next.sort(byPixels):undefined;
}

export function parsePathInlays(raw:unknown,paths:Record<string,unknown>):PathInlays|undefined{
 if(!Array.isArray(raw))return undefined;
 const inlays:{pixels:string;tiles:string[]}[]=[],used=new Set<string>(),known=new Set<string>(),limit=Object.keys(paths).length;
 let pixelCount=0;
 for(const item of raw.slice(0,MAX_PATH_INLAY_DESIGNS)){
  if(!item||!validPathInlay(item.pixels)||!Array.isArray(item.tiles)||known.has(item.pixels)||pixelCount+item.pixels.length>MAX_PATH_INLAY_PIXELS)continue;
  known.add(item.pixels);
  const tiles:string[]=[];
  for(const id of item.tiles.slice(0,limit)){
   if(typeof id!=='string'||!Object.hasOwn(paths,id)||used.has(id))continue;
   used.add(id); tiles.push(id);
  }
  if(tiles.length){pixelCount+=item.pixels.length;inlays.push({pixels:item.pixels,tiles:tiles.sort()});}
 }
 return inlays.length?inlays.sort(byPixels):undefined;
}

export function withPathInlays<T extends {pathInlays?:PathInlays}>(state:T,pathInlays:PathInlays|undefined):T{
 if(pathInlays)return {...state,pathInlays};
 if(!Object.hasOwn(state,'pathInlays'))return state;
 const next={...state};
 delete next.pathInlays;
 return next;
}
