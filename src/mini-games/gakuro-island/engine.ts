import {BAKING_SUPPLIES,parseBakery,type BakeryLedger} from './islandBakeryData';
import {parseConsultation,type Consultation} from './islandConsultationData';
import {parseFlowerGarden,type FlowerGarden} from './flowerGardenData';
import {FRUIT,FRUITS,parseOrchard,type Fruit,type Sapling,type Orchard} from './orchardData';
import {parseIslandCafe,type IslandCafeLedger} from './islandCafeData';
import {parseIslandBank,type IslandBankLedger} from './islandBankData';
import {normalizeSeaStarObservation,type SeaStarObservation} from './museumObservationCard';
import {parseProduceParcel,type ProduceParcel} from './islandProduceShippingData';
import {parseWinterResidentLedger,type WinterResidentLedger} from './islandWinterResidentLedger';
import {parseLodgeSouvenir,type LodgeSouvenir} from './islandLodgeSouvenirData';
import {islandLodgeStayHistory,parseIslandLodgeStay,type IslandLodgeStay} from './islandLodgeStayData';
import {parseIslandLodgeConstruction,type IslandLodgeConstruction} from './islandLodgeConstructionData';
import {parseIslandLodgeBookmark,type IslandLodgeBookmark} from './islandLodgeBookmarkData';
import {parseIslandSeasonalLedger,SEASONAL_PICKUP_ITEMS,type IslandSeasonalLedger} from './islandSeasonalLedger';
import {canStepOnIslandSurface,isIslandHighlandUpperSurface,islandHighlandRampIssue,makeIslandHighlandRamp,type IslandHighlandRamp} from './islandHighlandRamp';
import {isIslandHighlandTile,islandHighlandReach,normalizeIslandHighlands,type HighlandContext} from './islandHighlandTopology';
import {emptyBambooExpedition,observeBambooDay,parseBambooExpedition,type BambooExpeditionSave} from './islandBambooLedger';
import {isIslandOutdoorOccupied,normalizeIslandOutdoorFixtures,type IslandOutdoorFixture} from './islandOutdoorTopology';
import {normalizeIslandWaterfall} from './islandWaterfall';
import {isIslandChannelTile,normalizeIslandChannel,projectIslandChannel} from './islandChannel';
import {getIslandPondTraversal,islandTerrainReservations,isIslandPondTile,normalizeIslandPonds} from './islandPondTopology';
import {parseIslandBridges} from './islandBridgePreview';
import {getIslandTraversal,type IslandBridgePlacement} from './islandBridgeTopology';
import {isPathStyle,type PathStyle} from './islandPathCatalog';
import {isMailTemplate,MAIL_LIMIT_PER_RESIDENT,type ResidentMailRecord} from './residentMailCatalog';
import type {ResidentErrandRecord} from './residentErrands';
import {HOME_DINING_TABLE,HOME_BED_ITEM,parseHomeFurnishings,type HomeFurniture,type HomeLevel} from './homeLayout';
import {MAX_FRIENDSHIP,RESIDENT_IDS,type FriendshipRecord,type ResidentId} from './friendshipCatalog';
import {parseIslandGreenhouse,type IslandGreenhouse} from './islandGreenhouseData';
import {CROP_CATALOG,CROP_IDS,DISH_CATALOG,DISH_IDS,type CropId,type CropSeed,type DishId,type FarmPlant} from './farmCatalog';
import {FOSSIL_CATALOG,FOSSIL_IDS,UNASSESSED_FOSSIL,type FossilId} from './fossilCatalog';
import {readIslandEnergy,STARTING_ISLAND_ENERGY} from './islandEnergy';
import {SEA_CATALOG,SEA_IDS,type SeaId} from './seaCatalog';
import {islandAvatar,type IslandAvatar} from './islandHeroes';
import {INSECTS,INSECT_IDS,type InsectId} from './insectCatalog';
import {FISH_CATALOG,FISH_IDS,type FishId} from './fishCatalog';

export const ISLAND_SAVE_KEY='gakuro-island-save-v1';
export const ISLAND_BACKUP_KEY='gakuro-island-backup-v1';
export const ISLAND_SAVE_VERSION=1;

export type IslandMode='real'|'play';
export type Terrain='grass'|'sand'|'sea'|'river'|'bridge'|'plaza'|'path';
export type EntityKind='tree'|'flower'|'rock'|'house'|'shop'|'hall'|'dock';
export type Season='spring'|'summer'|'autumn'|'winter';
export type Weather='clear'|'cloudy'|'rain'|'snow';
export interface IslandPoint {x:number;z:number}
export interface IslandTile extends IslandPoint {terrain:Terrain}
export interface IslandEntity extends IslandPoint {id:string;kind:EntityKind;name:string;item?:Item}
export interface IslandWorld {
  width:number; height:number; spawn:IslandPoint;
  tiles:readonly IslandTile[]; entities:readonly IslandEntity[];
}
export interface IslandSetup {seed:string;name:string;playerName:string;mode?:IslandMode;avatar?:IslandAvatar}
export interface IslandState extends Omit<IslandSetup,'mode'> {
  museumSeaStarObservation?:SeaStarObservation;
  seasonalPickups?:IslandSeasonalLedger;
  produceParcel?:ProduceParcel;
  winterResidentEvent?:WinterResidentLedger;
  lodgeBookmark?:IslandLodgeBookmark;
  lodgeConstruction?:IslandLodgeConstruction;
  lodgeStay?:IslandLodgeStay;
  lodgeStayHistory?:readonly IslandLodgeStay[];
  lodgeSouvenir?:LodgeSouvenir;
  customPonds?:readonly IslandPoint[];
  customChannel?:readonly IslandPoint[];
  customWaterfall?:IslandPoint;
  raisedTerrain?:readonly IslandPoint[];
  highlandRamp?:IslandHighlandRamp;
  outdoorFixtures?:readonly IslandOutdoorFixture[];
  shopLayout?:IslandShopLayout;
  mode:IslandMode; avatar:IslandAvatar; position:IslandPoint; inventory:Record<Item,number>; coins:number; energy:number; bank?:IslandBankLedger; cafe?:IslandCafeLedger; orchard?:Orchard; flowerGarden?:FlowerGarden; consultation?:Consultation; bakery?:BakeryLedger;
  clockMinutes:number; createdAt:number; gathered:Record<string,number>; fishLog:Partial<Record<FishId,number>>;
  insectLog:Partial<Record<InsectId,number>>; insectDays:Record<string,number>;
  seaLog:Partial<Record<SeaId,number>>; seaDays:Record<string,number>;
  fishDonations:Partial<Record<FishId,true>>; insectDonations:Partial<Record<InsectId,true>>; seaDonations:Partial<Record<SeaId,true>>;
  customPaths:Record<string,PathStyle>;
  customBridges:readonly IslandBridgePlacement[];
  bambooExpedition:BambooExpeditionSave;
  homeFurnishings:HomeFurniture[]; homeLevel:HomeLevel;
  residentMail:Partial<Record<ResidentId,ResidentMailRecord[]>>; residentMailDay:number;
  residentErrands:Partial<Record<ResidentId,ResidentErrandRecord>>; residentErrandDay:number;
  friendships:Partial<Record<ResidentId,FriendshipRecord>>; friendshipDay:number;
  farmStarterClaimed:boolean; farmPlants:Record<string,FarmPlant>; farmWatered:Record<string,number>; farmDay:number; greenhouse?:IslandGreenhouse;
  fossilLog:Partial<Record<FossilId,number>>; fossilDays:Record<string,number>; fossilQueue:FossilId[]; fossilDonations:Partial<Record<FossilId,true>>;
}
export interface IslandConditions {day:number;hour:number;minute:number;season:Season;weather:Weather}
export interface IslandResident extends IslandPoint {
  id:string; name:string; kind:'rabbit'|'fox'|'bear'|'bird'; schedule:string; dialogue:string;
}
export type IslandResultCode='too-far'|'talk'|'already-gathered'|'full'|'gathered'|'shop'|'hall'|'dock'|'house'|
  'need-shop'|'not-enough-items'|'sold'|'need-hall'|'unknown-recipe'|'not-enough-materials'|'crafted';
export interface IslandResult {state:IslandState;message:string;code:IslandResultCode}
const FISH_ITEMS=Object.fromEntries(FISH_IDS.map(id=>[id,{name:FISH_CATALOG[id].names[0],price:FISH_CATALOG[id].price}])) as Record<FishId,{name:string;price:number}>;
const BUG_ITEMS=Object.fromEntries(INSECT_IDS.map(id=>[id,{name:INSECTS[id].names[0],price:INSECTS[id].price}])) as Record<InsectId,{name:string;price:number}>;
const SEA_ITEMS=Object.fromEntries(SEA_IDS.map(id=>[id,{name:SEA_CATALOG[id].names[0],price:SEA_CATALOG[id].price}])) as Record<SeaId,{name:string;price:number}>;
const FOSSIL_ITEMS=Object.fromEntries(FOSSIL_IDS.map(id=>[id,{name:FOSSIL_CATALOG[id].names[0],price:FOSSIL_CATALOG[id].price}])) as Record<FossilId,{name:string;price:number}>;
const CROP_ITEMS=Object.fromEntries(CROP_IDS.flatMap(id=>{
  const crop=CROP_CATALOG[id];
  return [[id,{name:crop.names[0],price:crop.price}],[crop.seedItem,{name:crop.names[0]+'の種',price:Math.floor(crop.seedPrice/2)}]];
})) as Record<CropId|CropSeed,{name:string;price:number}>;
const DISH_ITEMS=Object.fromEntries(DISH_IDS.map(id=>[id,{name:DISH_CATALOG[id].names[0],price:DISH_CATALOG[id].price}])) as Record<DishId,{name:string;price:number}>;
export const ISLAND_ITEMS={
  ...SEASONAL_PICKUP_ITEMS,
  wheatFlour:{name:BAKING_SUPPLIES.wheatFlour.names[0],price:4},islandMilk:{name:BAKING_SUPPLIES.islandMilk.names[0],price:5},proofedDough:{name:BAKING_SUPPLIES.proofedDough.names[0],price:0},
  ...Object.fromEntries(FRUITS.flatMap(id=>[[id,{name:FRUIT[id].names[0],price:FRUIT[id].price}],[FRUIT[id].sapling,{name:FRUIT[id].names[0]+'の苗',price:Math.floor(FRUIT[id].cost/2)}]])) as Record<Fruit|Sapling,{name:string;price:number}>,
  ...CROP_ITEMS,...DISH_ITEMS,lantern:{name:'ランタン',price:40},wateringCan:{name:'じょうろ',price:8},
  ...FOSSIL_ITEMS,shovel:{name:'シャベル',price:5},[UNASSESSED_FOSSIL]:{name:'未鑑定の化石',price:0},
  ...SEA_ITEMS,
  ...BUG_ITEMS,net:{name:'虫とりあみ',price:5},
  ...FISH_ITEMS,rod:{name:'つりざお',price:5},
  wood:{name:'木材',price:12},stone:{name:'石',price:9},flower:{name:'花',price:15},shell:{name:'貝がら',price:18},
  bouquet:{name:'花束',price:60},bench:{name:'木のベンチ',price:75},charm:{name:'海のチャーム',price:55},
  studyDesk:{name:'学習机',price:0},
  [HOME_BED_ITEM]:{name:'まるい島のベッド',price:0},
  [HOME_DINING_TABLE]:{name:'島の食卓',price:0},
} as const;
export type Item=keyof typeof ISLAND_ITEMS;
const BASE_ITEMS=new Set<Item>(['wood','stone','flower','shell','bouquet','bench','charm']);
export const ISLAND_RECIPES={
  lantern:{name:'ランタン',cost:{wood:1,stone:1},output:'lantern'},
  wateringCan:{name:'じょうろ',cost:{wood:1,stone:1},output:'wateringCan'},
  shovel:{name:'シャベル',cost:{wood:1,stone:1},output:'shovel'},
  net:{name:'虫とりあみ',cost:{wood:1},output:'net'},
  rod:{name:'つりざお',cost:{wood:1},output:'rod'},
  bouquet:{name:'花束',cost:{flower:3},output:'bouquet'},
  bench:{name:'木のベンチ',cost:{wood:4,stone:1},output:'bench'},
  studyDesk:{name:'学習机',cost:{wood:3,stone:1},output:'studyDesk'},
  [HOME_BED_ITEM]:{name:'まるい島のベッド',cost:{wood:4,stone:1},output:HOME_BED_ITEM},
  [HOME_DINING_TABLE]:{name:'島の食卓',cost:{wood:4,stone:1},output:HOME_DINING_TABLE},
  charm:{name:'海のチャーム',cost:{shell:2,flower:1},output:'charm'},
} as const satisfies Record<string,{name:string;cost:Partial<Record<Item,number>>;output:Item}>;
export type RecipeId=keyof typeof ISLAND_RECIPES;

const ITEMS=Object.keys(ISLAND_ITEMS) as Item[];
export const INVENTORY_LIMIT=999;
const WIDTH=33, HEIGHT=27, LIMIT=INVENTORY_LIMIT, PLAY_MINUTE_MS=1500;
export const MAX_COINS=999999;
const DAY=1440, MS_MINUTE=60000;
const SEASONS:readonly Season[]=['spring','summer','autumn','winter'];
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
const at=(x:number,z:number)=>({x,z});
const key=({x,z}:IslandPoint)=>x+','+z;
const hash=(key:string)=>{
  let n=2166136261;
  for(let i=0;i<key.length;i++){n=Math.imul(n^key.charCodeAt(i),16777619);}
  n=Math.imul(n^(n>>>16),0x7feb352d);
  n=Math.imul(n^(n>>>15),0x846ca68b);
  return (n^(n>>>16))>>>0;
};
const safeText=(value:string,fallback:string,max:number)=>[...value.normalize('NFKC').replace(/[\x00-\x1f\x7f]/g,'').trim()].slice(0,max).join('')||fallback;
const cleanSeed=(seed:string)=>safeText(seed,'island',40);
const emptyInventory=()=>Object.fromEntries(ITEMS.map(item=>[item,0])) as Record<Item,number>;
const epochMinute=(now:number)=>clamp(Math.floor(now/MS_MINUTE),0,100_000_000);
const solid=(kind:EntityKind)=>kind==='tree'||kind==='rock'||kind==='house'||kind==='shop'||kind==='hall';
const dry=(terrain:Terrain)=>terrain!=='sea'&&terrain!=='river';

const worlds=new Map<string,IslandWorld>();
function getLegacyIsland(seed:string):IslandWorld {
  seed=cleanSeed(seed);
  const cached=worlds.get(seed);
  if(cached){worlds.delete(seed);worlds.set(seed,cached);return cached;}
  const world=makeWorld(seed);
  if(worlds.size>=12)worlds.delete(worlds.keys().next().value!);
  worlds.set(seed,world);return world;
}

function makeWorld(seed:string):IslandWorld {
  const cx=15+hash(seed+':center')%3, phase=(hash(seed+':river')%630)/100;
  const zN=8+hash(seed+':north')%3, zS=17+hash(seed+':south')%3;
  const riverCenter=(z:number)=>cx+Math.round(Math.sin(z*.39+phase)*1.35+Math.sin(z*.17)*.7);
  const centerZ=12+hash(seed+':shore')%3;
  const terrain=(x:number,z:number):Terrain=>{
    const noise=(hash(seed+':'+x+','+z)%100)/1000-.05;
    const outline=((x-cx)/15.15)**2+((z-centerZ)/12)**2+noise;
    if(outline>1||x===0||z===0||x===WIDTH-1||z===HEIGHT-1)return 'sea';
    if(Math.abs(x-riverCenter(z))<=1)return z===zN||z===zS?'bridge':'river';
    if(outline>.76)return 'sand';
    return 'grass';
  };
  const tiles=Array.from({length:WIDTH*HEIGHT},(_,i)=>{
    const x=i%WIDTH,z=Math.floor(i/WIDTH);
    return {x,z,terrain:terrain(x,z)};
  });
  const tile=(x:number,z:number)=>tiles[z*WIDTH+x];
  const path=(x:number,z:number,surface:Terrain='path')=>{const t=tile(x,z);if(t&&dry(t.terrain)&&t.terrain!=='bridge')t.terrain=surface;};
  const west=cx-6,east=cx+6;
  for(const z of [zN,zS])for(let x=west;x<=east;x++)path(x,z);
  for(let z=zN-1;z<=zS+1;z++){path(west,z);path(east,z);}
  const spawn=at(west,zN+2);
  for(let dz=-1;dz<=1;dz++)for(let dx=-2;dx<=1;dx++)path(west+dx,zN+2+dz,'plaza');
  // Plaza buildings and the east-bank homes face a shared road, leaving its
  // two bridge crossings and the shoreline walk free of obstacles.
  const entities:IslandEntity[]=[
    {id:'hall',kind:'hall',name:'島の案内所',x:west-2,z:zN+1},
    {id:'shop',kind:'shop',name:'こもれび商店',x:west-2,z:zN+3},
    {id:'house-1',kind:'house',name:'こむぎの家',x:east+1,z:zN+1},
    {id:'house-2',kind:'house',name:'ゆずはの家',x:east+1,z:zN+3},
    {id:'house-3',kind:'house',name:'まめたの家',x:east+1,z:zS-3},
    {id:'house-4',kind:'house',name:'しおんの家',x:east+1,z:zS-1},
  ];
  const dock=tiles.filter(t=>t.terrain==='sand'&&t.x>east&&tiles[t.z*WIDTH+t.x+1]?.terrain==='sea')
    .sort((a,b)=>Math.abs(a.z-zS)-Math.abs(b.z-zS))[0];
  if(dock)entities.push({id:'dock',kind:'dock',name:'潮風の桟橋',x:dock.x,z:dock.z});
  const occupied=new Set(entities.map(key));
  // Always seed one reachable example of each material on a route shoulder.
  const approachable:{x:number;z:number;kind:EntityKind;item:Item;name:string}[]=[
    {x:west-1,z:zN+1,kind:'tree',item:'wood',name:'木材のとれる木'},
    {x:west+1,z:zN+2,kind:'flower',item:'flower',name:'野の花'},
    {x:east-1,z:zS-1,kind:'rock',item:'stone',name:'丸い石'},
  ];
  const beach=tiles.find(t=>t.terrain==='sand'&&t.x<west&&dry(tile(t.x+1,t.z)?.terrain));
  if(beach)approachable.push({...beach,kind:'flower',item:'shell',name:'貝がら'});
  for(const a of approachable){entities.push({...a,id:a.item+'-'+key(a)});occupied.add(key(a));}
  for(const t of tiles){
    if(!['grass','sand'].includes(t.terrain)||occupied.has(key(t)))continue;
    const r=hash(seed+':material:'+key(t))%100;
    let material:Pick<IslandEntity,'kind'|'item'|'name'>|undefined;
    if(t.terrain==='sand'&&r<12)material={kind:'flower',item:'shell',name:'貝がら'};
    if(t.terrain==='grass'&&r<9&&Math.abs(t.x-west)>1&&Math.abs(t.x-east)>1)material={kind:'tree',item:'wood',name:'木材のとれる木'};
    else if(t.terrain==='grass'&&r>=9&&r<15)material={kind:'flower',item:'flower',name:'野の花'};
    else if(t.terrain==='grass'&&r===15)material={kind:'rock',item:'stone',name:'丸い石'};
    if(material)entities.push({...material,id:material.item+'-'+key(t),x:t.x,z:t.z});
  }
  const result={width:WIDTH,height:HEIGHT,spawn,tiles,entities};
  // Coast and seed noise must never hide unreachable items behind the river
  // or a belt of solid props. Keep only resources with a reachable neighbor.
  const reachable=walkFlood(result,spawn);
  return Object.freeze({...result,spawn:Object.freeze(spawn),tiles:Object.freeze(tiles.map(t=>Object.freeze(t))),
    entities:Object.freeze(entities.filter(e=>!e.item||neighbors(e).some(p=>reachable.has(key(p)))||reachable.has(key(e))).map(e=>Object.freeze(e)))});
}

export function getTile(world:IslandWorld,x:number,z:number):IslandTile|undefined {
  if(!Number.isInteger(x)||!Number.isInteger(z)||x<0||z<0||x>=world.width||z>=world.height)return;
  return world.tiles[z*world.width+x];
}

export function canWalk(world:IslandWorld,p:IslandPoint):boolean {
  const t=getTile(world,p.x,p.z);
  return !!t&&dry(t.terrain)&&!world.entities.some(e=>e.x===p.x&&e.z===p.z&&solid(e.kind));
}

const neighbors=(p:IslandPoint)=>[at(p.x+1,p.z),at(p.x-1,p.z),at(p.x,p.z+1),at(p.x,p.z-1)];
function walkFlood(world:IslandWorld,start:IslandPoint,goal?:IslandPoint){
  const queue=[start], visited=new Map<string,IslandPoint|null>([[key(start),null]]);
  for(let i=0;i<queue.length;i++){
    const p=queue[i];
    if(goal&&key(p)===key(goal))break;
    for(const n of neighbors(p))if(!visited.has(key(n))&&canWalk(world,n)){visited.set(key(n),p);queue.push(n);}
  }
  return visited;
}
function walkPath(world:IslandWorld,start:IslandPoint,goal:IslandPoint) {
  const visited=walkFlood(world,start,goal);
  if(!visited.has(key(goal)))return [start];
  const route:IslandPoint[]=[];
  for(let p:IslandPoint|null=goal;p;p=visited.get(key(p))??null)route.push(p);
  return route.reverse();
}

const farmSoilByWorld=new WeakMap<IslandWorld,ReadonlyArray<Readonly<IslandPoint&{id:string}>>>();
export function islandFarmSoil(world:IslandWorld) {
  const cached=farmSoilByWorld.get(world);
  if(cached)return cached;
  const hall=world.entities.find(entity=>entity.id==='hall')??world.spawn;
  const reachable=walkFlood(world,world.spawn),occupied=new Set(world.entities.map(key));
  const plots=world.tiles.filter(t=>t.terrain==='grass'&&reachable.has(key(t))&&!occupied.has(key(t)))
    .sort((a,b)=>distance(a,hall)-distance(b,hall)||a.z-b.z||a.x-b.x)
    .slice(0,6).map(({x,z})=>Object.freeze({x,z,id:key({x,z})}));
  const result=Object.freeze(plots);
  farmSoilByWorld.set(world,result);return result;
}

const entrances=new WeakMap<IslandWorld,Readonly<IslandPoint>>();
export function islandHomeEntrance(world:IslandWorld):Readonly<IslandPoint> {
  const entry=entrances.get(world);
  if(entry)return entry;
  const hall=world.entities.find(e=>e.id==='hall')??world.spawn;
  // The plaza and spawn are generated as one reachable mostly empty area.
  const points=world.tiles.filter(tile=>tile.terrain==='plaza'&&distance(tile,world.spawn)<=2&&distance(tile,hall)>=2&&
    canWalk(world,tile)&&!world.entities.some(e=>key(e)===key(tile))&&key(tile)!==key(world.spawn));
  points.sort((a,b)=>distance(a,hall)-distance(b,hall)||b.z-a.z||a.x-b.x);
  const {x,z}=points[0]??world.spawn;
  const anchor=Object.freeze({x,z});
  entrances.set(world,anchor);return anchor;
}
const pathReservedByWorld=new WeakMap<IslandWorld,ReadonlySet<string>>();
export function islandPathTileIssue(world:IslandWorld,p:IslandPoint):'invalid-tile'|'occupied'|null {
  const tile=getTile(world,p.x,p.z);
  if(!tile||(tile.terrain!=='grass'&&tile.terrain!=='plaza'))return 'invalid-tile';
  let reserved=pathReservedByWorld.get(world);
  if(!reserved){
    reserved=new Set([...world.entities,...islandFarmSoil(world),world.spawn,islandHomeEntrance(world)].map(key));
    pathReservedByWorld.set(world,reserved);
  }
  return reserved.has(key(p))||!canWalk(world,p)?'occupied':null;
}

type IslandShopLayout='legacy'|'south-one';
const MARKET_LAYOUT_SEED='ribbon-river';
const shiftedMarketWorlds=new WeakMap<IslandWorld,IslandWorld>();

function southMarketWorld(base:IslandWorld):IslandWorld{
  const cached=shiftedMarketWorlds.get(base);
  if(cached)return cached;
  // In the island camera (5.8,9.8,10.8), one world +Z step is one screen-down-left cell.
  const shop=base.entities.find(entity=>entity.id==='shop');
  if(!shop)return base;
  const target=at(shop.x,shop.z+1),tile=getTile(base,target.x,target.z);
  if(tile?.terrain!=='grass'||base.entities.some(entity=>key(entity)===key(target)))return base;
  const entities=Object.freeze(base.entities.map(entity=>entity===shop?Object.freeze({...shop,...target}):entity));
  const candidate=Object.freeze({...base,entities});
  const before=walkFlood(base,base.spawn),after=walkFlood(candidate,candidate.spawn);
  const front=at(target.x,target.z+1);
  if(!after.has(key(front))||[...before.keys()].some(cell=>cell!==key(target)&&!after.has(cell))
    ||key(islandHomeEntrance(base))!==key(islandHomeEntrance(candidate))
    ||islandFarmSoil(base).map(p=>p.id).join(' ')!==islandFarmSoil(candidate).map(p=>p.id).join(' '))return base;
  shiftedMarketWorlds.set(base,candidate);
  return candidate;
}

/** Latest map for setup previews and first-time islands; old saves opt out explicitly. */
export function getIsland(seed:string):IslandWorld{
  const base=getLegacyIsland(seed);
  return cleanSeed(seed)===MARKET_LAYOUT_SEED?southMarketWorld(base):base;
}
export function getIslandForState(state:Pick<IslandState,'seed'|'shopLayout'>):IslandWorld{
  return state.shopLayout==='legacy'?getLegacyIsland(state.seed):getIsland(state.seed);
}

function chooseSavedShopLayout(seed:string,saved:Record<string,unknown>):IslandShopLayout|undefined{
  if(seed!==MARKET_LAYOUT_SEED)return;
  if(saved.shopLayout==='south-one'||saved.shopLayout==='legacy')return saved.shopLayout;
  const base=getLegacyIsland(seed),candidate=southMarketWorld(base),shop=candidate.entities.find(entity=>entity.id==='shop');
  // Old slots with any player-authored world geometry keep the entire old layout.
  // Make the exception once; later removing an edit must not move the shop unexpectedly.
  const authored=['customPaths','customBridges','customPonds','customChannel','outdoorFixtures','raisedTerrain','highlandRamp','lodgeBookmark','lodgeConstruction'];
  const occupied=shop&&object(saved.position)&&saved.position.x===shop.x&&saved.position.z===shop.z;
  const hasGeometry=authored.some(field=>{
    const value=saved[field];
    return Array.isArray(value)?value.length>0:object(value)?Object.keys(value).length>0:value!=null;
  });
  return candidate!==base&&!occupied&&!hasGeometry?'south-one':'legacy';
}

export function createIsland(setup:IslandSetup,now=Date.now()):IslandState {
  const seed=cleanSeed(setup.seed),mode=setup.mode==='play'?'play':'real';
  const createdAt=epochMinute(Number.isFinite(now)?now:Date.now());
  return {seed,name:safeText(setup.name,'こもれび島',24),playerName:safeText(setup.playerName,'プレイヤー',16),mode,avatar:islandAvatar(setup.avatar),
    ...(seed===MARKET_LAYOUT_SEED?{shopLayout:'south-one' as const}:{}),
    position:{...getIsland(seed).spawn},inventory:emptyInventory(),coins:0,energy:STARTING_ISLAND_ENERGY,gathered:{},fishLog:{},insectLog:{},insectDays:{},seaLog:{},seaDays:{},fossilLog:{},fossilDays:{},fossilQueue:[],fossilDonations:{},fishDonations:{},insectDonations:{},seaDonations:{},farmStarterClaimed:false,farmPlants:{},farmWatered:{},farmDay:0,friendships:{},friendshipDay:0,homeFurnishings:[],homeLevel:0,residentErrands:{},residentErrandDay:0,residentMail:{},residentMailDay:0,customPaths:{},customBridges:[],bambooExpedition:emptyBambooExpedition(),createdAt,
    clockMinutes:mode==='real'?createdAt:510};
}
export function tickIsland(state:IslandState,now=Date.now(),elapsedMs=0):IslandState {
  const clockMinutes=state.mode==='real'&&Number.isFinite(now)?epochMinute(now):state.mode==='play'&&Number.isFinite(elapsedMs)
    ? clamp(state.clockMinutes+Math.max(0,elapsedMs)/PLAY_MINUTE_MS,0,100_000_000):state.clockMinutes;
  if(clockMinutes===state.clockMinutes)return state;
  const next=observeBambooDay({...state,clockMinutes});
  const day=Math.max(getConditions(state).day,getConditions(next).day);
  return day>(state.seasonalPickups?.day??0)?{...next,seasonalPickups:{day,collected:[]}}:next;
}

const localDay=(date:Date)=>Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000);
export function getConditions(state:IslandState):IslandConditions {
  const clock=Math.floor(state.clockMinutes);
  const real=state.mode==='real',date=new Date(clock*MS_MINUTE);
  const day=real?Math.max(1,localDay(date)-localDay(new Date(state.createdAt*MS_MINUTE))+1):Math.floor(clock/DAY)+1;
  const hour=real?date.getHours():Math.floor(clock%DAY/60),minute=real?date.getMinutes():clock%60;
  const season=SEASONS[real?Math.floor(((date.getMonth()+10)%12)/3):Math.floor((day-1)/7)%4];
  const weatherRoll=hash(state.seed+':weather:'+(real?localDay(date):day)+':'+Math.floor(hour/4))%100;
  const weather:Weather=weatherRoll<18?(season==='winter'?'snow':'rain'):weatherRoll<48?'cloudy':'clear';
  return {day,hour,minute,season,weather};
}

/** Optional occupied-cell overlay, derived by the owner of a feature once
 * per geometry/slot change; never add it to the base map or planner. */
export type IslandTraversalBlock=(point:Readonly<IslandPoint>)=>boolean;

/** Fast edge validation for discrete and swept movement; the caller must
 * split diagonal boundary crossings into valid cardinal edges. */
export function canStepIslandSurface(state:IslandState,from:IslandPoint,to:IslandPoint,blocks?:IslandTraversalBlock):boolean {
  const world=getIslandTraversal(state);
  return canStepOnIslandSurface(state,from,to,p=>!blocks?.(p)&&!isIslandOutdoorOccupied(state,p)&&!isIslandPondTile(state,p)&&!isIslandChannelTile(state,p)&&canWalk(world,p));
}

export function movePlayer(state:IslandState,dx:number,dz:number,blocks?:IslandTraversalBlock):IslandState {
  if(state.bambooExpedition.active)return state;
  if(!Number.isFinite(dx)||!Number.isFinite(dz)||(!dx&&!dz))return state;
  const position=at(state.position.x+(Math.abs(dx)>=Math.abs(dz)?Math.sign(dx):0),
    state.position.z+(Math.abs(dz)>Math.abs(dx)?Math.sign(dz):0));
  return canStepIslandSurface(state,state.position,position,blocks)?{...state,position}:state;
}

const residents=[
  {id:'komugi',name:'こむぎ',kind:'rabbit',morning:'朝の花の見回り',afternoon:'広場でひと休み',
    greet:'おはよう！朝の花は香りがちがうんだ。',chat:'こんど花を集めて、島の入り口に花束を飾りたいな。'},
  {id:'yuzuha',name:'ゆずは',kind:'fox',morning:'川辺の散歩',afternoon:'商店のお手伝い',
    greet:'川の向こうにも道が続いてるよ。橋を渡ってみた？',chat:'こもれび商店では、拾った材料を買い取ってくれるよ。'},
  {id:'mameta',name:'まめた',kind:'bear',morning:'道具の点検',afternoon:'島の工作のお手伝い',
    greet:'木材と石は、島の案内所の工作に使えるんだ。',chat:'おなかがすいたなあ。ひと休みしてから、また橋を見回るよ。'},
  {id:'shion',name:'しおん',kind:'bird',morning:'潮風を観察',afternoon:'海辺を散歩',
    greet:'貝がらは浜辺で見つかるよ。どれも少しずつ色がちがうんだ。',chat:'海の風って、季節が変わるたび違うにおいがするね。'},
] as const;
type ResidentRoutes={morning:IslandPoint[];afternoon:IslandPoint[];evening:IslandPoint[];home:IslandPoint};
const islandResidents=new WeakMap<IslandWorld,ResidentRoutes[]>();
function residentRoutes(world:IslandWorld) {
  const cached=islandResidents.get(world);
  if(cached)return cached;
  const entity=(id:string)=>world.entities.find(e=>e.id===id);
  const near=(place:IslandPoint|undefined,preferred:IslandPoint)=>!place?preferred
    : canWalk(world,place)?{x:place.x,z:place.z}:neighbors(place).find(p=>canWalk(world,p))??preferred;
  const hall=near(entity('hall'),world.spawn),shop=near(entity('shop'),world.spawn),dock=near(entity('dock'),world.spawn);
  const bridges=world.tiles.filter(t=>t.terrain==='bridge');
  const north=bridges[1]??world.spawn,south=bridges.at(-2)??world.spawn;
  const routes=residents.map((_,i)=>{
    const home=near(entity('house-'+(i+1)),world.spawn);
    const morning=[near(entity('flower-'+key(at(world.spawn.x+1,world.spawn.z))),world.spawn),north,hall,dock][i];
    const afternoon=[world.spawn,shop,hall,south][i];
    return {home,morning:walkPath(world,home,morning),afternoon:walkPath(world,morning,afternoon),evening:walkPath(world,afternoon,home)};
  });
  islandResidents.set(world,routes);return routes;
}

export function getResidents(state:IslandState):readonly IslandResident[] {
  const {hour,minute,weather,season}=getConditions(state),time=hour*60+minute;
  const routePoint=(points:IslandPoint[],start:number)=>points[clamp(Math.floor((time-start)/2),0,points.length-1)];
  const routes=residentRoutes(getIslandForState(state));
  return residents.map((npc,i)=>{
    const route=routes[i], indoors=time<420||time>=1260;
    const storm=weather==='rain'||weather==='snow';
    const spent=indoors||storm?route.home:time<720?routePoint(route.morning,420):time<1095?routePoint(route.afternoon,720):routePoint(route.evening,1095);
    const schedule=indoors?'家の前でのんびり':storm?'雨や雪を避けて家の軒下へ':time<720?npc.morning:time<1095?npc.afternoon:'家に帰るところ';
    const dialogue=indoors?'今日もおつかれさま。明日も島で会おうね。':storm
      ? weather==='snow'?'雪のあとは島がふんわり静かになるね。':'雨音を聞くのも好き。今日はここでひと休み。'
      : time>=1095?'そろそろ家に帰るところだよ。また明日、お話ししようね。':time<720?npc.greet:season==='autumn'&&i===0?'秋の島には、あたたかい色がいっぱいだね。':npc.chat;
    return {id:npc.id,name:npc.name,kind:npc.kind,...spent,schedule,dialogue};
  });
}
const distance=(a:IslandPoint,b:IslandPoint)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
export const isGathered=(state:IslandState,id:string)=>state.gathered[id]===getConditions(state).day;
const result=(state:IslandState,code:IslandResultCode,message:string):IslandResult=>({state,code,message});

export function interact(state:IslandState,targetId?:string):IslandResult {
  const world=getIslandForState(state),characters=getResidents(state);
  const candidates=[...characters,...world.entities];
  const target=targetId!==undefined?candidates.find(e=>e.id===targetId):
    candidates.filter(e=>distance(e,state.position)<=1).sort((a,b)=>distance(a,state.position)-distance(b,state.position))[0];
  if(!target||distance(target,state.position)>1)return result(state,'too-far','近くに行くと、話したり、材料を拾ったりできます。');
  if('dialogue'in target)return result(state,'talk',target.name+'「'+target.dialogue+'」');
  if(target.item){
    if(isGathered(state,target.id))return result(state,'already-gathered','今日はもうここで採りました。明日また来てみよう。');
    if(state.inventory[target.item]>=LIMIT)return result(state,'full','これ以上は持てません。商店で売ってみよう。');
    const inventory={...state.inventory,[target.item]:state.inventory[target.item]+1};
    const gathered={...state.gathered,[target.id]:getConditions(state).day};
    return result({...state,inventory,gathered},'gathered',ISLAND_ITEMS[target.item].name+'を手に入れました。');
  }
  if(target.kind==='shop')return result(state,'shop','こもれび商店へようこそ。持ち物から材料や工作品を売れます。');
  if(target.kind==='hall')return result(state,'hall','島の案内所へようこそ。工作から材料を使って作品を作れます。');
  if(target.kind==='dock')return result(state,'dock','潮風の桟橋。波の音が心地いい。');
  return result(state,'house',target.name+'。住民は時刻に合わせて島を歩きます。');
}

const nearEntity=(state:IslandState,id:string)=>getIslandForState(state).entities.some(e=>e.id===id&&distance(e,state.position)<=1);
export function sellItem(state:IslandState,item:Item,amount=1):IslandResult {
  if(!nearEntity(state,'shop'))return result(state,'need-shop','こもれび商店のそばで売れます。');
  if(item===UNASSESSED_FOSSIL||item==='studyDesk'||item===HOME_BED_ITEM||item===HOME_DINING_TABLE||!Object.hasOwn(ISLAND_ITEMS,item)||!Number.isInteger(amount)||amount<1||state.inventory[item]<amount)
    return result(state,'not-enough-items','売る品物が足りません。');
  const earned=ISLAND_ITEMS[item].price*amount;
  if(state.coins+earned>MAX_COINS)return result(state,'full','コインをこれ以上持てません。');
  return result({...state,coins:state.coins+earned,inventory:{...state.inventory,[item]:state.inventory[item]-amount}},'sold',
    ISLAND_ITEMS[item].name+'を売って '+earned+' コインになりました。');
}
export function craftItem(state:IslandState,recipeId:RecipeId):IslandResult {
  if(!nearEntity(state,'hall'))return result(state,'need-hall','島の案内所のそばで工作できます。');
  if(!Object.hasOwn(ISLAND_RECIPES,recipeId))return result(state,'unknown-recipe','知らない工作レシピです。');
  const recipe=ISLAND_RECIPES[recipeId],cost=Object.entries(recipe.cost) as [Item,number][];
  if(cost.some(([item,n])=>state.inventory[item]<n))return result(state,'not-enough-materials','材料が足りません。');
  if(state.inventory[recipe.output]>=LIMIT)return result(state,'full','これ以上は持てません。');
  const inventory={...state.inventory};
  for(const [item,n] of cost)inventory[item]-=n;
  inventory[recipe.output]++;
  return result({...state,inventory},'crafted',recipe.name+'ができました。');
}

const object=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
const count=(value:unknown,max:number)=>typeof value==='number'&&Number.isInteger(value)&&value>=0&&value<=max;
/** Build context after roads, bridges and ponds have won load precedence. */
export function islandOutdoorContext(state:IslandState) {
  const reserved=[...(state.customPonds??[]),...(state.customChannel??[])];
  if(state.highlandRamp){
    const r=state.highlandRamp;
    reserved.push(r,{x:r.x-r.dx,z:r.z-r.dz});
  }
  const terrain=islandTerrainReservations(state,reserved);
  return terrain?{base:terrain.base,walk:projectIslandChannel(getIslandPondTraversal(state,state.customPonds),state.customChannel),
    protectedKeys:terrain.occupied,canWalk:(world:IslandWorld,p:IslandPoint)=>!isIslandHighlandTile(state,p)&&canWalk(world,p)}:null;
}

export function wouldPreserveIslandOutdoorFixtures(candidate:IslandState):boolean {
  const fixtures=candidate.outdoorFixtures;
  return !fixtures?.length||normalizeIslandOutdoorFixtures(fixtures,islandOutdoorContext(candidate),terrainValidationPosition(candidate)).length===fixtures.length;
}

export function islandHighlandContext(state:IslandState):HighlandContext|null {
  const terrain=islandTerrainReservations(state,[...(state.customPonds??[]),...(state.customChannel??[]),...(state.outdoorFixtures??[])]);
  if(!terrain)return null;
  const world=projectIslandChannel(getIslandPondTraversal(state,state.customPonds),state.customChannel);
  return {base:terrain.base,world,protectedKeys:terrain.occupied,
    canWalk:p=>!isIslandOutdoorOccupied(state,p)&&canWalk(world,p)};
}

const terrainValidationPosition=(state:IslandState)=>
  state.highlandRamp&&isIslandHighlandUpperSurface(state,state.position)?getIslandForState(state).spawn:state.position;

export function wouldPreserveIslandHighlandRamp(candidate:IslandState):boolean {
  if(!candidate.highlandRamp)return true;
  const ramp=makeIslandHighlandRamp(candidate.highlandRamp),ctx=islandHighlandContext(candidate);
  return !!ramp&&!!ctx&&!islandHighlandRampIssue(candidate,ctx,ramp,candidate.position);
}

export function wouldPreserveIslandHighlands(candidate:IslandState):boolean {
  const placed=candidate.raisedTerrain;
  return (!placed?.length||normalizeIslandHighlands(placed,islandHighlandContext(candidate),terrainValidationPosition(candidate)).length===placed.length)
    &&wouldPreserveIslandHighlandRamp(candidate);
}

export function writeIslandSave(state:IslandState):string {
  const {customPonds,customChannel,customWaterfall,outdoorFixtures,raisedTerrain,highlandRamp,lodgeBookmark,lodgeConstruction,lodgeStay,lodgeStayHistory,lodgeSouvenir,winterResidentEvent,produceParcel,museumSeaStarObservation,greenhouse,bank,cafe,orchard,flowerGarden,consultation,bakery,...rest}=state;
  const bookmark=parseIslandLodgeBookmark(lodgeBookmark,WIDTH,HEIGHT);
  const construction=parseIslandLodgeConstruction(lodgeConstruction,WIDTH,HEIGHT);
  const stay=construction?parseIslandLodgeStay(lodgeStay):undefined;
  const stayHistory=stay&&Array.isArray(lodgeStayHistory)?islandLodgeStayHistory(stay,lodgeStayHistory):undefined;
  const souvenir=construction?parseLodgeSouvenir(lodgeSouvenir):undefined;
  const winter=parseWinterResidentLedger(winterResidentEvent,state.mode);
  const parcel=parseProduceParcel(produceParcel);
  const baking=parseBakery(bakery);
  if(bakery!==undefined&&!baking)throw new Error('Invalid island bakery ledger');
  const guidance=parseConsultation(consultation);
  if(consultation!==undefined&&!guidance)throw new Error('Invalid island consultation');
  const garden=parseFlowerGarden(flowerGarden);
  if(flowerGarden!==undefined&&!garden)throw new Error('Invalid island flower garden');
  const grove=parseOrchard(orchard);
  if(orchard!==undefined&&!grove)throw new Error('Invalid island orchard');
  const cafeLedger=parseIslandCafe(cafe);
  if(cafe!==undefined&&!cafeLedger)throw new Error('Invalid island café ledger');
  const bankLedger=parseIslandBank(bank);
  if(bank!==undefined&&!bankLedger)throw new Error('Invalid island bank ledger');
  const indoor=parseIslandGreenhouse(greenhouse);
  if(greenhouse!==undefined&&!indoor)throw new Error('Invalid island greenhouse');
  const observation=normalizeSeaStarObservation(museumSeaStarObservation,state.seaDonations.seaStar===true);
  const channel=customChannel===undefined?undefined:normalizeIslandChannel(state,customChannel);
  if(customChannel!==undefined&&!channel)throw new Error("Invalid island channel");
  const waterfall=normalizeIslandWaterfall(channel,customWaterfall);
  if(customWaterfall!==undefined&&!waterfall)throw new Error("Invalid island waterfall");
  if(!wouldPreserveIslandHighlandRamp(state))throw new Error("Invalid island highland ramp");
  const ponds=customPonds?.length?normalizeIslandPonds(state,customPonds):undefined;
  if((customPonds?.length??0)!==(ponds?.length??0))throw new Error('Invalid island pond occupancy');
  const fixtures=outdoorFixtures?.length?normalizeIslandOutdoorFixtures(outdoorFixtures,islandOutdoorContext(state),terrainValidationPosition(state)):undefined;
  if((outdoorFixtures?.length??0)!==(fixtures?.length??0))throw new Error('Invalid island outdoor fixture occupancy');
  const highlands=raisedTerrain?.length?normalizeIslandHighlands(raisedTerrain,islandHighlandContext(state),terrainValidationPosition(state)):undefined;
  if((raisedTerrain?.length??0)!==(highlands?.length??0))throw new Error('Invalid island highland occupancy');
  return JSON.stringify({version:ISLAND_SAVE_VERSION,state:{...rest,...(baking?{bakery:baking}:{}),...(guidance?{consultation:guidance}:{}),...(garden?{flowerGarden:garden}:{}),...(grove?{orchard:grove}:{}),...(cafeLedger?{cafe:cafeLedger}:{}),...(bankLedger?{bank:bankLedger}:{}),...(indoor?{greenhouse:indoor}:{}),...(observation?{museumSeaStarObservation:observation}:{}),...(parcel?{produceParcel:parcel}:{}),...(winter.completed?{winterResidentEvent:winter}:{}),...(construction?{lodgeConstruction:construction}:{}),...(stay?{lodgeStay:stay}:{}),...(stayHistory?.length?{lodgeStayHistory:stayHistory}:{}),...(souvenir?{lodgeSouvenir:souvenir}:{}),...(bookmark?{lodgeBookmark:bookmark}:{}),...(highlandRamp?{highlandRamp}:{}),...(highlands?.length?{raisedTerrain:highlands}:{}),...(ponds?.length?{customPonds:ponds}:{}),
    ...(channel?{customChannel:channel}:{}),...(waterfall?{customWaterfall:waterfall}:{}),...(fixtures?.length?{outdoorFixtures:fixtures}:{})}});
}

export function readIslandSave(raw:string|null):IslandState|null {
  if(!raw||raw.length>64000)return null;
  try {
    const envelope:unknown=JSON.parse(raw);
    if(!object(envelope)||envelope.version!==ISLAND_SAVE_VERSION||!object(envelope.state))return null;
    const d=envelope.state;
    if(typeof d.seed!=='string'||typeof d.name!=='string'||typeof d.playerName!=='string'||(d.mode!=='real'&&d.mode!=='play')
      ||!count(d.createdAt,100_000_000)||typeof d.clockMinutes!=='number'||!Number.isFinite(d.clockMinutes)||d.clockMinutes<0||d.clockMinutes>100_000_000
      ||!count(d.coins,MAX_COINS)||!object(d.inventory)||!object(d.gathered)||!object(d.position))return null;
    const inventory=emptyInventory();
    for(const item of ITEMS){
      // Older v1 saves may lack fishing, insects, or diving. New slots default to zero.
      if(!BASE_ITEMS.has(item)&&d.inventory[item]===undefined)continue;
      if(!count(d.inventory[item],LIMIT))return null;
      inventory[item]=d.inventory[item] as number;
    }
    const seed=cleanSeed(d.seed),shopLayout=chooseSavedShopLayout(seed,d);
    const world=getIslandForState({seed,shopLayout}),validIds=new Set(world.entities.filter(e=>e.item).map(e=>e.id));
    const gathered:Record<string,number>={};
    for(const [id,day] of Object.entries(d.gathered))if(validIds.has(id)&&count(day,100_000))gathered[id]=day as number;
    const fishLog:Partial<Record<FishId,number>>={};
    if(object(d.fishLog))for(const id of FISH_IDS){const n=d.fishLog[id];if(count(n,999999)&&(n as number)>0)fishLog[id]=n as number;}
    const insectLog:Partial<Record<InsectId,number>>={},insectDays:Record<string,number>={};
    if(object(d.insectLog))for(const id of INSECT_IDS){const n=d.insectLog[id];if(count(n,999999)&&(n as number)>0)insectLog[id]=n as number;}
    if(object(d.insectDays))for(const e of world.entities)if(e.kind==='rock'||e.kind==='tree'||e.kind==='flower'){
      const n=d.insectDays[e.id];if(count(n,100_000)&&(n as number)>0)insectDays[e.id]=n as number;
    }
    const seaLog:Partial<Record<SeaId,number>>={},seaDays:Record<string,number>={};
    if(object(d.seaLog))for(const id of SEA_IDS){const n=d.seaLog[id];if(count(n,999999)&&(n as number)>0)seaLog[id]=n as number;}
    if(object(d.seaDays))for(const tile of world.tiles)if(tile.terrain==='sea'){
      const key=tile.x+','+tile.z,n=d.seaDays[key];
      if(count(n,100_000)&&(n as number)>0)seaDays[key]=n as number;
    }
    const fossilLog:Partial<Record<FossilId,number>>={},fossilDays:Record<string,number>={};
    if(object(d.fossilLog))for(const id of FOSSIL_IDS){const n=d.fossilLog[id];if(count(n,999999)&&(n as number)>0)fossilLog[id]=n as number;}
    if(object(d.fossilDays))for(const tile of world.tiles)if(tile.terrain==='grass'||tile.terrain==='sand'){
      const key=tile.x+','+tile.z,n=d.fossilDays[key];
      if(count(n,100_000)&&(n as number)>0)fossilDays[key]=n as number;
    }
    const fossilQueue=Array.isArray(d.fossilQueue)?d.fossilQueue.filter((id):id is FossilId=>typeof id==='string'&&Object.hasOwn(FOSSIL_CATALOG,id)).slice(0,inventory[UNASSESSED_FOSSIL]):[];
    inventory[UNASSESSED_FOSSIL]=fossilQueue.length;
    const fossilDonations:Partial<Record<FossilId,true>>={};
    if(object(d.fossilDonations))for(const id of FOSSIL_IDS)if(d.fossilDonations[id]===true)fossilDonations[id]=true;
    const donationFlags=<Id extends string>(value:unknown,ids:readonly Id[])=>{
      const flags:Partial<Record<Id,true>>={};
      if(object(value))for(const id of ids)if(Object.hasOwn(value,id)&&value[id]===true)flags[id]=true;
      return flags;
    };
    const fishDonations=donationFlags(d.fishDonations,FISH_IDS);
    const insectDonations=donationFlags(d.insectDonations,INSECT_IDS);
    const seaDonations=donationFlags(d.seaDonations,SEA_IDS);
    const farmStarterClaimed=d.farmStarterClaimed===true;
    const bakery=parseBakery(d.bakery);
    if(d.bakery!==undefined&&!bakery)return null;
    const consultation=parseConsultation(d.consultation);
    if(d.consultation!==undefined&&!consultation)return null;
    const flowerGarden=parseFlowerGarden(d.flowerGarden);
    if(d.flowerGarden!==undefined&&!flowerGarden)return null;
    const orchard=parseOrchard(d.orchard);
    if(d.orchard!==undefined&&!orchard)return null;
    const cafe=parseIslandCafe(d.cafe);
    if(d.cafe!==undefined&&!cafe)return null;
    const bank=parseIslandBank(d.bank);
    if(d.bank!==undefined&&!bank)return null;
    const greenhouse=parseIslandGreenhouse(d.greenhouse);
    let farmDay=count(d.farmDay,100_000)?d.farmDay as number:0;
    const farmPlants:Record<string,FarmPlant>={};
    if(object(d.farmPlants))for(const {id} of islandFarmSoil(world)){
      const plant=d.farmPlants[id];
      if(!object(plant)||typeof plant.crop!=='string'||!Object.hasOwn(CROP_CATALOG,plant.crop))continue;
      const crop=plant.crop as CropId,max=CROP_CATALOG[crop].wateringDays;
      if(!count(plant.plantedDay,100_000)||!count(plant.lastWaterDay,100_000)||!count(plant.waterings,max))continue;
      const {plantedDay,lastWaterDay,waterings}=plant as unknown as FarmPlant;
      if(plantedDay<1||(waterings===0?lastWaterDay!==0:lastWaterDay-plantedDay+1<waterings))continue;
      farmPlants[id]={crop,plantedDay,lastWaterDay,waterings};
      farmDay=Math.max(farmDay,plantedDay,lastWaterDay);
    }
    const farmWatered:Record<string,number>={};
    for(const {id} of islandFarmSoil(world)){
      const saved=object(d.farmWatered)&&count(d.farmWatered[id],100_000)?d.farmWatered[id] as number:0;
      const last=Math.max(saved,farmPlants[id]?.lastWaterDay??0);
      if(last>0){farmWatered[id]=last;farmDay=Math.max(farmDay,last);}
    }
    const friendships:Partial<Record<ResidentId,FriendshipRecord>>={};
    let friendshipDay=count(d.friendshipDay,100_000)?d.friendshipDay as number:0;
    if(object(d.friendships))for(const id of RESIDENT_IDS){
      const record=d.friendships[id];
      if(!object(record)||!count(record.points,MAX_FRIENDSHIP)||!count(record.lastTalkDay,100_000)||!count(record.lastGiftDay,100_000))continue;
      const {points,lastTalkDay,lastGiftDay}=record as unknown as FriendshipRecord;
      if(!points)continue;
      friendships[id]={points,lastTalkDay,lastGiftDay};
      friendshipDay=Math.max(friendshipDay,lastTalkDay,lastGiftDay);
    }
    const homeLevel=d.homeLevel===1?1:0;
    const homeFurnishings=parseHomeFurnishings(d.homeFurnishings,homeLevel);
    const residentErrands:Partial<Record<ResidentId,ResidentErrandRecord>>={};
    let residentErrandDay=count(d.residentErrandDay,100_000)?d.residentErrandDay as number:0;
    if(object(d.residentErrands))for(const id of RESIDENT_IDS){
      const entry=d.residentErrands[id];
      if(!object(entry)||!count(entry.day,100_000)||entry.day===0||typeof entry.completed!=='boolean')continue;
      const day=entry.day as number;
      residentErrands[id]={day,completed:entry.completed};
      residentErrandDay=Math.max(residentErrandDay,day);
    }
    const residentMail:Partial<Record<ResidentId,ResidentMailRecord[]>>={};
    let residentMailDay=count(d.residentMailDay,100_000)?d.residentMailDay as number:0;
    if(object(d.residentMail))for(const id of RESIDENT_IDS){
      const records=d.residentMail[id];
      if(!Array.isArray(records))continue;
      const unique=new Map<number,ResidentMailRecord>();
      for(const entry of records){
        if(!object(entry)||!isMailTemplate(entry.template)||!count(entry.sentDay,100_000)||entry.sentDay===0||typeof entry.read!=='boolean')continue;
        const day=entry.sentDay as number;
        if(!unique.has(day))unique.set(day,{template:entry.template,sentDay:day,read:entry.read});
      }
      const entries=[...unique.values()].sort((a,b)=>a.sentDay-b.sentDay).slice(-MAIL_LIMIT_PER_RESIDENT);
      if(entries.length){residentMail[id]=entries;residentMailDay=Math.max(residentMailDay,...entries.map(entry=>entry.sentDay+(entry.read?1:0)));}
    }
    const customPaths:Record<string,PathStyle>={};
    if(object(d.customPaths))for(const tile of world.tiles){
      const id=key(tile),style=d.customPaths[id];
      if(isPathStyle(style)&&!islandPathTileIssue(world,tile))customPaths[id]=style;
    }
    const customBridges=parseIslandBridges(world,d.customBridges,customPaths);
    const avatar=islandAvatar(d.avatar);
    const energy=readIslandEnergy(d.energy);
    const savedPosition={x:d.position.x as number,z:d.position.z as number};
    const position=canWalk(getIslandTraversal({seed,shopLayout,customBridges}),savedPosition)?savedPosition:{...world.spawn};
    const state:IslandState={seed,name:safeText(d.name,'こもれび島',24),playerName:safeText(d.playerName,'プレイヤー',16),mode:d.mode,avatar,
      position,...(shopLayout?{shopLayout}:{}),inventory,coins:d.coins as number,energy,...(bank?{bank}:{}),...(cafe?{cafe}:{}),...(orchard?{orchard}:{}),...(flowerGarden?{flowerGarden}:{}),...(consultation?{consultation}:{}),...(bakery?{bakery}:{}),clockMinutes:d.clockMinutes,createdAt:d.createdAt as number,gathered,fishLog,insectLog,insectDays,seaLog,seaDays,fossilLog,fossilDays,fossilQueue,fossilDonations,fishDonations,insectDonations,seaDonations,farmStarterClaimed,farmPlants,farmWatered,farmDay,...(greenhouse?{greenhouse}:{}),friendships,friendshipDay,homeFurnishings,homeLevel,residentErrands,residentErrandDay,residentMail,residentMailDay,customPaths,customBridges,bambooExpedition:emptyBambooExpedition()};
    const observation=normalizeSeaStarObservation(d.museumSeaStarObservation,seaDonations.seaStar===true);
    if(observation)state.museumSeaStarObservation=observation;
    const ledger=parseIslandSeasonalLedger(d.seasonalPickups,world);
    if(ledger){
      const day=getConditions(state).day;
      state.seasonalPickups=ledger.day>=day?ledger:{day,collected:[]};
    }
    const parcel=parseProduceParcel(d.produceParcel);
    if(parcel)state.produceParcel=parcel;
    const winter=parseWinterResidentLedger(d.winterResidentEvent,state.mode);
    if(winter.completed)state.winterResidentEvent=winter;
    const bookmark=parseIslandLodgeBookmark(d.lodgeBookmark,world.width,world.height);
    if(bookmark)state.lodgeBookmark=bookmark;
    const construction=parseIslandLodgeConstruction(d.lodgeConstruction,world.width,world.height);
    if(construction){
      state.lodgeConstruction=construction;
      const souvenir=parseLodgeSouvenir(d.lodgeSouvenir);
      if(souvenir)state.lodgeSouvenir=souvenir;
      const stay=parseIslandLodgeStay(d.lodgeStay);
      if(stay){
        state.lodgeStay=stay;
        if(Array.isArray(d.lodgeStayHistory))state.lodgeStayHistory=islandLodgeStayHistory(stay,d.lodgeStayHistory);
      }
    }
    const bambooExpedition=parseBambooExpedition(d.bambooExpedition,state);
    const dock=bambooExpedition.active?world.entities.find(e=>e.id==='dock'):undefined;
    const finalState={...state,bambooExpedition,...(dock?{position:{x:dock.x,z:dock.z}}:{})};
    const customPonds=normalizeIslandPonds(finalState,d.customPonds);
    const withPonds=customPonds.length?{...finalState,customPonds}:finalState;
    const outdoorFixtures=Array.isArray(d.outdoorFixtures)&&d.outdoorFixtures.length
      ?normalizeIslandOutdoorFixtures(d.outdoorFixtures,islandOutdoorContext(withPonds),withPonds.position):[];
    const withOutdoor=outdoorFixtures.length?{...withPonds,outdoorFixtures}:withPonds;
    const ctx=islandHighlandContext(withOutdoor);
    const ramp=makeIslandHighlandRamp(d.highlandRamp);
    const attachChannel=(terrain:IslandState)=>{
      const customChannel=normalizeIslandChannel(terrain,d.customChannel);
      const customWaterfall=normalizeIslandWaterfall(customChannel,d.customWaterfall);
      return customChannel?{...terrain,customChannel,...(customWaterfall?{customWaterfall}:{})}:terrain;
    };
    if(Object.hasOwn(d,'highlandRamp')&&ctx&&Array.isArray(d.raisedTerrain)&&d.raisedTerrain.length){
      const raisedTerrain=normalizeIslandHighlands(d.raisedTerrain,ctx,world.spawn);
      const high={...withOutdoor,raisedTerrain};
      const safeRamp=ramp&&!islandHighlandRampIssue(high,ctx,ramp,world.spawn)?ramp:undefined;
      if(safeRamp&&!islandHighlandRampIssue(high,ctx,safeRamp,high.position))return attachChannel({...high,highlandRamp:safeRamp});
      // Interrupted/invalid ramp save: keep legitimate earthworks and recover to
      // the nearest ordinary reachable tile, not a disconnected summit.
      const ground=islandHighlandReach(ctx,raisedTerrain);
      const nearby=ctx.world.tiles.filter(tile=>ground.has(key(tile))).sort((a,b)=>
        Math.abs(a.x-high.position.x)+Math.abs(a.z-high.position.z)-
        Math.abs(b.x-high.position.x)-Math.abs(b.z-high.position.z)||a.z-b.z||a.x-b.x)[0]??world.spawn;
      const position={x:nearby.x,z:nearby.z};
      return attachChannel({...withOutdoor,position,...(raisedTerrain.length?{raisedTerrain}:{}),...(safeRamp?{highlandRamp:safeRamp}:{})});
    }
    const raisedTerrain=Array.isArray(d.raisedTerrain)&&d.raisedTerrain.length
      ?normalizeIslandHighlands(d.raisedTerrain,ctx,withOutdoor.position):[];
    return attachChannel(raisedTerrain.length?{...withOutdoor,raisedTerrain}:withOutdoor);
  } catch {return null;}
}

export function readIslandSaveWithBackup(primary:string|null,backup:string|null):IslandState|null {
  return readIslandSave(primary)??readIslandSave(backup);
}
