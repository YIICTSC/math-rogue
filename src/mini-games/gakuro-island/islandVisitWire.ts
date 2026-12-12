import type {VisitCookMove,VisitCookPhase} from './islandVisitCook';
import type {VisitFarmBed,VisitFarmBedIndex,VisitFarmPhase,VisitFarmMove} from './islandVisitFarm';
import type {IslandVisitPondCue} from './islandVisitPond';
import {isIslandVisitBuildBlueprint,isIslandVisitBuildMaterial,islandVisitBuildBlueprint,type IslandVisitBuildBlueprint,type IslandVisitBuildMaterial} from './islandVisitBuildCatalog';
import {ISLAND_VISIT_MAX_EDGE,isIslandVisitTerrain,validIslandVisitSize,type IslandVisitPreview,type IslandVisitTerrain} from './islandVisitPreview';

export const VISIT_CODE=/^[A-F0-9]{16}$/;
export const VISIT_SESSION=/^[A-Za-z0-9_-]{43}$/;
export const VISIT_MAX_MS=15*60_000;
export const VISIT_REJOIN_MS=45_000;
export const VISIT_MAX_PLAYERS=4 as const;
export const VISIT_MAX_SEAT_ID=1000;
export const VISIT_PACKET_LIMIT=48*1024;
export const VISIT_COOP_MAX_CHECKPOINTS=4, VISIT_COOP_MIN_CHECKPOINTS=2, VISIT_COOP_REQUIRED_WALKERS=2;
export type IslandVisitCoopAction=Readonly<{type:'coop-start'|'coop-stop'|'coop-join'|'coop-leave'}>
 |Readonly<{type:'coop-observe';checkpoint:number}>;
export type IslandVisitCoopCheckpoint=Readonly<{id:number;x:number;z:number;terrain:IslandVisitTerrain;observedCount:number;done:boolean}>;
export type IslandVisitCoopView=
 |Readonly<{type:'coop-status';status:'off'|'offered'|'too-small'}>
 |Readonly<{type:'coop-progress';checkpoints:readonly IslandVisitCoopCheckpoint[];complete:boolean}>;

export type IslandVisitTreasureAction=
 |Readonly<{type:'treasure-start'|'treasure-stop'}>
 |Readonly<{type:'treasure-join'|'treasure-leave';round:number;attempt:number}>
 |Readonly<{type:'treasure-guess'|'treasure-confirm';round:number;attempt:number;candidate:number}>;
export type IslandVisitTreasureTile=Readonly<{x:number;z:number}>;
export type IslandVisitTreasureView=
 |Readonly<{type:'treasure-status';status:'off'|'too-small'}>
 |Readonly<{type:'treasure-offer';round:number;attempt:number}>
 |Readonly<{type:'treasure-board';phase:'search'|'confirm'|'complete';round:number;attempt:number;
  clue:Readonly<{origin:IslandVisitTreasureTile;east:number;south:number}>;
  candidates:readonly Readonly<IslandVisitTreasureTile&{id:number}>[];action:'none'|'guess'|'wait'|'confirm'}>;

export type IslandVisitBuildAction=
 |Readonly<{type:'build-start';blueprint:IslandVisitBuildBlueprint}>
 |Readonly<{type:'build-stop'}>
 |Readonly<{type:'build-join'|'build-leave';round:number;attempt:number}>
 |Readonly<{type:'build-place';round:number;attempt:number;cell:number;material:IslandVisitBuildMaterial}>;
export type IslandVisitBuildView=
 |Readonly<{type:'build-status';status:'off'}>
 |Readonly<{type:'build-offer';round:number;attempt:number}>
 |Readonly<{type:'build-board';phase:'building'|'complete';blueprint:IslandVisitBuildBlueprint;round:number;attempt:number;
  board:readonly (IslandVisitBuildMaterial|null)[];builders:number;remaining:number}>;

export type IslandVisitPondAction=
 |Readonly<{type:'pond-start'|'insect-start'|'pond-stop'}>
 |Readonly<{type:'pond-join'|'pond-leave';round:number;attempt:number}>
 |Readonly<{type:'pond-cast'|'pond-reel';round:number;attempt:number;turn:number}>;
export type IslandVisitPondView=
 |Readonly<{type:'pond-status';status:'off'}>
 |Readonly<{type:'pond-offer';round:number;attempt:number;activity?:'insects'}>
 |Readonly<{type:'pond-board';round:number;attempt:number;anglers:number;catches:number;cue:IslandVisitPondCue|null;turn:number;activity?:'insects'}>;
const isCue=(cue:unknown):cue is IslandVisitPondCue|null=>
 cue===null||cue==='idle'||cue==='waiting'||cue==='bite'||cue==='missed'||cue==='caught';

export type IslandVisitFarmAction=
 |Readonly<{type:'farm-enable'|'farm-start'|'farm-stop'}>
 |Readonly<{type:'farm-join'|'farm-leave';round:number;attempt:number}>
 |Readonly<{type:'farm-tend';round:number;attempt:number;bed:VisitFarmBedIndex;turn:number;move:VisitFarmMove}>;
export type IslandVisitFarmView=
 |Readonly<{type:'farm-status';status:'off'}>
 |Readonly<{type:'farm-offer';round:number;attempt:number;full:boolean}>
 |Readonly<{type:'farm-board';round:number;attempt:number;people:number;beds:readonly [VisitFarmBed,VisitFarmBed]}>;
const FARM_STAGES:readonly VisitFarmPhase[]=['empty','seeded','growing','ready','picked'];
const farmMove=(v:unknown):v is VisitFarmMove=>v==='seed'||v==='water'||v==='pick';
export type IslandVisitCookAction=
 |Readonly<{type:'cook-enable'|'cook-start'|'cook-stop'}>
 |Readonly<{type:'cook-join'|'cook-leave';round:number;attempt:number}>
 |Readonly<{type:'cook-act';round:number;attempt:number;turn:number;move:VisitCookMove}>;
export type IslandVisitCookView=
 |Readonly<{type:'cook-status';status:'off'}>
 |Readonly<{type:'cook-offer';round:number;attempt:number;full:boolean}>
 |Readonly<{type:'cook-board';round:number;attempt:number;turn:number;people:number;phase:VisitCookPhase;role:'prep'|'stove'|null;move:VisitCookMove|null}>;
const COOK_PHASES=['prep','broth','stir','season','simmer','serve','done'] as const;
const COOK_MOVES=['chop','broth','stir','season',null,'serve',null] as const;
const isCookMove=(x:unknown):x is VisitCookMove=>x==='chop'||x==='broth'||x==='stir'||x==='season'||x==='serve';
export type IslandVisitClientOpen=Readonly<{type:'open';confirmed:true;map:IslandVisitPreview}>;
export type IslandVisitClientMessage=IslandVisitClientOpen
 |Readonly<{type:'request';code:string}>
 |Readonly<{type:'resume';code:string;token:string}>
 |Readonly<{type:'approve'|'decline'|'revoke';seat:number}>
 |Readonly<{type:'leave'|'close'}>
 |IslandVisitCoopAction|IslandVisitTreasureAction|IslandVisitBuildAction|IslandVisitPondAction|IslandVisitFarmAction|IslandVisitCookAction;
export type IslandVisitSeat=Readonly<{seat:number;approved:boolean;connected:boolean}>;
export type IslandVisitServerMessage=
 |Readonly<{type:'session';role:'host'|'guest';code:string;token:string;expiresAt:number;maxPlayers:typeof VISIT_MAX_PLAYERS}>
 |Readonly<{type:'roster';guests:readonly IslandVisitSeat[]}>
 |Readonly<{type:'view';map:IslandVisitPreview}>
 |Readonly<{type:'waiting'|'paused'|'closed'|'denied'}>
 |IslandVisitCoopView|IslandVisitTreasureView|IslandVisitBuildView|IslandVisitPondView|IslandVisitFarmView|IslandVisitCookView;

function record(value:unknown):Record<string,unknown>|null{
 return value!==null&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:null;
}
function exact(o:Record<string,unknown>,...keys:string[]){
 return Object.keys(o).length===keys.length&&keys.every(key=>Object.hasOwn(o,key));
}
export function isIslandVisitCode(s:unknown):s is string{return typeof s==='string'&&VISIT_CODE.test(s);}
export function isIslandVisitToken(s:unknown):s is string{return typeof s==='string'&&VISIT_SESSION.test(s);}
function isSeat(n:unknown):n is number{return typeof n==='number'&&Number.isSafeInteger(n)&&n>=1&&n<=VISIT_MAX_SEAT_ID;}
const checkpointId=(n:unknown):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=1&&n<=VISIT_COOP_MAX_CHECKPOINTS;
const projectionCoordinate=(n:unknown):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0&&n<ISLAND_VISIT_MAX_EDGE;
const buildCell=(n:unknown):n is number=>typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<9;
const roundId=(n:unknown):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>0;
function time(n:unknown):n is number{return typeof n==='number'&&Number.isSafeInteger(n)&&n>=0;}
export function normalizeIslandVisitCode(s:string):string|null{
 const normalized=s.trim().toUpperCase();return isIslandVisitCode(normalized)?normalized:null;
}
export function readIslandVisitWire(value:unknown):IslandVisitPreview|null{
 const v=record(value);
 if(!v||!exact(v,'version','access','width','height','terrain')||v.version!==1||v.access!=='view-only')return null;
 const {width,height,terrain}=v;
 if(typeof width!=='number'||typeof height!=='number'||!validIslandVisitSize(width,height)||!Array.isArray(terrain)||terrain.length!==width*height)return null;
 const copy:IslandVisitTerrain[]=[];
 for(const cell of terrain){if(!isIslandVisitTerrain(cell))return null;copy.push(cell);}
 return Object.freeze({version:1,access:'view-only',width,height,terrain:Object.freeze(copy)});
}
export function decodeIslandVisitClient(input:unknown):IslandVisitClientMessage|null{
 const v=record(input);if(!v)return null;
 switch(v.type){
 case 'open':{
  if(!exact(v,'type','confirmed','map')||v.confirmed!==true)return null;
  const map=readIslandVisitWire(v.map);return map?{type:'open',confirmed:true,map}:null;
 }
 case 'request':return exact(v,'type','code')&&isIslandVisitCode(v.code)?{type:'request',code:v.code}:null;
 case 'resume':return exact(v,'type','code','token')&&isIslandVisitCode(v.code)&&isIslandVisitToken(v.token)?{type:'resume',code:v.code,token:v.token}:null;
 case 'approve':case 'decline':case 'revoke':
  return exact(v,'type','seat')&&isSeat(v.seat)?{type:v.type,seat:v.seat}:null;
 case 'coop-start':case 'coop-stop':case 'coop-join':case 'coop-leave':
  return exact(v,'type')?{type:v.type}:null;
 case 'coop-observe':return exact(v,'type','checkpoint')&&checkpointId(v.checkpoint)?{type:'coop-observe',checkpoint:v.checkpoint}:null;
 case 'treasure-start':case 'treasure-stop':
  return exact(v,'type')?{type:v.type}:null;
 case 'treasure-join':case 'treasure-leave':
  return exact(v,'type','round','attempt')&&roundId(v.round)&&roundId(v.attempt)?{type:v.type,round:v.round,attempt:v.attempt}:null;
 case 'treasure-guess':case 'treasure-confirm':
  return exact(v,'type','round','attempt','candidate')&&roundId(v.round)&&roundId(v.attempt)&&checkpointId(v.candidate)?
   {type:v.type,round:v.round,attempt:v.attempt,candidate:v.candidate}:null;
 case 'build-start':
  return exact(v,'type','blueprint')&&isIslandVisitBuildBlueprint(v.blueprint)?{type:v.type,blueprint:v.blueprint}:null;
 case 'build-stop':return exact(v,'type')?{type:v.type}:null;
 case 'build-join':case 'build-leave':
  return exact(v,'type','round','attempt')&&roundId(v.round)&&roundId(v.attempt)?{type:v.type,round:v.round,attempt:v.attempt}:null;
 case 'build-place':
  return exact(v,'type','round','attempt','cell','material')&&roundId(v.round)&&roundId(v.attempt)&&buildCell(v.cell)&&isIslandVisitBuildMaterial(v.material)?
   {type:v.type,round:v.round,attempt:v.attempt,cell:v.cell,material:v.material}:null;
 case 'cook-enable':case 'cook-start':case 'cook-stop':return exact(v,'type')?{type:v.type}:null;
 case 'cook-join':case 'cook-leave':
  return exact(v,'type','round','attempt')&&roundId(v.round)&&roundId(v.attempt)?{type:v.type,round:v.round,attempt:v.attempt}:null;
 case 'cook-act':
  return exact(v,'type','round','attempt','turn','move')&&roundId(v.round)&&roundId(v.attempt)&&time(v.turn)&&v.turn<COOK_MOVES.length&&isCookMove(v.move)&&COOK_MOVES[v.turn]===v.move?
   {type:v.type,round:v.round,attempt:v.attempt,turn:v.turn,move:v.move}:null;
 case 'farm-enable':case 'farm-start':case 'farm-stop':return exact(v,'type')?{type:v.type}:null;
 case 'farm-join':case 'farm-leave':
  return exact(v,'type','round','attempt')&&roundId(v.round)&&roundId(v.attempt)?{type:v.type,round:v.round,attempt:v.attempt}:null;
 case 'farm-tend':
  return exact(v,'type','round','attempt','bed','turn','move')&&roundId(v.round)&&roundId(v.attempt)&&(v.bed===0||v.bed===1)&&time(v.turn)&&v.turn<=4&&farmMove(v.move)?
   {type:v.type,round:v.round,attempt:v.attempt,bed:v.bed,turn:v.turn,move:v.move}:null;
 case 'insect-start':case 'pond-start':case 'pond-stop':return exact(v,'type')?{type:v.type}:null;
 case 'pond-join':case 'pond-leave':
  return exact(v,'type','round','attempt')&&roundId(v.round)&&roundId(v.attempt)?{type:v.type,round:v.round,attempt:v.attempt}:null;
 case 'pond-cast':case 'pond-reel':
  return exact(v,'type','round','attempt','turn')&&roundId(v.round)&&roundId(v.attempt)&&time(v.turn)?
   {type:v.type,round:v.round,attempt:v.attempt,turn:v.turn}:null;
 case 'leave':case 'close':return exact(v,'type')?{type:v.type}:null;
 }
 return null;
}
export function decodeIslandVisitServer(input:unknown):IslandVisitServerMessage|null{
 const v=record(input);if(!v)return null;
 switch(v.type){
 case 'session':
  if(exact(v,'type','role','code','token','expiresAt','maxPlayers')&&(v.role==='host'||v.role==='guest')&&isIslandVisitCode(v.code)&&isIslandVisitToken(v.token)&&time(v.expiresAt)&&v.expiresAt>0&&v.maxPlayers===VISIT_MAX_PLAYERS)
   return {type:'session',role:v.role,code:v.code,token:v.token,expiresAt:v.expiresAt,maxPlayers:VISIT_MAX_PLAYERS};
  return null;
 case 'roster':{
  if(!exact(v,'type','guests')||!Array.isArray(v.guests)||v.guests.length>=VISIT_MAX_PLAYERS)return null;
  const guests:IslandVisitSeat[]=[];let prior=0;
  for(const item of v.guests){
   const g=record(item);
   if(!g||!exact(g,'seat','approved','connected')||!isSeat(g.seat)||g.seat<=prior||typeof g.approved!=='boolean'||typeof g.connected!=='boolean')return null;
   guests.push({seat:g.seat,approved:g.approved,connected:g.connected});prior=g.seat;
  }
  return {type:'roster',guests};
 }
 case 'view':{
  if(!exact(v,'type','map'))return null;
  const map=readIslandVisitWire(v.map);return map?{type:'view',map}:null;
 }
 case 'coop-status':
  return exact(v,'type','status')&&(v.status==='off'||v.status==='offered'||v.status==='too-small')?{type:v.type,status:v.status}:null;
 case 'coop-progress':{
  if(!exact(v,'type','checkpoints','complete')||typeof v.complete!=='boolean'||!Array.isArray(v.checkpoints)
   ||v.checkpoints.length<VISIT_COOP_MIN_CHECKPOINTS||v.checkpoints.length>VISIT_COOP_MAX_CHECKPOINTS)return null;
  const checkpoints:IslandVisitCoopCheckpoint[]=[],tiles=new Set<number>();
  for(const value of v.checkpoints){
   const p=record(value);if(!p||!exact(p,'id','x','z','terrain','observedCount','done')||p.id!==checkpoints.length+1
    ||!projectionCoordinate(p.x)||!projectionCoordinate(p.z)||!isIslandVisitTerrain(p.terrain)||p.terrain==='sea'||p.terrain==='river'
    ||typeof p.observedCount!=='number'||!Number.isSafeInteger(p.observedCount)||p.observedCount<0||p.observedCount>=VISIT_MAX_PLAYERS
    ||p.done!==(p.observedCount>=VISIT_COOP_REQUIRED_WALKERS))return null;
   const tile=p.z*ISLAND_VISIT_MAX_EDGE+p.x;
   if(tiles.has(tile))return null;tiles.add(tile);
   checkpoints.push(Object.freeze({id:p.id,x:p.x,z:p.z,terrain:p.terrain,observedCount:p.observedCount,done:p.done}));
  }
  return v.complete===checkpoints.every(p=>p.done)?Object.freeze({type:v.type,checkpoints:Object.freeze(checkpoints),complete:v.complete}):null;
 }
 case 'treasure-status':return exact(v,'type','status')&&(v.status==='off'||v.status==='too-small')?{type:v.type,status:v.status}:null;
 case 'treasure-offer':
  return exact(v,'type','round','attempt')&&roundId(v.round)&&roundId(v.attempt)?{type:v.type,round:v.round,attempt:v.attempt}:null;
 case 'treasure-board':{
  if(!exact(v,'type','phase','round','attempt','clue','candidates','action')||!roundId(v.round)||!roundId(v.attempt)||
   (v.phase!=='search'&&v.phase!=='confirm'&&v.phase!=='complete')||
   (v.action!=='none'&&!(v.phase==='search'&&v.action==='guess')&&!(v.phase==='confirm'&&(v.action==='confirm'||v.action==='wait')))||
   !Array.isArray(v.candidates)||v.candidates.length<3||v.candidates.length>VISIT_COOP_MAX_CHECKPOINTS)return null;
  const c=record(v.clue),o=record(c?.origin);
  if(!c||!o||!exact(c,'origin','east','south')||!exact(o,'x','z')||!projectionCoordinate(o.x)||!projectionCoordinate(o.z)||
   typeof c.east!=='number'||!Number.isInteger(c.east)||typeof c.south!=='number'||!Number.isInteger(c.south)||
   Math.abs(c.east)+Math.abs(c.south)>12||c.east===0&&c.south===0)return null;
  const x=o.x,z=o.z,east=c.east,south=c.south,candidates:Array<{id:number;x:number;z:number}>=[];
  for(const value of v.candidates){
   const p=record(value);
   if(!p||!exact(p,'id','x','z')||p.id!==candidates.length+1||!projectionCoordinate(p.x)||!projectionCoordinate(p.z)||
    p.x===x&&p.z===z||candidates.some(other=>other.x===p.x&&other.z===p.z))return null;
   candidates.push(Object.freeze({id:candidates.length+1,x:p.x,z:p.z}));
  }
  if(!candidates.some(other=>other.x===x+east&&other.z===z+south))return null;
  return Object.freeze({type:v.type,phase:v.phase,round:v.round,attempt:v.attempt,action:v.action,
   clue:Object.freeze({origin:Object.freeze({x,z}),east,south}),candidates:Object.freeze(candidates)});
 }
 case 'build-status':return exact(v,'type','status')&&v.status==='off'?{type:v.type,status:v.status}:null;
 case 'build-offer':
  return exact(v,'type','round','attempt')&&roundId(v.round)&&roundId(v.attempt)?{type:v.type,round:v.round,attempt:v.attempt}:null;
 case 'build-board':{
  if(!exact(v,'type','phase','blueprint','round','attempt','board','builders','remaining')||
   (v.phase!=='building'&&v.phase!=='complete')||!isIslandVisitBuildBlueprint(v.blueprint)||!roundId(v.round)||!roundId(v.attempt)||
   !Array.isArray(v.board)||v.board.length!==9||typeof v.builders!=='number'||!Number.isSafeInteger(v.builders)||v.builders<0||v.builders>=VISIT_MAX_PLAYERS||
   typeof v.remaining!=='number'||!Number.isSafeInteger(v.remaining)||v.remaining<0)return null;
  const target=islandVisitBuildBlueprint(v.blueprint),needed=target.filter(Boolean).length;
  if(v.remaining>Math.ceil(needed/2))return null;
  const board:Array<IslandVisitBuildMaterial|null>=[];
  for(let i=0;i<v.board.length;i++){
   const m=v.board[i];if(m!==null&&(!isIslandVisitBuildMaterial(m)||m!==target[i]))return null;
   board.push(m);
  }
  const all=board.filter(Boolean).length===needed;
  if((v.phase==='complete')!==all||all&&v.builders<2||v.builders===0&&board.some(Boolean))return null;
  return Object.freeze({type:v.type,phase:v.phase,blueprint:v.blueprint,round:v.round,attempt:v.attempt,
   board:Object.freeze(board),builders:v.builders,remaining:v.remaining});
 }
 case 'cook-status':return exact(v,'type','status')&&v.status==='off'?{type:v.type,status:v.status}:null;
 case 'cook-offer':
  return exact(v,'type','round','attempt','full')&&roundId(v.round)&&roundId(v.attempt)&&typeof v.full==='boolean'?
   {type:v.type,round:v.round,attempt:v.attempt,full:v.full}:null;
 case 'cook-board':{
  if(!exact(v,'type','round','attempt','turn','people','phase','role','move')||!roundId(v.round)||!roundId(v.attempt)||!time(v.turn)||v.turn>=COOK_PHASES.length||
     !time(v.people)||v.people>2||v.phase!==COOK_PHASES[v.turn]||(v.role!==null&&v.role!=='prep'&&v.role!=='stove'))return null;
  const role=v.role==='prep'?'prep':v.role==='stove'?'stove':null,move=isCookMove(v.move)?v.move:null;
  if(v.move!==null&&(move===null||v.people!==2||move!==COOK_MOVES[v.turn]||role!==(v.turn===0||v.turn===2?'prep':'stove')))return null;
  return {type:v.type,round:v.round,attempt:v.attempt,turn:v.turn,people:v.people,phase:COOK_PHASES[v.turn],role,move};
 }
 case 'farm-status':return exact(v,'type','status')&&v.status==='off'?{type:v.type,status:v.status}:null;
 case 'farm-offer':
  return exact(v,'type','round','attempt','full')&&roundId(v.round)&&roundId(v.attempt)&&typeof v.full==='boolean'?
   {type:v.type,round:v.round,attempt:v.attempt,full:v.full}:null;
 case 'farm-board':{
  if(!exact(v,'type','round','attempt','people','beds')||!roundId(v.round)||!roundId(v.attempt)||!time(v.people)||v.people>2||
     !Array.isArray(v.beds)||v.beds.length!==2)return null;
  const beds:VisitFarmBed[]=[];
  for(const raw of v.beds){
   const b=record(raw);
   if(!b||!exact(b,'stage','turn','move')||!time(b.turn)||b.turn>=FARM_STAGES.length||FARM_STAGES[b.turn]!==b.stage)return null;
   const move=farmMove(b.move)?b.move:null;
   if(b.move!==null&&(move===null||v.people!==2||(b.stage==='empty'?'seed':b.stage==='seeded'?'water':b.stage==='ready'?'pick':null)!==move))return null;
   beds.push({stage:FARM_STAGES[b.turn],turn:b.turn,move});
  }
  return {type:v.type,round:v.round,attempt:v.attempt,people:v.people,beds:[beds[0],beds[1]]};
 }
 case 'pond-status':return exact(v,'type','status')&&v.status==='off'?{type:v.type,status:v.status}:null;
 case 'pond-offer':{
  const activity=v.activity==='insects'&&exact(v,'type','round','attempt','activity')?{activity:'insects' as const}:null;
  return (activity||exact(v,'type','round','attempt'))&&roundId(v.round)&&roundId(v.attempt)?{type:v.type,round:v.round,attempt:v.attempt,...activity}:null;
 }
 case 'pond-board':{
  const fields=['type','round','attempt','anglers','catches','cue','turn'];
  const activity=v.activity==='insects'&&exact(v,...fields,'activity')?{activity:'insects' as const}:null;
  return (activity||exact(v,...fields))&&roundId(v.round)&&roundId(v.attempt)&&
   time(v.anglers)&&v.anglers<VISIT_MAX_PLAYERS&&time(v.catches)&&v.catches<=2&&v.catches<=v.anglers&&
   isCue(v.cue)&&time(v.turn)&&(v.cue===null||v.cue==='idle'?v.turn===0:v.turn>0)&&
   (v.cue===null||v.anglers>0)&&(v.cue!=='caught'||v.catches>0)?
   {type:v.type,round:v.round,attempt:v.attempt,anglers:v.anglers,catches:v.catches,cue:v.cue,turn:v.turn,...activity}:null;
 }
 case 'waiting':case 'paused':case 'closed':case 'denied':
  return exact(v,'type')?{type:v.type}:null;
 }
 return null;
}
/** Apply the byte limit before JSON parsing. WS framing and binary rejection are the adapter's job. */
export function readIslandVisitPacket(raw:unknown):unknown{
 if(typeof raw!=='string'||raw.length>VISIT_PACKET_LIMIT||new TextEncoder().encode(raw).byteLength>VISIT_PACKET_LIMIT)return null;
 try{return JSON.parse(raw) as unknown;}catch{return null;}
}
export type IslandVisitClient=IslandVisitClientMessage;
export type IslandVisitServer=IslandVisitServerMessage;
