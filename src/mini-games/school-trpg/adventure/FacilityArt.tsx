import React from 'react';
import {assetUrl} from '../../../utils/assetPaths';
import type {Biome} from './content';
import type {Point} from './world';
import type {Tile} from './oneBlockState';

// Art is keyed by the existing fixture names and by BIOMES[biome].sites order.
// These display-only IDs are never serialized as furniture or terrain.
export const islandSheets:Partial<Record<NonNullable<Tile['fixture']>,number>> = {
  skyshop: 94,
  dock: 95,
  lookout: 96,
  freightpost: 97,
  canteen: 98,
  coop: 99,
  inn: 100,
  orchard: 101,
};
export const districtSheets:Record<Biome,readonly number[]> = {
  academy: [102, 103, 104, 105],
  grove: [106, 107, 108, 109],
  coast: [110, 111, 112, 113],
  alpine: [114, 115, 116, 117],
  ember: [118, 119, 120, 121],
  sky: [122, 123, 124, 125],
};

// Projected +x, +y, -x, -y correspond to SE, SW, NW, NE in the atlas.
export function facilityFacing(dx:number,dy:number){
  if(!dx&&!dy)return 0;
  return Math.abs(dx)>Math.abs(dy)?(dx>0?0:2):(dy>0?1:3);
}

export function FacilityArt({sheet,facing,size}:{sheet:number;facing:number;size:number}){
  const id='cx-'+String(sheet).padStart(6,'0');
  return <svg data-facility-art={id} data-facility-facing={facing} x={-size/2} y={-size*230/256}
    width={size} height={size} overflow="hidden" pointerEvents="none" aria-hidden="true"
    viewBox={[facing%2,Math.floor(facing/2),1,1].join(' ')}>
    <image width={2} height={2} href={assetUrl('sprites/frontier-quarter/integrated/'+id+'-v1.webp')}/>
  </svg>;
}

// A 2x2 district occupies four solid cells. Draw once at the nearest cell
// in depth order, with the foot at the front corner of the footprint.
export function DistrictArt({p,footprint,point,door,sheet,night}:{
  p:Point;footprint:Point[];point:Point;door:Point;sheet:number;night:boolean;
}){
  const front=footprint.reduce((a,b)=>a.x+a.y>=b.x+b.y?a:b);
  if(front.x!==p.x||front.y!==p.y)return null;
  const facing=facilityFacing(door.x-point.x,door.y-point.y);
  return <g pointerEvents="none" opacity={night?.87:1}>
    <ellipse cy={-13} rx={48} ry={19} fill="#15202255"/>
    <FacilityArt sheet={sheet} facing={facing} size={126}/>
  </g>;
}
