import React, { useId } from 'react';
import { assetUrl } from '../../../utils/assetPaths';
import type { Biome } from './content';
import type { wallEdges } from './quarter';

const regionTiles = {academy:0, grove:1, coast:2, alpine:3, ember:4, sky:5} satisfies Record<Biome,number>;
const masonryAtlas=assetUrl('sprites/frontier-quarter/codex/webp/masonry.webp');
const fallbackAtlas=assetUrl('sprites/frontier-quarter/ruins.webp');
const railColors={academy:'#a69b88',grove:'#9caf86',coast:'#96c7c1',alpine:'#b0c4dc',ember:'#cb9a71',sky:'#a8afdb'} satisfies Record<Biome,string>;

export function QuarterMasonryDefs({prefix,ready}:{prefix:string;ready:(ok:boolean)=>void}){
 return <>
  <image id={prefix+'-masonry'} href={masonryAtlas} width={1448} height={1086} onLoad={()=>ready(true)} onError={()=>ready(false)}/>
  <image id={prefix+'-wall-fallback'} href={fallbackAtlas} width={1254} height={1254}/>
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
export function QuarterDungeonWall({edge,biome,prefix,ready,covers=false,combat=false}:{edge:Wall;biome:Biome;prefix:string;ready:boolean;covers?:boolean;combat?:boolean}){
 const id=useId().replace(/[^a-zA-Z0-9_-]/g,'');
 // The camera-facing boundary is a cutaway, not a ghost wall floating over
 // the tile. A short masonry base and continuous opaque cap remain visible.
 // Shorten a rear edge too if it would conceal a player, foe, or landmark.
 const short=edge.front||covers;
 return <g data-wall={combat?undefined:edge.key} data-quarter-wall={combat?edge.key:undefined}
   data-wall-orientation={edge.mirror?'up-right':'down-right'} data-wall-face={edge.front?'front':'rear'} data-wall-height={short?'cutaway':'full'}
   transform={`translate(${edge.x} ${edge.y}) scale(${edge.mirror?-1:1} 1)`} pointerEvents="none">
   {short&&<defs><clipPath id={id}><path d="M-30 -31L30 -1L30 19L-30 -11Z"/></clipPath></defs>}
   <g clipPath={short?`url(#${id})`:undefined}><RegionMasonry prefix={prefix} biome={biome} ready={ready}/></g>
   {short&&<g data-wall-cap="true">
    <path d="M-26 -26L22 -2 27 -5 -21 -29Z" fill={railColors[biome]} stroke="#3d5154" strokeWidth=".65" strokeLinejoin="round"/>
    <path d="M-24 -27L23 -3" fill="none" stroke="#f1e3c2" opacity=".48" strokeWidth=".6"/>
    <path d="M-26 -26L22 -2 22 12 -26 -12Z" fill={railColors[biome]} opacity=".08"/>
   </g>}
   <path data-wall-boundary="true" d="M-24 -12L24 12" fill="none" stroke="#192d33" strokeWidth="1.8" strokeLinecap="round"/>
   <path d="M-24 -12L24 12" fill="none" stroke={railColors[biome]} strokeWidth=".7" opacity=".7" strokeLinecap="round"/>
 </g>;
}
