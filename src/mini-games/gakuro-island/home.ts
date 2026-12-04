import {freePositionAllowed,movementCell,sweepFreeMovement} from './freeMovement';
import {spendIslandEnergy} from './islandEnergy';
import {canWalk,getIslandForState,islandHomeEntrance,INVENTORY_LIMIT,type IslandMode,type IslandPoint,type IslandState} from './engine';
import {HOME_DINING_TABLE,homeFurnitureCells,homeLayoutIssue,inHome,isHomeItem,isHomeRotation,roomForHomeLevel,type HomeFurniture,type HomeLevel,type HomeRotation} from './homeLayout';
export {HOME_WIDTH,HOME_DEPTH,HOME_DOOR,HOME_ITEMS,HOME_BED_ITEM,homeFurnitureCells,type HomeFurniture,type HomeRotation,type HomeItem,type HomeLevel,type HomeRoom} from './homeLayout';

export interface HomeSession {seed:string;mode:IslandMode;level:HomeLevel;outside:IslandPoint;position:IslandPoint}
export type HomeCode='placed'|'rotated'|'moved'|'removed'|'not-home'|'invalid-item'|'invalid-rotation'|
  'no-item'|'empty'|'full'|'outside'|'overlap'|'blocked-door'|'blocked-route'|'occupied-by-player'|'table-served';
export type HomeResult={state:IslandState;code:HomeCode;furniture?:HomeFurniture};
const same=(a:IslandPoint,b:IslandPoint)=>a.x===b.x&&a.z===b.z;
const distance=(a:IslandPoint,b:IslandPoint)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
export function homeEntrance(state:IslandState):Readonly<IslandPoint> {
  return islandHomeEntrance(getIslandForState(state));
}
export const homeRoom=(state:IslandState)=>roomForHomeLevel(state.homeLevel);
export const HOME_UPGRADE_COST=Object.freeze({wood:8,stone:5,coins:160});
export type HomeUpgradeCode='upgraded'|'need-hall'|'already-upgraded'|'no-material'|'not-enough-coins'|'need-energy'|'blocked-route';
export function homeUpgrade(state:IslandState):{state:IslandState;code:HomeUpgradeCode} {
  const world=getIslandForState(state),hall=world.entities.find(e=>e.id==='hall');
  if(!hall||!canWalk(world,state.position)||distance(state.position,hall)>1)return {state,code:'need-hall'};
  if(state.homeLevel===1)return {state,code:'already-upgraded'};
  const {wood,stone,coins}=HOME_UPGRADE_COST;
  if(state.inventory.wood<wood||state.inventory.stone<stone)return {state,code:'no-material'};
  if(state.coins<coins)return {state,code:'not-enough-coins'};
  if(homeLayoutIssue(state.homeFurnishings,roomForHomeLevel(1)))return {state,code:'blocked-route'};
  const paid=spendIslandEnergy(state);
  if(!paid)return {state,code:'need-energy'};
  return {state:{...paid,homeLevel:1,coins:state.coins-coins,inventory:{...state.inventory,wood:state.inventory.wood-wood,stone:state.inventory.stone-stone}},code:'upgraded'};
}
export function enterHome(state:IslandState):HomeSession|null {
  if(!canWalk(getIslandForState(state),state.position)||distance(state.position,homeEntrance(state))>1)return null;
  return {seed:state.seed,mode:state.mode,level:state.homeLevel,outside:{...state.position},position:{...homeRoom(state).door}};
}
export function validHomeSession(state:IslandState,session:HomeSession) {
  return state.seed===session.seed&&state.mode===session.mode&&state.homeLevel===session.level&&same(state.position,session.outside)&&
    canWalk(getIslandForState(state),state.position)&&distance(state.position,homeEntrance(state))<=1&&
    inHome(movementCell(session.position),homeRoom(state))&&
    freePositionAllowed(session.position,homeAccess(state));
}
export function exitHome(state:IslandState,_session:HomeSession):IslandState {
  // The land location is never overwritten by an indoor movement.
  return state;
}
export function homeFurniture(state:IslandState):HomeFurniture[] {
  return state.homeFurnishings.map(piece=>({...piece}));
}
export function homeFurnitureAt(state:IslandState,x:number,z:number):HomeFurniture|undefined {
  return state.homeFurnishings.find(piece=>homeFurnitureCells(piece).some(cell=>cell.x===x&&cell.z===z));
}
function homeAccess(state:IslandState,furniture:readonly HomeFurniture[]=state.homeFurnishings) {
  const room=homeRoom(state),blocked=new Set(furniture.flatMap(homeFurnitureCells).map(p=>p.x+','+p.z));
  return (p:IslandPoint)=>inHome(p,room)&&!blocked.has(p.x+','+p.z);
}
/** Continuous indoor position stays in the session, never in the island save. */
export function walkInHome(state:IslandState,session:HomeSession,dx:number,dz:number):HomeSession {
  if(!validHomeSession(state,session))return session;
  const position=sweepFreeMovement(session.position,dx,dz,homeAccess(state));
  return same(position,session.position)?session:{...session,position};
}
export function moveInHome(state:IslandState,session:HomeSession,dx:number,dz:number):HomeSession {
  if(!validHomeSession(state,session)||!Number.isFinite(dx)||!Number.isFinite(dz)||(!dx&&!dz))return session;
  const from=movementCell(session.position);
  const position={x:from.x+(Math.abs(dx)>=Math.abs(dz)?Math.sign(dx):0),z:from.z+(Math.abs(dz)>Math.abs(dx)?Math.sign(dz):0)};
  return inHome(position,homeRoom(state))&&!homeFurnitureAt(state,position.x,position.z)?{...session,position}:session;
}
function checkPlacement(state:IslandState,session:HomeSession,furniture:readonly HomeFurniture[]):HomeCode|null {
  const issue=homeLayoutIssue(furniture,homeRoom(state));
  if(issue)return issue;
  return freePositionAllowed(session.position,homeAccess(state,furniture))?null:'occupied-by-player';
}
export function placeHomeFurniture(state:IslandState,session:HomeSession,item:string,x:number,z:number,rotation:HomeRotation=0):HomeResult {
  if(!validHomeSession(state,session))return {state,code:'not-home'};
  if(!isHomeItem(item))return {state,code:'invalid-item'};
  if(!isHomeRotation(rotation))return {state,code:'invalid-rotation'};
  const count=state.inventory[item];
  if(!Number.isSafeInteger(count)||count<1)return {state,code:'no-item'};
  const furniture={item,x,z,rotation},homeFurnishings=[...state.homeFurnishings,furniture];
  const code=checkPlacement(state,session,homeFurnishings);
  if(code)return {state,code};
  return {state:{...state,homeFurnishings,inventory:{...state.inventory,[item]:count-1}},code:'placed',furniture};
}
export function rotateHomeFurniture(state:IslandState,session:HomeSession,x:number,z:number):HomeResult {
  if(!validHomeSession(state,session))return {state,code:'not-home'};
  const piece=homeFurnitureAt(state,x,z);
  if(!piece)return {state,code:'empty'};
  const furniture={...piece,rotation:((piece.rotation+1)%4) as HomeRotation};
  const homeFurnishings=state.homeFurnishings.map(f=>f===piece?furniture:f);
  const code=checkPlacement(state,session,homeFurnishings);
  if(code)return {state,code};
  return {state:{...state,homeFurnishings},code:'rotated',furniture};
}
/**
 * Move a placed object from either occupied tile to a new anchor. Validate
 * the full candidate after replacing (not removing and re-buying) the object.
 */
export function moveHomeFurniture(state:IslandState,session:HomeSession,from:IslandPoint,to:IslandPoint,rotation?:HomeRotation):HomeResult {
  if(!validHomeSession(state,session))return {state,code:'not-home'};
  if(rotation!==undefined&&!isHomeRotation(rotation))return {state,code:'invalid-rotation'};
  const piece=homeFurnitureAt(state,from.x,from.z);
  if(!piece)return {state,code:'empty'};
  const angle=rotation??piece.rotation;
  if(same(piece,to)&&piece.rotation===angle)return {state,code:'moved',furniture:{...piece}};
  const furniture={...piece,x:to.x,z:to.z,rotation:angle};
  const homeFurnishings=state.homeFurnishings.map(f=>f===piece?furniture:f);
  const code=checkPlacement(state,session,homeFurnishings);
  if(code)return {state,code};
  return {state:{...state,homeFurnishings},code:'moved',furniture};
}
export function removeHomeFurniture(state:IslandState,session:HomeSession,x:number,z:number):HomeResult {
  if(!validHomeSession(state,session))return {state,code:'not-home'};
  const piece=homeFurnitureAt(state,x,z);
  if(!piece)return {state,code:'empty'};
  if(piece.item===HOME_DINING_TABLE&&piece.meal)return {state,code:'table-served'};
  if(state.inventory[piece.item]>=INVENTORY_LIMIT)return {state,code:'full'};
  const homeFurnishings=state.homeFurnishings.filter(f=>f!==piece);
  const issue=homeLayoutIssue(homeFurnishings,homeRoom(state));
  if(issue)return {state,code:issue};
  return {state:{...state,homeFurnishings,inventory:{...state.inventory,[piece.item]:state.inventory[piece.item]+1}},code:'removed',furniture:piece};
}
