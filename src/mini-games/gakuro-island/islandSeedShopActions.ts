import {getConditions,INVENTORY_LIMIT,type IslandState,type IslandPoint} from './engine';
import {CROP_CATALOG,type CropId} from './farmCatalog';
import {ISLAND_CROP_SEASON} from './islandFarmSeasons';
import {atIslandFacility} from './islandFacilityApproach';
import {atRetailStand} from './islandRetailActions';
import {SEED_SHOP,SEED_SHELVES,SEED_SHOP_HOURS,SEED_PACK_SIZES,type SeedPackSize} from './islandSeedShopData';

export type SeedRequest=Readonly<{crop:CropId;quantity:SeedPackSize}>;
export type SeedQuote=SeedRequest&Readonly<{owner:string;revision:number;price:number;total:number;coins:number;stock:number;seasonal:boolean}>;
export type SeedResult='bought'|'closed'|'far'|'stale'|'full'|'poor'|'invalid'|'save-failed';

export function seedShopOpen(s:IslandState){
 const {hour}=getConditions(s);return hour>=SEED_SHOP_HOURS[0]&&hour<SEED_SHOP_HOURS[1];
}
export function seedQuote(s:IslandState,request:SeedRequest):SeedQuote|undefined{
 const {crop,quantity}=request;
 if(!Object.hasOwn(CROP_CATALOG,crop)||!SEED_PACK_SIZES.includes(quantity))return;
 const item=CROP_CATALOG[crop],seasonal=ISLAND_CROP_SEASON[crop]===getConditions(s).season;
 const price=item.seedPrice-(seasonal?2:0);
 return {crop,quantity,owner:s.mode+':'+s.seed+':'+s.createdAt,revision:s.retailRevision??0,
  price,total:price*quantity,coins:s.coins,stock:s.inventory[item.seedItem],seasonal};
}
export function sameSeedQuote(a:SeedQuote|undefined,b:SeedQuote){
 return !!a&&a.crop===b.crop&&a.quantity===b.quantity&&a.owner===b.owner&&a.revision===b.revision&&a.price===b.price&&
  a.total===b.total&&a.coins===b.coins&&a.stock===b.stock&&a.seasonal===b.seasonal;
}
export function buyIslandSeeds(s:IslandState,p:IslandPoint,ticket:SeedQuote):{code:SeedResult;next?:IslandState}{
 const q=seedQuote(s,ticket);if(!q||q.revision>=1_000_000||!atIslandFacility(s,SEED_SHOP))return {code:'invalid'};
 if(!seedShopOpen(s))return {code:'closed'};
 if(!atRetailStand(p,SEED_SHELVES.findIndex(shelf=>shelf.some(c=>c===q.crop))))return {code:'far'};
 if(!sameSeedQuote(q,ticket))return {code:'stale'};
 if(q.stock+q.quantity>INVENTORY_LIMIT)return {code:'full'};
 if(q.coins<q.total)return {code:'poor'};
 return {code:'bought',next:{...s,coins:q.coins-q.total,inventory:{...s.inventory,[CROP_CATALOG[q.crop].seedItem]:q.stock+q.quantity},retailRevision:q.revision+1}};
}
