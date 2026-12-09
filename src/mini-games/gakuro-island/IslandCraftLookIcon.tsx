import {islandcraftLook,type LookPart} from './islandCraftLooks';
import {LOOKS,type Look} from './islandClothesData';

const cachedLayers=new WeakMap<object,readonly LookPart[]>();
function layers(look:{parts:readonly LookPart[]}){
 let result=cachedLayers.get(look);
 if(!result){result=[...look.parts].sort((a,b)=>a[4]-b[4]);cachedLayers.set(look,result);}
 return result;
}

/** Front projection of the same shapes used by the 3D garment; no separate raster inventory. */
export function IslandCraftLookIcon({id,x,y,size=32}:{id:Look;x?:number;y?:number;size?:number}){
 const look=islandcraftLook(id);
 return <svg aria-hidden="true" viewBox="0 0 50 50" x={x} y={y} width={size} height={size}>
  {!look?<rect x="8" y="10" width="34" height="30" rx="9" fill={LOOKS[id].tone} stroke={LOOKS[id].trim} strokeWidth="3"/>:
   layers(look).map(([shape,key,cx,cy,,w,h,,twist=0],i)=>{
    const color=key==='tone'?look.tone:key==='trim'?look.trim:key;
    const ww=w*92,hh=h*92,transform=`translate(${25+cx*92},${25-(cy-.51)*92}) rotate(${-twist*180/Math.PI})`;
    return <g key={i} transform={transform}>
     {shape==='box'?<rect x={-ww/2} y={-hh/2} width={ww} height={hh} rx=".9" fill={color}/>:
      shape==='wedge'?<path d={`M0,${-hh/2}L${ww/2},${hh/2}H${-ww/2}Z`} fill={color}/>:
      <ellipse rx={ww*.5} ry={hh*.5} fill={shape==='ring'?'none':color} stroke={shape==='ring'?color:undefined} strokeWidth={shape==='ring'?Math.max(1.2,ww*.24):undefined}/>}
    </g>;
   })}
 </svg>;
}

export function drawIslandCraftLook(ctx:CanvasRenderingContext2D,id:Look,cx:number,cy:number,unit:number){
 const look=islandcraftLook(id);if(!look)return false;
 const scale=unit*.9;
 for(const [shape,key,x,y,,w,h,,twist=0] of layers(look)){
  const color=key==='tone'?look.tone:key==='trim'?look.trim:key;ctx.save();
  ctx.translate(cx+x*scale,cy+(.60-y)*scale);ctx.rotate(-twist);ctx.fillStyle=color;
  const ww=w*scale,hh=h*scale,hw=ww*.5,hh2=hh*.5;
  if(shape==='box'){ctx.fillRect(-hw,-hh2,ww,hh);}
  else{
   ctx.beginPath();
   if(shape==='wedge'){ctx.moveTo(0,-hh2);ctx.lineTo(hw,hh2);ctx.lineTo(-hw,hh2);ctx.closePath();}
   else ctx.ellipse(0,0,hw,hh2,0,0,Math.PI*2);
   if(shape==='ring'){ctx.lineWidth=Math.max(.6,ww*.18);ctx.strokeStyle=color;ctx.stroke();}else ctx.fill();
  }
  ctx.restore();
 }
 return true;
}
