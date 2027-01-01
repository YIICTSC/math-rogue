import { type Fall } from './battleElevation';
import React from 'react';
import { assetUrl } from '../../../utils/assetPaths';
import type { Biome } from './content';
import {useFrontierGraphics} from './graphicsQuality';
import type { Terrain } from './frontierContent';
import { project, wallEdges } from './quarter';
import {QuarterDungeonWall, QuarterMasonryDefs, dungeonWallJunctions} from './QuarterDungeonWall';
import type { QuarterCombatFrame } from './quarterCombat';
import { neighbor, type Floor } from './world';
const regions={academy:0,grove:1,coast:2,alpine:3,ember:4,sky:5} satisfies Record<Biome,number>;
const surfaces={puddle:0,ice:1,heat:2,steam:3,moss:4,wire:5,fire:6,resin:7,oil:8} satisfies Record<Exclude<Terrain,'floor'>,number>;
const groundAtlas=assetUrl('sprites/frontier-quarter/ground.webp');
const regionAtlas=assetUrl('sprites/frontier-quarter/regions.webp');

// Actual regional materials and terrain atlas are shared with QuarterSurvey.
// Foreground walls remain lowered/faded during battle to preserve target access.
export function QuarterBattleGround({frame,cells,floor,biome,terrain,actors,surface=false,blocked={},height=()=>0,fall=()=>null}:{frame:QuarterCombatFrame; cells:readonly number[];floor:Floor;biome:Biome;terrain:(i:number)=>Terrain;actors:ReadonlySet<number>;surface?:boolean;blocked?:Record<number,'water'|'tree'|'edge'>;height?:(cell:number)=>number;fall?:(cell:number)=>Fall|null}) {
 const {quality}=useFrontierGraphics();
 const low=quality==='low';
 const colors={academy:"#71865e",grove:"#597843",coast:"#b4a16e",alpine:"#b7cbd1",ember:"#806557",sky:"#899b96"};
 const region=regions[biome];
 const boundaryWalls=surface?[]:wallEdges(new Set(cells),floor.open).flatMap(edge=>{
   const [cell,dir]=edge.key.split(':').map(Number);
   if(fall(neighbor(cell,dir)))return [];
   return [{...edge,y:edge.y-height(cell)*12}];
 });
 const walls=boundaryWalls.filter(({x,y})=>x+30>=frame.left&&x-30<=frame.left+frame.width&&y+18>=frame.top&&y-52<=frame.top+frame.height);
 const outdoor=biome==='alpine'?6:biome==='coast'?1:biome==='ember'?3:biome==='grove'?7:0;
 const outdoorAtlas=assetUrl('sprites/frontier-quarter/codex/webp/'+(outdoor>=4?'joins.webp':'codex/cx-000001.webp'));
 const points=[...actors].map(i=>project(i,height(i)));
 const wallCovers=({x,y}:typeof boundaryWalls[number])=>points.some(p=>Math.abs(p.x-x)<28&&p.y<y&&y-p.y<49);
 const wallJoins=dungeonWallJunctions(boundaryWalls,wallCovers);
 const blockedCells=surface?Object.keys(blocked).map(Number).filter(i=>{
   const {x,y}=project(i);
   return blocked[i]!=='edge'&&x>=frame.left-95&&x<=frame.left+frame.width+95&&y>=frame.top-48&&y<=frame.top+frame.height+110;
 }).sort((a,b)=>project(a).y-project(b).y||a-b):[];
 const tree=biome==='alpine'?69:biome==='ember'?70:biome==='sky'?71:biome==='coast'?75:biome==='grove'?73:0;
 const treeAtlas=assetUrl('sprites/frontier-quarter/codex/webp/'+(tree?'wataame/wt-'+String(tree).padStart(6,'0')+'.webp':'nest-apple.webp'));
 const waterAtlas=assetUrl('sprites/frontier-quarter/codex/webp/joins.webp');
 const diamond=(x:number,y:number)=>`M${x-48} ${y} ${x} ${y-24} ${x+48} ${y} ${x} ${y+24}z`;
 return <svg className="sa-quarter-combat-ground" viewBox={[frame.left,frame.top,frame.width,frame.height].join(' ')} preserveAspectRatio="none" aria-hidden="true" data-render-quality={quality}>
    <defs>
      <image id="sa-qb-regions" href={regionAtlas} width={768} height={256}/>
      <image id="sa-qb-ground" href={groundAtlas} width={768} height={768}/>
      {!surface&&<QuarterMasonryDefs prefix="sa-qb" biome={biome}/>}
      {surface&&!low&&<pattern id="sa-qb-outdoor" patternUnits="userSpaceOnUse" width={384} height={192}>
        {[0,1,2,3].map(i=><g key={i} transform={`translate(${i%2?384:0} ${i>1?192:0}) scale(${i%2?-1:1} ${i>1?-1:1})`}>
          <svg width="192" height="96" preserveAspectRatio="none" overflow="hidden" viewBox={`${outdoor%2*627+5} ${Math.floor(outdoor%4/2)*627+5} 617 617`}>
            <image href={outdoorAtlas} width={1254} height={1254}/>
          </svg>
        </g>)}
      </pattern>}
      {surface&&!low&&blockedCells.some(i=>blocked[i]==='water')&&<pattern id="sa-qb-water" patternUnits="userSpaceOnUse" width={384} height={192}>
        {[0,1,2,3].map(i=><g key={i} transform={`translate(${i%2?384:0} ${i>1?192:0}) scale(${i%2?-1:1} ${i>1?-1:1})`}>
          <svg width="192" height="96" viewBox="5 5 617 617" preserveAspectRatio="none" overflow="hidden">
            <image href={waterAtlas} width={1254} height={1254}/>
          </svg>
        </g>)}
      </pattern>}
    </defs>
    {blockedCells.map(i=>{
      const {x,y}=project(i);
      const water=blocked[i]==='water';
      return <g key={'blocked/'+i} data-quarter-blocked={blocked[i]} data-cell={i}>
        <path d={diamond(x,y)} fill={water?(low?'#3e8295':'url(#sa-qb-water)'):(low?colors[biome]:'url(#sa-qb-outdoor)')}/>
        {water&&[0,1,2,3].map(dir=>{
          if(blocked[neighbor(i,dir)]==='water')return null;
          const vertices=[[x,y-24],[x+48,y],[x,y+24],[x-48,y]];
          const p=vertices[dir],q=vertices[(dir+1)%4];
          return <path key={dir} d={`M${p.join(' ')}L${q.join(' ')}`} stroke="#8edbd58f" strokeWidth={1.5} strokeLinecap="round"/>;
        })}
      </g>;
    })}
    {cells.map(i=>{
      if(!floor.open.has(i))return null;
      const p=project(i),x=p.x,y=p.y-height(i)*12;
      if(x+49<frame.left||x-49>frame.left+frame.width||y+25<frame.top||y-35>frame.top+frame.height)return null;
      const kind=terrain(i);
      return <g key={i} data-quarter-terrain={i} data-elevation={height(i)}>
        {[1,2].map(dir=>{
          const next=neighbor(i,dir),down=floor.open.has(next)?height(next):0,diff=height(i)-down;
          if(diff<=0)return null;
          const a=dir===1?[x+48,y]:[x,y+24],b=dir===1?[x,y+24]:[x-48,y],dy=diff*12;
          return <path key={dir} data-elevation-edge={diff} d={`M${a.join(' ')}L${b.join(' ')}L${b[0]} ${b[1]+dy}L${a[0]} ${a[1]+dy}Z`} fill={dir===1?'#655547':'#483a37'} stroke={diff>1?'#ffad74':'#ad9a8a'} strokeWidth={diff>1?'1.8':'.7'}/>;
        })}
        {surface?<path d={diamond(x,y)} fill={low?colors[biome]:"url(#sa-qb-outdoor)"} stroke="#b5d2b218" strokeWidth=".8"/>:<svg transform={`translate(${x} ${y})`} x={-49} y={-24.5} width={98} height={49} overflow="hidden" viewBox={`${region%3*256} ${Math.floor(region/3)*128} 256 128`}>
          <use href="#sa-qb-regions"/>
        </svg>}
        {kind!=='floor'&&<svg transform={`translate(${x} ${y})`} data-ground={kind} x={-49} y={-35} width={98} height={60} overflow="hidden" viewBox={`${surfaces[kind]%3*256} ${Math.floor(surfaces[kind]/3)*256+30} 256 184`} preserveAspectRatio="none">
          <use href="#sa-qb-ground"/>
        </svg>}
        {height(i)>0&&<text x={x} y={y+19} fontSize="10" fill="#fff4ce" stroke="#17211f" strokeWidth="2" paintOrder="stroke" textAnchor="middle">▲{height(i)}</text>}
      </g>;
    })}
    {[...new Set(cells.flatMap(i=>[0,1,2,3].map(dir=>neighbor(i,dir))))].filter(i=>!floor.open.has(i)&&fall(i)).map(i=>{
      const f=fall(i)!,{x,y}=project(i);
      return <g key={'fall/'+i} data-fall-cell={i} data-fall-kind={f.kind}>
       <path d={diamond(x,y)} fill={f.kind==='river'?'#197b9c':f.kind==='sea'?'#103d64':'#231d36'} stroke="#ffac73" strokeDasharray="5 3" strokeWidth="2"/>
       <path d={`M${x-8} ${y-7}L${x} ${y+8}L${x+8} ${y-7}Z`} fill="#ffd294"/>
       <text x={x} y={y+19} fontSize="9" fill="#ffe7ae" stroke="#281e28" strokeWidth="2" paintOrder="stroke" textAnchor="middle">{f.fatal?'KO':'−'+f.damage}</text>
      </g>;
    })}
    {blockedCells.filter(i=>blocked[i]==='tree').map(i=>{
      const p=project(i),dir=i%4;
      const size=tree===73?58:tree===75?84:106;
      const base=tree===69 ? .861 : tree===73 ? .734 : tree===71 ? .797 : tree ? .781 : 1-11/size;
      const covers=points.some(actor=>Math.abs(actor.x-p.x)<51&&actor.y<p.y&&p.y-actor.y<86);
      return <g key={'tree/'+i} transform={`translate(${p.x} ${p.y})`} opacity={covers ? .23 : 1}>
        <svg data-quarter-tree={i} x={-size/2} y={-size*base} width={size} height={size} viewBox={`${dir%2} ${Math.floor(dir/2)} 1 1`} overflow="hidden">
          <image href={treeAtlas} width={2} height={2}/>
        </svg>
      </g>;
    })}
    {walls.sort((a,b)=>a.y-b.y).map(edge=>{
      const {key}=edge;
      const covers=wallCovers(edge);
      return <QuarterDungeonWall key={key} edge={edge} biome={biome} prefix="sa-qb" covers={covers} joins={wallJoins.get(key)} combat/>;
    })}
 </svg>;
}

export {HeroActionSprite as QuarterCombatHero} from "./HeroActionSprite";
