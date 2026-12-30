import type { Text } from './content';
import { trails, trailRoute, beside } from './trails';
import type { Material, Stock } from './oneBlockState';

export const LANDING=12;
export const RECEIPT_LIMIT=8;
export const TICKET_LIMIT=99;
export const TRAVEL_ROUTES={
  grove:{name:['樹林・雨音の薬園','Woodlands · Rain Garden','じゅりん・あまおとの やくえん'] as Text,cost:2,budget:20,hint:['木材と種を集めやすい','Wood and seeds are plentiful','もくざいと たねが おおい'] as Text,
    nodes:[{kind:'wood',goods:{wood:4,soil:1}},{kind:'seed',goods:{seed:3,soil:1}},{kind:'wood',goods:{wood:3,plank:1}},{kind:'seed',goods:{seed:2,grain:2}}]},
  coast:{name:['海岸・白帆の波止場','Coast · White Sail Pier','かいがん・しらほの はとば'] as Text,cost:3,budget:23,hint:['潮が運ぶ土や穀物を回収','Collect soil and grain brought by the tide','しおが はこぶ つちと こくもつを とる'] as Text,
    nodes:[{kind:'soil',goods:{soil:5,stone:1}},{kind:'grain',goods:{grain:4,soil:1}},{kind:'soil',goods:{soil:4,wood:1}},{kind:'grain',goods:{grain:3,seed:1}}]},
  alpine:{name:['高山・雪鈴の稜線','Highlands · Snowbell Ridge','こうざん・ゆきすずの りょうせん'] as Text,cost:4,budget:24,hint:['岩場で石材を採掘','Mine stone among the highland rocks','いわばで いしを ほる'] as Text,
    nodes:[{kind:'stone',goods:{stone:6,soil:1}},{kind:'stone',goods:{stone:5,wood:1}},{kind:'wood',goods:{wood:3,stone:3}},{kind:'soil',goods:{soil:3,stone:3}}]},
} as const satisfies Record<string,{name:Text;cost:number;budget:number;hint:Text;nodes:readonly {kind:Material;goods:Partial<Stock>}[]}>;
export type TravelRegion=keyof typeof TRAVEL_ROUTES;
export const TRAVEL_REGIONS=Object.keys(TRAVEL_ROUTES) as TravelRegion[];
export const TICKET_RECIPES={wood:3,stone:3,grain:2} as const;
export type TicketMaterial=keyof typeof TICKET_RECIPES;
export type ExpeditionNode={cell:number;kind:Material;goods:Partial<Stock>};
export const SUPPLY_PRIORITIES=['wood','grain','stone'] as const;
export type SupplyPriority=typeof SUPPLY_PRIORITIES[number];
export type SkyTrip={priority?:SupplyPriority;serial:number;region:TravelRegion;returnCell:string;cell:number;facing:number;spent:number;collected:number[];startedAt:number};
export type ExpeditionReceipt={serial:number;region:TravelRegion;collected:number[];delivered:Partial<Stock>;returnedAt:number};
export function destinationNeighbors(cell:number){
  return [cell+1,cell+5,cell-1,cell-5].map(i=>i>=0&&i<25&&beside(cell,i)?i:-1);
}
export const expeditionOpen=(region:TravelRegion,cell:number)=>Number.isInteger(cell)&&cell>=0&&cell<25&&!trails[region].trees.includes(cell)&&!trails[region].pond.includes(cell);
export function routeBetween(region:TravelRegion,from:number,to:number):number[]|null{
  if(!expeditionOpen(region,from)||!expeditionOpen(region,to))return null;
  if(from===to)return [];
  const route=trailRoute(region,from,to);return route.length?route:null;
}
export const returnDistance=(region:TravelRegion,cell:number)=>routeBetween(region,cell,LANDING)?.length??Infinity;
// Stable per-flight resource placement, on real reachable trail tiles only.
// Every node individually permits a round trip within the aircraft's window.
export function expeditionNodes(region:TravelRegion,serial:number):ExpeditionNode[]{
 const route=TRAVEL_ROUTES[region];
 const candidates=Array.from({length:25},(_,i)=>i).filter(i=>i!==LANDING&&expeditionOpen(region,i)&&returnDistance(region,i)>=2&&returnDistance(region,i)*2+2<=route.budget);
 const hash=(n:number)=>(Math.imul(n+serial*41,1103515245)^Math.imul(n+13,2654435761))>>>0;
 candidates.sort((a,b)=>hash(a)-hash(b)||a-b);
 return route.nodes.slice(0,candidates.length).map((node,i)=>({cell:candidates[i],kind:node.kind,goods:{...node.goods}}));
}
export function tripCargo(region:TravelRegion,serial:number,collected:readonly number[]):Partial<Stock>{
 const cargo:Partial<Stock>={};
 for(const node of expeditionNodes(region,serial))if(collected.includes(node.cell)){
  for(const [key,n] of Object.entries(node.goods) as [Material,number][])cargo[key]=(cargo[key]??0)+n;
 }
 return cargo;
}
export const remainingWindow=(trip:SkyTrip)=>TRAVEL_ROUTES[trip.region].budget-trip.spent;
export function expeditionMove(trip:SkyTrip,cell:number):SkyTrip|null{
 const path=routeBetween(trip.region,trip.cell,cell);
 if(!path?.length||path.length+returnDistance(trip.region,cell)>remainingWindow(trip))return null;
 const facing=destinationNeighbors(path.length>1?path[path.length-2]:trip.cell).indexOf(cell);
 if(facing<0)return null;
 return {...trip,cell,facing,spent:trip.spent+path.length};
}
export function expeditionCollect(trip:SkyTrip):SkyTrip|null{
 if(trip.collected.includes(trip.cell)||!expeditionNodes(trip.region,trip.serial).some(node=>node.cell===trip.cell)||2+returnDistance(trip.region,trip.cell)>remainingWindow(trip))return null;
 return {...trip,spent:trip.spent+2,collected:[...trip.collected,trip.cell]};
}
const int=(n:unknown,min=0,max=1_000_000_000)=>Number.isInteger(n)&&Number(n)>=min&&Number(n)<=max;
export function validTrip(trip:SkyTrip,serial:number,time:number):boolean{
 if(!trip||(trip.priority!==undefined&&!SUPPLY_PRIORITIES.includes(trip.priority))||!TRAVEL_REGIONS.includes(trip.region)||trip.serial!==serial||!int(trip.serial,1)||!int(trip.startedAt,8,time)||!int(trip.facing,0,3)||
    !expeditionOpen(trip.region,trip.cell)||!Array.isArray(trip.collected)||new Set(trip.collected).size!==trip.collected.length||
    !int(trip.spent,trip.collected.length*2,TRAVEL_ROUTES[trip.region].budget)||remainingWindow(trip)<returnDistance(trip.region,trip.cell)||
    trip.spent>time-trip.startedAt)return false;
 const nodeCells=new Set(expeditionNodes(trip.region,serial).map(n=>n.cell));
 return trip.collected.every(c=>nodeCells.has(c));
}
export function validReceipt(receipt:ExpeditionReceipt,time:number):boolean{
 if(!receipt||!TRAVEL_REGIONS.includes(receipt.region)||!int(receipt.serial,1)||!int(receipt.returnedAt,8,time)||!Array.isArray(receipt.collected)||
    new Set(receipt.collected).size!==receipt.collected.length||!receipt.delivered||typeof receipt.delivered!=='object'||Array.isArray(receipt.delivered))return false;
 const nodes=new Set(expeditionNodes(receipt.region,receipt.serial).map(n=>n.cell));
 if(!receipt.collected.every(c=>nodes.has(c)))return false;
 const cargo=tripCargo(receipt.region,receipt.serial,receipt.collected);
 return Object.entries(receipt.delivered).every(([key,n])=>Object.hasOwn(cargo,key)&&int(n,0,cargo[key as Material]??0));
}

/** Forecast only: enumerate the four real gathering nodes and their legal
 * paths. The time includes collection AND returning to Landing; the fare and
 * boarding are separate. Capacity limits projected delivered goods exactly.
 * No actions, materials or extra rewards are created by planning. */
export function expeditionSupplyPlan(region:TravelRegion,serial:number,priority:SupplyPriority,freeSpace:number,trip?:SkyTrip){
 const planTrip:SkyTrip=trip??{serial,region,returnCell:'',cell:LANDING,facing:0,spent:0,collected:[],startedAt:0};
 const nodes=expeditionNodes(region,serial);
 const amount=(candidate:SkyTrip)=>Math.min(Math.max(0,freeSpace),tripCargo(region,serial,candidate.collected)[priority]??0);
 type Plan={cells:number[];gain:number;hours:number};
 let best:Plan={cells:[],gain:amount(planTrip),hours:returnDistance(region,planTrip.cell)};
 function scan(here:SkyTrip,cells:number[]){
   const gain=amount(here),hours=here.spent-planTrip.spent+returnDistance(region,here.cell);
   if(hours<=remainingWindow(planTrip)&&(gain>best.gain||(gain===best.gain&&hours<best.hours)))best={cells:[...cells],gain,hours};
   for(const node of nodes){
     if(here.collected.includes(node.cell)||!node.goods[priority])continue;
     const reached=node.cell===here.cell?here:expeditionMove(here,node.cell);
     if(!reached)continue;
     const gathered=expeditionCollect(reached);
     if(gathered)scan(gathered,[...cells,node.cell]);
   }
 }
 scan(planTrip,[]);
 return best;
}
