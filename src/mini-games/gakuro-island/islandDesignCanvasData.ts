export const DESIGN_SIZE=32;
export const DESIGN_PALETTE=['#283448','#d85464','#efa83e','#f4e46f','#569662','#367da5','#8b65a6','#fff6de'] as const;
export const EMPTY_DESIGN='.'.repeat(DESIGN_SIZE*DESIGN_SIZE);
const MAX_HISTORY=40,MAX_SAVE_BYTES=2048;
export type DesignIdentity=Readonly<{mode:'real'|'play';seed:string;createdAt:number}>;
export type DesignPixel='.'|'0'|'1'|'2'|'3'|'4'|'5'|'6'|'7';
export type DesignPoint=Readonly<{x:number;z:number}>;
export type DesignHistory=Readonly<{pixels:string;past:readonly string[];future:readonly string[]}>;
type DesignStore=Pick<Storage,'getItem'|'setItem'>;

export function islandDesignCanvasKey(identity:DesignIdentity):string{
 return 'gakuro-island:my-design:v1:'+encodeURIComponent(JSON.stringify([identity.mode,identity.seed,identity.createdAt]));
}
const validIdentity=(id:DesignIdentity)=>
 (id.mode==='real'||id.mode==='play')&&typeof id.seed==='string'&&id.seed.length>0&&id.seed.length<=128&&
 Number.isSafeInteger(id.createdAt)&&id.createdAt>=0;
export const validDesignPixels=(s:unknown):s is string=>typeof s==='string'&&s.length===DESIGN_SIZE**2&&!/[^.0-7]/.test(s);
export function parseIslandDesign(raw:string|null):string|null{
 if(!raw||raw.length>MAX_SAVE_BYTES)return null;
 try{const data=JSON.parse(raw);return data?.version===1&&validDesignPixels(data.pixels)?data.pixels:null;}
 catch{return null;}
}
export function loadIslandDesign(storage:DesignStore,identity:DesignIdentity){
 try{
  if(!validIdentity(identity))return {code:'unavailable',pixels:EMPTY_DESIGN,raw:null} as const;
  const raw=storage.getItem(islandDesignCanvasKey(identity)),pixels=parseIslandDesign(raw);
  return {code:pixels?'loaded':raw===null?'empty':'damaged',pixels:pixels??EMPTY_DESIGN,raw} as const;
 }catch{return {code:'unavailable',pixels:EMPTY_DESIGN,raw:null} as const;}
}
export function saveIslandDesign(storage:DesignStore,identity:DesignIdentity,pixels:string,expected:string|null){
 if(!validIdentity(identity)||!validDesignPixels(pixels))return {code:'invalid'} as const;
 try{
  const key=islandDesignCanvasKey(identity);
  if(storage.getItem(key)!==expected)return {code:'stale'} as const;
  const raw=JSON.stringify({version:1,pixels});
  if(raw!==expected)storage.setItem(key,raw);
  return {code:'saved',raw} as const;
 }catch{return {code:'save-failed'} as const;}
}
const inside=({x,z}:DesignPoint)=>Number.isInteger(x)&&Number.isInteger(z)&&x>=0&&z>=0&&x<DESIGN_SIZE&&z<DESIGN_SIZE;
/** Bresenham interpolation, bounded by both validated endpoints. */
export function drawDesignLine(pixels:string,a:DesignPoint,b:DesignPoint,ink:DesignPixel):string{
 if(!validDesignPixels(pixels)||!inside(a)||!inside(b)||!(/^[.0-7]$/).test(ink))return pixels;
 const out=pixels.split('');
 let x=a.x,z=a.z;
 const dx=Math.abs(b.x-x),dz=-Math.abs(b.z-z),sx=x<b.x?1:-1,sz=z<b.z?1:-1;
 let error=dx+dz;
 for(;;){
  out[z*DESIGN_SIZE+x]=ink;
  if(x===b.x&&z===b.z)break;
  const doubled=2*error;
  if(doubled>=dz){error+=dz;x+=sx;}
  if(doubled<=dx){error+=dx;z+=sz;}
 }
 return out.join('');
}
export const createDesignHistory=(pixels=EMPTY_DESIGN):DesignHistory=>({pixels:validDesignPixels(pixels)?pixels:EMPTY_DESIGN,past:[],future:[]});
export function commitDesignStroke(state:DesignHistory,pixels:string):DesignHistory{
 if(!validDesignPixels(pixels)||pixels===state.pixels)return state;
 return {pixels,past:[...state.past,state.pixels].slice(-MAX_HISTORY),future:[]};
}
export function undoDesignStroke(state:DesignHistory):DesignHistory{
 const previous=state.past.at(-1);
 return previous===undefined?state:{pixels:previous,past:state.past.slice(0,-1),future:[state.pixels,...state.future].slice(0,MAX_HISTORY)};
}
export function redoDesignStroke(state:DesignHistory):DesignHistory{
 const next=state.future[0];
 return next===undefined?state:{pixels:next,past:[...state.past,state.pixels].slice(-MAX_HISTORY),future:state.future.slice(1)};
}
