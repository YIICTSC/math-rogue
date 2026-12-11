import {useEffect,useRef,useState,type ReactNode} from 'react';
import type {IslandPoint,IslandState} from './engine';
import {IslandRetailRoom3d} from './IslandRetailRoom3d';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import IslandStick from './IslandStick';
import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {limitMoveVector,sweepFreeMovement} from './freeMovement';
import {RETAIL_ENTRY,retailWalkable} from './islandRetailActions';
import {IslandHomeView} from './IslandHomeView';
import {inHome,roomForHomeLevel,homeFurnitureCells,type HomeFurniture} from './homeLayout';

import {LODGE_LOBBY_ENTRY,LODGE_LOBBY_SEAT,LODGE_LOBBY_SOUVENIRS,lodgeLobbyWalkable} from './islandLodgeLobby';

const steps:Record<string,readonly [number,number]>={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]};

const neighborRoom=roomForHomeLevel(0);
const neighborFurniture:readonly (readonly HomeFurniture[])[]=[
 [{item:'bed',x:1,z:1,rotation:0},{item:'bench',x:5,z:2,rotation:0},{item:'lantern',x:1,z:4,rotation:0}],
 [{item:'bed',x:5,z:1,rotation:0},{item:'diningTable',x:2,z:3,rotation:0},{item:'lantern',x:5,z:4,rotation:0}],
 [{item:'bed',x:5,z:2,rotation:0},{item:'studyDesk',x:1,z:1,rotation:0},{item:'bench',x:5,z:4,rotation:0}],
 [{item:'bed',x:1,z:1,rotation:0},{item:'studyDesk',x:4,z:2,rotation:0},{item:'lantern',x:5,z:4,rotation:0}],
];
export function IslandWalkingFoyer({kind,state,lang,paused,lowQuality,neighbor=0,lobbyStart,onLobbyPoint,renderLobby,lobbyConcierge=false,lobbyDisplay}:{kind:'market'|'lodge'|'kitchen'|'neighbor';state:IslandState;lang:0|1|2;paused:boolean;lowQuality:boolean;neighbor?:number;lobbyStart?:IslandPoint;onLobbyPoint?:(point:IslandPoint)=>void;renderLobby?:(point:IslandPoint,map:ReactNode)=>ReactNode;lobbyConcierge?:boolean;lobbyDisplay?:{id:string;color:string;accent:string}|null}){
 const isNeighbor=kind==='neighbor',furniture=neighborFurniture[neighbor]??neighborFurniture[0];
 const isLobby=kind==='lodge',start=isNeighbor?neighborRoom.door:isLobby?LODGE_LOBBY_ENTRY:RETAIL_ENTRY;
 const [point,setPoint]=useState<IslandPoint>(lobbyStart??start),live=useRef<IslandPoint>(lobbyStart??start);
 const onPosition=useRef(onLobbyPoint);onPosition.current=onLobbyPoint;
 const [homeDisplayed,setHomeDisplayed]=useState(false);
 const stick=useRef<IslandPoint>({x:0,z:0}),held=useRef(new Set<string>());
 const traverse=useIslandIndoorDoor(start);
 useEffect(()=>{
  if(paused)return;
  const stop=()=>{held.current.clear();stick.current={x:0,z:0};};
  const occupied=new Set(furniture.flatMap(homeFurnitureCells).map(p=>p.x+','+p.z));
  const walkable=(p:IslandPoint)=>isNeighbor?inHome(p,neighborRoom)&&!occupied.has(p.x+','+p.z):isLobby?lodgeLobbyWalkable(p):retailWalkable(p);
  const down=(e:KeyboardEvent)=>{
   if(e.defaultPrevented||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||!(e.code in steps)||
     (e.target instanceof HTMLElement&&e.target.closest('input,select,textarea,[contenteditable=true],[role=slider]')))return;
   e.preventDefault();if(!e.repeat)held.current.add(e.code);
  };
  const up=(e:KeyboardEvent)=>{held.current.delete(e.code);};
  let frame=0,last=performance.now();
  const tick=(now:number)=>{
   const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
   let x=0,z=0;
   for(const code of held.current){x+=steps[code][0];z+=steps[code][1];}
   const v=limitMoveVector(Math.sign(x)+stick.current.x,Math.sign(z)+stick.current.z);
   const dx=v.x*dt*3.1,dz=v.z*dt*3.1;
   if(traverse(live.current,dx,dz))return;
   const next=sweepFreeMovement(live.current,dx,dz,walkable);
   if(next!==live.current){live.current=next;setPoint(next);onPosition.current?.(next);}
   frame=requestAnimationFrame(tick);
  };
  frame=requestAnimationFrame(tick);
  window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',stop);
  document.addEventListener('visibilitychange',stop);
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);
   window.removeEventListener('blur',stop);document.removeEventListener('visibilitychange',stop);stop();};
 },[paused,traverse,isNeighbor,isLobby,furniture]);
 const moveLabel=['室内の移動','Walk indoors','へやの いどう'][lang];
 const rows=isNeighbor?7:6,baseY=(rows-1)*50;
 const map=<svg viewBox={`0 0 350 ${rows*50}`} width="100%" style={{maxHeight:'35vh'}} role="img" aria-label={['出入口の位置','Doorway location','でいりぐちの いち'][lang]}>
  <rect width="350" height={rows*50} rx="16" fill="#d8ba8e"/>
  {Array.from({length:rows*7},(_,i)=><rect key={i} x={i%7*50+1} y={Math.floor(i/7)*50+1} width="48" height="48" rx="5" fill={i%2?'#ecd2a8':'#ddbd90'}/>)}
  {isNeighbor&&furniture.flatMap(f=>homeFurnitureCells(f).map(p=><rect key={p.x+','+p.z} x={p.x*50+5} y={p.z*50+5} width="40" height="40" rx="7" fill={f.item==='lantern'?'#e9a859':'#96694b'}/>))}
  {isLobby&&<g data-lodge-floor-plan>
   <rect x="105" y="57" width="140" height="34" rx="8" fill="#548976" stroke="#436858" strokeWidth="3"/>
   <path d="M108 62h134" stroke="#eed39b" strokeWidth="5"/>
   <circle cx="211" cy="69" r="7" fill="#edb856"/>
   <rect x={LODGE_LOBBY_SOUVENIRS.x*50+4} y="59" width="43" height="33" rx="5" fill="#bd8c60"/>
   <path d="m61 68 26 2v13H61z" fill="#f8eccb"/>
   <rect x={LODGE_LOBBY_SEAT.x*50+3} y="61" width="43" height="31" rx="7" fill="#799960"/>
   <path d="M24 12h300M24 12v235M324 12v235" fill="none" stroke="#ab865e" strokeWidth="7"/>
   {lobbyConcierge&&<g data-lodge-staff-map aria-hidden="true">
    <rect x="180" y="42" width="23" height="16" rx="6" fill="#526b82"/><circle cx="191" cy="39" r="9" fill="#e7b98d"/>
    <path d="M182 39q1-12 10-11q8 0 8 10Z" fill="#614d45"/>
   </g>}
   {lobbyDisplay&&<g data-lodge-decor-map={lobbyDisplay.id} aria-hidden="true">
    <rect x="126" y="18" width="34" height="24" rx="3" fill="#785e40"/>
    <rect x="129" y="21" width="28" height="18" fill={lobbyDisplay.color}/>
    <circle cx="149" cy="27" r="4" fill={lobbyDisplay.accent}/><path d="m129 38 10-9 9 9Z" fill="#5f786b"/>
   </g>}
  </g>}
  <rect x="154" y={baseY+2} width="42" height="46" rx="6" fill="#527964"/>
  <path d={`M175 ${baseY+15}v20m-6-7 6 7 6-7`} fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round"/>
  <IslandIndoorMarker avatar={state.avatar} lang={lang} x={point.x*50+25} z={point.z*50+25}/>
 </svg>;
 return <section data-island-walking-foyer={kind} data-foyer-pose={point.x.toFixed(3)+','+point.z.toFixed(3)}>
  {isNeighbor?<div className="island-home-foyer" data-neighbor-furnishings={furniture.length}>
    <IslandHomeView room={neighborRoom} furniture={furniture} position={point} avatar={state.avatar} owner={state} selected={null}
     label={moveLabel} lowQuality={lowQuality} onReady={setHomeDisplayed}/>
    {!homeDisplayed&&map}
   </div>:isLobby&&renderLobby?renderLobby(point,map):kind!=='market'?map:<IslandRetailRoom3d kind="market" owner={state} avatar={state.avatar} point={point}
   wear={state.wardrobe?.wear} look={state.clothesWardrobe?.wear} hair={state.salonStyle?.look} active={-1}
   label={moveLabel} lowQuality={lowQuality} fallback={map}/>}
  <IslandStick disabled={paused} label={moveLabel} onVector={(x,z)=>{stick.current={x,z};}}/>
  <p>{['出入口へ歩くと戻れます。','Walk toward the doorway to go back.','でいりぐちへ あるくと もどれるよ。'][lang]}</p>
 </section>;
}
