import type {DungeonRecon} from './dungeonRecon';
import {reconFeature} from './DungeonReconPanel';
import { TERRAIN, type Terrain } from "./frontierContent";
import { useSurveyCamera } from './useSurveyCamera';
import React, {useState} from 'react';
import { Cog, ScrollText, Signpost, LocateFixed, ZoomIn, ZoomOut } from 'lucide-react';
import { assetUrl } from '../../../utils/assetPaths';
import { DIRECTIONS, FEATURES, neighbor, floorBounds, type Feature, type Floor } from './world';
import {project, survey, surfaceLinks, wallEdges} from './quarter';
import {QuarterDungeonWall, QuarterMasonryDefs, dungeonWallJunctions, RegionMasonry} from './QuarterDungeonWall';
import type { Local } from './ui';
import {WAYMARK_COLORS,WAYMARK_NAMES,WAYMARK_SYMBOLS,type WaymarkKind} from './dungeonWaymark';

import type { CircuitMode } from './fieldworkState';
import type { Biome } from './content';

const regionTiles = {academy:0, grove:1, coast:2, alpine:3, ember:4, sky:5} satisfies Record<Biome,number>;

function RegionFloor({biome}:{biome:Biome}) {
  const index=regionTiles[biome];
  return <svg data-region={biome} x={-49} y={-24.5} width={98} height={49}
    overflow="hidden" viewBox={`${index%3*256} ${Math.floor(index/3)*128} 256 128`}>
    <use href="#frontier-regions"/>
  </svg>;
}


export const quarterPortraits = ['f', 'm'].flatMap(prefix => Array.from({ length: 20 }, (_, i) => prefix + (i + 1)));
export const walkers = new Set(quarterPortraits);

const frames = {
  puddle:0, ice:1, heat:2, steam:3, moss:4, wire:5, fire:6, resin:7, oil:8,
} satisfies Record<Exclude<Terrain,'floor'>,number>;

function Surface({kind}:{kind:keyof typeof frames}){
  const frame=frames[kind];
  // Leave room above the diamond for steam and flames.
  return <svg data-ground={kind} x={-49} y={-35} width={98} height={60}
    viewBox={`${frame%3*256} ${Math.floor(frame/3)*256+30} 256 184`}
    preserveAspectRatio="none" overflow="hidden">
    <use href="#frontier-ground"/>
  </svg>;
}

const atlas=assetUrl('sprites/frontier-quarter/ruins.webp');
// x, y, crop width, crop height, rendered width, anchor above the baseline
const sprites={
  slate:[10,65,300,178,98,24], moss:[320,65,303,178,98,24],
  sand:[634,65,298,178,98,24], path:[944,65,299,178,98,24],
  wall:[25,287,278,298,60,16], vein:[326,291,283,279,65,16],
  stairs:[636,292,295,288,76,18], cache:[955,302,286,264,58,14],
  pack:[10,625,298,258,68,12], guardian:[322,595,291,289,78,12],
  runes:[629,588,306,298,78,15], sanctum:[947,579,291,311,62,15],
  trap:[7,958,310,234,64,16], beacon:[354,908,193,299,33,6],
} as const satisfies Record<Feature|string,readonly number[]>;

function Sprite({id}:{id:keyof typeof sprites}) {
  const [x,y,w,h,width,anchor]=sprites[id];
  const height=width*(id==='slate'||id==='moss'||id==='sand'||id==='path'?0.5:h/w);
  return <svg x={-width/2} y={anchor-height} width={width} height={height} viewBox={[x,y,w,h].join(' ')} preserveAspectRatio="none" overflow="hidden">
    <use href="#frontier-survey-sheet"/>
  </svg>;
}

// Chromium can suppress the compatibility click immediately after a pinch.
// Use pointer release for direct touches and keep click for keyboard and mouse.
function cameraButton(action:()=>void) {
  return {
    onPointerUp(e:React.PointerEvent<HTMLButtonElement>) {
      if(e.pointerType!=='touch'||!e.isPrimary)return;
      const box=e.currentTarget.getBoundingClientRect();
      if(e.clientX>=box.left && e.clientX<=box.right && e.clientY>=box.top && e.clientY<=box.bottom)action();
    },
    onClick(e:React.MouseEvent<HTMLButtonElement>) {
      if(e.detail===0 || (e.nativeEvent as PointerEvent).pointerType!=='touch')action();
    },
  };
}

function Waymark({kind,cell,t,beside=false}:{kind:WaymarkKind;cell:number;t:Local;beside?:boolean}){
 const color=WAYMARK_COLORS[kind];
 return <g data-quarter-waymark={kind} data-waymark-cell={cell} transform={beside?'translate(29 -6) scale(.8)':'translate(8 -10) scale(.8)'} pointerEvents="none">
  <title>{t(WAYMARK_NAMES[kind])}</title>
  <path d="M0 10 V0 M-9 -12 H7 L11 -6 7 0 H-9Z" stroke="#12262c" strokeWidth="4" strokeLinejoin="round" fill="#12262c"/>
  <path d="M0 10 V0 M-9 -12 H7 L11 -6 7 0 H-9Z" stroke={color} strokeWidth="1.6" strokeLinejoin="round" fill="#26424b"/>
  <text x={0} y={-3} textAnchor="middle" fill={color} fontSize={11} fontWeight={800}>{WAYMARK_SYMBOLS[kind]}</text>
 </g>;
}

export default function QuarterSurvey({circuit,landmarksAt,waymarksAt,reconAt,litCells=[],biome,floor,cell,seen,cleared,t,plan,walk,field,terrain,forecast,scouted}:{
  circuit?: CircuitMode | null;
  landmarksAt?:(cell:number)=>'device'|'inscription'|'shortcut'|'beacon'|'supply'|undefined;
  waymarksAt?:(cell:number)=>WaymarkKind|undefined;
  reconAt?:(cell:number)=>DungeonRecon|undefined;
  litCells?:readonly number[];
  biome:Biome; floor:Floor;cell:number;seen:number[];cleared:number[];t:Local;
  forecast?:(cell:number,kind:Terrain)=>string;
  terrain:(cell:number)=>Terrain; scouted?:number;
  field?:{portrait:string; direction:number; exit:()=>void; step:(target:number)=>void; retreat?:number|null};
  plan:(destination:number)=>number[]; walk:(destination:number)=>void;
}) {

  const [masonryReady,setMasonryReady]=useState(false);
  const [goal,pick]=useState(cell);

  React.useLayoutEffect(()=>pick(cell),[cell]);
  const bounds=floorBounds(floor),{explored,cells}=survey(seen,cell,bounds);
  const waymark=(i:number)=>explored.has(i)?waymarksAt?.(i):undefined;
  const selectedWaymark=waymark(goal);
  const recon=goal===cell?undefined:reconAt?.(goal);
  const reconLabel=recon?t(['偵察済・未踏','Scouted, not visited','ていさつずみ・まだ あるいていない'])+' · '+t(reconFeature(floor.features[goal]))+' · '+t(TERRAIN[recon.terrain].name):undefined;
  const adjacent=field && !selectedWaymark && floor.open.has(goal) && [0,1,2,3].some(dir=>neighbor(cell,dir,bounds)===goal)
    && (field.retreat===undefined || field.retreat===goal);
  const path=goal===cell ? [] : adjacent ? [goal] : plan(goal);
  const floors=cells.filter(i=>floor.open.has(i));
  const stop=path.at(-1);
  const partial=stop!==undefined && stop!==goal;
  const active=(i:number)=>explored.has(i)&&!cleared.includes(i)?floor.features[i]:undefined;
  // Match the paper map: only the visited floor and its one-cell fringe.
  const marker=(i:number)=>floors.includes(i) ? landmarksAt?.(i) : undefined;
  const selected=marker(goal);
  const markerName=(kind:NonNullable<typeof selected>)=>kind==='device'
    ? circuit==='channel' ? t(['仕掛け・通電','Mechanism on','しかけ・つうでん'])
      : circuit==='isolate' ? t(['仕掛け・遮断','Mechanism isolated','しかけ・しゃだん'])
      : circuit===null ? t(['仕掛け・調査済','Mechanism inspected','しらべた しかけ'])
      : t(['仕掛け','Mechanism','しかけ'])
    : kind==='supply' ? t(['補給箱','Supply cache','ほきゅうばこ']) : kind==='inscription' ? t(['刻印','Inscription','こくいん']) : kind==='beacon' ? t(['探索灯標','Route lantern','たんさく とうひょう']) : t(['近道','Shortcut','ちかみち']);
  const landmarks=floors.filter(i=>i===cell||i===goal||path.includes(i)||active(i)||marker(i)||waymark(i)||reconAt?.(i)).map(i=>project(i));
  const boundaryWalls=wallEdges(explored,floor.open);
  const wallCovers=({x,y}:typeof boundaryWalls[number])=>landmarks.some(p=>Math.abs(p.x-x)<28&&p.y<y&&y-p.y<49);
  const wallJoins=dungeonWallJunctions(boundaryWalls,wallCovers);
  const ground=(i:number)=>explored.has(i)||i===scouted ? terrain(i) : 'floor';
  const joins=(['puddle','ice','snow','moss'] as const).map((kind,index)=>{
    const ids=floors.filter(i=>(explored.has(i)||i===scouted)&&
      (kind==='snow'?biome==='alpine'&&ground(i)==='floor':ground(i)===kind));
    return {kind,index,d:surfaceLinks(ids)};
  }).filter(j=>j.d);
  const maskBounds=floor.layout?{x:-48*(bounds.height+1),y:-96,width:48*(bounds.width+bounds.height+2),height:48*(bounds.width+bounds.height+3)}:{x:-480,y:-96,width:960,height:960};
  const focus=ground(goal);
  const surfaceName=focus==='floor' ? null : t(TERRAIN[focus].name);
  const detail=surfaceName && forecast?.(goal,focus);
  const underfoot=active(cell);
  const {bindings,zoom,scaleBy,reset,world}=useSurveyCamera(cell,next=>{
    if(!cells.includes(next)||!floor.open.has(next))return false;
    pick(next);
    return true;
  },field?174:390,bounds);
  const actor=React.useRef<SVGGElement>(null);
  const idle=React.useRef<SVGImageElement>(null);
  const stride=React.useRef<SVGImageElement>(null);
  const readyWalk=React.useRef<string | null>(null);
  const portrait=field?.portrait;
  const previous=React.useRef(cell);
  React.useLayoutEffect(()=>{
    const from=project(previous.current), to=project(cell);
    previous.current=cell;
    const dx=to.x-from.x, dy=to.y-from.y;
    if(!world.current || !actor.current || Math.abs(dx)!==48 || Math.abs(dy)!==24 ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Counter-move the actor inside the tracking layer. Logical movement is instant.
    const timing={duration:190,easing:'ease-in-out'};
    const pan=world.current.animate([
      {transform:`translate(${dx}px,${dy}px)`},{transform:'translate(0,0)'}
    ],timing);
    const step=actor.current.animate([
      {transform:`translate(${-dx}px,${-dy}px)`},
      {transform:`translate(${-dx/2}px,${-dy/2-3}px)`},
      {transform:'translate(0,0)'}
    ],timing);
    const animations=[pan,step];
    if(stride.current && idle.current && readyWalk.current===portrait){
      const cycle={duration:timing.duration,easing:'steps(4, end)'};
      animations.push(
        idle.current.animate([{opacity:0},{opacity:0}],cycle),
        stride.current.animate([
          {opacity:1,transform:'translateX(0px)'},
          {opacity:1,transform:'translateX(-512px)'}
        ],cycle)
      );
    }
    return ()=>animations.forEach(animation=>animation.cancel());
  },[cell,portrait]);
  const label=t(['探索経路','Survey route','たんさくけいろ']);
  return <section style={{position:field?'absolute':'relative',inset:field?0:undefined,gridColumn:'1/-1',minWidth:0,touchAction:'manipulation'}}>
    <svg role="img" aria-label={label} style={{display:'block',width:'100%',height:field?'100%':'clamp(190px,44dvh,460px)',background:'radial-gradient(ellipse,#23444a,#091721)',borderRadius:12,touchAction:'none',cursor:'grab'}}
      {...bindings}>
      <defs>
        <image id="fr-join-sheet" href={assetUrl('sprites/frontier-quarter/codex/webp/joins.webp')} width={1254} height={1254}/>
        <filter id="fr-soft" filterUnits="userSpaceOnUse" {...maskBounds}>
          <feGaussianBlur stdDeviation="4"/>
        </filter>
        {joins.map(({kind,index,d})=><React.Fragment key={kind}>
          <pattern id={'fr-fill-'+kind} patternUnits="userSpaceOnUse" width="384" height="384">
            {[0,1,2,3].map(k=><g key={k} transform={`translate(${k%2?384:0} ${k>1?384:0}) scale(${k%2?-1:1} ${k>1?-1:1})`}>
              <svg width="192" height="192" overflow="hidden" viewBox={`${index%2*627+4} ${Math.floor(index/2)*627+4} 619 619`}><use href="#fr-join-sheet"/></svg>
            </g>)}
          </pattern>
          <mask id={'fr-band-'+kind} maskUnits="userSpaceOnUse" {...maskBounds}>
            <path d={d} fill="none" stroke="white" strokeLinecap="round" strokeWidth={kind==='snow'?34:51} filter="url(#fr-soft)"/>
          </mask>
        </React.Fragment>)}
        <QuarterMasonryDefs prefix="frontier-survey" biome={biome} ready={setMasonryReady}/>
        <image id="frontier-regions" href={assetUrl("sprites/frontier-quarter/regions.webp")} width={768} height={256}/><image id="frontier-survey-sheet" href={atlas} width={1254} height={1254}/><image id="frontier-ground" href={assetUrl('sprites/frontier-quarter/ground.webp')} width={768} height={768}/></defs>
      <g ref={world}>
      {floors.map(i=>{
        const p=project(i);
        const kind=ground(i);
        return <g key={i} transform={`translate(${p.x} ${p.y})`} opacity={explored.has(i)||i===scouted?1:0.52}>
          {kind!=='floor' && <Surface kind={kind}/>}
          {(kind==='floor'||path.includes(i)) && <g opacity={kind==='floor'?1:0.35}>
          {path.includes(i)||cell===i ? <Sprite id="path"/> : explored.has(i) ? <RegionFloor biome={biome}/> : <Sprite id="sand"/>}</g>}
        </g>;
      })}
      {floors.filter(i=>litCells.includes(i)&&explored.has(i)).map(i=>{const p=project(i);return <g key={'lit:'+i} data-beacon-lit={i} transform={`translate(${p.x} ${p.y})`} pointerEvents="none"><path d="M0 -21L42 0 0 21 -42 0Z" fill="none" stroke="#fbd480" strokeWidth="2" strokeDasharray="4 4"/><circle cx="0" cy="14" r="2.5" fill="#fbd480"/></g>})}
      {floors.filter(i=>!explored.has(i)&&reconAt?.(i)).map(i=>{const p=project(i);return <g key={'recon:'+i} data-quarter-recon={i} transform={`translate(${p.x} ${p.y})`} pointerEvents="none"><path d="M0 -21 42 0 0 21 -42 0Z" fill="none" stroke="#a6d9f6" strokeWidth={2} strokeDasharray="5 4"/><ellipse cy={-3} rx={13} ry={8} fill="#17384b" stroke="#a6d9f6" strokeWidth={1.8}/><circle cy={-3} r={3} fill="#a6d9f6"/></g>})}
      {field&&[0,1,2,3].map(dir=>{
        const next=neighbor(cell,dir,bounds);
        if(!floor.open.has(next)||(field.retreat!==undefined&&field.retreat!==next))return null;
        const p=project(next),from=project(cell),dx=Math.sign(p.x-from.x),dy=Math.sign(p.y-from.y);
        // Mark an opening at the shared edge, never on a wall or a hazard icon.
        const mid={x:(p.x+from.x)/2,y:(p.y+from.y)/2};
        return <g key={dir} data-quarter-passage={dir} transform={`translate(${mid.x} ${mid.y}) scale(${dx} ${dy})`} pointerEvents="none">
          <path d="M-6 -1L5 2 -2 -5" stroke="#102b31" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
          <path d="M-6 -1L5 2 -2 -5" stroke="#b4f1d7" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
        </g>;
      })}
      <g transform="scale(1 .5)" pointerEvents="none">
        {joins.map(({kind})=><rect key={kind} data-join={kind} {...maskBounds}
          fill={'url(#fr-fill-'+kind+')'} mask={'url(#fr-band-'+kind+')'} opacity={kind==='snow'?0.72:0.94}/>)}
      </g>
      {[
        ...floors.map(i=>({y:project(i).y,cell:i})),
        ...boundaryWalls.map(edge=>({y:edge.y,edge})),
      ].sort((a,b)=>a.y-b.y).map(entry=>{
        if('edge' in entry){
          const {key}=entry.edge;
          const covers=wallCovers(entry.edge);
          return <QuarterDungeonWall key={key} edge={entry.edge} biome={biome} prefix="frontier-survey" covers={covers} joins={wallJoins.get(key)}/>;
        }
        const i=entry.cell;
        const p=project(i),mark=waymark(i);
        if(i===cell && field){
          const frame=field.direction;
          return <g key={i} transform={`translate(${p.x} ${p.y})`}>
            {(marker(i)==='beacon'||marker(i)==='supply')&&<g data-landmark={marker(i)} transform={marker(i)==='beacon'?'translate(25 -2) scale(.72)':'translate(25 -2) scale(.65)'} pointerEvents="none"><title>{markerName(marker(i)!)}</title><Sprite id={marker(i)==='supply'?'cache':'beacon'}/>{marker(i)==='supply'&&<text x={0} y={-18} textAnchor="middle" fill="#a7ffe5" fontSize={18}>+</text>}</g>}
            {mark&&<Waymark kind={mark} cell={i} t={t} beside/>}
            <g ref={actor}>
            {walkers.has(field.portrait)
              ? <svg x={-36} y={-65} width={72} height={72} overflow="hidden" viewBox={`${frame%2*256} ${Math.floor(frame/2)*256} 256 256`}>
                  <image ref={idle} href={assetUrl('sprites/frontier-quarter/'+field.portrait+'.webp')} width={512} height={512}/>

                  <svg x={frame%2*256} y={Math.floor(frame/2)*256} width={256} height={256}
                    overflow="hidden" viewBox={`0 ${frame*128} 128 128`}>
                    <image key={field.portrait} ref={stride} opacity={0}
                      onLoad={()=>{readyWalk.current=field.portrait}}
                      onError={()=>{readyWalk.current=null}} width={512} height={512}
                      href={assetUrl('sprites/frontier-quarter/'+field.portrait+'_walk.webp')}/>
                  </svg>
                </svg>
              : <image href={assetUrl('sprites/school-adventure/'+field.portrait+'.webp')} x={-20} y={-50} width={40} height={50} preserveAspectRatio="xMidYMin slice"/>}
            </g>
          </g>;
        }
        const id=i===cell?'beacon':active(i);
        if(id==='stairs' && masonryReady) return <g key={i} transform={`translate(${p.x} ${p.y})`}>
          <title>{t(FEATURES.stairs)}</title>
          <g transform="translate(0 6) scale(.74)"><Sprite id="stairs"/></g>
          <RegionMasonry biome={biome} prefix="frontier-survey" ready={masonryReady} gate/>
        </g>;
        const kind=marker(i);
        if(!kind || i===cell) return id||mark ? <g key={i} transform={`translate(${p.x} ${p.y})`}>{id&&<Sprite id={id}/>} {mark&&<Waymark kind={mark} cell={i} t={t} beside={i===cell}/>}</g> : null;
        const Icon=kind==='device' ? Cog : kind==='inscription' ? ScrollText : Signpost;
        return <g key={i} transform={`translate(${p.x} ${p.y})`}>
          {id && <Sprite id={id}/>}
          <g data-landmark={kind} data-circuit={kind==='device' ? circuit : undefined} pointerEvents="none" transform={id?'translate(9 -18)':'translate(-10 -13)'}>
            <title>{markerName(kind)}</title>
            {kind==='supply'?<><Sprite id="cache"/><text x={0} y={-18} textAnchor="middle" fill="#a7ffe5" fontSize={16}>+</text></>:kind==='beacon'?<Sprite id="beacon"/>:<><Icon size={20} strokeWidth={4} color="#10242e"/>
            <Icon size={20} color={kind==='shortcut'||(kind==='device'&&circuit==='channel')?'#8afae5':'#ffdf95'}/></>}
          </g>
        </g>;
      })}
      </g>
    </svg>
    {field ? <div style={{position:'absolute',top:3,left:4,right:4,display:'flex',gap:4,alignItems:'center'}}>
      <div style={{position:"absolute",top:"100%",right:0,display:"flex",gap:4}}>
        <button type="button" style={{minWidth:44,minHeight:44}} aria-label={t(['縮小','Zoom out'])} disabled={zoom<=0.5} {...cameraButton(()=>scaleBy(0.8))}><ZoomOut size={20}/></button>
        <button type="button" style={{minWidth:44,minHeight:44}} aria-label={t(['拡大','Zoom in'])} disabled={zoom>=3} {...cameraButton(()=>scaleBy(1.25))}><ZoomIn size={20}/></button>
      </div>
      <button type="button" onClick={field.exit}>{t(['一人称','First person','いちにんしょう'])}</button>
      <span aria-live="polite" style={{flex:1,minWidth:0,fontSize:13,lineHeight:1.15,textShadow:'0 1px 3px black'}}>
        {t(DIRECTIONS[field.direction])}{reconLabel&&' · '+reconLabel}{selectedWaymark&&' · '+t(WAYMARK_NAMES[selectedWaymark])}{selected && ' · '+markerName(selected)}{surfaceName && ' · '+surfaceName}
        {detail && <span style={{display:'block',color:'#ffdfa2'}}>{detail}</span>}
        {underfoot && <strong style={{display:'block',color:'#ffe0a0'}}>{t(FEATURES[underfoot])}</strong>}
      </span>
      {adjacent && field ? <button type="button" style={{minHeight:44}} onClick={()=>field.step(goal)}>
        {t(['一歩進む','Step here','いっぽ すすむ'])}
      </button> : stop!==undefined && <button type="button" onClick={()=>walk(goal)}>{t(['移動','Walk','いどう'])} · {path.length}</button>}
      <button type="button" aria-label={t(['現在地','Center on me'])} {...cameraButton(()=>{pick(cell);reset()})}><LocateFixed size={20}/></button>
    </div> : <div style={{display:'flex',alignItems:'center',gap:5,marginTop:6}}>
      <span aria-live="polite" style={{flex:1,fontSize:13}}>
        {surfaceName && <strong style={{display:'block'}}>{surfaceName} · {detail}</strong>}
        {reconLabel&&<strong style={{display:'block',color:'#a6d9f6'}}>{reconLabel}</strong>}
        {selectedWaymark && t(WAYMARK_NAMES[selectedWaymark])+' · '}
        {selected && markerName(selected)+' · '}
        {goal===cell ? t(['灯りが現在地。床をタップして経路を確認','Lantern marks your position. Tap a tile to plan.','ゆかをタップして みちをみよう'])
          : !explored.has(goal) ? t(['未探索。手動で進もう','Unexplored. Move manually.','まだ しらべていないよ'])
          : !path.length ? t(['自動移動できる道がありません','No automatic route','じどうで すすめません'])
          : [partial ? t(['途中まで','Partway','とちゅうまで']) : active(goal) ? t(FEATURES[active(goal)!]) : label,
            path.length+t(['歩',' steps','ほ'])].join(' · ')}
      </span>
      {stop!==undefined && <button type="button" style={{minHeight:44}} onClick={()=>walk(goal)}>
        {t(['移動','Walk','いどう'])}
      </button>}
      <button type="button" style={{minWidth:44,minHeight:44}} aria-label={t(['縮小','Zoom out'])} disabled={zoom<=0.5} {...cameraButton(()=>scaleBy(0.8))}><ZoomOut size={20}/></button>
      <button type="button" style={{minWidth:44,minHeight:44}} aria-label={t(['現在地','Center on me'])} {...cameraButton(()=>{pick(cell);reset()})}><LocateFixed size={20}/></button>
      <button type="button" style={{minWidth:44,minHeight:44}} aria-label={t(['拡大','Zoom in'])} disabled={zoom>=3} {...cameraButton(()=>scaleBy(1.25))}><ZoomIn size={20}/></button>
    </div>}
  </section>;
}
