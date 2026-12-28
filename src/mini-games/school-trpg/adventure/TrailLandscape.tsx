import React from 'react';
import type {Biome} from './content';
import {useFrontierGraphics,type GraphicsQuality} from './graphicsQuality';
import {fieldPoint,neighbors,type landscape} from './landscape';
import {terrainPatch} from './subregions';

type Field=ReturnType<typeof landscape>;
const palettes={
 academy:{bank:'#a5a470',inner:'#617f6b',foam:'#d5e5bc',wash:'#b3b47b',road:'#ad9364',verge:'#9c9564'},
 grove:{bank:'#8c905c',inner:'#577c64',foam:'#c3e2a7',wash:'#698048',road:'#9e8659',verge:'#71854c'},
 coast:{bank:'#ddc18b',inner:'#b4d7ba',foam:'#d9f0d3',wash:'#ebd8a8',road:'#c5aa77',verge:'#c9bc89'},
 alpine:{bank:'#d0e0dc',inner:'#8cacbc',foam:'#e0f4f0',wash:'#e0eef7',road:'#ad9c83',verge:'#bec4b8'},
 ember:{bank:'#96745c',inner:'#847b65',foam:'#c8d5bc',wash:'#b38364',road:'#ab8056',verge:'#87664a'},
 sky:{bank:'#b4b6a1',inner:'#8daab0',foam:'#d4e8e3',wash:'#bbc8ca',road:'#b4a68a',verge:'#b2b7a4'},
} satisfies Record<Biome,{bank:string;inner:string;foam:string;wash:string;road:string;verge:string}>;
const corners=[[-46,0],[0,-23],[46,0],[0,23]] as const;
// Each edge is exposed only when its grid neighbour is dry. Neighbour order is
// north/east/south/west, so the matching diamond edges are 1→2, 2→3, 3→0, 0→1.
const sideCorners=[[1,2],[2,3],[3,0],[0,1]] as const;
const fmt=(n:number)=>Math.round(n*10)/10;
const point=(x:number,y:number)=>fmt(x)+' '+fmt(y);
function diamond(i:number){
 const {x,y}=fieldPoint(i);
 return 'M'+corners.map(([dx,dy])=>point(x+dx,y+dy)).join('L')+'Z';
}
export function trailEdges(field:Field,quality:GraphicsQuality='high'){
 const pebbleCount=quality==='high'?5:quality==='standard'?2:0;
 const foamCount=quality==='high'?3:quality==='standard'?2:0;
 const wet=new Set(field.pond),all=new Set(field.cells),bankEntries=[],shallows=[],deep=[],pebbles=[],edgeFoam=[];
 for(const i of field.pond){
  const adjacent=neighbors(i);const borders=adjacent.flatMap((n,k)=>all.has(n)&&!wet.has(n)?[k]:[]);
  const {x,y}=fieldPoint(i);
  if(borders.length)shallows.push(i);else deep.push(i);
  for(const side of borders){
   const [a,b]=sideCorners[side],start=corners[a],end=corners[b];
   // Make each edge a gently irregular continuous line with shared precise ends.
   // The waviness is small enough not to misrepresent the actual impassable tile.
   const ax=x+start[0],ay=y+start[1],bx=x+end[0],by=y+end[1];
   const mx=(ax+bx)/2,my=(ay+by)/2;const inward=i%2===0?.94:1.05;
   const cx=x+(mx-x)*inward,cy=y+(my-y)*inward;
   bankEntries.push({cell:i,side,path:'M'+point(ax,ay)+'Q'+point(cx,cy)+' '+point(bx,by)});
   // Sparse pigment/pebbles lie on the dry side of each exposed bank only.
   // Consolidate all flecks into one path, keeping SVG nodes independent of map size.
   const nx=mx-x,ny=my-y,length=Math.hypot(nx,ny);
   for(let k=0;k<pebbleCount;k++){
    const seed=(Math.imul(i+13,2654435761)+side*67+k*8191)>>>0,t=.1+k*.2;
    const distance=3+(seed%9),px=ax+(bx-ax)*t+nx/length*distance,py=ay+(by-ay)*t+ny/length*distance;
    const radius=1+(seed%4)*.55;
    pebbles.push('M'+point(px-radius,py)+'l'+radius+' '+(-radius*.45)+' '+radius+' '+(radius*.45)+' '+(-radius)+' '+(radius*.45)+'Z');
   }
   for(let k=0;k<foamCount;k++){
    const t=.08+k*.30,dx=bx-ax,dy=by-ay,px=ax+dx*t-nx/length*2.4,py=ay+dy*t-ny/length*2.4;
    edgeFoam.push('M'+point(px,py)+'q'+point(dx*.06,dy*.06-.7)+' '+point(dx*.13,dy*.13));
   }
  }
 }
 return {bankEntries,bank:bankEntries.map(x=>x.path).join(' '),shallow:shallows.map(diamond).join(' '),deep:deep.map(diamond).join(' '),shallows,deepCells:deep,pebbles:pebbles.join(' '),foam:edgeFoam.join(' ')};
}

export const TrailLandscape=React.memo(function TrailLandscape({field,biome,ground,road,subregionOpen}:{field:Field;biome:Biome;ground:number;road:string;subregionOpen?:boolean}){
 const {quality}=useFrontierGraphics();
 const detail=quality!=='low';
 const palette=palettes[biome],edge=React.useMemo(()=>trailEdges(field,quality),[field,quality]);
 const patch=React.useMemo(()=>terrainPatch(field,biome),[field,biome]);
 const mud=biome==='coast';
 const relief=patch.map(i=>{const {x,y}=fieldPoint(i);return mud
  ?'M'+point(x-27,y)+'q14 -9 29 -2t24 -1 M'+point(x-13,y+7)+'q11 -5 23 -2'
  :'M'+point(x-28,y+4)+'l13 -17 14 9 12 -6 15 14 -16 3 -10 -7 -10 9Z M'+point(x-6,y-10)+'l10 -9 8 9Z';}).join(' ');
 const wash=biome==='alpine'?.23:biome==='coast'?.12:.07;
 return <g clipPath="url(#trail-land)" data-trail-materials={biome} data-render-quality={quality} pointerEvents="none">
  <rect x={-910} y={-381} width={2300} height={1150} fill={'url(#trail-'+ground+')'}/>
  <rect x={-910} y={-381} width={2300} height={1150} fill={palette.wash} opacity={wash}/>
  {!!patch.length&&<g data-subregion-terrain={biome} data-subregion-window={subregionOpen?'open':'closed'}>
   <path d={patch.map(diamond).join(' ')} fill={mud?subregionOpen?'#706e54':'#467f82':'#8c99a1'} fillOpacity=".76"/>
   <path d={relief} fill={mud?'none':'#c0c6c4'} stroke={mud?'#a3c1af':'#596875'} strokeWidth={mud?2.4:1.2} strokeOpacity=".85" fillOpacity=".85"/>
  </g>}
  {/* Wider fine-grained road verge, then compacted track; one joined path for
      all destinations, with no per-cell texture resets or artificial seams. */}
  <path data-trail-road-verge="" d={road} stroke={palette.verge} strokeWidth={45} strokeOpacity=".32" strokeLinejoin="round" strokeLinecap="round" fill="none"/>
  <path d={road} stroke={palette.road} strokeOpacity=".48" strokeWidth={35} strokeLinejoin="round" strokeLinecap="round" fill="none"/>
  <path d={road} strokeLinejoin="round" strokeLinecap="round" stroke="url(#trail-2)" strokeWidth={29} fill="none"/>
  {detail&&<path d={road} stroke={palette.road} strokeOpacity=".20" strokeWidth={22} strokeLinejoin="round" strokeLinecap="round" fill="none"/>}
  {/* Paint the bank under the water. No edges between two wet cells, and no
      false beach at the outer map edge; shoreline remains aligned to collision. */}
  <path data-trail-bank="" d={edge.bank} fill="none" stroke={palette.bank} strokeWidth={27} strokeOpacity=".49" strokeLinecap="round" strokeLinejoin="round"/>
  <path d={edge.bank} fill="none" stroke={palette.bank} strokeWidth={15} strokeOpacity=".72" strokeLinecap="round" strokeLinejoin="round"/>
  {detail&&<path data-trail-bank-detail="" d={edge.pebbles} fill={palette.bank} fillOpacity=".8" stroke={palette.verge} strokeWidth=".35"/>}
  <path data-trail-water="" d={field.water} fill="url(#trail-4)" stroke="url(#trail-4)" strokeWidth={1}/>
  <path data-trail-depth="deep" d={edge.deep} fill="#174966" fillOpacity=".12"/>
  <path data-trail-depth="shallow" d={edge.shallow} fill={palette.inner} fillOpacity=".12"/>
  <path data-trail-shore="" d={edge.bank} fill="none" stroke={palette.inner} strokeOpacity=".59" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round"/>
  {detail&&<path d={edge.foam} fill="none" stroke={palette.foam} strokeOpacity=".82" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"/>}
 </g>
});
