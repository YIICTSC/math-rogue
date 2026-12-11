import type {IslandWaterfallView} from './islandWaterfall';

/** A tiny directional symbol shared by the field fallback and the build map. */
export function drawIslandWaterfallMark(ctx:CanvasRenderingContext2D,view:IslandWaterfallView,x:number,y:number,w:number,h:number,preview=false){
 const size=Math.min(w,h);
 ctx.save();ctx.translate(x+w/2,y+h/2);ctx.rotate(-Math.atan2(view.dx,view.dz));
 ctx.fillStyle=preview?'#805519':'#264e5d';
 ctx.fillRect(-size*.41,-size*.39,size*.82,size*.70);
 ctx.strokeStyle='#f5ffff';ctx.lineWidth=Math.max(1,size*.11);ctx.lineCap='round';ctx.lineJoin='round';
 ctx.beginPath();ctx.moveTo(0,-size*.24);ctx.lineTo(0,size*.16);
 ctx.moveTo(-size*.17,0);ctx.lineTo(0,size*.17);ctx.lineTo(size*.17,0);ctx.stroke();ctx.restore();
}
