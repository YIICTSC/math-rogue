import {beginDive,DIVE_SURFACE_MS,seaSpots} from './diving';
import {getConditions,getResidents,INVENTORY_LIMIT,ISLAND_RECIPES,type IslandPoint,type IslandState,type Item,type RecipeId} from './engine';
import {fishInWater,fishingSpot} from './fishing';
import {fossilSites} from './fossils';
import {ENERGY_PER_ACTION} from './islandEnergy';
import {museumExhibits,museumHabitatExhibits} from './museum';
import {residentErrand} from './residentErrands';

const distance=(a:IslandPoint,b:IslandPoint)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
export function readAnglingGuide(s:IslandState){
 const spot=fishingSpot(s);
 return {spot,hasRod:s.inventory.rod>0,candidates:spot?fishInWater(spot.water,getConditions(s)):[]};
}
export function readExcavationBrush(s:IslandState){
 const candidates=fossilSites(s).filter(spot=>spot.available&&distance(s.position,spot)<=5)
  .sort((a,b)=>distance(s.position,a)-distance(s.position,b)||a.z-b.z||a.x-b.x);
 return {hasShovel:s.inventory.shovel>0,finds:candidates.slice(0,3)};
}
export function readDeliveryBoard(s:IslandState){
 // Accepted requests only; today's offered or previously completed work never leaks in.
 return getResidents(s).flatMap(npc=>{
  const errand=residentErrand(s,npc.id);
  return errand?.status==='accepted'?[{...errand,name:npc.name,missing:Math.max(0,errand.quantity-s.inventory[errand.item])}]:[];
 });
}
export const DONATION_GROUPS=['fossil','fish','insect','sea'] as const;
export type FieldDonationGroup=typeof DONATION_GROUPS[number];
export function readDonationCrate(s:IslandState,group:FieldDonationGroup){
 const records=group==='fossil'?museumExhibits(s):museumHabitatExhibits(s,group);
 return records.filter(record=>!record.donated&&s.inventory[record.id]>0).map(({id})=>({id,count:s.inventory[id]}));
}
export const WORKSHOP_PICKS=['lantern','wateringCan','shovel','net','rod','bouquet','bench','charm','fieldTape'] as const satisfies readonly RecipeId[];
export type FieldWorkshopPick=typeof WORKSHOP_PICKS[number];
export function readWorkshopBox(s:IslandState,pick:FieldWorkshopPick,requested:number){
 // Bed/table deliberately excluded: they follow a distinct no-energy purchase path.
 const recipe=ISLAND_RECIPES[pick],qty=Number.isFinite(requested)?Math.min(12,Math.max(1,Math.floor(requested))):1;
 const costs=Object.entries(recipe.cost) as [Item,number][];
 const requirements=costs.map(([id,unit])=>({id,need:qty*unit,have:s.inventory[id],missing:Math.max(0,qty*unit-s.inventory[id])}));
 const maxFromStock=Math.min(...costs.map(([id,unit])=>Math.floor(s.inventory[id]/unit)),INVENTORY_LIMIT-s.inventory[recipe.output]);
 const maxNow=Math.max(0,Math.min(maxFromStock,Math.floor(s.energy/ENERGY_PER_ACTION)));
 return {qty,requirements,maxNow,missingEnergy:Math.max(0,qty*ENERGY_PER_ACTION-s.energy)};
}
export function readDiveBell(s:IslandState){
 // Read the same launch at the current square as the dive action, without opening a session.
 const dive=beginDive(s);
 const loc=dive?.position??null;
 return {loc,available:dive?seaSpots(s,dive).filter(spot=>spot.available).length:0,submergeMs:DIVE_SURFACE_MS};
}
