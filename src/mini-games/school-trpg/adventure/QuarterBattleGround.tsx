import React from 'react';
import { assetUrl } from '../../../utils/assetPaths';
import type { Biome } from './content';
import {useFrontierGraphics} from './graphicsQuality';
import type { Terrain } from './frontierContent';
import { project, wallEdges } from './quarter';
import type { QuarterCombatFrame } from './quarterCombat';
import { neighbor, type Floor } from './world';
const regions={academy:0,grove:1,coast:2,alpine:3,ember:4,sky:5} satisfies Record<Biome,number>;
const surfaces={puddle:0,ice:1,heat:2,steam:3,moss:4,wire:5,fire:6,resin:7,oil:8} satisfies Record<Exclude<Terrain,'floor'>,number>;
const groundAtlas=assetUrl('sprites/frontier-quarter/ground.webp');
const regionAtlas=assetUrl('sprites/frontier-quarter/regions.webp');
const ruinsAtlas=assetUrl('sprites/frontier-quarter/ruins.webp');

// Actual regional materials and terrain atlas are shared with QuarterSurvey.
// Foreground walls remain lowered/faded during battle to preserve target access.
export function QuarterBattleGround({frame,cells,floor,biome,terrain,actors,surface=false,blocked={}}:{frame:QuarterCombatFrame; cells:readonly number[];floor:Floor;biome:Biome;terrain:(i:number)=>Terrain;actors:ReadonlySet<number>;surface?:boolean;blocked?:Record<number,'water'|'tree'|'edge'>}) {
 const {quality}=useFrontierGraphics();
 const low=quality==='low';
 const colors={academy:"#71865e",grove:"#597843",coast:"#b4a16e",alpine:"#b7cbd1",ember:"#806557",sky:"#899b96"};
 const region=regions[biome];
 const walls=surface?[]:wallEdges(new Set(cells),floor.open).filter(({x,y})=>x+30>=frame.left&&x-30<=frame.left+frame.width&&y+18>=frame.top&&y-52<=frame.top+frame.height);
 const outdoor=biome==='alpine'?6:biome==='coast'?1:biome==='ember'?3:biome==='grove'?7:0;
 const outdoorAtlas=assetUrl('sprites/frontier-quarter/codex/webp/'+(outdoor>=4?'joins.webp':'codex/cx-000001.webp'));
 const points=[...actors].map(i=>project(i));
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
      {!surface&&<image id="sa-qb-ruins" href={ruinsAtlas} width={1254} height={1254}/>}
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
      const {x,y}=project(i);
      if(x+49<frame.left||x-49>frame.left+frame.width||y+25<frame.top||y-35>frame.top+frame.height)return null;
      const kind=terrain(i);
      return <g key={i} data-quarter-terrain={i}>
        {surface?<path d={diamond(x,y)} fill={low?colors[biome]:"url(#sa-qb-outdoor)"} stroke="#b5d2b218" strokeWidth=".8"/>:<svg transform={`translate(${x} ${y})`} x={-49} y={-24.5} width={98} height={49} overflow="hidden" viewBox={`${region%3*256} ${Math.floor(region/3)*128} 256 128`}>
          <use href="#sa-qb-regions"/>
        </svg>}
        {kind!=='floor'&&<svg transform={`translate(${x} ${y})`} data-ground={kind} x={-49} y={-35} width={98} height={60} overflow="hidden" viewBox={`${surfaces[kind]%3*256} ${Math.floor(surfaces[kind]/3)*256+30} 256 184`} preserveAspectRatio="none">
          <use href="#sa-qb-ground"/>
        </svg>}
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
    {walls.sort((a,b)=>a.y-b.y).map(({key,x,y,mirror,front})=>{
      const covers=points.some(p=>Math.abs(p.x-x)<51&&p.y<y&&y-p.y<76);
      return <g key={key} data-quarter-wall={key} transform={`translate(${x} ${y}) scale(${mirror?-1:1} 1)`} opacity={covers?0.22:front?0.48:0.92}>
        <svg x={-30} y={-52} width={60} height={70} overflow="hidden" viewBox="25 287 278 298" preserveAspectRatio="none"><use href="#sa-qb-ruins"/></svg>
      </g>;
    })}
 </svg>;
}

export function QuarterCombatHero({portrait,direction}:{portrait:string;direction:number}){
 const asset=assetUrl('sprites/frontier-quarter/'+portrait+'.webp');
 return <svg className="sa-portrait sa-quarter-hero" viewBox={`${direction%2*256} ${Math.floor(direction/2)*256} 256 256`} aria-hidden="true" overflow="hidden">
    <image href={asset} width={512} height={512}/>
 </svg>;
}
