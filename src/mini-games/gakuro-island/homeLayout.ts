import {INDOOR_FURNITURE_IDS,isIndoorFurniture} from './islandIndoorFurniture';
import {FESTIVAL_FURNITURE_IDS,isFestivalFurniture} from './islandFestivalFurniture';
import type {IslandPoint} from './engine';
import {DISH_CATALOG,type DishId} from './farmCatalog';

export const HOME_WIDTH=7,HOME_DEPTH=7;
export const HOME_DOOR:Readonly<IslandPoint>=Object.freeze({x:3,z:6});
export type HomeLevel=0|1;
export interface HomeRoom {readonly level:HomeLevel;readonly width:number;readonly depth:number;readonly door:Readonly<IslandPoint>}
const TENT:HomeRoom=Object.freeze({level:0,width:HOME_WIDTH,depth:HOME_DEPTH,door:HOME_DOOR});
const HOUSE:HomeRoom=Object.freeze({level:1,width:9,depth:9,door:Object.freeze({x:3,z:8})});
export const roomForHomeLevel=(level:HomeLevel):HomeRoom=>level===1?HOUSE:TENT;
export const HOME_BED_ITEM='bed' as const;
export const HOME_DINING_TABLE='diningTable' as const;
export const HOME_MEAL_MAX=3;
export const HOME_ITEMS=['bench','lantern','studyDesk',HOME_BED_ITEM,HOME_DINING_TABLE,...FESTIVAL_FURNITURE_IDS,...INDOOR_FURNITURE_IDS] as const;
export type HomeItem=typeof HOME_ITEMS[number];
export type HomeRotation=0|1|2|3;
export interface TableMealPart {dish:DishId;servings:number}
// Keep the v1 single-dish fields. Only a mixed meal has additional portions.
export interface TableMeal extends TableMealPart {extra?:readonly TableMealPart[]}
export interface HomeFurniture extends IslandPoint {item:HomeItem;rotation:HomeRotation;meal?:TableMeal}
function readMealPart(input:unknown):TableMealPart|undefined{
 if(!input||typeof input!=='object')return;
 const {dish,servings}=input as Partial<TableMealPart>;
 if(typeof dish==='string'&&Object.hasOwn(DISH_CATALOG,dish)&&typeof servings==='number'&&Number.isInteger(servings)&&servings>=1&&servings<=HOME_MEAL_MAX)return {dish,servings};
}
export function readTableMeal(input:unknown):TableMeal|undefined{
 const first=readMealPart(input);if(!first)return;
 const {extra}=input as {extra?:unknown};
 if(!Array.isArray(extra)||!extra.length||extra.length>=HOME_MEAL_MAX)return first;
 const seen=new Set<DishId>([first.dish]),additional:TableMealPart[]=[];
 let count=first.servings;
 for(const raw of extra){
  const next=readMealPart(raw);
  if(!next||seen.has(next.dish)||count+next.servings>HOME_MEAL_MAX)return first;
  seen.add(next.dish);count+=next.servings;additional.push(next);
 }
 return {...first,extra:additional};
}
export function tableMealParts(meal:TableMeal|undefined):TableMealPart[]{
 return meal?[{dish:meal.dish,servings:meal.servings},...(meal.extra??[])]:[];
}
export function combineTableMealParts(parts:readonly TableMealPart[]):TableMeal|undefined{
 const [first,...extra]=parts;
 return first?(extra.length?{...first,extra}:{...first}):undefined;
}
export function sameHomeDining(a:readonly HomeFurniture[],b:readonly HomeFurniture[]){
 const key=(xs:readonly HomeFurniture[])=>JSON.stringify(xs.filter(f=>f.item===HOME_DINING_TABLE).sort((a,b)=>a.z-b.z||a.x-b.x)
  .map(f=>[f.x,f.z,f.rotation,tableMealParts(f.meal).map(p=>[p.dish,p.servings])]));
 return a===b||key(a)===key(b);
}
const id=({x,z}:IslandPoint)=>x+','+z;
export const isHomeItem=(item:unknown):item is HomeItem=>item==='bench'||item==='lantern'||item==='studyDesk'||item===HOME_BED_ITEM||item===HOME_DINING_TABLE||isFestivalFurniture(item)||isIndoorFurniture(item);
export const isHomeRotation=(rotation:unknown):rotation is HomeRotation=>rotation===0||rotation===1||rotation===2||rotation===3;
export const inHome=(p:IslandPoint,room:HomeRoom=TENT)=>Number.isInteger(p.x)&&Number.isInteger(p.z)&&p.x>=0&&p.z>=0&&p.x<room.width&&p.z<room.depth;
const BED_FOOT=[[0,1],[-1,0],[0,-1],[1,0]] as const;
export function homeFurnitureCells(f:HomeFurniture):IslandPoint[] {
  const cells=[{x:f.x,z:f.z}];
  // Old benches use the unsigned anchor of their v1 saves. The bed's
  // anchor is its head tile and local +Z points to the foot of its GLB.
  if(f.item==='bench')cells.push({x:f.x+(f.rotation%2===0?1:0),z:f.z+(f.rotation%2===1?1:0)});
  if(f.item===HOME_BED_ITEM){
    const [dx,dz]=BED_FOOT[f.rotation];
    cells.push({x:f.x+dx,z:f.z+dz});
  }
  return cells;
}
export function homeLayoutIssue(furniture:readonly HomeFurniture[],room:HomeRoom=TENT):'outside'|'blocked-door'|'overlap'|'blocked-route'|null {
  const covered=new Set<string>();
  for(const piece of furniture)for(const cell of homeFurnitureCells(piece)){
    if(!inHome(cell,room))return 'outside';
    if(cell.x===room.door.x&&cell.z>=HOME_DOOR.z-1)return 'blocked-door';
    const key=id(cell);
    if(covered.has(key))return 'overlap';
    covered.add(key);
  }
  // All empty floor tiles must remain reachable from the current door.
  const route=[room.door],visited=new Set([id(room.door)]);
  for(let i=0;i<route.length;i++)for(const [dx,dz] of [[0,1],[1,0],[0,-1],[-1,0]]){
    const next={x:route[i].x+dx,z:route[i].z+dz},key=id(next);
    if(inHome(next,room)&&!covered.has(key)&&!visited.has(key)){visited.add(key);route.push(next);}
  }
  return visited.size+covered.size===room.width*room.depth?null:'blocked-route';
}
export function parseHomeFurnishings(input:unknown,level:HomeLevel=0) {
  const room=roomForHomeLevel(level);
  const result:HomeFurniture[]=[];
  if(!Array.isArray(input))return result;
  for(const record of input.slice(0,room.width*room.depth)) {
    if(!record||typeof record!=='object'||!isHomeItem(record.item)||!isHomeRotation(record.rotation))continue;
    const piece:HomeFurniture={item:record.item,rotation:record.rotation,x:record.x,z:record.z};
    const meal=piece.item===HOME_DINING_TABLE?readTableMeal(record.meal):undefined;
    result.push(meal?{...piece,meal}:piece);
  }
  if(!homeLayoutIssue(result,room))return result;
  const valid:HomeFurniture[]=[];
  for(const piece of result)if(!homeLayoutIssue([...valid,piece],room))valid.push(piece);
  return valid;
}
