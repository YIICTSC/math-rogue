import {DistrictArt,districtSheets} from './FacilityArt';
import React from 'react';
import {assetUrl} from '../../../utils/assetPaths';
import type {Biome} from './content';
import {propFor,roomKey,yardRooms} from './plot';
import type {Garden} from './state';
import {QuarterBridgePiece,QuarterConstructedPiece,QuarterEdgeWall,QuarterGroundTile,QuarterRoofTile,QuarterWaterTile,quarterFinishes,type QuarterMaterial} from './QuarterMaterials';
import {cityDistance,CITY_EXTENT,type CityLayout,type CitySite,type CityTile} from './cityLayout';
import {hash,pointKey,type Point} from './world';

// City blocks use precisely the yard's eight finishes. Each biome has its own
// masonry and paving; assignment is visual only and cannot change walkability.
type CityFinish={terrain:QuarterMaterial;road:QuarterMaterial;plaza:QuarterMaterial;wall:QuarterMaterial;roof:QuarterMaterial;trim:QuarterMaterial;tree:number;garden:readonly number[];waterside:number;landmark:number;trade:number;craft:number};
export const CITY_FINISHES:Record<Biome,CityFinish>={
 academy:{terrain:'grass',road:'stone',plaza:'mosaic',wall:'brick',roof:'slate',trim:'plaster',tree:40,garden:[10000140,20000080],waterside:10000300,landmark:20000032,trade:10000040,craft:10000132},
 grove:{terrain:'grass',road:'timber',plaza:'bamboo',wall:'timber',roof:'bamboo',trim:'celadon',tree:10000252,garden:[10000260,10000292],waterside:10000300,landmark:20000076,trade:10000044,craft:10000024},
 coast:{terrain:'soil',road:'timber',plaza:'celadon',wall:'plaster',roof:'celadon',trim:'timber',tree:10000252,garden:[10000264,10000140],waterside:10000248,landmark:20000148,trade:10000108,craft:10000236},
 alpine:{terrain:'stone',road:'slate',plaza:'stone',wall:'stone',roof:'slate',trim:'timber',tree:10000276,garden:[10000284,20000156],waterside:10000284,landmark:20000140,trade:10000128,craft:10000120},
 ember:{terrain:'soil',road:'brick',plaza:'mosaic',wall:'brick',roof:'plaster',trim:'stone',tree:20000088,garden:[10000280,20000116],waterside:10000280,landmark:20000096,trade:10000040,craft:10000120},
 sky:{terrain:'grass',road:'plaster',plaza:'mosaic',wall:'celadon',roof:'slate',trim:'bamboo',tree:20000144,garden:[20000136,20000172],waterside:20000136,landmark:20000012,trade:20000184,craft:20000228},
};
const offsets= [{x:-1,y:0},{x:0,y:-1},{x:1,y:0},{x:0,y:1}] as const;
const neighbors=(p:Point)=>offsets.map(o=>({x:p.x+o.x,y:p.y+o.y}));
const same=(a:Point,b:Point)=>pointKey(a)===pointKey(b);
const isoScale=.9;
const material=(map:CityLayout,p:Point,kind:CityTile|'estate'):QuarterMaterial=>{
 const f=CITY_FINISHES[map.biome];
 if(kind==='road')return f.road;
 if(kind==='plaza')return f.plaza;
 if(kind==='foundation')return f.trim;
 if(kind==='estate')return 'soil';
 if(kind==='garden'&&Math.abs(p.x)+Math.abs(p.y)<20)return map.biome==='alpine'?'stone':'soil';
 return f.terrain;
};
export function CityGround({prefix,map,p,kind}:{prefix:string;map:CityLayout;p:Point;kind:CityTile|'estate'}){
 const f=CITY_FINISHES[map.biome],near=neighbors(p);
 const exposed=(n:Point)=>Math.max(Math.abs(n.x),Math.abs(n.y))>CITY_EXTENT?12:0;
 const wet=(n:Point)=>['water','bridge'].includes(map.tile(n));
 return <g transform={`scale(${isoScale})`} data-city-ground={kind} data-city-floor={material(map,p,kind)}>
  {wet(p)?<>
   <QuarterWaterTile prefix={prefix} depth={2} bank={near.map(n=>!wet(n))} neighborDepths={near.map(n=>wet(n)?2:0)} depthLeft={exposed(near[3])} depthRight={exposed(near[2])}/>
   {kind==='bridge'&&<g transform="translate(0 5)"><QuarterBridgePiece prefix={prefix} material={f.road==='slate'?'stone':'timber'} high={false}/></g>}
  </>:<QuarterGroundTile prefix={prefix} material={material(map,p,kind)} variation={hash(map.seed+':'+pointKey(p))%61} depthLeft={exposed(near[3])} depthRight={exposed(near[2])}/>}
  {kind==='grass'&&map.biome==='sky'&&<path d="M-40 0 0-20 40 0 0 20Z" fill="#b2a6d5" opacity=".16"/>}
  {kind==='road'&&<g fill="none" stroke={map.biome==='grove'?'#b7c793':'#dfd4aa'} strokeWidth="1.6" opacity=".55">
   {near.map((n,i)=>map.tile(n)!=='road'&&map.tile(n)!=='plaza'&&map.tile(n)!=='bridge'&&<path key={i} d={['M-37 0 0-18.5','M0-18.5 37 0','M37 0 0 18.5','M0 18.5-37 0'][i]}/>)}
  </g>}
  {kind==='garden'&&map.biome==='alpine'&&<path d="M-40 0 0-20 40 0 0 20Z" fill="#ebf1ec" opacity=".35"/>}
 </g>;
}
export function CityProp({id,dir=0,size,offsetX=0,offsetY=0}:{id:number;dir?:number;size?:number;offsetX?:number;offsetY?:number}){
 const p=propFor(id);if(!p)return null;
 const d=p.order?.[dir]??dir,[ax,ay]=p.anchorByDirection?.[d]??p.anchor??[.5,1-14/p.size];
 const side=size??Math.min(78,p.size*.8);
 return <svg data-city-prop={id} x={offsetX-side*ax} y={offsetY-side*ay} width={side} height={side} viewBox={`${d%2} ${Math.floor(d/2)} 1 1`} overflow="hidden" pointerEvents="none">
  <image width={2} height={2} href={assetUrl('sprites/frontier-quarter/codex/webp/'+p.file+'.webp')}/>
 </svg>;
}
export function cityHomeFinish(home:Garden|undefined):{wall:QuarterMaterial;roof:QuarterMaterial}|undefined{
 const room=home&&yardRooms(home).find(r=>r.roofHeight!==null&&r.boundary.some(id=>home.walls?.[id]?.kind==='door'));
 if(!home||!room)return;
 const selected=home.roomSettings?.[roomKey(room)]?.roof??'auto';
 return {wall:quarterFinishes[room.material],roof:quarterFinishes[selected==='auto'?room.material:selected]};
}
export function CityBuilding({prefix,map,p,site,night,homeFinish}:{prefix:string;map:CityLayout;p:Point;site:CitySite;night:boolean;homeFinish?:{wall:QuarterMaterial;roof:QuarterMaterial}}){
 const district=site.id.startsWith('site-')?districtSheets[map.biome][Number(site.id.slice(5))]:undefined;
 if(district!==undefined&&site.footprint.length===4){
  return <g data-city-building={site.id} data-city-district={district}>
   <DistrictArt p={p} footprint={site.footprint} point={site.point} door={site.door} sheet={district} night={night}/>
  </g>;
 }
 const f=CITY_FINISHES[map.biome],primary=same(site.point,p),foot=new Set(site.footprint.map(pointKey)),near=neighbors(p);
 const banks=near.map(n=>!foot.has(pointKey(n)));
 // Each district uses one compatible facade and contiguous joined roof. Site
 // footprints have no internal visible walls; the two near edges alone draw.
 const wall=homeFinish?.wall??(site.id.startsWith('cottage-')?f.wall:site.id==='market'?f.trim:site.id==='homes'?f.wall:site.id==='dining'?'timber':f.wall);
 const roof=homeFinish?.roof??(site.id==='market'?'mosaic':site.id==='homes'?'timber':site.id==='dining'?f.trim:f.roof);
 const base=site.id==='inn'?21:site.id.startsWith('site-')?5:0;
 const facadeKind=(n:Point)=>same(n,site.door)?'door' as const:'window' as const;
 return <g transform={`scale(${isoScale})`} data-city-building={site.id} data-city-wall={wall} data-city-roof={roof}>
  {base>0&&<QuarterConstructedPiece prefix={prefix} material={f.trim} shape={base===21?2:0}/>}
  <g transform={`translate(0 ${-base})`}>
   {/* Rear surfaces keep the house volumetric where the camera can see over its front neighbours. */}
   {banks[0]&&<g transform="translate(-40 -20)"><QuarterEdgeWall prefix={prefix} material={wall} kind="wall" flip postStart={false} postEnd={false}/></g>}
   {banks[1]&&<g transform="translate(40 -20)"><QuarterEdgeWall prefix={prefix} material={wall} kind="wall" postStart={false} postEnd={false}/></g>}
   {banks[3]&&<QuarterEdgeWall prefix={prefix} material={wall} kind={facadeKind(near[3])} postStart={banks[0]} postEnd={banks[2]}/>}
   {banks[2]&&<QuarterEdgeWall prefix={prefix} material={wall} kind={facadeKind(near[2])} flip postStart={banks[1]} postEnd={banks[3]}/>}
   {night&&<g fill="#ffdc97" opacity=".5">{banks[3]&&<path d="M-29 -24 -12 -15 -12 3 -29 -6Z"/>}{banks[2]&&<path d="M29 -24 12 -15 12 3 29 -6Z"/>}</g>}
   <g transform="translate(0 -42)"><QuarterRoofTile prefix={prefix} material={roof} bank={banks}/></g>
   {primary&&site.id==='inn'&&<g transform="translate(11 -44) scale(.23 .32)"><QuarterConstructedPiece prefix={prefix} material="brick" shape={2}/></g>}
   {primary&&site.id.startsWith('site-')&&<g transform="translate(0 -43)"><CityProp id={f.landmark} size={45}/></g>}
   {primary&&site.id==='market'&&<g transform="translate(0 -3)"><CityProp id={f.trade} size={65} offsetX={12} offsetY={13}/></g>}
   {primary&&site.id==='inn'&&<CityProp id={10000212} size={33} offsetX={24} offsetY={-21}/>}
  </g>
 </g>;
}
// Small street furniture stays at tile margins; only the trees occupy tiles
// and are already collision-checked by the city model.
export function cityDecoration(map:CityLayout,p:Point,kind:CityTile|'estate',site?:CitySite){
 const f=CITY_FINISHES[map.biome],value=hash(map.seed+':decor:'+pointKey(p));
 if(kind==='tree')return {id:f.tree,size:85,x:0,y:0};
 if(site?.id==='square')return {id:20000004,size:53,x:23,y:2};
 if(site&&site.id!=='square')return {id:site.id==='market'?10000216:site.id==='inn'?10000212:site.id==='dining'?20000016:site.id==='homes'?10000008:f.craft,size:42,x:-24,y:10};
 if(kind==='road'){
  if(value%17===0)return {id:10000004,size:55,x:-25,y:-3};
  if(value%21===0)return {id:10000224,size:42,x:24,y:3};
 }
 if(kind==='garden'&&value%3===0)return {id:f.garden[value%f.garden.length],size:48,x:12,y:0};
 if(kind==='grass'&&cityDistance(p,{x:0,y:0})>3){
  if(neighbors(p).some(n=>map.tile(n)==='water')&&value%5===0)return {id:f.waterside,size:39,x:17,y:0};
  if(value%23===0)return {id:20000224,size:42,x:-16,y:6};
 }
 return null;
}

// The property workflow supplies ownership and structural status. An undeveloped
// estate is a fenced reservation, not a false finished building.
export function CityEstatePlot({prefix,map,p,owned}:{prefix:string;map:CityLayout;p:Point;owned:boolean}){
 return <g data-city-estate={owned?'owned':'available'} transform="scale(.9)"><QuarterGroundTile prefix={prefix} material="soil" variation={hash(pointKey(p))%61}/>
  <path d="M-39 0 0-19 39 0 0 19Z" stroke={owned?'#8fc0bc':'#dfc188'} strokeWidth={2} strokeDasharray="4 3" fill="none"/>
  <path d="M-39 1v-9M0 20V10M39 1v-9" stroke="#b5a077" strokeWidth={3}/>
 </g>;
}

// A subset of the original impassable tree cells near district ring streets
// house small background cottages. They have no service entrance or saved
// inventory; the town's existing nine interactive facilities remain distinct.
export function cityCottage(map:CityLayout,p:Point,kind:CityTile):CitySite|undefined{
 if(kind!=='tree'||hash(map.seed+':cottage:'+pointKey(p))%3!==0||!neighbors(p).some(n=>map.tile(n)==='road'))return;
 return {id:'cottage-'+pointKey(p),point:p,door:p,footprint:[p]};
}
