import {islandVisitWalkStart,type IslandVisitPreview} from './islandVisitPreview';
import {VISIT_MAX_SEAT_ID} from "./islandVisitWire";

export const COTTAGE_STYLES=['cedar','mint','navy'] as const;
type Style=typeof COTTAGE_STYLES[number];
type Presence=Readonly<{tile:number;seat:number}>;
export const COTTAGE_DIRECTIONS=['up','down','left','right'] as const;
type Direction=typeof COTTAGE_DIRECTIONS[number];
type Plot=Readonly<{tile:number;seat:number|null;style:Style}>;
export type IslandVisitCottages=Readonly<{revision:number;plots:readonly Plot[];positions:readonly Presence[]}>;
export type CottageCommand=
 |Readonly<{type:'cottages-step';revision:number;direction:Direction}>
 |Readonly<{type:'cottages-open';revision:number;tiles:readonly number[]}>
 |Readonly<{type:'cottage-place';revision:number;tile:number;style:Style}>
 |Readonly<{type:'cottage-remove';revision:number;tile:number}>
 |Readonly<{type:'cottages-close';revision:number}>;
export const CLOSED_COTTAGES:IslandVisitCottages={revision:0,plots:[],positions:[]};
const integer=(x:unknown):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=0;
const allKeys=(v:object,keys:readonly string[])=>Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));

export function decodeCottageCommand(raw:unknown):CottageCommand|null{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
 const v=raw as Record<string,unknown>;
 if(!integer(v.revision))return null;
 const revision=v.revision;
 if(v.type==='cottages-step'&&allKeys(v,['type','revision','direction'])&&COTTAGE_DIRECTIONS.some(dir=>dir===v.direction))
  return {type:v.type,revision,direction:v.direction as Direction};
 if(v.type==='cottages-open'&&allKeys(v,['type','revision','tiles'])&&Array.isArray(v.tiles)&&v.tiles.length>=1&&v.tiles.length<=3&&v.tiles.every(integer)&&new Set(v.tiles).size===v.tiles.length)
  return {type:v.type,revision,tiles:v.tiles};
 if(v.type==='cottages-close'&&allKeys(v,['type','revision']))return {type:v.type,revision};
 if(!integer(v.tile))return null;
 const tile=v.tile;
 if(v.type==='cottage-remove'&&allKeys(v,['type','revision','tile']))return {type:v.type,revision,tile};
 if(v.type==='cottage-place'&&allKeys(v,['type','revision','tile','style'])&&COTTAGE_STYLES.some(s=>s===v.style))
  return {type:v.type,revision,tile,style:v.style as Style};
 return null;
}

/** Room-local ledger. Authority is a connection-bound seat obtained from the room, never from a packet. */
export function stepCottages(state:IslandVisitCottages,map:IslandVisitPreview,seat:number,command:CottageCommand):IslandVisitCottages{
 if(command.revision!==state.revision||!Number.isSafeInteger(seat)||seat<0)return state;
 if(command.type==='cottages-close')return seat===0&&state.plots.length?{revision:state.revision+1,plots:[],positions:[]}:state;
 if(command.type==='cottages-open'){
  if(seat!==0||state.plots.length||command.tiles.some(t=>map.terrain[t]!=='grass'&&map.terrain[t]!=='sand'))return state;
  return {revision:state.revision+1,positions:[],plots:command.tiles.map(tile=>({tile,seat:null,style:'cedar'}))};
 }
 if(command.type==='cottages-step'){
  if(!state.plots.length)return state;
  const old=state.positions.find(p=>p.seat===seat);
  const spawn=old?null:islandVisitWalkStart(map);
  if(!old&&!spawn)return state;
  const origin=old?.tile??spawn!.z*map.width+spawn!.x;
  const x=origin%map.width+(command.direction==='left'?-1:command.direction==='right'?1:0);
  const z=Math.floor(origin/map.width)+(command.direction==='up'?-1:command.direction==='down'?1:0);
  const tile=z*map.width+x,terrain=map.terrain[tile];
  if(x<0||z<0||x>=map.width||z>=map.height||terrain==='sea'||terrain==='river')return state;
  return {...state,revision:state.revision+1,positions:[...state.positions.filter(p=>p.seat!==seat),{seat,tile}]};
 }
 if(seat===0)return state;
 const plot=state.plots.find(p=>p.tile===command.tile);
 if(!plot)return state;
 if(command.type==='cottage-remove'&&plot.seat!==seat)return state;
 if(command.type==='cottage-place'&&((plot.seat!==null&&plot.seat!==seat)||state.plots.some(p=>p.seat===seat&&p.tile!==plot.tile)))return state;
 const next=command.type==='cottage-remove'?{...plot,seat:null,style:'cedar' as const}:{...plot,seat,style:command.style};
 if(next.seat===plot.seat&&next.style===plot.style)return state;
 return {...state,revision:state.revision+1,plots:state.plots.map(p=>p===plot?next:p)};
}

export function pruneCottages(state:IslandVisitCottages,approvedSeats:ReadonlySet<number>):IslandVisitCottages{
 const positions=state.positions.filter(p=>p.seat===0||approvedSeats.has(p.seat));
 if(positions.length===state.positions.length&&!state.plots.some(p=>p.seat!==null&&!approvedSeats.has(p.seat)))return state;
 return {revision:state.revision+1,positions,plots:state.plots.map(p=>p.seat!==null&&!approvedSeats.has(p.seat)?{...p,seat:null,style:'cedar'}:p)};
}

export type CottageView=IslandVisitCottages&Readonly<{seat:number}>;
export function decodeCottageView(raw:unknown):CottageView|null{
 if(!raw||typeof raw!=='object'||!allKeys(raw,['type','seat','revision','plots','positions']))return null;
 const v=raw as Record<string,unknown>;
 if(v.type!=='cottages-state'||!integer(v.revision)||!integer(v.seat)||v.seat>VISIT_MAX_SEAT_ID||!Array.isArray(v.plots)||v.plots.length>3||!Array.isArray(v.positions)||v.positions.length>4)return null;
 const plots:Plot[]=[];
 for(const p of v.plots){
  if(!p||typeof p!=='object'||!allKeys(p,['tile','seat','style'])||!integer(p.tile)||p.tile>=4096||
    !(p.seat===null||integer(p.seat)&&p.seat>0&&p.seat<=VISIT_MAX_SEAT_ID)||!COTTAGE_STYLES.some(s=>s===p.style)||
    plots.some(q=>q.tile===p.tile||(p.seat!==null&&q.seat===p.seat)))return null;
  plots.push({tile:p.tile,seat:p.seat,style:p.style});
 }
 const positions:Presence[]=[];
 for(const p of v.positions){
  if(!p||typeof p!=='object'||!allKeys(p,['tile','seat'])||!integer(p.tile)||p.tile>=4096||
    !integer(p.seat)||p.seat>VISIT_MAX_SEAT_ID||positions.some(q=>q.seat===p.seat))return null;
  positions.push({tile:p.tile,seat:p.seat});
 }
 return {seat:v.seat,revision:v.revision,plots,positions};
}
