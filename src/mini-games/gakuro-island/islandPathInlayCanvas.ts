import {DESIGN_PALETTE,designSize} from './islandDesignCanvasData';
import {MAX_PATH_INLAY_DESIGNS,validPathInlay} from './islandPathInlays';

export function pathInlayCanvas(pixels:string):HTMLCanvasElement|null{
 if(!validPathInlay(pixels)||typeof document==='undefined')return null;
 const canvas=document.createElement('canvas');
 const size=designSize(pixels);
 canvas.width=canvas.height=size;
 const ctx=canvas.getContext('2d');if(!ctx)return null;
 for(let i=0;i<pixels.length;i++){
  if(pixels[i]==='.')continue;
  ctx.fillStyle=DESIGN_PALETTE[Number(pixels[i])];
  ctx.fillRect(i%size,Math.floor(i/size),1,1);
 }
 return canvas;
}

const cachedCanvases=new WeakMap<CanvasRenderingContext2D,Map<string,HTMLCanvasElement>>();
export function stampPathInlay(ctx:CanvasRenderingContext2D,pixels:string|undefined,x:number,z:number,size:number){
 if(!pixels)return;
 let cache=cachedCanvases.get(ctx);
 if(!cache){cache=new Map();cachedCanvases.set(ctx,cache);}
 let canvas=cache.get(pixels);
 if(!canvas){
  canvas=pathInlayCanvas(pixels)??undefined;if(!canvas)return;
  if(cache.size>=MAX_PATH_INLAY_DESIGNS)cache.delete(cache.keys().next().value!);
  cache.set(pixels,canvas);
 }
 ctx.save();ctx.imageSmoothingEnabled=false;
 ctx.drawImage(canvas,x,z,size,size);
 ctx.restore();
}
