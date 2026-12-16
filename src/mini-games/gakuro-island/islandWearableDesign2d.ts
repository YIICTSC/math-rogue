import {pathInlayCanvas} from './islandPathInlayCanvas';

const caches=new WeakMap<CanvasRenderingContext2D,Map<string,HTMLCanvasElement>>();
export function drawWearablePattern2d(ctx:CanvasRenderingContext2D,pixels:string|undefined,x:number,y:number,w:number,h:number){
 if(!pixels)return;
 let cache=caches.get(ctx);if(!cache){cache=new Map();caches.set(ctx,cache);}
 let image=cache.get(pixels);
 if(!image){
  image=pathInlayCanvas(pixels)??undefined;if(!image)return;
  if(cache.size>=8)cache.delete(cache.keys().next().value!);
  cache.set(pixels,image);
 }
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(image,x,y,w,h);ctx.restore();
}
/** Overlay on top of the existing outfit, respecting the scene's hiding decision. */
export function drawWearableDesign2d(ctx:CanvasRenderingContext2D,x:number,y:number,unit:number,pattern?:string,umbrella=false,umbrellaPattern?:string){
 ctx.save();
 if(pattern)drawWearablePattern2d(ctx,pattern,x+unit*.06,y+unit*.05,unit*.33,unit*.22);
 if(umbrella){
  const cy=y-unit*.44;
  ctx.strokeStyle='#574238';ctx.lineWidth=Math.max(1,unit*.038);
  ctx.beginPath();ctx.moveTo(x+unit*.31,cy);ctx.lineTo(x+unit*.31,y+unit*.16);ctx.stroke();
  ctx.beginPath();ctx.ellipse(x,cy,unit*.68,unit*.3,0,Math.PI,2*Math.PI);ctx.closePath();
  ctx.fillStyle=umbrellaPattern?'#f0dfb6':'#608ea6';ctx.fill();
  ctx.clip();drawWearablePattern2d(ctx,umbrellaPattern,x-unit*.68,cy-unit*.3,unit*1.36,unit*.3);
 }
 ctx.restore();
}
