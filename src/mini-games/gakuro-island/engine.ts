import {ISLAND_RESIDENT_WAVE_EIGHT,type IslandWaveEightResidentKind} from './islandResidentWaveEight';
import {ISLAND_RESIDENT_WAVE_SEVEN,type IslandWaveSevenResidentKind} from './islandResidentWaveSeven';
import {ISLAND_RESIDENT_WAVE_SIX,type IslandWaveSixResidentKind} from './islandResidentWaveSix';
import {ISLAND_RESIDENT_WAVE_FIVE,type IslandWaveFiveResidentKind} from './islandResidentWaveFive';
import {ISLAND_RESIDENT_WAVE_FOUR,type IslandWaveFourResidentKind} from './islandResidentWaveFour';
import {INDOOR_FURNITURE_INVENTORY} from './islandIndoorFurniture';
import {FIELD_TOOL_ITEMS,FIELD_TOOL_RECIPES} from './islandFieldToolCatalog';
import {ISLAND_RESIDENT_WAVE_THREE,type IslandWaveThreeResidentKind} from './islandResidentWaveThree';
import {ISLAND_RESIDENT_WAVE_TWO,type IslandWaveTwoResidentKind} from './islandResidentWaveTwo';
import {ISLAND_RESIDENT_WAVE_ONE,type IslandWaveOneResidentKind} from './islandResidentWaveOne';
import {parseWorkshopLedger,type WorkshopLedger} from './islandCodeWorkshopRules';
import {parseIslandMissionLedger,type IslandMissionLedger} from './islandLearningMissionRules';
import {VOYAGE_ITEMS} from './islandVoyageItems';
import {readVoyages,type VoyageLedger} from './islandVoyages';
import {FESTIVAL_INVENTORY,isFestivalFurniture} from './islandFestivalFurniture';
import {parseFestivalLedger,type FestivalLedger} from './islandFestivalEvents';
import {readIslandHotel,type IslandHotel} from './islandHotelData';
import {parsePathInlays,type PathInlays} from './islandPathInlays';
import {newConstructionTutorial,parseConstructionTutorial,type ConstructionTutorial} from './islandConstructionTutorialData';
import {SALON,SALON_NAME,readSalonStyle,type SalonStyle} from './islandSalonData';
import {CLOTHES,CLOTHES_NAME,readClothesWardrobe,type ClothesWardrobe} from './islandClothesData';
import {RESORT_SITE,RESORT_NAME,readResortAlbum,type ResortAlbum} from "./islandResortData";
import {SUPER_SITE,SUPER_NAME,readSuperReceipt,type SuperReceipt} from "./islandSupermarketData";
import {FAIR_SITE,FAIR_NAME,readFairAlbum,type FairAlbum} from "./islandFairData";
import {AIR_SITE,AIR_NAME,readAirPassport,type AirPassport} from './islandAirportData';
import {TOWN_SITE,TOWN_NAME,readTownJournal,type TownJournal} from './islandTownHallData';
import {SPRING_SITE,SPRING_NAME,readSpringJournal,type SpringJournal} from './islandSpringData';
import {CAMP_SITE,CAMP_NAME,readCampJournal,type CampJournal} from './islandCampData';
import {SEED_SHOP,SEED_SHOP_NAME} from './islandSeedShopData';
import {STARTER_FACILITY,constructionParcel,newFacilityConstruction,parseFacilityConstruction,type FacilityConstruction} from './islandFacilityConstructionData';
import {LAB,LAB_LOTS,LAB_NAME,parseWeatherLabLog,validWeatherLabSite,type WeatherLabLog,type WeatherLabSite} from './islandWeatherLabData';
import {CINEMA,CINEMA_NAME,CINEMA_LOTS,validCinemaSite,parseCinemaLog,type CinemaSite,type CinemaLog} from './islandCinemaData';
import {parseSpaceLog,type SpaceLog} from './museumSpaceData';
import {TAILOR,TAILOR_NAME,TAILOR_LOTS,validTailorSite,parseWardrobe,type Wardrobe,type TailorSite} from './islandTailorData';
import {RETAIL_FACILITIES,RETAIL_NAMES,RETAIL_SITES,isRetailSite,validRetailRevision,type RetailSite,type RetailFacility} from './islandRetailData';
import {WIND_HALL,WIND_HALL_NAMES,WIND_HALL_SITES,isWindHallSite,parseWindHallLedger,type WindHallSite,type WindHallLedger} from './islandWindHallData';
import {parseHometownLog,type HometownLog} from './museumHometownData';
import {parseIslandCare,type IslandCare} from './islandCareData';
import {PARK_FACILITY,PARK_NAMES,PARK_SITES,isParkSite,parseParkLedger,type ParkLedger,type ParkSite} from './islandParkData';
import {CAMPUS_BUILDINGS,CAMPUS_NAMES,CAMPUS_SITES,DEFAULT_CAMPUS_SITE,isCampusSite,parseCampusLedger,type CampusFacilityId,type CampusLedger,type CampusSite} from './islandCampusData';
import {parseDinoLedger,type DinoLedger} from './museumDinosaurData';
import {districtLotOrigin,ISLAND_BASE_FACILITY_IDS,ISLAND_DISTRICT_LOTS,ISLAND_FACILITY_IDS,parseDistrictLayout,type IslandDistrictLayout,type IslandFacilityId as MovableFacilityId} from './islandDistrictLayout';
import {districtLayoutIssue} from './islandDistrictActions';
export {ISLAND_FACILITY_IDS,ISLAND_LEGACY_FACILITY_IDS} from './islandDistrictLayout';
export type IslandFacilityId=MovableFacilityId;
const WALK_IN_IDS:readonly IslandFacilityId[]=ISLAND_FACILITY_IDS;
import {parseSkyLedger,type SkyLedger} from './islandObservatoryData';
import {parseIslandLibrary,type IslandLibrary} from './islandLibraryData';
import {parseMuseumArt,type MuseumArt} from './museumArtData';
import {parseRecipeJournal,type RecipeJournal} from './islandRecipeJournal';
import {parseIslandLunchReceipt,type IslandLunchReceipt} from './islandLunchMenu';
import {PANTRY_STOCK,PANTRY_IDS,parsePantryRevision,type PantryItem} from './islandKitchenFamilies';
import {parseDeepSeaLog,type DeepSeaLog} from './museumDeepSeaData';
import {parseIslandHistory,type IslandHistoryLedger} from './museumIslandHistoryData';
import {parseGeology,type GeologyLedger} from './museumGeologyData';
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
import {lodgeAreaAt,parseIslandLodgeConstruction,type IslandLodgeConstruction} from './islandLodgeConstructionData';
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
import {parseResidentErrandRecord,type ResidentErrandRecord} from './residentErrandRecords';
import {HOME_DINING_TABLE,HOME_BED_ITEM,parseHomeFurnishings,type HomeFurniture,type HomeLevel} from './homeLayout';
import {MAX_FRIENDSHIP,RESIDENT_IDS,type FriendshipRecord,type ResidentId} from './friendshipCatalog';
import {establishedIslandResidentProgression,getIslandResidentIds,newIslandResidentProgression,parseIslandResidentProgression,playIslandResidentDay,type IslandResidentProgression} from './islandResidentProgression';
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
export type EntityKind='tree'|'flower'|'rock'|'house'|'shop'|'hall'|'dock'|'facility';
export type Season='spring'|'summer'|'autumn'|'winter';
export type Weather='clear'|'cloudy'|'rain'|'snow';
export interface IslandPoint {x:number;z:number}
export interface IslandTile extends IslandPoint {terrain:Terrain}
export interface IslandEntity extends IslandPoint {id:string;kind:EntityKind;name:string;item?:Item}
export interface IslandWorld {
  width:number; height:number; spawn:IslandPoint;
  tiles:readonly IslandTile[]; entities:readonly IslandEntity[];
  /** Old sea coordinates crossed by the civic boardwalk; not new fishing cells. */
  civicCauseway?:readonly IslandPoint[];
  /** Optional permanent home socket. Absent in all legacy worlds. */
  homeSite?:Readonly<IslandPoint>;
}
export interface IslandSetup {seed:string;name:string;playerName:string;mode?:IslandMode;avatar?:IslandAvatar}
export interface IslandState extends Omit<IslandSetup,'mode'> {
  /** Private local save generation. Not sent in Island visit projections. */
  cottageSaveGeneration?:string;
  homeSite?:IslandPoint;
  residentProgression?:IslandResidentProgression;
  learningMissions?:IslandMissionLedger;
  workshopLessons?:WorkshopLedger;
  museumSeaStarObservation?:SeaStarObservation;
  seasonalPickups?:IslandSeasonalLedger;
  produceParcel?:ProduceParcel;
  winterResidentEvent?:WinterResidentLedger;
  festivalJournal?:FestivalLedger;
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
  districtLayout?:IslandDistrictLayout;
  facilityConstruction?:FacilityConstruction;
  constructionTutorial?:ConstructionTutorial;
  campusSite?:CampusSite;
  campusLedger?:CampusLedger;
  cinemaSite?:CinemaSite; cinemaLog?:CinemaLog;
  weatherLabSite?:WeatherLabSite; weatherLabLog?:WeatherLabLog; campJournal?:CampJournal; springJournal?:SpringJournal; townJournal?:TownJournal; airPassport?:AirPassport; fairAlbum?:FairAlbum; superReceipt?:SuperReceipt; resortAlbum?:ResortAlbum; hotel?:IslandHotel; clothesWardrobe?:ClothesWardrobe; salonStyle?:SalonStyle;
  tailorSite?:TailorSite; wardrobe?:Wardrobe;
  parkSite?:ParkSite; windHallSite?:WindHallSite; windHall?:WindHallLedger; retailSite?:RetailSite; retailRevision?:number;
  parkLedger?:ParkLedger;
  islandCare?:IslandCare;
  library?:IslandLibrary;
  skyLedger?:SkyLedger;
  museumArt?:MuseumArt;
  dinoLedger?:DinoLedger; hometown?:HometownLog; spaceLog?:SpaceLog;
  mode:IslandMode; avatar:IslandAvatar; position:IslandPoint; inventory:Record<Item,number>; coins:number; energy:number; bank?:IslandBankLedger; cafe?:IslandCafeLedger; orchard?:Orchard; flowerGarden?:FlowerGarden; consultation?:Consultation; bakery?:BakeryLedger; geology?:GeologyLedger; islandHistory?:IslandHistoryLedger; deepSeaLog?:DeepSeaLog; pantryRevision?:number; lunchReceipt?:IslandLunchReceipt; recipeJournal?:RecipeJournal;
  clockMinutes:number; createdAt:number; gathered:Record<string,number>; fishLog:Partial<Record<FishId,number>>;
  insectLog:Partial<Record<InsectId,number>>; insectDays:Record<string,number>;
  seaLog:Partial<Record<SeaId,number>>; seaDays:Record<string,number>;
  plantDonations?:Partial<Record<CropId,true>>;
  fishDonations:Partial<Record<FishId,true>>; insectDonations:Partial<Record<InsectId,true>>; seaDonations:Partial<Record<SeaId,true>>;
  customPaths:Record<string,PathStyle>;
  pathInlays?:PathInlays;
  customBridges:readonly IslandBridgePlacement[];
  bambooExpedition:BambooExpeditionSave;
  voyages?:VoyageLedger;
  homeFurnishings:HomeFurniture[]; homeLevel:HomeLevel;
  residentMail:Partial<Record<ResidentId,ResidentMailRecord[]>>; residentMailDay:number;
  residentErrands:Partial<Record<ResidentId,ResidentErrandRecord>>; residentErrandDay:number;
  friendships:Partial<Record<ResidentId,FriendshipRecord>>; friendshipDay:number;
  farmStarterClaimed:boolean; farmPlants:Record<string,FarmPlant>; farmWatered:Record<string,number>; farmDay:number; greenhouse?:IslandGreenhouse;
  fossilLog:Partial<Record<FossilId,number>>; fossilDays:Record<string,number>; fossilQueue:FossilId[]; fossilDonations:Partial<Record<FossilId,true>>;
}
export interface IslandConditions {day:number;hour:number;minute:number;season:Season;weather:Weather}
export interface IslandResident extends IslandPoint {
  id:string; name:string; kind:'rabbit'|'fox'|'bear'|'bird'|IslandWaveOneResidentKind|IslandWaveTwoResidentKind|IslandWaveThreeResidentKind|IslandWaveFourResidentKind|IslandWaveFiveResidentKind|IslandWaveSixResidentKind|IslandWaveSevenResidentKind|IslandWaveEightResidentKind; schedule:string; dialogue:string;
}
export type IslandResultCode='too-far'|'talk'|'already-gathered'|'full'|'gathered'|'shop'|'hall'|'dock'|'house'|
  'need-shop'|'not-enough-items'|'sold'|'need-hall'|'unknown-recipe'|'not-enough-materials'|'crafted';
export interface IslandResult {state:IslandState;message:string;code:IslandResultCode;item?:Item}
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
  ...FIELD_TOOL_ITEMS,
  ...FESTIVAL_INVENTORY,
  ...INDOOR_FURNITURE_INVENTORY,
  ...SEASONAL_PICKUP_ITEMS,
  ...VOYAGE_ITEMS,
  ...Object.fromEntries(PANTRY_IDS.map(id=>[id,{name:PANTRY_STOCK[id].names[0],price:Math.floor(PANTRY_STOCK[id].price/2)}])) as Record<PantryItem,{name:string;price:number}>,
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
  ...FIELD_TOOL_RECIPES,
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
const solid=(kind:EntityKind)=>kind==='tree'||kind==='rock'||kind==='house'||kind==='shop'||kind==='hall'||kind==='facility';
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
  if(world.homeSite)return world.homeSite;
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
/** The exterior's door opens toward +Z. Keep its landing and the next step clear. */
export const islandHomeApproach=(site:IslandPoint):IslandPoint=>at(site.x,site.z+1);
export function islandHomeReservedCells(world:IslandWorld):readonly IslandPoint[]{
  const home=islandHomeEntrance(world);
  return world.homeSite?[home,islandHomeApproach(home),at(home.x,home.z+2)]:[home];
}
const availableHomeCells=new WeakMap<IslandWorld,readonly IslandPoint[]>();
function safeInitialHomeCells(world:IslandWorld):readonly IslandPoint[]{
  const cached=availableHomeCells.get(world);if(cached)return cached;
  const reachable=walkFlood(world,world.spawn);
  const oldWorldWidth=world.civicCauseway?.length?WIDTH:world.width;
  const village=world.entities.filter(e=>!e.item||e.kind==='flower'&&e.x===world.spawn.x);
  const reserved=new Set([world.spawn,...islandFarmSoil(world),...world.entities].map(key));
  const valid=(point:IslandPoint)=>{
    const t=getTile(world,point.x,point.z);
    return !!t&&(t.terrain==='grass'||t.terrain==='plaza'||t.terrain==='path')&&
      !reserved.has(key(point))&&reachable.has(key(point))&&
      village.every(e=>distance(e,point)>1);
  };
  const result=Object.freeze(world.tiles.filter(t=>
    t.x<oldWorldWidth-1&&t.terrain==='grass'&&
    [t,islandHomeApproach(t),at(t.x,t.z+2)].every(valid)
  ).map(({x,z})=>Object.freeze({x,z})));
  availableHomeCells.set(world,result);return result;
}
/** Offer clearly separated points with room for the tent and a south-facing entrance. */
export function islandInitialHomeSites(world:IslandWorld):readonly IslandPoint[]{
  const cells=[...safeInitialHomeCells(world)];
  const hall=world.entities.find(e=>e.id==='hall')??world.spawn;
  const result:IslandPoint[]=[];
  while(cells.length&&result.length<8){
    const spacing=(p:IslandPoint)=>result.length?Math.min(...result.map(q=>distance(p,q))):0;
    // Prefer a nearby first suggestion; subsequent plots offer a distinct landscape.
    cells.sort((a,b)=>spacing(b)-spacing(a)||distance(a,hall)-distance(b,hall)||a.z-b.z||a.x-b.x);
    const point=cells.shift()!;
    if(result.length&&spacing(point)<4)break;
    result.push(point);
  }
  return Object.freeze(result);
}
const pathReservedByWorld=new WeakMap<IslandWorld,ReadonlySet<string>>();
export function islandPathTileIssue(world:IslandWorld,p:IslandPoint):'invalid-tile'|'occupied'|null {
  const tile=getTile(world,p.x,p.z);
  if(!tile||(tile.terrain!=='grass'&&tile.terrain!=='plaza'))return 'invalid-tile';
  let reserved=pathReservedByWorld.get(world);
  if(!reserved){
    reserved=new Set([...world.entities,...islandFarmSoil(world),world.spawn,...islandHomeReservedCells(world)].map(key));
    pathReservedByWorld.set(world,reserved);
  }
  return reserved.has(key(p))||!canWalk(world,p)?'occupied':null;
}

export const ISLAND_FACILITY_NAMES={
  'facility-villa-yuzuha':['ゆずはの花の別荘','Yuzuha’s flower villa','ゆずはの はなの べっそう'],
  'facility-villa-mameta':['まめたの星見別荘','Mameta’s stargazing villa','まめたの ほしみ べっそう'],
  'facility-villa-shion':['しおんの海辺の別荘','Shion’s seaside villa','しおんの うみべの べっそう'],
  'facility-clinic':['木もれび診療所','Sunbeam clinic','こもれび しんりょうじょ'],
  'facility-museum':['島の博物館','Island Museum','しまの はくぶつかん'],
  'facility-greenhouse':['島の温室','Island Greenhouse','しまの おんしつ'],
  'facility-bakery':['朝やけパン工房','Sunrise Bakehouse','あさやけ パンこうぼう'],
  'facility-lunch':['島の給食室','Island Lunch Room','しまの きゅうしょくしつ'],
  'facility-bank':['島の銀行','Island Bank','しまの ぎんこう'],
  'facility-post':['島の郵便局','Island Post Office','しまの ゆうびんきょく'],
  'facility-cafe':['こもれび喫茶','Sunbeam Café','こもれび きっさ'],
  'facility-library':['潮風図書館','Sea Breeze Library','しおかぜ としょかん'],
  'facility-sky':['月あかり天文台','Moonlight Observatory','つきあかり てんもんだい'],
  ...CAMPUS_NAMES,
  [PARK_FACILITY]:PARK_NAMES,
  [WIND_HALL]:WIND_HALL_NAMES,
  ...RETAIL_NAMES,
 [SALON]:SALON_NAME,[CLOTHES]:CLOTHES_NAME,[RESORT_SITE]:RESORT_NAME,[SUPER_SITE]:SUPER_NAME,[FAIR_SITE]:FAIR_NAME,[AIR_SITE]:AIR_NAME,[TOWN_SITE]:TOWN_NAME,[SPRING_SITE]:SPRING_NAME,[CAMP_SITE]:CAMP_NAME,[SEED_SHOP]:SEED_SHOP_NAME,[TAILOR]:TAILOR_NAME,[CINEMA]:CINEMA_NAME,[LAB]:LAB_NAME,
} as const satisfies Record<IslandFacilityId,readonly [string,string,string]>;
const CIVIC_FACILITY_SLOTS={
  'facility-museum':[4,-3],'facility-greenhouse':[10,-3],
  'facility-bakery':[4,2],'facility-lunch':[10,2],
  'facility-bank':[1,-2],'facility-post':[13,-2],'facility-cafe':[7,4],'facility-library':[7,-4],'facility-sky':[1,2],
} as const satisfies Record<(typeof ISLAND_BASE_FACILITY_IDS)[number],readonly [number,number]>;
export function islandFacilityDoor(world:IslandWorld,id:IslandFacilityId):IslandPoint|undefined{
  const building=world.entities.find(e=>e.kind==='facility'&&e.id===id);
  return building?at(building.x,building.z+1):undefined;
}
export function islandFacilityAt(world:IslandWorld,position:IslandPoint):IslandFacilityId|undefined{
  if(!Number.isInteger(position.x)||!Number.isInteger(position.z))return;
  const building=world.entities.find(e=>e.kind==='facility'&&e.x===position.x&&e.z+1===position.z);
  if(building&&canWalk(world,position))return WALK_IN_IDS.find(id=>id===building.id);
}

type IslandShopLayout='legacy'|'south-one';
const MARKET_LAYOUT_SEEDS=new Set(['ribbon-river','sunrise-mile','clover-shores']);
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

const civicPlans=new WeakMap<IslandWorld,Pick<IslandWorld,'width'|'tiles'|'civicCauseway'>&{facilities:readonly IslandEntity[]}>();
const civicWorlds=new WeakMap<IslandWorld,IslandWorld>();
function civicDistrict(base:IslandWorld,layout:IslandWorld):IslandWorld{
  const found=civicWorlds.get(layout);
  if(found)return found;
  let plan=civicPlans.get(base);
  if(!plan){
    const reach=walkFlood(base,base.spawn);
    // A sand landing is outside the footprint of editable grass, paths, and lodge
    // structures. Avoid the old dock and leave its normal sea approach open.
    const dock=base.entities.find(e=>e.id==='dock');
    const coast=base.tiles.filter(p=>p.terrain==='sand'&&p.x>base.spawn.x+5&&p.z>=8&&p.z<=18
      &&reach.has(key(p))&&(!dock||Math.abs(p.z-dock.z)>2)
      &&Array.from({length:base.width-p.x-1},(_,i)=>getTile(base,p.x+i+1,p.z)?.terrain).every(t=>t==='sea'))
      .sort((a,b)=>b.x-a.x||Math.abs(a.z-13)-Math.abs(b.z-13)||a.z-b.z)[0];
    if(!coast)return layout;
    const east=base.width, width=east+16, axis=coast.z;
    const civicCauseway=Object.freeze(Array.from({length:east-coast.x-1},(_,i)=>Object.freeze(at(coast.x+i+1,axis))));
    const causewayKeys=new Set(civicCauseway.map(key));
    const facilities=Object.freeze(ISLAND_BASE_FACILITY_IDS.map(id=>Object.freeze({
      id,kind:'facility' as const,name:ISLAND_FACILITY_NAMES[id][0],
      x:east+CIVIC_FACILITY_SLOTS[id][0],z:axis+CIVIC_FACILITY_SLOTS[id][1],
    })));
    const doorLanes=new Set(facilities.flatMap(f=>Array.from({length:Math.abs(f.z+1-axis)},(_,i)=>
      key(at(f.x,axis+Math.sign(f.z+1-axis)*(i+1))))));
    const tiles=Object.freeze(Array.from({length:width*base.height},(_,i)=>{
      const x=i%width,z=Math.floor(i/width);
      if(x<east){
        const previous=base.tiles[z*base.width+x];
        return causewayKeys.has(key(previous))?Object.freeze({...previous,terrain:'bridge' as const}):previous;
      }
      const k=x-east,d=z-axis;
      const island=((k-7)/7.65)**2+(d/6.4)**2<=1;
      const terrain:Terrain=!island?'sea':d===0||doorLanes.has(key(at(x,z)))?'path':'plaza';
      return Object.freeze({x,z,terrain});
    }));
    plan={width,tiles,civicCauseway,facilities};
    civicPlans.set(base,plan);
  }
  const world=Object.freeze({...layout,width:plan.width,tiles:plan.tiles,civicCauseway:plan.civicCauseway,
    entities:Object.freeze([...layout.entities,...plan.facilities])});
  civicWorlds.set(layout,world);
  return world;
}

/** Latest map for previews and new islands; original terrain coordinates remain stable. */
export function getIsland(seed:string):IslandWorld{
  return getIslandForState({seed});
}
const movedDistrictWorlds=new WeakMap<IslandDistrictLayout,{base:IslandWorld;world:IslandWorld}>();
type WorldChoice=Pick<IslandState,'seed'|'shopLayout'|'districtLayout'|'campusSite'|'parkSite'|'windHallSite'|'retailSite'|'tailorSite'|'cinemaSite'|'weatherLabSite'|'facilityConstruction'|'homeSite'>;
function getIslandBeforeCampus(state:WorldChoice):IslandWorld{
  const natural=getLegacyIsland(state.seed);
  const shifted=state.shopLayout!=='legacy'&&MARKET_LAYOUT_SEEDS.has(cleanSeed(state.seed));
  const base=civicDistrict(natural,shifted?southMarketWorld(natural):natural);
  const district=state.districtLayout,axis=base.civicCauseway?.at(-1)?.z;
  if(!district||axis===undefined||!ISLAND_BASE_FACILITY_IDS.some(id=>district.sites[id]))return base;
  const cached=movedDistrictWorlds.get(district);
  if(cached?.base===base)return cached.world;
  const world=Object.freeze({...base,entities:Object.freeze(base.entities.map(entity=>{
    const lot=entity.kind==='facility'?district.sites[entity.id as MovableFacilityId]:undefined;
    return lot?Object.freeze({...entity,...districtLotOrigin(lot,base.width,axis)}):entity;
  }))});
  movedDistrictWorlds.set(district,{base,world});
  return world;
}

const campusWorlds=new WeakMap<IslandWorld,Map<CampusSite,IslandWorld>>();
const campusOrigins=new Map<string,readonly IslandEntity[]>();
function campusProjection(base:IslandWorld,site:CampusSite):IslandWorld{
  const axis=base.civicCauseway?.at(-1)?.z;
  if(site==='deferred'||axis===undefined)return base;
  let options=campusWorlds.get(base);
  const cached=options?.get(site);if(cached)return cached;
  const placementKey=base.width+':'+axis+':'+site;
  let buildings=campusOrigins.get(placementKey);
  if(!buildings){
    buildings=Object.freeze(CAMPUS_BUILDINGS.map((id,i)=>{
      const [dx,dz]=CAMPUS_SITES[site][i];
      return Object.freeze({kind:'facility' as const,id,name:CAMPUS_NAMES[id][0],x:base.width-16+dx,z:axis+dz});
    }));
    campusOrigins.set(placementKey,buildings);
  }
  const next=placeEastCivicBuildings(base,buildings);
  if(!options){options=new Map();campusWorlds.set(base,options);}
  options.set(site,next);
  return next;
}
function placeEastCivicBuildings(base:IslandWorld,buildings:readonly IslandEntity[]):IslandWorld{
  const area=new Set(buildings.flatMap(b=>[key(b),key(at(b.x,b.z+1))]));
  if(area.size!==buildings.length*2||buildings.some(b=>getTile(base,b.x,b.z)?.terrain!=='plaza'||!canWalk(base,at(b.x,b.z+1)))||
     base.entities.some(e=>area.has(key(e))||e.kind==='facility'&&area.has(key(at(e.x,e.z+1)))))return base;
  const placed=Object.freeze({...base,entities:Object.freeze([...base.entities,...buildings])});
  const excluded=new Set(buildings.map(key)),prior=walkFlood(base,base.spawn),after=walkFlood(placed,base.spawn);
  return buildings.every(b=>after.has(key(at(b.x,b.z+1))))&&[...prior.keys()].every(k=>excluded.has(k)||after.has(k))?placed:base;
}
const parkWorlds=new WeakMap<IslandWorld,Map<ParkSite,IslandWorld>>();
const parkOrigins=new Map<string,IslandEntity>();
function parkProjection(base:IslandWorld,site:ParkSite):IslandWorld{
  const axis=base.civicCauseway?.at(-1)?.z;
  if(site==='deferred'||axis===undefined)return base;
  let options=parkWorlds.get(base);
  if(!options){options=new Map();parkWorlds.set(base,options);}
  const cached=options.get(site);if(cached)return cached;
  const id=base.width+':'+axis+':'+site;
  let park=parkOrigins.get(id);
  if(!park){
    const [dx,dz]=PARK_SITES[site];
    park=Object.freeze({id:PARK_FACILITY,kind:'facility',name:PARK_NAMES[0],x:base.width-16+dx,z:axis+dz});
    parkOrigins.set(id,park);
  }
  const placed=placeEastCivicBuildings(base,[park]);options.set(site,placed);return placed;
}
function beforePark(state:WorldChoice){return campusProjection(getIslandBeforeCampus(state),state.campusSite??DEFAULT_CAMPUS_SITE);}
function beforeWindHall(state:WorldChoice){return parkProjection(beforePark(state),state.parkSite??'south');}
const windHallWorlds=new WeakMap<IslandWorld,Map<WindHallSite,IslandWorld>>();
function windHallProjection(base:IslandWorld,site:WindHallSite):IslandWorld{
  const axis=base.civicCauseway?.at(-1)?.z;
  if(site==='deferred'||axis===undefined)return base;
  let cache=windHallWorlds.get(base);
  if(!cache){cache=new Map();windHallWorlds.set(base,cache);}
  const hit=cache.get(site);if(hit)return hit;
  const [dx,dz]=WIND_HALL_SITES[site];
  const placed=placeEastCivicBuildings(base,[Object.freeze({id:WIND_HALL,kind:'facility',name:WIND_HALL_NAMES[0],x:base.width-16+dx,z:axis+dz})]);cache.set(site,placed);return placed;
}
function beforeRetail(state:WorldChoice){return windHallProjection(beforeWindHall(state),state.windHallSite??'forest');}
const retailWorlds=new WeakMap<IslandWorld,Map<RetailSite,IslandWorld>>();
function retailProjection(base:IslandWorld,site:RetailSite):IslandWorld{
  const axis=base.civicCauseway?.at(-1)?.z;
  if(site==='deferred'||axis===undefined)return base;
  let cache=retailWorlds.get(base);
  if(!cache){cache=new Map();retailWorlds.set(base,cache);}
  const hit=cache.get(site);if(hit)return hit;
  const plan=RETAIL_SITES[site],buildings=RETAIL_FACILITIES.map((id,i)=>Object.freeze({
   id,kind:'facility' as const,name:RETAIL_NAMES[id][0],x:base.width-16+plan[i][0],z:axis+plan[i][1],
  }));
  const placed=placeEastCivicBuildings(base,buildings);cache.set(site,placed);return placed;
}
function withRetail(state:WorldChoice):IslandWorld{return retailProjection(beforeRetail(state),state.retailSite??'north');}
const tailorWorlds=new WeakMap<IslandWorld,Map<number,IslandWorld>>();
function tailorProjection(base:IslandWorld,site:number):IslandWorld{
 const axis=base.civicCauseway?.at(-1)?.z,lot=TAILOR_LOTS[site];if(axis===undefined||!lot)return base;
 let options=tailorWorlds.get(base);if(!options){options=new Map();tailorWorlds.set(base,options);}
 const hit=options.get(site);if(hit)return hit;
 const world=placeEastCivicBuildings(base,[Object.freeze({id:TAILOR,kind:'facility',name:TAILOR_NAME[0],x:base.width-16+lot[0],z:axis+lot[1]})]);
 options.set(site,world);return world;
}
function chooseTailorSite(state:WorldChoice,save:Record<string,unknown>,pos:IslandPoint):TailorSite|null{
 const base=withRetail(state),raw=save.tailorSite,used=authoredFacilityCells(save,pos);
 if(raw!==undefined&&!validTailorSite(raw))return null;
 if(raw==='deferred')return raw;
 const safe=(site:number)=>{const door=islandFacilityDoor(tailorProjection(base,site),TAILOR);return !!door&&!originalSiteAuthored(state,TAILOR,used,at(door.x,door.z-1));};
 if(typeof raw==='number'&&safe(raw))return raw;
 const possible=TAILOR_LOTS.findIndex((_,i)=>safe(i));
 return possible<0?'deferred':possible;
}
function withTailor(state:WorldChoice):IslandWorld{
 const base=withRetail(state); const site=state.tailorSite;
 if(site==='deferred')return base;
 if(typeof site==='number')return tailorProjection(base,site);
 for(let i=0;i<TAILOR_LOTS.length;i++){const w=tailorProjection(base,i);if(w!==base)return w;}
 return base;
}
const cinemaWorlds=new WeakMap<IslandWorld,Map<number,IslandWorld>>();
const cinemaOrigins=new Map<string,IslandEntity>();
function cinemaProjection(base:IslandWorld,site:number):IslandWorld{
 const axis=base.civicCauseway?.at(-1)?.z,lot=CINEMA_LOTS[site];if(axis===undefined||!lot)return base;
 let options=cinemaWorlds.get(base);if(!options){options=new Map();cinemaWorlds.set(base,options);}
 const hit=options.get(site);if(hit)return hit;
 const origin=base.width+':'+axis+':'+site;
 let entity=cinemaOrigins.get(origin);
 if(!entity){entity=Object.freeze({id:CINEMA,kind:'facility',name:CINEMA_NAME[0],x:base.width-16+lot[0],z:axis+lot[1]});cinemaOrigins.set(origin,entity);}
 const world=placeEastCivicBuildings(base,[entity]);
 options.set(site,world);return world;
}
function chooseCinemaSite(state:WorldChoice,save:Record<string,unknown>,pos:IslandPoint):CinemaSite|null{
 const base=withTailor(state),raw=save.cinemaSite,used=authoredFacilityCells(save,pos);
 if(raw!==undefined&&!validCinemaSite(raw))return null;
 if(raw==='deferred')return raw;
 const safe=(i:number)=>{const door=islandFacilityDoor(cinemaProjection(base,i),CINEMA);return !!door&&!originalSiteAuthored(state,CINEMA,used,at(door.x,door.z-1));};
 if(typeof raw==='number'&&safe(raw))return raw;
 const index=CINEMA_LOTS.findIndex((_,i)=>safe(i));
 return index<0?'deferred':index;
}
function withCinema(state:WorldChoice):IslandWorld{
 const base=withTailor(state),site=state.cinemaSite;
 if(site==='deferred')return base;
 if(typeof site==='number')return cinemaProjection(base,site);
 for(let i=0;i<CINEMA_LOTS.length;i++){const w=cinemaProjection(base,i);if(w!==base)return w;}
 return base;
}
const labWorlds=new WeakMap<IslandWorld,Map<number,IslandWorld>>();
const labOrigins=new Map<string,IslandEntity>();
function labProjection(base:IslandWorld,site:number):IslandWorld{
 const axis=base.civicCauseway?.at(-1)?.z,lot=LAB_LOTS[site];if(axis===undefined||!lot)return base;
 let options=labWorlds.get(base);if(!options){options=new Map();labWorlds.set(base,options);}
 const found=options.get(site);if(found)return found;
 const origin=base.width+':'+axis+':'+site;
 let entity=labOrigins.get(origin);
 if(!entity){entity=Object.freeze({id:LAB,kind:'facility',name:LAB_NAME[0],x:base.width-16+lot[0],z:axis+lot[1]});labOrigins.set(origin,entity);}
 const reserved=ISLAND_DISTRICT_LOTS.some(lot=>{const q=districtLotOrigin(lot,base.width,axis);return q.x===entity.x&&Math.abs(q.z-entity.z)<=1;});
 const world=reserved?base:placeEastCivicBuildings(base,[entity]);
 options.set(site,world);return world;
}
function chooseWeatherLabSite(state:WorldChoice,save:Record<string,unknown>,pos:IslandPoint):WeatherLabSite|null{
 const base=withCinema(state),raw=save.weatherLabSite,used=authoredFacilityCells(save,pos);
 const reserve=(p:unknown)=>{if(object(p)&&Number.isSafeInteger(p.x)&&Number.isSafeInteger(p.z))used.add(p.x+','+p.z);};
 if(Array.isArray(save.customBridges))for(const b of save.customBridges)if(object(b)){reserve(b.start);reserve(b.end);}
 const ramp=save.highlandRamp;
 if(object(ramp)&&[ramp.x,ramp.z,ramp.dx,ramp.dz].every(Number.isSafeInteger)){
  const {x,z,dx,dz}=ramp as {x:number;z:number;dx:number;dz:number};
  reserve(ramp);reserve({x:x-dx,z:z-dz});reserve({x:x+dx,z:z+dz});
 }
 if(object(save.lodgeConstruction)&&object(save.lodgeConstruction.origin)){
  const {x,z}=save.lodgeConstruction.origin;
  if(typeof x==='number'&&typeof z==='number'){
   for(let i=0;i<6;i++)reserve({x:x+i%3,z:z+Math.floor(i/3)});
   reserve({x:x+1,z:z+2});
  }
 }
 if(raw!==undefined&&!validWeatherLabSite(raw))return null;
 if(raw==='deferred')return raw;
 const safe=(i:number)=>{const door=islandFacilityDoor(labProjection(base,i),LAB);return !!door&&!originalSiteAuthored(state,LAB,used,at(door.x,door.z-1));};
 if(typeof raw==='number'&&safe(raw))return raw;
 const index=LAB_LOTS.findIndex((_,i)=>safe(i));
 return index<0?'deferred':index;
}
function withWeatherLab(state:WorldChoice):IslandWorld{
 const base=withCinema(state),site=state.weatherLabSite;
 if(site==='deferred')return base;
 if(typeof site==='number')return labProjection(base,site);
 for(let i=0;i<LAB_LOTS.length;i++){const w=labProjection(base,i);if(w!==base)return w;}
 return base;
}
export function availableWeatherLabInstallation(s:IslandState):number|undefined{
 if(s.facilityConstruction)return;
 if(s.weatherLabSite!=='deferred'||s.bambooExpedition.active)return;
 const hall=getIslandForState(s).entities.find(e=>e.id==='hall');
 if(!hall||distance(hall,s.position)!==1||!canWalk(getIslandForState(s),s.position))return;
 const site=chooseWeatherLabSite(s,{...s,weatherLabSite:undefined},s.position);
 return typeof site==='number'?site:undefined;
}
const newDistrictWorlds=new WeakMap<IslandWorld,WeakMap<IslandDistrictLayout,IslandWorld>>();
const baseFacilities=new Set<string>(ISLAND_BASE_FACILITY_IDS);
const plannedFacilityWorlds=new WeakMap<FacilityConstruction,{base:IslandWorld;world:IslandWorld}>();
function plannedFacilityWorld(state:WorldChoice,plan:FacilityConstruction):IslandWorld{
 const natural=plan.legacy?legacyFacilityWorld(state):getIslandBeforeCampus({...state,districtLayout:undefined}),axis=natural.civicCauseway?.at(-1)?.z;
 if(axis===undefined)return natural;
 const cached=plannedFacilityWorlds.get(plan);if(cached?.base===natural)return cached.world;
 const entities=plan.legacy?[...natural.entities]:natural.entities.filter(e=>e.kind!=='facility'||e.id===STARTER_FACILITY||plan.retained?.some(id=>id===e.id));
 for(const id of ISLAND_FACILITY_IDS){
  const n=plan.lots[id];if(n===undefined)continue;
  const p=constructionParcel(n,natural.width,axis);
  if(p)entities.push(Object.freeze({...p,kind:'facility' as const,id,name:ISLAND_FACILITY_NAMES[id][0]}));
 }
 const world=Object.freeze({...natural,entities:Object.freeze(entities)});
 plannedFacilityWorlds.set(plan,{base:natural,world});
 return world;
}
function legacyFacilityWorld(state:WorldChoice):IslandWorld{
 const world=withWeatherLab(state),layout=state.districtLayout,axis=world.civicCauseway?.at(-1)?.z;
 if(!layout||axis===undefined||!Object.keys(layout.sites).some(id=>!baseFacilities.has(id)))return world;
 let cache=newDistrictWorlds.get(world);if(!cache){cache=new WeakMap();newDistrictWorlds.set(world,cache);}
 const cached=cache.get(layout);if(cached)return cached;
 // Only the named facility is moved. Starter lots still define “original”
 // and the older nine v1 coordinates retain their earlier projection order.
 const out=Object.freeze({...world,entities:Object.freeze(world.entities.map(e=>{
  const lot=e.kind==='facility'&&!baseFacilities.has(e.id)?layout.sites[e.id as IslandFacilityId]:undefined;
  return lot?Object.freeze({...e,...districtLotOrigin(lot,world.width,axis)}):e;
 }))});
 cache.set(layout,out);return out;
}
const homeWorlds=new WeakMap<IslandWorld,Map<string,IslandWorld>>();
function withIslandHomeSite(world:IslandWorld,site?:IslandPoint):IslandWorld{
 if(!site)return world;
 let cache=homeWorlds.get(world);
 if(!cache){cache=new Map();homeWorlds.set(world,cache);}
 const id=key(site),existing=cache.get(id);if(existing)return existing;
 const placed=Object.freeze({...world,homeSite:Object.freeze({x:site.x,z:site.z})});
 cache.set(id,placed);
 return placed;
}
// Validate the founding plot against the unchanged new-game layout, not against
// facilities built/relocated since that one-time choice. A valid save keeps its plot.
const initialHomePlanByWorld=new WeakMap<IslandWorld,IslandWorld>();
function islandFoundingLayout(seed:string,shopLayout?:IslandShopLayout):IslandWorld{
 const base=getIslandBeforeCampus({seed,shopLayout});
 const cached=initialHomePlanByWorld.get(base);if(cached)return cached;
 const plan=newFacilityConstruction();
 const layout=plannedFacilityWorld({seed,shopLayout},plan);
 initialHomePlanByWorld.set(base,layout);
 return layout;
}
export function getIslandForState(state:WorldChoice):IslandWorld{
 const world=state.facilityConstruction?plannedFacilityWorld(state,state.facilityConstruction):legacyFacilityWorld(state);
 return withIslandHomeSite(world,state.homeSite);
}
// The additive plan may share a save with the original district layout, but
// may never duplicate a legacy venue or reinterpret an earlier relocation.
function legacyPlanConflicts(state:WorldChoice,plan:FacilityConstruction){
 if(!plan.legacy)return !!state.districtLayout;
 const existing=new Set(legacyFacilityWorld(state).entities.filter(e=>e.kind==='facility').map(e=>e.id));
 return Object.keys(plan.lots).some(id=>existing.has(id)||Object.hasOwn(state.districtLayout?.sites??{},id));
}
const originalSiteAuthored=(state:WorldChoice,id:IslandFacilityId,used:ReadonlySet<string>,point:IslandPoint)=>
 !state.districtLayout?.sites[id]&&used.has(key(point));
export function availableCinemaInstallation(s:IslandState):number|undefined{
 if(s.facilityConstruction)return;
 if(s.cinemaSite!=='deferred'||s.bambooExpedition.active)return;
 const hall=getIslandForState(s).entities.find(e=>e.id==='hall');if(!hall||distance(hall,s.position)!==1)return;
 const site=chooseCinemaSite(s,{...s,cinemaSite:undefined},s.position);
 return typeof site==='number'?site:undefined;
}
export function availableTailorInstallation(s:IslandState):number|undefined{
 if(s.facilityConstruction)return;
 if(s.tailorSite!=='deferred'||s.bambooExpedition.active)return;
 const w=getIslandForState(s),hall=w.entities.find(e=>e.id==='hall');
 if(!hall||distance(hall,s.position)!==1)return;
 const site=chooseTailorSite(s,{...s,tailorSite:undefined},s.position);
 if(typeof site==='number'&&site>=0)return site;
}
function chooseRetailSite(state:WorldChoice,save:Record<string,unknown>,pos:IslandPoint):RetailSite|undefined|null{
  const old=beforeRetail(state),raw=save.retailSite,used=authoredFacilityCells(save,pos);
  if(raw!==undefined&&!isRetailSite(raw))return null;
  const safe=(site:RetailSite)=>{
    if(site==='deferred')return true;
    const test=retailProjection(old,site);
    return test!==old&&RETAIL_FACILITIES.every(id=>{const door=islandFacilityDoor(test,id);return door&&!originalSiteAuthored(state,id,used,at(door.x,door.z-1));});
  };
  if(isRetailSite(raw))return safe(raw)?raw:null;
  const site=Object.keys(RETAIL_SITES).filter(isRetailSite).find(safe);
  return site==='north'?undefined:site??'deferred';
}
export function availableRetailInstallation(s:IslandState):RetailSite|undefined{
 if(s.facilityConstruction)return;
  if(s.retailSite!=='deferred'||s.bambooExpedition.active)return;
  const w=getIslandForState(s),hall=w.entities.find(e=>e.id==='hall');
  if(!hall||distance(hall,s.position)!==1||!canWalk(w,s.position))return;
  const site=chooseRetailSite(s,{...s,retailSite:undefined},s.position);
  return site==='deferred'||site===null?undefined:site??'north';
}
function chooseWindHallSite(state:WorldChoice,save:Record<string,unknown>,pos:IslandPoint):WindHallSite|undefined|null{
  const old=beforeWindHall(state),raw=save.windHallSite,used=authoredFacilityCells(save,pos);
  if(raw!==undefined&&!isWindHallSite(raw))return null;
  const safe=(site:WindHallSite)=>{
    if(site==='deferred')return true;
    const test=windHallProjection(old,site),door=islandFacilityDoor(test,WIND_HALL);
    return test!==old&&door&&!originalSiteAuthored(state,WIND_HALL,used,at(door.x,door.z-1));
  };
  if(isWindHallSite(raw))return safe(raw)?raw:null;
  const site=Object.keys(WIND_HALL_SITES).filter(isWindHallSite).find(safe);
  return site==='forest'?undefined:site??'deferred';
}
export function availableWindHallInstallation(s:IslandState):WindHallSite|undefined{
 if(s.facilityConstruction)return;
  if(s.windHallSite!=='deferred'||s.bambooExpedition.active)return;
  const w=getIslandForState(s),hall=w.entities.find(e=>e.id==='hall');
  if(!hall||distance(hall,s.position)!==1||!canWalk(w,s.position))return;
  const site=chooseWindHallSite(s,{...s,windHallSite:undefined},s.position);
  return site==='deferred'||site===null?undefined:site??'forest';
}
function chooseParkSite(state:WorldChoice,save:Record<string,unknown>,pos:IslandPoint):ParkSite|undefined|null{
  const old=beforePark(state),raw=save.parkSite;
  if(raw!==undefined&&!isParkSite(raw))return null;
  const used=authoredFacilityCells(save,pos);
  const safe=(site:ParkSite)=>{
    if(site==='deferred')return true;
    const test=parkProjection(old,site),door=islandFacilityDoor(test,PARK_FACILITY);
    return test!==old&&door&&!originalSiteAuthored(state,PARK_FACILITY,used,at(door.x,door.z-1));
  };
  if(isParkSite(raw))return safe(raw)?raw:null;
  const site=Object.keys(PARK_SITES).filter(isParkSite).find(safe);
  return site==='south'?undefined:site??'deferred';
}
function authoredFacilityCells(save:Record<string,unknown>,pos:IslandPoint){
  const used=new Set<string>([key(pos),...(object(save.customPaths)?Object.keys(save.customPaths):[])]);
  for(const field of ['customPonds','customChannel','raisedTerrain','outdoorFixtures']){
    const value=save[field];
    if(Array.isArray(value))for(const p of value)if(object(p)&&typeof p.x==='number'&&typeof p.z==='number')used.add(p.x+','+p.z);
  }
  return used;
}
export function availableParkInstallation(s:IslandState):ParkSite|undefined{
 if(s.facilityConstruction)return;
  if(s.parkSite!=='deferred'||s.bambooExpedition.active)return;
  const w=getIslandForState(s),hall=w.entities.find(e=>e.id==='hall');
  if(!hall||distance(hall,s.position)!==1||!canWalk(w,s.position))return;
  const site=chooseParkSite(s,{...s,parkSite:undefined},s.position);
  return site==='deferred'||site===null?undefined:site??'south';
}

/** Deterministic on first load. Campus defaults may not cover an authored tile
 * or the saved player's position. A fully occupied layout stays unchanged. */
function chooseCampusSite(state:WorldChoice,save:Record<string,unknown>,pos:IslandPoint):CampusSite|undefined|null{
  const old=getIslandBeforeCampus(state),axis=old.civicCauseway?.at(-1)?.z;
  const raw=save.campusSite;
  if(raw!==undefined&&!isCampusSite(raw))return null;
  const used=authoredFacilityCells(save,pos);
  const safe=(s:CampusSite)=>{
    if(s==='deferred')return true;
    if(axis===undefined)return false;
    const test=campusProjection(old,s);
    return test!==old&&CAMPUS_BUILDINGS.every(id=>{
      const door=islandFacilityDoor(test,id);
      return door&&!originalSiteAuthored(state,id,used,at(door.x,door.z-1));
    });
  };
  if(isCampusSite(raw))return safe(raw)?raw:null;
  const preferred=Object.keys(CAMPUS_SITES).filter(isCampusSite).find(safe);
  return preferred===DEFAULT_CAMPUS_SITE?undefined:preferred??'deferred';
}

/** A deferred legacy campus can be deliberately installed later without
 * moving or deleting any player's authored object. Never applied on load. */
export function availableCampusInstallation(state:IslandState):CampusSite|undefined{
 if(state.facilityConstruction)return;
  if(state.campusSite!=='deferred'||state.bambooExpedition.active)return;
  const world=getIslandForState(state),hall=world.entities.find(e=>e.id==='hall');
  if(!hall||distance(hall,state.position)!==1||!canWalk(world,state.position))return;
  const site=chooseCampusSite(state,{...state,campusSite:undefined},state.position);
  return site==='deferred'||site===null?undefined:site??DEFAULT_CAMPUS_SITE;
}

function chooseSavedShopLayout(seed:string,saved:Record<string,unknown>):IslandShopLayout|undefined{
  if(!MARKET_LAYOUT_SEEDS.has(seed))return;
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
  const initial:IslandState={seed,name:safeText(setup.name,'こもれび島',24),playerName:safeText(setup.playerName,'プレイヤー',16),mode,avatar:islandAvatar(setup.avatar),
    ...(MARKET_LAYOUT_SEEDS.has(seed)?{shopLayout:'south-one' as const}:{}),
    position:{...getIsland(seed).spawn},inventory:emptyInventory(),coins:0,energy:STARTING_ISLAND_ENERGY,gathered:{},fishLog:{},insectLog:{},insectDays:{},seaLog:{},seaDays:{},fossilLog:{},fossilDays:{},fossilQueue:[],fossilDonations:{},fishDonations:{},insectDonations:{},seaDonations:{},farmStarterClaimed:false,farmPlants:{},farmWatered:{},farmDay:0,friendships:{},friendshipDay:0,homeFurnishings:[],homeLevel:0,residentErrands:{},residentErrandDay:0,residentMail:{},residentMailDay:0,customPaths:{},customBridges:[],bambooExpedition:emptyBambooExpedition(),createdAt,
    clockMinutes:mode==='real'?createdAt:510,residentProgression:establishedIslandResidentProgression()};
  const sited={...initial,tailorSite:chooseTailorSite(initial,{},initial.position)??'deferred' as const};
  const cinema={...sited,cinemaSite:chooseCinemaSite(sited,{},sited.position)??'deferred' as const};
  return {...cinema,weatherLabSite:chooseWeatherLabSite(cinema,{},cinema.position)??'deferred'};
}
// Used by the interactive new-game flow. Legacy snapshots and fixture tooling can still
// generate the original world; equipped islands never acquire a new planning policy on load.
export function createIslandWithFacilityPlan(setup:IslandSetup&{homeSite?:IslandPoint;guidedConstruction?:boolean},now=Date.now()):IslandState{
 const state=createIsland(setup,now);
 const planned:IslandState={...state,residentProgression:newIslandResidentProgression(),facilityConstruction:newFacilityConstruction(),...(setup.guidedConstruction?{constructionTutorial:newConstructionTutorial()}:{}),campusSite:'deferred',parkSite:'deferred',
  windHallSite:'deferred',retailSite:'deferred',tailorSite:'deferred',cinemaSite:'deferred',weatherLabSite:'deferred'};
 const site=setup.homeSite;
 if(!site)return planned;
 if(!safeInitialHomeCells(islandFoundingLayout(planned.seed,planned.shopLayout)).some(p=>p.x===site.x&&p.z===site.z))throw new Error('Invalid initial home site');
 const homeSite={x:site.x,z:site.z};
 return {...planned,homeSite,position:islandHomeApproach(homeSite)};
}
export function tickIsland(state:IslandState,now=Date.now(),elapsedMs=0,played=false):IslandState {
  const clockMinutes=state.mode==='real'&&Number.isFinite(now)?epochMinute(now):state.mode==='play'&&Number.isFinite(elapsedMs)
    ? clamp(state.clockMinutes+Math.max(0,elapsedMs)/PLAY_MINUTE_MS,0,100_000_000):state.clockMinutes;
  const moved=clockMinutes!==state.clockMinutes;
  const next=moved?observeBambooDay({...state,clockMinutes}):state;
  // The clock may advance while idle; only live input earns a played day.
  const active=played?playIslandResidentDay(next,getConditions(next).day):next;
  if(!moved)return active;
  const day=Math.max(getConditions(state).day,getConditions(next).day);
  return day>(state.seasonalPickups?.day??0)?{...active,seasonalPickups:{day,collected:[]}}:active;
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
  if(state.bambooExpedition.active||state.voyages?.active)return state;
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
  ...ISLAND_RESIDENT_WAVE_ONE,
  ...ISLAND_RESIDENT_WAVE_TWO,
  ...ISLAND_RESIDENT_WAVE_THREE,
  ...ISLAND_RESIDENT_WAVE_FOUR,
  ...ISLAND_RESIDENT_WAVE_FIVE,
  ...ISLAND_RESIDENT_WAVE_SIX,
  ...ISLAND_RESIDENT_WAVE_SEVEN,
  ...ISLAND_RESIDENT_WAVE_EIGHT,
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
  // Founders retain their exact routes. New neighbors use reachable land by role sites,
  // consuming no building plots and preserving old island worlds/saves.
  const reachable=walkFlood(world,world.spawn);
  const occupied=new Set(world.entities.map(key));
  const room=world.tiles.filter(t=>reachable.has(key(t))&&!occupied.has(key(t))&&t.terrain!=='bridge');
  const nearbyRoleTiles=new Map<string,IslandPoint[]>();
  const roleSite=(id:string,offset:number)=>{
    let candidates=nearbyRoleTiles.get(id);
    if(!candidates){
      const anchor=entity(id)??world.spawn;
      candidates=[...room].sort((a,b)=>distance(a,anchor)-distance(b,anchor)||a.z-b.z||a.x-b.x).slice(0,56);
      nearbyRoleTiles.set(id,candidates);
    }
    return candidates[offset]??world.spawn;
  };
  const routes=residents.map((npc,i)=>{
    if('activity' in npc){
      // Keep each cohort on its own role slots. Later arrivals never
      // move earlier role routes or grow the original terrain reservation.
      const base=npc.shift>=24?Math.floor(npc.shift/8)*8:18,slots=base===18?6:8;
      const home=roleSite(npc.home,npc.shift),morning=roleSite(npc.start,base+(npc.shift-base+1)%slots),afternoon=roleSite(npc.end,base+(npc.shift-base+2)%slots);
      return {home,morning:walkPath(world,home,morning),afternoon:walkPath(world,morning,afternoon),evening:walkPath(world,afternoon,home)};
    }
    if('hours' in npc){
      // Preserve the first twelve role slots: original residents keep their routes.
      const home=roleSite(npc.home,npc.shift),morning=roleSite(npc.start,12+(npc.shift-11)%6),afternoon=roleSite(npc.end,12+(npc.shift-10)%6);
      return {home,morning:walkPath(world,home,morning),afternoon:walkPath(world,morning,afternoon),evening:walkPath(world,afternoon,home)};
    }
    if('start' in npc){
      const base=npc.shift<4?0:4, slots=base===0?4:8;
      const home=roleSite(npc.home,npc.shift),morning=roleSite(npc.start,base+(npc.shift-base+1)%slots),afternoon=roleSite(npc.end,base+(npc.shift-base+2)%slots);
      return {home,morning:walkPath(world,home,morning),afternoon:walkPath(world,morning,afternoon),evening:walkPath(world,afternoon,home)};
    }
    const home=near(entity('house-'+(i+1)),world.spawn);
    const morning=[near(entity('flower-'+key(at(world.spawn.x+1,world.spawn.z))),world.spawn),north,hall,dock][i];
    const afternoon=[world.spawn,shop,hall,south][i];
    return {home,morning:walkPath(world,home,morning),afternoon:walkPath(world,morning,afternoon),evening:walkPath(world,afternoon,home)};
  });
  islandResidents.set(world,routes);return routes;
}

// Routing-only projection; the real map and authoritative lodge traversal are
// unchanged. Saved lodges take precedence over later resident schedule changes.
const lodgeResidentRoutes=new WeakMap<IslandWorld,{site:string;routes:ResidentRoutes[]}>();
function installedLodgeResidentRoutes(world:IslandWorld,origin:IslandPoint):ResidentRoutes[] {
  const site=key(origin),cached=lodgeResidentRoutes.get(world);
  if(cached?.site===site)return cached.routes;
  const {footprint,front}=lodgeAreaAt(origin),area=[...footprint,front],reserved=new Set(area.map(key));
  const original=residentRoutes(world);
  const blocked=original.map(route=>[route.home,...route.morning,...route.afternoon,...route.evening].some(p=>reserved.has(key(p))));
  let routes=original;
  if(blocked.some(Boolean)){
    const projected:IslandWorld={...world,entities:[...world.entities,...area.map((point,i)=>
      ({...point,id:'lodge-npc-route-'+i,kind:'facility' as const,name:''}))]};
    const detours=residentRoutes(projected);
    routes=original.map((route,i)=>blocked[i]?detours[i]:route);
  }
  lodgeResidentRoutes.set(world,{site,routes});
  return routes;
}

// Before Wave 4, building saves were validated against the first 22
// routes. New residents adapt to construction instead of invalidating it.
const adaptedResidentRoutesByWorld=new WeakMap<IslandWorld,{
 signature:string;routes:ResidentRoutes[];
}>();
function adaptedResidentRoutes(state:IslandState,world:IslandWorld):ResidentRoutes[]{
  const lodge=state.lodgeConstruction?.origin;
  const area=lodge&&lodgeAreaAt(lodge);
  const blocked=[...(state.customPonds??[]),...(state.customChannel??[]),...(state.outdoorFixtures??[]),
    ...(state.raisedTerrain??[]),...(area?[...area.footprint,area.front]:[])]
    .filter(p=>key(p)!==key(world.spawn));
  if(!blocked.length)return residentRoutes(world);
  const signature=[...new Set(blocked.map(key))].sort().join(';');
  const old=adaptedResidentRoutesByWorld.get(world);
  if(old?.signature===signature)return old.routes;
  const projected:IslandWorld={...world,entities:[...world.entities,...blocked.map((p,i)=>
    ({x:p.x,z:p.z,id:'wave-four-route-'+i,kind:'facility' as const,name:''}))]};
  const routes=residentRoutes(projected);
  adaptedResidentRoutesByWorld.set(world,{signature,routes});return routes;
}
/** Reserve the original authored routes for terrain planning. Wave 4 and
 * later arrivals adapt to the existing terrain so old placements remain valid. */
export function getResidents(state:IslandState,scope:'living'|'all-routes'='living'):readonly IslandResident[] {
  const {hour,minute,weather,season}=getConditions(state),time=hour*60+minute;
  const routePoint=(points:IslandPoint[],start:number)=>points[clamp(Math.floor((time-start)/2),0,points.length-1)];
  const world=getIslandForState(state),lodge=state.lodgeConstruction?.origin;
  const routes=lodge&&scope==='living'?installedLodgeResidentRoutes(world,lodge):residentRoutes(world);
  const active=scope==='living'?new Set(getIslandResidentIds(state)):null;
  let addedRoutes:ResidentRoutes[]|undefined;
  return residents.flatMap((npc,i)=>{
    const added='activity' in npc;
    if(active?!active.has(npc.id):added)return [];
    const route=(added?(addedRoutes??=adaptedResidentRoutes(state,world)):routes)[i];
    const [start,midday,leave,finish]='hours' in npc?npc.hours:[420,720,1095,1260];
    const indoors=time<start||time>=finish;
    const storm=weather==='rain'||weather==='snow';
    const spent=indoors||storm?route.home:time<midday?routePoint(route.morning,start):time<leave?routePoint(route.afternoon,midday):routePoint(route.evening,leave);
    const schedule=indoors?'家の前でのんびり':storm?'雨や雪を避けて家の軒下へ':time<midday?npc.morning:time<leave?npc.afternoon:'家に帰るところ';
    const dialogue=indoors?'今日もおつかれさま。明日も島で会おうね。':storm
      ? weather==='snow'?'雪のあとは島がふんわり静かになるね。':'雨音を聞くのも好き。今日はここでひと休み。'
      : time>=leave?'そろそろ家に帰るところだよ。また明日、お話ししようね。':time<midday?npc.greet:season==='autumn'&&i===0?'秋の島には、あたたかい色がいっぱいだね。':npc.chat;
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
    return {...result({...state,inventory,gathered},'gathered',ISLAND_ITEMS[target.item].name+'を手に入れました。'),item:target.item};
  }
  if(target.kind==='shop')return result(state,'shop','こもれび商店へようこそ。持ち物から材料や工作品を売れます。');
  if(target.kind==='hall')return result(state,'hall','島の案内所へようこそ。工作から材料を使って作品を作れます。');
  if(target.kind==='dock')return result(state,'dock','潮風の桟橋。波の音が心地いい。');
  return result(state,'house',target.name+'。住民は時刻に合わせて島を歩きます。');
}

const nearEntity=(state:IslandState,id:string)=>getIslandForState(state).entities.some(e=>e.id===id&&distance(e,state.position)<=1);
export function sellItem(state:IslandState,item:Item,amount=1):IslandResult {
  if(!nearEntity(state,'shop'))return result(state,'need-shop','こもれび商店のそばで売れます。');
  if(item===UNASSESSED_FOSSIL||item==='studyDesk'||item===HOME_BED_ITEM||item===HOME_DINING_TABLE||isFestivalFurniture(item)||!Object.hasOwn(ISLAND_ITEMS,item)||!Number.isInteger(amount)||amount<1||state.inventory[item]<amount)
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

export const validIslandCottageSaveGeneration=(value:unknown):value is string=>typeof value==='string'&&/^[0-9a-f]{32}$/.test(value);
export function newIslandCottageSaveGeneration():string|undefined {
  try{return Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)),byte=>byte.toString(16).padStart(2,'0')).join('');}
  catch{return undefined;}
}
export function writeIslandSave(state:IslandState):string {
  if(state.cottageSaveGeneration!==undefined&&!validIslandCottageSaveGeneration(state.cottageSaveGeneration))throw new Error('Invalid local Island generation');
  if(state.workshopLessons!==undefined&&!parseWorkshopLedger(state.workshopLessons))throw new Error('Invalid island workshop ledger');
  if(state.learningMissions!==undefined&&!parseIslandMissionLedger(state.learningMissions))throw new Error('Invalid island mission ledger');
  const plants:Partial<Record<CropId,true>>={};
  for(const id of CROP_IDS)if(state.plantDonations&&Object.hasOwn(state.plantDonations,id)&&state.plantDonations[id]===true)plants[id]=true;

  const {hotel,constructionTutorial,salonStyle,clothesWardrobe,resortAlbum,superReceipt,fairAlbum,airPassport,townJournal,springJournal,campJournal,weatherLabLog,weatherLabSite,cinemaLog,cinemaSite,islandCare,parkLedger,windHall,campusLedger,dinoLedger,hometown,spaceLog,districtLayout,facilityConstruction,library,museumArt,skyLedger,customPonds,customChannel,customWaterfall,outdoorFixtures,raisedTerrain,highlandRamp,lodgeBookmark,lodgeConstruction,lodgeStay,lodgeStayHistory,lodgeSouvenir,winterResidentEvent,festivalJournal,produceParcel,museumSeaStarObservation,greenhouse,bank,cafe,orchard,flowerGarden,consultation,bakery,geology,islandHistory,deepSeaLog,pantryRevision,lunchReceipt,recipeJournal,...rest}=state;
  const salon=readSalonStyle(salonStyle);
  if(salonStyle!==undefined&&!salon)return null;
  const outfit=readClothesWardrobe(clothesWardrobe);
  if(clothesWardrobe!==undefined&&!outfit)return null;
  const hotelRecord=readIslandHotel(hotel);
  if(hotel!==undefined&&!hotelRecord)return null;
  const resort=readResortAlbum(resortAlbum);
  if(resortAlbum!==undefined&&!resort)return null;
  const receipt=readSuperReceipt(superReceipt);
  if(superReceipt!==undefined&&(!receipt||receipt.revision>(state.retailRevision??0)))return null;
  const fair=readFairAlbum(fairAlbum);
  if(fairAlbum!==undefined&&!fair)return null;
  const air=readAirPassport(airPassport);
  if(airPassport!==undefined&&!air)throw new Error('Invalid airfield passport');
  const town=readTownJournal(townJournal);
  if(townJournal!==undefined&&!town)throw new Error('Invalid town hall journal');
  const spring=readSpringJournal(springJournal);
  if(springJournal!==undefined&&!spring)throw new Error('Invalid spring journal');
  const camp=readCampJournal(campJournal);
  if(campJournal!==undefined&&!camp)throw new Error('Invalid camp journal');
  const cinema=parseCinemaLog(cinemaLog),weatherLab=parseWeatherLabLog(weatherLabLog);
  if(weatherLabLog!==undefined&&!weatherLab||weatherLabSite!==undefined&&!validWeatherLabSite(weatherLabSite))throw new Error('Invalid weather lab data');
  if(cinemaLog!==undefined&&!cinema||cinemaSite!==undefined&&!validCinemaSite(cinemaSite))throw new Error('Invalid cinema data');
  // A saved bookmark can point into the enlarged map. Use the same world
  // bounds as the reader so an unrelated edit cannot silently drop it.
  const lodgeBounds=lodgeBookmark!==undefined||lodgeConstruction!==undefined?getIslandForState(state):{width:WIDTH,height:HEIGHT};
  const bookmark=parseIslandLodgeBookmark(lodgeBookmark,lodgeBounds.width,lodgeBounds.height);
  const construction=parseIslandLodgeConstruction(lodgeConstruction,lodgeBounds.width,lodgeBounds.height);
  const stay=construction?parseIslandLodgeStay(lodgeStay):undefined;
  const stayHistory=stay&&Array.isArray(lodgeStayHistory)?islandLodgeStayHistory(stay,lodgeStayHistory):undefined;
  const souvenir=construction?parseLodgeSouvenir(lodgeSouvenir):undefined;
  const winter=parseWinterResidentLedger(winterResidentEvent,state.mode);
  const festivals=parseFestivalLedger(festivalJournal);
  const parcel=parseProduceParcel(produceParcel);
  const care=parseIslandCare(islandCare);
  if(islandCare!==undefined&&!care)throw new Error('Invalid island care journal');
  const park=parseParkLedger(parkLedger);
  if(parkLedger!==undefined&&!park)throw new Error('Invalid park record');
  const campus=parseCampusLedger(campusLedger);
  if(campusLedger!==undefined&&!campus)throw new Error('Invalid campus record');
  const constructionPlan=parseFacilityConstruction(facilityConstruction);
  const tutorial=parseConstructionTutorial(constructionTutorial);
  if(constructionTutorial!==undefined&&(!tutorial||!constructionPlan))throw new Error('Invalid construction tutorial');
  if(facilityConstruction!==undefined&&(!constructionPlan||legacyPlanConflicts(state,constructionPlan)||districtLayoutIssue(state)))throw new Error('Invalid construction plan');
  const district=parseDistrictLayout(districtLayout);
  if(districtLayout!==undefined&&(!district||Object.keys(district.sites).length&&districtLayoutIssue(state)))
    throw new Error('Invalid island district layout');
  const sky=parseSkyLedger(skyLedger);
  if(skyLedger!==undefined&&!sky)throw new Error('Invalid observatory records');
  const libraryBook=parseIslandLibrary(library),art=parseMuseumArt(museumArt);
  if(library!==undefined&&!libraryBook||museumArt!==undefined&&!art)throw new Error('Invalid island library or art record');
  const musicHall=parseWindHallLedger(windHall);
  if(windHall!==undefined&&!musicHall)throw new Error('Invalid wind hall programs');
  const hometownLog=parseHometownLog(hometown);
  if(hometown!==undefined&&!hometownLog)throw new Error('Invalid local history exhibits');
  const space=parseSpaceLog(spaceLog);
  if(spaceLog!==undefined&&!space)throw new Error('Invalid space observations');
  const dinosaurs=parseDinoLedger(dinoLedger);
  if(dinoLedger!==undefined&&!dinosaurs)throw new Error('Invalid dinosaur exhibits');
  const cooking=parseRecipeJournal(recipeJournal);
  if(recipeJournal!==undefined&&!cooking)throw new Error('Invalid island recipe journal');
  const lunch=parseIslandLunchReceipt(lunchReceipt);
  if(lunchReceipt!==undefined&&!lunch)throw new Error('Invalid island lunch receipt');
  const pantry=parsePantryRevision(pantryRevision);
  if(pantryRevision!==undefined&&!pantry)throw new Error('Invalid island pantry revision');
  const deep=parseDeepSeaLog(deepSeaLog);
  if(deepSeaLog!==undefined&&!deep)throw new Error('Invalid island depth observations');
  const archives=parseIslandHistory(islandHistory);
  if(islandHistory!==undefined&&!archives)throw new Error('Invalid island history ledger');
  const samples=parseGeology(geology);
  if(geology!==undefined&&!samples)throw new Error('Invalid island geology ledger');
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
  return JSON.stringify({version:ISLAND_SAVE_VERSION,state:{...rest,...(festivals?{festivalJournal:festivals}:{}),plantDonations:Object.keys(plants).length?plants:undefined,...(tutorial?{constructionTutorial:tutorial}:{}),...(camp?{campJournal:camp}:{}),...(spring?{springJournal:spring}:{}),...(town?{townJournal:town}:{}),...(salon?{salonStyle:salon}:{}),...(outfit?{clothesWardrobe:outfit}:{}),...(hotelRecord?{hotel:hotelRecord}:{}),...(resort?{resortAlbum:resort}:{}),...(receipt?{superReceipt:receipt}:{}),...(fair?{fairAlbum:fair}:{}),...(air?{airPassport:air}:{}),...(weatherLab?{weatherLabLog:weatherLab}:{}),...(weatherLabSite!==undefined?{weatherLabSite}:{}),...(cinema?{cinemaLog:cinema}:{}),...(cinemaSite!==undefined?{cinemaSite}:{}),...(care?{islandCare:care}:{}),...(park?{parkLedger:park}:{}),...(musicHall?{windHall:musicHall}:{}),...(campus?{campusLedger:campus}:{}),...(dinosaurs?{dinoLedger:dinosaurs}:{}),...(hometownLog?{hometown:hometownLog}:{}),...(space?{spaceLog:space}:{}),...(district?{districtLayout:district}:{}),...(constructionPlan?{facilityConstruction:constructionPlan}:{}),...(sky?{skyLedger:sky}:{}),...(libraryBook?{library:libraryBook}:{}),...(art?{museumArt:art}:{}),...(cooking?{recipeJournal:cooking}:{}),...(lunch?{lunchReceipt:lunch}:{}),...(pantry?{pantryRevision:pantry}:{}),...(deep?{deepSeaLog:deep}:{}),...(archives?{islandHistory:archives}:{}),...(samples?{geology:samples}:{}),...(baking?{bakery:baking}:{}),...(guidance?{consultation:guidance}:{}),...(garden?{flowerGarden:garden}:{}),...(grove?{orchard:grove}:{}),...(cafeLedger?{cafe:cafeLedger}:{}),...(bankLedger?{bank:bankLedger}:{}),...(indoor?{greenhouse:indoor}:{}),...(observation?{museumSeaStarObservation:observation}:{}),...(parcel?{produceParcel:parcel}:{}),...(winter.completed?{winterResidentEvent:winter}:{}),...(construction?{lodgeConstruction:construction}:{}),...(stay?{lodgeStay:stay}:{}),...(stayHistory?.length?{lodgeStayHistory:stayHistory}:{}),...(souvenir?{lodgeSouvenir:souvenir}:{}),...(bookmark?{lodgeBookmark:bookmark}:{}),...(highlandRamp?{highlandRamp}:{}),...(highlands?.length?{raisedTerrain:highlands}:{}),...(ponds?.length?{customPonds:ponds}:{}),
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
    const districtLayout=parseDistrictLayout(d.districtLayout);
    const readPlan=parseFacilityConstruction(d.facilityConstruction);
    const tutorial=parseConstructionTutorial(d.constructionTutorial);
    if(d.constructionTutorial!==undefined&&(!tutorial||!readPlan))return null;
    if(d.facilityConstruction!==undefined&&(!readPlan||!readPlan.legacy&&d.districtLayout!==undefined))return null;
    // Saves from before walk-in facilities didn't author an east layout. Don't
    // auto-install the entire new catalogue for them, but keep services with records.
    const hasLegacyLayout=['districtLayout','campusSite','parkSite','windHallSite','retailSite','tailorSite','cinemaSite','weatherLabSite'].some(k=>Object.hasOwn(d,k));
    const priorServices={
      'facility-greenhouse':'greenhouse','facility-bakery':'bakery','facility-lunch':'lunchReceipt','facility-bank':'bank',
      'facility-cafe':'cafe','facility-library':'library','facility-sky':'skyLedger',
    } as const;
    const retained=Object.entries(priorServices).flatMap(([id,field])=>d[field]!==undefined?[id]:[]);
    const facilityConstruction=readPlan??(!hasLegacyLayout&&getIslandBeforeCampus({seed,shopLayout}).civicCauseway?.length?
      parseFacilityConstruction({version:1,revision:0,lots:{},...(retained.length?{retained}:{})}):undefined);
    if(facilityConstruction&&!readPlan){
      // These sites belong to the legacy projection and are unused by this plan.
      for(const k of ['campusSite','parkSite','windHallSite','retailSite','tailorSite','cinemaSite','weatherLabSite'])d[k]='deferred';
    }
    if(d.districtLayout!==undefined&&!districtLayout)return null;
    const savedPosition={x:d.position.x as number,z:d.position.z as number};
    const campusSite=chooseCampusSite({seed,shopLayout,districtLayout},d,savedPosition);
    if(campusSite===null)return null;
    const campusLedger=parseCampusLedger(d.campusLedger);
    if(d.campusLedger!==undefined&&!campusLedger)return null;
    const parkSite=chooseParkSite({seed,shopLayout,districtLayout,campusSite},d,savedPosition);
    if(parkSite===null)return null;
    const windHallSite=chooseWindHallSite({seed,shopLayout,districtLayout,campusSite,parkSite},d,savedPosition);
    if(windHallSite===null)return null;
    const retailSite=chooseRetailSite({seed,shopLayout,districtLayout,campusSite,parkSite,windHallSite},d,savedPosition);
    if(retailSite===null||d.retailRevision!==undefined&&!validRetailRevision(d.retailRevision))return null;
    const islandCare=parseIslandCare(d.islandCare);
    if(d.islandCare!==undefined&&!islandCare)return null;
    const parkLedger=parseParkLedger(d.parkLedger);
    if(d.parkLedger!==undefined&&!parkLedger)return null;
    const chosenTailor=chooseTailorSite({seed,shopLayout,districtLayout,campusSite,parkSite,windHallSite,retailSite},d,savedPosition);
    if(chosenTailor===null)return null;
    const tailorSite=chosenTailor,wardrobe=parseWardrobe(d.wardrobe);
    const cinemaSite=chooseCinemaSite({seed,shopLayout,districtLayout,campusSite,parkSite,windHallSite,retailSite,tailorSite},d,savedPosition),cinemaLog=parseCinemaLog(d.cinemaLog);
    if(cinemaSite===null||d.cinemaLog!==undefined&&!cinemaLog)return null;
    const weatherLabSite=chooseWeatherLabSite({seed,shopLayout,districtLayout,campusSite,parkSite,windHallSite,retailSite,tailorSite,cinemaSite},d,savedPosition),weatherLabLog=parseWeatherLabLog(d.weatherLabLog);
    if(weatherLabSite===null||d.weatherLabLog!==undefined&&!weatherLabLog)return null;
    const salon=readSalonStyle(d.salonStyle);
    if(d.salonStyle!==undefined&&!salon)return null;
    const outfit=readClothesWardrobe(d.clothesWardrobe);
    if(d.clothesWardrobe!==undefined&&!outfit)return null;
    const hotelRecord=readIslandHotel(d.hotel);
    if(d.hotel!==undefined&&!hotelRecord)return null;
    const resort=readResortAlbum(d.resortAlbum);
    if(d.resortAlbum!==undefined&&!resort)return null;
    const receipt=readSuperReceipt(d.superReceipt);
    if(d.superReceipt!==undefined&&(!receipt||!validRetailRevision(d.retailRevision)||receipt.revision>d.retailRevision))return null;
    const fair=readFairAlbum(d.fairAlbum);
    if(d.fairAlbum!==undefined&&!fair)return null;
    const air=readAirPassport(d.airPassport);
    if(d.airPassport!==undefined&&!air)return null;
    const town=readTownJournal(d.townJournal);
    if(d.townJournal!==undefined&&!town)return null;
    const spring=readSpringJournal(d.springJournal);
    if(d.springJournal!==undefined&&!spring)return null;
    const camp=readCampJournal(d.campJournal);
    if(d.campJournal!==undefined&&!camp)return null;
    const worldChoice={seed,shopLayout,districtLayout,campusSite,parkSite,windHallSite,retailSite,tailorSite,cinemaSite,weatherLabSite,facilityConstruction};
    if(facilityConstruction&&legacyPlanConflicts(worldChoice,facilityConstruction))return null;
    const initialWorld=getIslandForState(worldChoice);
    const homeSite=d.homeSite;
    const chosenHome=object(homeSite)?safeInitialHomeCells(islandFoundingLayout(seed,shopLayout)).find(p=>p.x===homeSite.x&&p.z===homeSite.z):undefined;
    if(homeSite!==undefined&&!chosenHome)return null;
    const world=withIslandHomeSite(initialWorld,chosenHome),validIds=new Set(world.entities.filter(e=>e.item).map(e=>e.id));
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
    if(object(d.seaDays))for(const tile of world.civicCauseway??[]){
      const id=key(tile),n=d.seaDays[id];
      if(count(n,100_000)&&(n as number)>0)seaDays[id]=n as number;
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
    const plantDonations=donationFlags(d.plantDonations,CROP_IDS);
    const fishDonations=donationFlags(d.fishDonations,FISH_IDS);
    const insectDonations=donationFlags(d.insectDonations,INSECT_IDS);
    const seaDonations=donationFlags(d.seaDonations,SEA_IDS);
    const farmStarterClaimed=d.farmStarterClaimed===true;
    const skyLedger=parseSkyLedger(d.skyLedger);
    if(d.skyLedger!==undefined&&!skyLedger)return null;
    const library=parseIslandLibrary(d.library),museumArt=parseMuseumArt(d.museumArt);
    if(d.library!==undefined&&!library||d.museumArt!==undefined&&!museumArt)return null;
    const windHall=parseWindHallLedger(d.windHall);if(d.windHall!==undefined&&!windHall)return null;
    const hometown=parseHometownLog(d.hometown);
    if(d.hometown!==undefined&&!hometown)return null;
    const spaceLog=parseSpaceLog(d.spaceLog);
    if(d.spaceLog!==undefined&&!spaceLog)return null;
    const dinoLedger=parseDinoLedger(d.dinoLedger);
    if(d.dinoLedger!==undefined&&!dinoLedger)return null;
    const recipeJournal=parseRecipeJournal(d.recipeJournal);
    if(d.recipeJournal!==undefined&&!recipeJournal)return null;
    const lunchReceipt=parseIslandLunchReceipt(d.lunchReceipt);
    if(d.lunchReceipt!==undefined&&!lunchReceipt)return null;
    const pantryRevision=parsePantryRevision(d.pantryRevision);
    if(d.pantryRevision!==undefined&&!pantryRevision)return null;
    const deepSeaLog=parseDeepSeaLog(d.deepSeaLog);
    if(d.deepSeaLog!==undefined&&!deepSeaLog)return null;
    const islandHistory=parseIslandHistory(d.islandHistory);
    if(d.islandHistory!==undefined&&!islandHistory)return null;
    const geology=parseGeology(d.geology);
    if(d.geology!==undefined&&!geology)return null;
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
      residentErrands[id]=parseResidentErrandRecord(day,{completed:entry.completed,activity:entry.activity});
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
    if(districtLayout&&Object.keys(districtLayout.sites).some(id=>{
      const f=world.entities.find(e=>e.id===id);
      return !!f&&authoredFacilityCells(d,savedPosition).has(key(f));
    }))return null;
    const customBridges=parseIslandBridges(world,d.customBridges,customPaths);
    const pathInlays=parsePathInlays(d.pathInlays,customPaths);
    const avatar=islandAvatar(d.avatar);
    const energy=readIslandEnergy(d.energy);
    const position=canWalk(getIslandTraversal({seed,shopLayout,districtLayout,campusSite,parkSite,windHallSite,retailSite,tailorSite,cinemaSite,weatherLabSite,facilityConstruction,customBridges}),savedPosition)?savedPosition:{...world.spawn};
    if((districtLayout||facilityConstruction)&&position!==savedPosition)return null;
    const state:IslandState={seed,name:safeText(d.name,'こもれび島',24),playerName:safeText(d.playerName,'プレイヤー',16),mode:d.mode,avatar,
      position,tailorSite,cinemaSite,weatherLabSite,...(validIslandCottageSaveGeneration(d.cottageSaveGeneration)?{cottageSaveGeneration:d.cottageSaveGeneration}:{}),...(tutorial?{constructionTutorial:tutorial}:{}),...(chosenHome?{homeSite:chosenHome}:{}),...(salon?{salonStyle:salon}:{}),...(outfit?{clothesWardrobe:outfit}:{}),...(hotelRecord?{hotel:hotelRecord}:{}),...(resort?{resortAlbum:resort}:{}),...(receipt?{superReceipt:receipt}:{}),...(fair?{fairAlbum:fair}:{}),...(camp?{campJournal:camp}:{}),...(spring?{springJournal:spring}:{}),...(town?{townJournal:town}:{}),...(air?{airPassport:air}:{}),...(facilityConstruction?{facilityConstruction}:{}),...(weatherLabLog?{weatherLabLog}:{}),...(cinemaLog?{cinemaLog}:{}),...(wardrobe?{wardrobe}:{}),...(islandCare?{islandCare}:{}),...(parkSite?{parkSite}:{}),...(windHallSite?{windHallSite}:{}),...(retailSite?{retailSite}:{}),...(validRetailRevision(d.retailRevision)?{retailRevision:d.retailRevision}:{}),...(windHall?{windHall}:{}),...(parkLedger?{parkLedger}:{}),...(campusSite?{campusSite}:{}),...(campusLedger?{campusLedger}:{}),...(dinoLedger?{dinoLedger}:{}),...(hometown?{hometown}:{}),...(spaceLog?{spaceLog}:{}),...(districtLayout?{districtLayout}:{}),...(skyLedger?{skyLedger}:{}),...(library?{library}:{}),...(museumArt?{museumArt}:{}),...(shopLayout?{shopLayout}:{}),inventory,coins:d.coins as number,energy,...(bank?{bank}:{}),...(cafe?{cafe}:{}),...(orchard?{orchard}:{}),...(flowerGarden?{flowerGarden}:{}),...(consultation?{consultation}:{}),...(bakery?{bakery}:{}),...(geology?{geology}:{}),...(islandHistory?{islandHistory}:{}),...(deepSeaLog?{deepSeaLog}:{}),...(pantryRevision?{pantryRevision}:{}),...(lunchReceipt?{lunchReceipt}:{}),...(recipeJournal?{recipeJournal}:{}),clockMinutes:d.clockMinutes,createdAt:d.createdAt as number,gathered,fishLog,insectLog,insectDays,seaLog,seaDays,fossilLog,fossilDays,fossilQueue,fossilDonations,fishDonations,insectDonations,seaDonations,...(Object.keys(plantDonations).length?{plantDonations}:{}),farmStarterClaimed,farmPlants,farmWatered,farmDay,...(greenhouse?{greenhouse}:{}),friendships,friendshipDay,homeFurnishings,homeLevel,residentErrands,residentErrandDay,residentMail,residentMailDay,customPaths,...(pathInlays?{pathInlays}:{}),customBridges,bambooExpedition:emptyBambooExpedition()};
    state.residentProgression=parseIslandResidentProgression(d.residentProgression,state);
    const workshop=parseWorkshopLedger(d.workshopLessons);
    if(workshop)state.workshopLessons=workshop;
    const missionLedger=parseIslandMissionLedger(d.learningMissions);
    if(missionLedger)state.learningMissions=missionLedger;
    const observation=normalizeSeaStarObservation(d.museumSeaStarObservation,seaDonations.seaStar===true);
    if(observation)state.museumSeaStarObservation=observation;
    const ledger=parseIslandSeasonalLedger(d.seasonalPickups,world);
    if(ledger){
      const day=getConditions(state).day;
      state.seasonalPickups=ledger.day>=day?ledger:{day,collected:[]};
    }
    const parcel=parseProduceParcel(d.produceParcel);
    if(parcel)state.produceParcel=parcel;
    const festivals=parseFestivalLedger(d.festivalJournal);
    if(festivals)state.festivalJournal=festivals;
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
    const voyages=readVoyages(d.voyages,finalState);
    if(voyages)Object.assign(finalState,{voyages,...(voyages.active?{position:voyages.active.home}:{})});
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
      const candidate=customChannel?{...terrain,customChannel,...(customWaterfall?{customWaterfall}:{})}:terrain;
      return (facilityConstruction||districtLayout&&Object.keys(districtLayout.sites).length)&&districtLayoutIssue(candidate)?null:candidate;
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
