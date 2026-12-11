import {islandFacilityDoor,MAX_COINS,type IslandState,type IslandWorld} from './engine';
import {homeFurnitureCells,homeLayoutIssue,roomForHomeLevel} from './homeLayout';
import {LAB,parseWeatherLabLog} from './islandWeatherLabData';
import {labOpen} from './islandWeatherLabActions';
import {CAFE_HOURS} from './islandCafeData';
import {cafeMenu} from './islandCafeActions';
import {CAMP_HOURS,CAMP_SEASONS,CAMP_SITE,readCampJournal} from './islandCampData';
import {campRound} from './islandCampActions';
import {AIR_HOURS,AIR_SITE,readAirPassport} from './islandAirportData';
import {airRound} from './islandAirportActions';

const lampDistance=6;
export function readLanternPatrol(state:Pick<IslandState,'outdoorFixtures'|'position'|'bambooExpedition'>){
 if(state.bambooExpedition.active)return {away:true as const};
 const {x,z}=state.position,lands=(state.outdoorFixtures??[]).filter(p=>p.fixture==='outdoor-lantern');
 const nearby=lands.map(l=>({x:l.x,z:l.z,lit:l.lit===true,distance:Math.abs(l.x-x)+Math.abs(l.z-z)}))
  .filter(l=>l.distance<=lampDistance).sort((a,b)=>a.distance-b.distance||a.z-b.z||a.x-b.x);
 return {away:false as const,total:lands.length,lit:lands.filter(l=>l.lit===true).length,nearby,range:lampDistance};
}
export function readRoomGrid(state:Pick<IslandState,'homeLevel'|'homeFurnishings'>){
 const room=roomForHomeLevel(state.homeLevel);
 const pieces=state.homeFurnishings.map(f=>({item:f.item,x:f.x,z:f.z,degrees:f.rotation*90,tiles:homeFurnitureCells(f)})).sort((a,b)=>a.z-b.z||a.x-b.x);
 const occupied=new Set(pieces.flatMap(p=>p.tiles.map(t=>t.x+','+t.z))).size;
 return {room,pieces,occupied,free:Math.max(0,room.width*room.depth-occupied),issue:homeLayoutIssue(state.homeFurnishings,room)};
}
export function readLabArchive(state:IslandState,world:IslandWorld){
 const saved=parseWeatherLabLog(state.weatherLabLog);
 return {built:!!islandFacilityDoor(world,LAB),open:labOpen(state),recent:saved?.readings.slice().reverse()??[]};
}
export function readCafeOrderPad(state:IslandState,world:IslandWorld){
 const today=cafeMenu(state),rollback=(state.cafe?.day??0)>today.day;
 const rows=today.orders.map(entry=>{
  const held=state.inventory[entry.dish],done=today.completed.includes(entry.order);
  return {order:entry.order,dish:entry.dish,servings:entry.servings,held,done,coins:entry.coins,
   missing:Math.max(0,entry.servings-held),walletRoom:state.coins+entry.coins<=MAX_COINS};
 });
 return {available:!state.bambooExpedition.active&&Boolean(islandFacilityDoor(world,'facility-cafe')||world.entities.some(e=>e.id==='hall')),
  open:today.open,day:today.day,rollback,hours:CAFE_HOURS,rows};
}
const marks=(earned:readonly (typeof CAMP_SEASONS)[number][]|undefined)=>
 CAMP_SEASONS.map(season=>({season,earned:earned?.includes(season)??false}));
export function readCampStampRoll(state:IslandState,world:IslandWorld){
 const round=campRound(state);
 return {built:!!islandFacilityDoor(world,CAMP_SITE),open:round.open,season:round.season,hours:CAMP_HOURS,
  marks:marks(readCampJournal(state.campJournal)?.seasons)};
}
export function readAirPostcardCase(state:IslandState,world:IslandWorld){
 const round=airRound(state);
 return {built:!!islandFacilityDoor(world,AIR_SITE),open:round.open,season:round.season,hours:AIR_HOURS,
  marks:marks(readAirPassport(state.airPassport)?.postcards)};
}
