import {islandTailoredIconWaveTwenty} from './islandTailoredIconWaveTwenty';
import {islandTailoredIconWaveNineteen} from './islandTailoredIconWaveNineteen';
import {islandTailoredIconWaveEighteen} from './islandTailoredIconWaveEighteen';
import {islandTailoredIconWaveSeventeen} from './islandTailoredIconWaveSeventeen';
import {islandTailoredIconWaveSixteen} from './islandTailoredIconWaveSixteen';
import {islandTailoredIconWaveFifteen} from './islandTailoredIconWaveFifteen';
import {islandTailoredIconWaveFourteen} from './islandTailoredIconWaveFourteen';
import {islandTailoredIconWaveThirteen} from './islandTailoredIconWaveThirteen';
import {islandTailoredIconWaveTwelve} from './islandTailoredIconWaveTwelve';
import {islandTailoredIconWaveEleven} from './islandTailoredIconWaveEleven';
import {islandTailoredIconWaveTen} from './islandTailoredIconWaveTen';
import {islandTailoredIconWaveNine} from './islandTailoredIconWaveNine';
import {islandTailoredIconWaveEight} from './islandTailoredIconWaveEight';
import {islandTailoredIconWaveSeven} from './islandTailoredIconWaveSeven';
import {islandcraftLook,type LookPart} from './islandCraftLooks';
import type {ISLAND_TAILORED_WAVE_THREE} from './islandTailoredLooksWaveThree';
import {islandTailoredIconWaveSix} from './islandTailoredIconWaveSix';
import {islandTailoredIconWaveFive} from './islandTailoredIconWaveFive';
import {islandTailoredIconWaveFour} from './islandTailoredIconWaveFour';
import {LOOKS,type Look} from './islandClothesData';

type CutIcon=readonly [body:string,detail:string];
const cutIcons={
 reefWetsuit:['M16 8h18l6 5 2 16-6 1-1-12-1 14-3 12h-5l-1-10-1 10h-5l-3-12-1-14-1 12-6-1 2-16z','M25 10v19m-8-16 5 4m11-4-5 4'],
 quiltedFieldCoat:['M10 11l10-4h10l10 4 5 8v17h-7v-8l-2 12H14l-2-12v8H5V19z','M19 10h12m-16 9h20m-20 7h20m-20 7h20'],
 marshAnglerVest:['M13 8h8l4 6 4-6h8l3 13v18H10V21z','M24 15v23m2-23v23M13 30h7v5h-7zm17 0h7v5h-7z'],
 cedarWorkshopJacket:['M12 10l8-3 5 5 5-5 8 3 5 16-6 2-2-9v22l-9 3-1-8-1 8-9-3V19l-2 9-6-2z','M18 10l3 12m11-12-3 12m-10-4h12v21h-5v-4h-2v4h-5z'],
 rescueShell:['M12 11l8-5h10l8 5 6 18-7 2-3-10v18H16V21l-3 10-7-2z','M19 10h12m-10 3v23m-5-9 5-3m13 3-9-3'],
 nocturneTailcoat:['M13 10l8-4 4 8 4-8 8 4 5 16-6 2-1-8-1 10 1 13-6-1-4-8-4 8-6 1 1-13-1-10-1 8-6-2z','M20 10l5 13 5-13m-8 7 6 4m0-4-6 4m3 6v1m0 4v1'],
} as const satisfies Record<keyof typeof ISLAND_TAILORED_WAVE_THREE,CutIcon>;
const waveFourPaths=new Map<Look,readonly [Path2D,Path2D,Path2D]>();
const tailIcons=new Map<string,readonly [Path2D,Path2D]>();
function cutIcon(id:Look):CutIcon|undefined{
 return Object.hasOwn(cutIcons,id)?cutIcons[id as keyof typeof cutIcons]:undefined;
}
const cachedLayers=new WeakMap<object,readonly LookPart[]>();
function layers(look:{parts:readonly LookPart[]}){
 let result=cachedLayers.get(look);
 if(!result){result=[...look.parts].sort((a,b)=>a[4]-b[4]);cachedLayers.set(look,result);}
 return result;
}

/** Front projection of the same shapes used by the 3D garment; no separate raster inventory. */
export function IslandCraftLookIcon({id,x,y,size=32}:{id:Look;x?:number;y?:number;size?:number}){
 const look=islandcraftLook(id),cut=cutIcon(id),waveSix=islandTailoredIconWaveSix(id),waveSeven=islandTailoredIconWaveSeven(id),waveEight=islandTailoredIconWaveEight(id),waveNine=islandTailoredIconWaveNine(id),waveTen=islandTailoredIconWaveTen(id),waveEleven=islandTailoredIconWaveEleven(id),waveTwelve=islandTailoredIconWaveTwelve(id),waveThirteen=islandTailoredIconWaveThirteen(id),waveFourteen=islandTailoredIconWaveFourteen(id),waveFifteen=islandTailoredIconWaveFifteen(id),waveSixteen=islandTailoredIconWaveSixteen(id),waveSeventeen=islandTailoredIconWaveSeventeen(id),waveEighteen=islandTailoredIconWaveEighteen(id),waveNineteen=islandTailoredIconWaveNineteen(id),waveTwenty=islandTailoredIconWaveTwenty(id),waveFive=islandTailoredIconWaveFive(id),tailored=waveTwenty??waveNineteen??waveEighteen??waveSeventeen??waveSixteen??waveFifteen??waveFourteen??waveThirteen??waveTwelve??waveEleven??waveTen??waveNine??waveEight??waveSeven??waveSix??waveFive??islandTailoredIconWaveFour(id);
 return <svg aria-hidden="true" viewBox="0 0 50 50" x={x} y={y} width={size} height={size} data-tailored-wave={waveTwenty?'20':waveNineteen?'19':waveEighteen?'18':waveSeventeen?'17':waveSixteen?'16':waveFifteen?'15':waveFourteen?'14':waveThirteen?'13':waveTwelve?'12':waveEleven?'11':waveTen?'10':waveNine?'9':waveEight?'8':waveSeven?'7':waveSix?'6':waveFive?'5':tailored?'4':undefined} data-tailored-cut={tailored?.cut} data-tailored-feature={tailored?.feature}>
  {tailored?<><path data-tailored-body d={tailored.body} fill={tailored.tone}/><path data-tailored-seam d={tailored.seam} fill="none" stroke={tailored.lining} strokeWidth="2.1" strokeLinecap="round"/><path data-tailored-detail d={tailored.detail} fill="none" stroke={tailored.trim} strokeWidth="1.55" strokeLinejoin="round" strokeLinecap="round"/></>:cut?<><path d={cut[0]} fill={LOOKS[id].tone}/><path d={cut[1]} fill="none" stroke={LOOKS[id].trim} strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round"/></>:!look?<rect x="8" y="10" width="34" height="30" rx="9" fill={LOOKS[id].tone} stroke={LOOKS[id].trim} strokeWidth="3"/>:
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
 const tailored=islandTailoredIconWaveTwenty(id)??islandTailoredIconWaveNineteen(id)??islandTailoredIconWaveEighteen(id)??islandTailoredIconWaveSeventeen(id)??islandTailoredIconWaveSixteen(id)??islandTailoredIconWaveFifteen(id)??islandTailoredIconWaveFourteen(id)??islandTailoredIconWaveThirteen(id)??islandTailoredIconWaveTwelve(id)??islandTailoredIconWaveEleven(id)??islandTailoredIconWaveTen(id)??islandTailoredIconWaveNine(id)??islandTailoredIconWaveEight(id)??islandTailoredIconWaveSeven(id)??islandTailoredIconWaveSix(id)??islandTailoredIconWaveFive(id)??islandTailoredIconWaveFour(id);
 if(tailored&&typeof Path2D!=='undefined'){
  let paths=waveFourPaths.get(id);
  if(!paths){paths=[new Path2D(tailored.body),new Path2D(tailored.seam),new Path2D(tailored.detail)];waveFourPaths.set(id,paths);}
  ctx.save();ctx.translate(cx,cy);ctx.scale(unit/75,unit/75);ctx.translate(-25,-15);
  ctx.fillStyle=tailored.tone;ctx.fill(paths[0]);
  ctx.lineJoin='round';ctx.lineCap='round';
  ctx.strokeStyle=tailored.lining;ctx.lineWidth=2.1;ctx.stroke(paths[1]);
  ctx.strokeStyle=tailored.trim;ctx.lineWidth=1.55;ctx.stroke(paths[2]);
  ctx.restore();return true;
 }
 const cut=cutIcon(id);
 if(cut&&typeof Path2D!=='undefined'){
  let paths=tailIcons.get(id);
  if(!paths){paths=[new Path2D(cut[0]),new Path2D(cut[1])];tailIcons.set(id,paths);}
  ctx.save();ctx.translate(cx,cy);ctx.scale(unit/80,unit/80);ctx.translate(-25,-15);
  ctx.fillStyle=LOOKS[id].tone;ctx.fill(paths[0]);ctx.strokeStyle=LOOKS[id].trim;
  ctx.lineWidth=1.9;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke(paths[1]);ctx.restore();return true;
 }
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
