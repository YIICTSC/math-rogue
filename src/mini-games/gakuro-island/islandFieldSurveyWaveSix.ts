import {getConditions,islandFacilityDoor,MAX_COINS,type IslandPoint,type IslandState,type IslandWorld} from './engine';
import {FOSSIL_IDS,UNASSESSED_FOSSIL} from './fossilCatalog';
import {CROP_CATALOG} from './farmCatalog';
import {greenhousePlots} from './greenhouseActions';
import {findPathInlay} from './islandPathInlays';
import {isPathStyle,PATH_STYLE_IDS} from './islandPathCatalog';
import {isProduceShippingDay,parseProduceParcel} from './islandProduceShippingData';
import {inspectProduceShipping} from './islandProduceShipping';
import {isAtIslandBank,islandBankLimit,islandBankWindow} from './islandBankActions';
import {ISLAND_BANK_HOURS,MAX_ISLAND_BANK_COINS} from './islandBankData';
import {canPlanFacilities,constructionTutorialStatus,FACILITY_MILESTONES,facilityAchievement,facilityConstructionLock,isProtectedLegacyFacility,ownsPlannedFacility} from './islandFacilityConstructionActions';
import {CONSTRUCTIBLE_FACILITIES,facilityTier} from './islandFacilityConstructionData';

const key=({x,z}:IslandPoint)=>x+','+z;
export function readPavingSwatches(state:Pick<IslandState,'position'|'customPaths'|'pathInlays'>){
 const tile=(point:IslandPoint)=>{
  const id=key(point),style=state.customPaths[id];
  return isPathStyle(style)?{...point,style,inlay:!!findPathInlay(state.pathInlays,id)}:null;
 };
 const {x,z}=state.position;
 const nearby=Array.from({length:9},(_,i)=>tile({x:x+i%3-1,z:z+Math.floor(i/3)-1})).filter(row=>row!==null);
 const saved=Object.entries(state.customPaths);
 const styles=PATH_STYLE_IDS.map(style=>({style,tiles:saved.filter(([,v])=>v===style).length}));
 const inlays=state.pathInlays?.reduce((n,row)=>n+row.tiles.filter(id=>isPathStyle(state.customPaths[id])).length,0)??0;
 return {here:tile(state.position),nearby,styles,inlays};
}
export function readGreenhouseRack(state:IslandState){
 const plots=greenhousePlots(state);
 return {built:!!state.greenhouse,plots,ripe:plots.filter(p=>p.stage==='ripe').length,
  dry:plots.filter(p=>p.crop&&p.stage!=='ripe'&&!p.wet).length,empty:plots.filter(p=>!p.crop).length};
}
export function readFossilCase(state:Pick<IslandState,'fossilLog'|'fossilDonations'|'inventory'>){
 // Unassessed specimens are never read by ID. The tool is not an appraisal shortcut.
 const canDonate=FOSSIL_IDS.filter(id=>state.inventory[id]>0&&!state.fossilDonations[id]);
 return {pending:state.inventory[UNASSESSED_FOSSIL],known:FOSSIL_IDS.filter(id=>(state.fossilLog[id]??0)>0).length,
  donated:FOSSIL_IDS.filter(id=>state.fossilDonations[id]).length,total:FOSSIL_IDS.length,
  candidates:canDonate.map(id=>({id,quantity:state.inventory[id]}))};
}
export function readConstructionPermit(state:IslandState,world:IslandWorld,choice:unknown){
 const id=CONSTRUCTIBLE_FACILITIES.find(v=>v===choice)??CONSTRUCTIBLE_FACILITIES[0];
 const progress=facilityAchievement(state),tier=facilityTier(id),tutorial=constructionTutorialStatus(state);
 const status=ownsPlannedFacility(state,id)||isProtectedLegacyFacility(state,id)?'built':facilityConstructionLock(state,id)??'ready';
 return {id,score:progress.score,tier,stage:progress.stage,target:FACILITY_MILESTONES[tier]??0,status,tutorial,
  canOpenPlanner:canPlanFacilities(state),entrance:status==='built'?islandFacilityDoor(world,id):undefined};
}
export function readShippingSlip(state:IslandState){
 const parcel=parseProduceParcel(state.produceParcel),today=getConditions(state).day;
 if(!parcel)return {status:'none' as const};
 const atShop=inspectProduceShipping(state).code!=='unavailable';
 const rollback=!isProduceShippingDay(today)||state.mode==='real'&&state.clockMinutes<state.createdAt||
  today<(parcel.status==='pending'?parcel.day:parcel.closedDay);
 const status=rollback?'rollback':parcel.status==='pending'&&today>parcel.day?'ready':parcel.status;
 const amount=CROP_CATALOG[parcel.crop].price;
 return {status,parcel,today,amount,atShop,coinRoom:state.coins<=MAX_COINS-amount};
}
export function readBankPassbook(state:IslandState){
 const {day,minute,open}=islandBankWindow(state),receipt=state.bank?.receipts.at(-1)??null;
 return {atCounter:isAtIslandBank(state),open,day,minute,hours:ISLAND_BANK_HOURS,
  wallet:state.coins,balance:state.bank?.balance??0,walletCap:MAX_COINS,bankCap:MAX_ISLAND_BANK_COINS,
  depositLimit:islandBankLimit(state,'deposit'),withdrawLimit:islandBankLimit(state,'withdraw'),receipt};
}
