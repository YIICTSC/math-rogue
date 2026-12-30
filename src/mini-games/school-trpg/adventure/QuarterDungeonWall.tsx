import React from 'react';
import { assetUrl } from '../../../utils/assetPaths';
import type { Biome } from './content';
import type { wallEdges } from './quarter';

const regionTiles = {academy:0, grove:1, coast:2, alpine:3, ember:4, sky:5} satisfies Record<Biome,number>;
const masonryAtlas=assetUrl('sprites/frontier-quarter/codex/webp/masonry.webp');
const fallbackAtlas=assetUrl('sprites/frontier-quarter/ruins.webp');
// Regional cut stone: subdued mortar and mineral grain rather than the old
// independent, bright-edged masonry pictures. The 96-unit texture spans two
// boundary cells; its origin is shared in world coordinates, never at a joint.
const stoneColors={
 academy:['#8e8270','#675c4f','#a99a7d','#797163'],
 grove:['#78886c','#4d6652','#a1ac85','#66836a'],
 coast:['#749b97','#426f71','#a5bdb0','#708e87'],
 alpine:['#8e9fae','#647888','#b8c9d2','#80949c'],
 ember:['#a47b5d','#715342','#b99572','#8b654e'],
 sky:['#909bb3','#616d91','#b5bfd4','#7d87aa'],
} satisfies Record<Biome,readonly[string,string,string,string]>;
type TexturePlane='face'|'top'|'end';
const textureId=(prefix:string,biome:Biome,phase:number,plane:TexturePlane='face')=>`${prefix}-wall-${biome}-${plane==='face'?'':plane+'-'}${phase}`;
function MasonryGrain({biome}:{biome:Biome}){
 const [base,mortar,light,middle]=stoneColors[biome];
 // Courses have staggered stones. The stone ends are structural mortar, not
 // per-cell outlines: none of these ends coincides systematically with a cell.
 return <>
  <rect width="96" height="36" fill={base}/>
  {[0,12,24].map((y,i)=><g key={y}>
   <path d={`M0 ${y+.5}H96`} stroke={mortar} strokeWidth=".9" opacity=".65"/>
   <path d={`M0 ${y+1.8}H96`} stroke={light} strokeWidth=".65" opacity=".4"/>
   {[9,34,63,82].map((x,j)=>{const u=(x+i*13)%96;return <g key={x}>
    <path d={`M${u} ${y+1}v10.5`} stroke={mortar} strokeWidth=".9" opacity=".65"/>
    <path d={`M${u+1.1} ${y+2.4}v7`} stroke={light} strokeWidth=".55" opacity=".48"/>
    <path d={`M${(u+7)%96} ${y+5+(j%2)*2}h4m3 1h2`} stroke={middle} strokeWidth="1.15" opacity=".74" strokeLinecap="round"/>
   </g>;})}
  </g>)}
  {biome==='grove'&&<path d="M0 30q16-5 28 1t25 0t43-1v6H0z" fill="#496f55" opacity=".33"/>}
  {biome==='ember'&&<path d="M2 8l11-2m37 13 9 2m17 9 9-4" fill="none" stroke="#d19d69" opacity=".45" strokeWidth="1.2"/>}
  {biome==='alpine'&&<path d="M4 5l11-1m24 17 8-2m28 9 7-1" fill="none" stroke="#c1d4dc" opacity=".5" strokeWidth="1.1"/>}
 </>;
}

// The existing approved atlas has 6 regional wall/door pairs. Extract the
// opaque face interior or top strip in surface coordinates (source slope .43),
// deliberately leaving out each source block's thick endposts. The reflected
// second half joins the actual sampled pixels with no contrasting endcap.
function AtlasSurface({prefix,biome,top=false}:{prefix:string;biome:Biome;top?:boolean}){
 const index=regionTiles[biome]*2,ox=index%4*362+(top?65:52),oy=Math.floor(index/4)*362+(top?42:55);
 const width=top?208:240,sourceHeight=top?12:160,height=top?6:44;
 const sample=<svg width="48" height={height} viewBox={`0 0 ${width} ${sourceHeight}`} preserveAspectRatio="none" overflow="hidden">
  <use transform={`matrix(1 -.43 0 1 ${-ox} ${ox*.43-oy})`} href={'#'+prefix+'-masonry'}/>
 </svg>;
 return <>{sample}<g transform="translate(96 0) scale(-1 1)">{sample}</g></>;
}
export function QuarterMasonryDefs({prefix,biome,ready}:{prefix:string;biome:Biome;ready?:(ok:boolean)=>void}){
 const [base]=stoneColors[biome];
 return <>
  <image id={prefix+'-masonry'} href={masonryAtlas} width={1448} height={1086} onLoad={()=>ready?.(true)} onError={()=>ready?.(false)}/>
  {ready&&<image id={prefix+'-wall-fallback'} href={fallbackAtlas} width={1254} height={1254}/>}
  {[0,1].flatMap(phase=>(['face','top','end'] as const).map(plane=>{const top=plane==='top',slope=plane==='end'?-.5:.5,origin=phase*48+17;return <pattern key={biome+phase+plane} id={textureId(prefix,biome,phase,plane)} width="96" height={top?6:44}
   patternUnits="userSpaceOnUse" patternTransform={`matrix(1 ${slope} ${top?-1:0} ${top?.5:1} ${origin} ${origin*slope})`}>
   {top?<rect width="96" height="6" fill={base}/>:<g transform="scale(1 1.222222)"><MasonryGrain biome={biome}/></g>}
   <AtlasSurface prefix={prefix} biome={biome} top={top}/>
  </pattern>;}))}
 </>;
}

// The 362px tiles contain the same regional masonry artwork in both views.
// Its drawn wall runs down and right, so only the edge's geometry determines
// whether it is mirrored. The wall footprint follows the actual floor edge.
export function RegionMasonry({biome,prefix,ready,gate=false}:{biome:Biome;prefix:string;ready:boolean;gate?:boolean}){
 const frame=regionTiles[biome]*2+Number(gate);
 const width=gate?52:60;
 return <svg data-masonry={biome} data-gate={gate||undefined} data-masonry-fallback={!ready||undefined}
  x={-width/2} y={gate?-48:-59} width={width} height={gate?52:75}
  viewBox={ready?`${frame%4*362} ${Math.floor(frame/4)*362} 362 362`:gate?'636 292 295 288':'25 287 278 298'}
  preserveAspectRatio="none" overflow="hidden" pointerEvents="none">
  <use href={'#'+prefix+(ready?'-masonry':'-wall-fallback')}/>
 </svg>;
}

type Wall=ReturnType<typeof wallEdges>[number];
export type WallJoin={start:number,end:number,startCorner?:readonly[number,number],endCorner?:readonly[number,number]};
export const dungeonWallHeight=(edge:Wall,covers=false)=>edge.front||covers?14:44;
const endpoints=(edge:Wall)=>[-1,1].map(sign=>`${edge.x+sign*24*(edge.mirror?-1:1)}:${edge.y+sign*12}`);
// Join only actually emitted known boundary edges. A height step gets just
// the exposed upper end; a same-height straight or corner shares a joint.
export function dungeonWallJunctions(edges:readonly Wall[],covers:(wall:Wall)=>boolean){
 const vertices=new Map<string,{edge:Wall;height:number}[]>();
 for(const edge of edges)for(const point of endpoints(edge)){
  const list=vertices.get(point)||[];
  list.push({edge,height:dungeonWallHeight(edge,covers(edge))});vertices.set(point,list);
 }
 return new Map(edges.map(edge=>{
  const height=dungeonWallHeight(edge,covers(edge));
  const ends=endpoints(edge).map(point=>{
   const neighbors=(vertices.get(point)||[]).filter(other=>other.edge.key!==edge.key);
   const joined=Math.max(0,...neighbors.map(other=>other.height));
   // A corner at the same top elevation gets a single bridging patch, never a
   // repeated end block. The adjacent face's outward vector is in this edge's
   // local coordinates, so both left/right turns use the same geometry.
   const next=neighbors.find(other=>other.height===height&&other.edge.mirror!==edge.mirror&&edge.key<other.edge.key)?.edge;
   const lip=next?.front?-4.5:4.5;
   const corner=next?[lip*(next.mirror!==edge.mirror?-1:1),-lip*.5] as const:undefined;
   return {joined,corner};
  });
  return [edge.key,{start:ends[0].joined,end:ends[1].joined,startCorner:ends[0].corner,endCorner:ends[1].corner}] as const;
 }));
}
export function QuarterDungeonWall({edge,biome,prefix,covers=false,combat=false,joins={start:0,end:0}}:{edge:Wall;biome:Biome;prefix:string;covers?:boolean;combat?:boolean;joins?:WallJoin}){
 const height=dungeonWallHeight(edge,covers),short=height===14;
 // The local wall x-axis is canonical even when the edge is mirrored. A
 // half-period alternation derived from world position therefore matches at
 // all contiguous edges: UV = world-x (or reverse on the mirrored axis).
 const phase=((Math.round(edge.x/48)%2)+2)%2;
 const texture=`url(#${textureId(prefix,biome,phase)})`,topTexture=`url(#${textureId(prefix,biome,phase,'top')})`,endTexture=`url(#${textureId(prefix,biome,phase,'end')})`;
 const [base,mortar]=stoneColors[biome];
 const lip=edge.front?-4.5:4.5,dy=-lip*.5;
 // Subpixel overlap at a shared joint avoids cracks from raster antialiasing.
 const left=-24-(joins.start>0?.35:0),right=24+(joins.end>0?.35:0);
 const a=left*.5,b=right*.5;
 const cornerCap=(x:number,y:number,next?:readonly[number,number])=>next?<g data-wall-corner="true">
  <path d={`M${x} ${y}l${lip} ${dy}L${x+next[0]} ${y+next[1]}Z`} fill={topTexture}/>
 </g>:null;
 const endCap=(x:number,y:number,neighborHeight:number)=>neighborHeight>=height?null:<g data-wall-end={neighborHeight?'step':'outer'}>
  <path d={`M${x} ${y-height}l${lip} ${dy}v${height-neighborHeight}l${-lip} ${-dy}z`} fill={endTexture}/>
  <path d={`M${x} ${y-height}l${lip} ${dy}v${height-neighborHeight}l${-lip} ${-dy}z`} fill="#122029" opacity=".37"/>
  <path d={`M${x} ${y-height}v${height-neighborHeight}`} stroke={mortar} strokeWidth=".75" fill="none"/>
 </g>;
 return <g data-wall={combat?undefined:edge.key} data-quarter-wall={combat?edge.key:undefined}
   data-wall-orientation={edge.mirror?'up-right':'down-right'} data-wall-face={edge.front?'front':'rear'} data-wall-height={short?'cutaway':'full'}
   data-wall-join-start={joins.start} data-wall-join-end={joins.end} data-wall-texture="continuous" data-wall-texture-phase={phase}
   transform={`translate(${edge.x} ${edge.y}) scale(${edge.mirror?-1:1} 1)`} pointerEvents="none">
   {endCap(-24,-12,joins.start)}{endCap(24,12,joins.end)}
   <g data-masonry={biome} data-wall-face-texture="true">
    <path d={`M${left} ${a-height}L${right} ${b-height}L${right} ${b}L${left} ${a}Z`} fill={base}/>
    <path d={`M${left} ${a-height}L${right} ${b-height}L${right} ${b}L${left} ${a}Z`} fill={texture}/>
    {edge.mirror&&<path d={`M${left} ${a-height}L${right} ${b-height}L${right} ${b}L${left} ${a}Z`} fill="#14252d" opacity=".12"/>}
   </g>
   <g data-wall-cap={short||undefined} data-wall-top-texture="true">
    {cornerCap(-24,-12-height,joins.startCorner)}{cornerCap(24,12-height,joins.endCorner)}
    <path d={`M${left} ${a-height}L${right} ${b-height}l${lip} ${dy}L${left+lip} ${a-height+dy}Z`} fill={topTexture}/>
    <path d={`M${left+lip} ${a-height+dy}L${right+lip} ${b-height+dy}`} fill="none" stroke={mortar} opacity=".46" strokeWidth=".65"/>
   </g>
   <path data-wall-boundary="true" d={`M${left} ${a}L${right} ${b}`} fill="none" stroke="#192d33" strokeWidth="1.25"/>
 </g>;
}
