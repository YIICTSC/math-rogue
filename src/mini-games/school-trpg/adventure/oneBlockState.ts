import { validCharacter, type Character } from './state';
import {heroVoiceFor,sameFrontierHeroVoice,validFrontierHeroVoice,type FrontierHeroVoice} from './heroVoiceSettings';
import type { Text } from './content';
import { SCHOOL_ONE_BLOCK_SAVE_KEY } from '../schoolTrpgSave';
import {freshArchitecture,buildArchitecture,validArchitecture,connectedArchitecture,normalizeHomes,openCrossedDoors,accessibleNeighbors,islandNear,hasHome,type Architecture,type ArchitectureAction} from './oneBlockArchitecture';
import { freshMarket,marketTransition,validMarket,type MarketAction,type IslandMarket } from './oneBlockMarket';
import { defend,validDefense,type IslandDefense,type DefenseReceipt,type DefenseAction } from './oneBlockDefense';
import {archiveSurvey,receiptSurveyMask,surveyDone,travelTicketCost,validSurvey,type IslandSurvey} from './oneBlockSurvey';
import { LANDING, SUPPLY_PRIORITIES, type SupplyPriority, TRAVEL_REGIONS, TICKET_RECIPES, TICKET_LIMIT, RECEIPT_LIMIT, expeditionMove, expeditionCollect, tripCargo, validTrip, validReceipt, type TravelRegion, type SkyTrip, type ExpeditionReceipt, type TicketMaterial } from './oneBlockExpedition';

/** Standalone island records: the ordinary adventure's save and inventory are never modified. */
export const ONE_BLOCK_KEY = SCHOOL_ONE_BLOCK_SAVE_KEY;
export const CORE = '0,0';
export const RADIUS = 8;
export const MAX_ENERGY = 8;
export const MATERIALS = ['soil', 'wood', 'stone', 'plank', 'seed', 'grain'] as const;
export type Material = typeof MATERIALS[number];
export type Stock = Record<Material, number>;
export type Tile = { surface: 'soil' | 'plank'; fixture?: 'workbench' | 'chest' | 'garden' | 'bed' | 'skyshop' | 'dock' | 'lookout' | 'oven' | 'composter' | 'freightpost' | 'canteen' | 'ceramics' | 'coop' | 'inn' | 'orchard'; readyAt?: number; fertilized?:true; watered?:true };
export type OneBlock = {
  schema: 'frontier-one-block'; version: 6; id: string; revision: number; character: Character;
  time: number; energy: number; gathers: number; crops: number; stock: Stock; tiles: Record<string, Tile>;
  player: string; facing: number; improvedTool: boolean; studyDay?: number; log: Text;
  residents: Partial<Record<ResidentId, IslandResident>>;
  defenseSerial:number;defenseWins:number;defenseNextDay:number;activeDefense:IslandDefense|null;lastDefense:DefenseReceipt|null;
  market:IslandMarket;architecture:Architecture; workshop?:Partial<Record<WorkshopUpgrade,true>>;surveys?:IslandSurvey;
  provisions?:{stored:number;baked:number;shared:number};
  pantryPolicy?:'supper-first';
  bakery?:{openedAt:number;shipped:number;used:number;receipts:BakeryReceipt[];staffed?:{day:number;batches:number;resident:ResidentId}};
  ceramics?:{builtAt:number;batches:number;startedDay?:number;readyAt?:number;stored:number;made:number;shipped:number;lastShipment?:{day:number;region:TravelRegion};pantry?:true};
  cistern?:{builtAt:number;started:number;stored:number;used:number;lastDay?:number;readyAt?:number};
  orchard?:{builtAt:number;started:number;stored:number;pressed:number;lastDay?:number;readyAt?:number;parcels?:{sent:number;lastStay:number;lastDay:number;lastRegion:TravelRegion};nursery?:{builtAt:number;started:number;collected:number;lastDay?:number;worker?:ResidentId;readyAt?:number}};
  freightPacts?:Partial<Record<TravelRegion,{sentAt:number;worker:ResidentId;completedAt?:number}>>;
  seedContract?:{completed:number;shipments:number;lastBatch:number;lastDay:number;active?:TravelRegion;lastRegion?:TravelRegion};
  inn?:{builtAt:number;stays:number;meals:number;lastDay?:number;servedRegions?:TravelRegion[];prepaidStays?:number;pending?:{region:TravelRegion;host:ResidentId;readyAt:number;prepaid?:true};lastReceipt?:{region:TravelRegion;host:ResidentId;day:number}};
  coop?:{builtAt:number;fed:number;stored:number;cooked:number;lastDay?:number;readyAt?:number};
  canteen?:{builtAt:number;meals:number;shared:number;redeemed?:number;last?:{day:number;guests:ResidentId[];used:ResidentId[]}};
  compost?:{residue:number;stored:number;readyAt?:number;made:number;used:number};
  freight?:{sent:number;delivered:number;expanded?:true;pending?:{region:TravelRegion;readyAt:number;loads?:2}};
  tickets:number;tripSerial:number;successfulTrips:number;activeTrip:SkyTrip|null;receipts:ExpeditionReceipt[];
};
export type IslandAction = DefenseAction | MarketAction | ArchitectureAction
  | {type:'hero-voice';voice:FrontierHeroVoice;revision:number}
  | { type: 'move' | 'walk' | 'approach'; cell: string }
  | { type:'workshop-upgrade'; upgrade:WorkshopUpgrade }
  | { type:'ticket'; material:TicketMaterial }
  | { type:'depart'; region:TravelRegion; priority?:SupplyPriority }
  | { type:'expedition-move'; cell:number }
  | { type:'expedition-collect' | 'expedition-return' }
  | { type: 'invite' | 'talk' | 'gift'; id: ResidentId }
  | { type: 'commission'; id: ResidentId; job: IslandJob; cell?: string; provision?:boolean }
  | { type:'work-plan'; id:ResidentId; payment:ResidentWorkPlan|'off' }
  | { type: 'lesson'; correct: number }
  | { type: 'gather-many' }
  | { type: 'gather' | 'rest' | 'eat' | 'make-planks' | 'make-tool' | 'bake-provisions' | 'eat-provision' | 'start-compost' | 'collect-compost' | 'freight-collect' }
  | {type:'freight-send';region:TravelRegion;loads?:1|2}
  | {type:'freight-expand'}
  | {type:'ceramics-start'|'ceramics-collect'|'ceramics-pantry'}
  | {type:'inn-host';region:TravelRegion;id:ResidentId}
  | {type:'inn-collect'|'inn-parcel'}
  | {type:'orchard-grow'|'orchard-harvest'|'orchard-press'|'nursery-build'|'nursery-collect'}
  | {type:'nursery-start';id:ResidentId}
  | {type:'seed-contract';region:TravelRegion}
  | {type:'freight-pact-send';region:TravelRegion;id:ResidentId}
  | {type:'freight-pact-collect';region:TravelRegion}
  | {type:'coop-feed'|'coop-collect'|'coop-cook'}
  | {type:'cistern-build'|'cistern-start'|'cistern-collect'}
  | {type:'water-garden';cell:string}
  | {type:'ceramics-sell';region:TravelRegion}
  | {type:'community-meal'}
  | {type:'pantry-policy';policy:'free'|'supper-first';revision:number}
  | {type:'bakery-open'}
  | {type:'bakery-sell';region:TravelRegion}
  | { type: 'floor'; cell: string; surface: Tile['surface'] }
  | { type: 'fixture'; cell: string; fixture: NonNullable<Tile['fixture']> }
  | { type: 'plant' | 'harvest' | 'fertilize'; cell: string };

export const MATERIAL_NAMES: Record<Material, Text> = {
  soil: ['土', 'Soil', 'つち'], wood: ['木材', 'Wood', 'もくざい'], stone: ['石材', 'Stone', 'いし'],
  plank: ['板材', 'Boards', 'いたざい'], seed: ['種', 'Seeds', 'たね'], grain: ['穀物', 'Grain', 'こくもつ'],
};
export const FIXTURE_NAMES: Record<NonNullable<Tile['fixture']>, Text> = {
  workbench: ['作業台', 'Workbench', 'さぎょうだい'], chest: ['収納箱', 'Storage chest', 'しゅうのうばこ'],
  garden: ['菜園', 'Garden', 'さいえん'], bed: ['住人用の寝床', 'Resident bed', 'じゅうにんの ねどこ'],
  skyshop:['航路工房','Sky navigation workshop','こうろ こうぼう'],dock:['空の発着桟橋','Sky landing pier','そらの はっちゃくさんばし'],lookout:['星核の警戒灯','Watch beacon','ほしの けいかいとう'],oven:['共同のパン窯','Community oven','きょうどうの パンがま'],composter:['落ち葉の堆肥箱','Crop compost bin','たいひばこ'],freightpost:['空の貨物便受付','Sky freight depot','そらの かもつびん うけつけ'],canteen:['共同食堂','Community kitchen','きょうどう しょくどう'],ceramics:['陶器工房','Ceramics studio','とうき こうぼう'],coop:['空の鶏小屋','Sky henhouse','そらの にわとりごや'],inn:['雲上のおもてなし宿','Cloudtop guesthouse','くもかみの やど'],orchard:['果樹園の圧搾台','Orchard fruit press','かじゅえんの あっさくだい'],
};
export const FIXTURE_COST: Record<NonNullable<Tile['fixture']>, Partial<Stock>> = {
  workbench: {wood: 3, stone: 2}, chest: {plank: 2, wood: 1}, garden: {soil: 1, wood: 1}, bed: {plank:2,wood:1,stone:1}, skyshop:{plank:2,wood:2,stone:2}, dock:{plank:2,wood:1,stone:2},lookout:{plank:2,stone:2},oven:{stone:5,plank:2,wood:2},composter:{stone:2,plank:3,wood:1},freightpost:{plank:3,stone:3,wood:2},canteen:{plank:4,stone:3,wood:3},ceramics:{plank:4,stone:5,wood:2},coop:{plank:4,wood:2,stone:2,grain:2},inn:{plank:4,wood:3,stone:3},orchard:{plank:4,wood:3,stone:2,soil:2},
};
// Permanent, independent island upgrades. Old v6 saves without the field retain
// the original production rates. The region unlock requires real delivered cargo.
export const WORKSHOP_UPGRADES={
 mill:{name:['木工の精密治具','Precision woodworking jig','もっこうの せいみつ じぐ'] as Text,region:'grove',cost:{stone:4,plank:3},effect:['木材1→板材3枚（自分で加工）','One wood → three boards (manual crafting)','もくざい1→いた3まい（じぶんで つくる）'] as Text},
 irrigation:{name:['菜園の給水設備','Garden irrigation system','さいえんの きゅうすい せつび'] as Text,region:'coast',cost:{wood:2,stone:3,grain:2},effect:['自分で種まきした菜園の成長が4時間→2時間','Manual planting grows in 2 hours instead of 4','じぶんで まいた たねが 4じかん→2じかんで そだつ'] as Text},
} as const;
export type WorkshopUpgrade=keyof typeof WORKSHOP_UPGRADES;
export const boardYield=(s:OneBlock)=>s.workshop?.mill?3:2;
export const gardenHours=(s:OneBlock)=>s.workshop?.irrigation?2:4;
// The oven is physical, not a menu upgrade. Only an established island with a
// housed, trusted resident can build it, and every batch consumes supplies.
export const PROVISION_CAP=12;
export const PANTRY_CAP=18;
export const provisionCapacity=(s:OneBlock)=>s.ceramics?.pantry===true?PANTRY_CAP:PROVISION_CAP;
export const PROVISION_RECIPE={grain:2,wood:1} as const;
export const emptyProvisions=()=>({stored:0,baked:0,shared:0});
export const canBuildOven=(s:OneBlock)=>s.crops>0&&s.market.known.includes('coast')&&Object.values(s.residents).some(r=>r.joinedAt!==undefined&&r.trust>=3&&hasHome(s,r.bed));
// A separate made-to-order bakery business: finished provisions rather than
// unprocessed local materials. At most one delivery per island day, across all
// regions, with actual packing material, limited output capacity and a receipt.
export const BAKERY_LICENSE={tiles:20,regions:2,trades:2,baked:9,cost:{stone:4,plank:3,wood:2},hours:2} as const;
export const BAKERY_ORDERS:Record<TravelRegion,{provisions:number;boards:number;reward:Partial<Stock>}>={
  grove:{provisions:3,boards:1,reward:{wood:7,seed:2}},
  coast:{provisions:3,boards:1,reward:{soil:8,grain:2}},
  alpine:{provisions:4,boards:1,reward:{stone:8,wood:1}},
};
export type BakeryReceipt={serial:number;day:number;region:TravelRegion};
export const BAKERY_RECEIPT_CAP=8;
export function bakeryConditions(s:OneBlock) {
  return {tiles:Object.keys(s.tiles).length>=BAKERY_LICENSE.tiles,
    regions:s.market.known.length>=BAKERY_LICENSE.regions,trades:s.market.trades>=BAKERY_LICENSE.trades,
    baked:(s.provisions?.baked??0)>=BAKERY_LICENSE.baked,
    resident:Object.values(s.residents).some(r=>r.joinedAt!==undefined&&r.trust>=3&&hasHome(s,r.bed)),
    oven:hasFixture(s,'oven')&&hasFixture(s,'dock')};
}
export const bakerySoldToday=(s:OneBlock)=>s.bakery?.receipts.at(-1)?.day===islandDay(s);
export const CANTEEN_TILES=22;
export const canBuildCanteen=(s:OneBlock)=>!!s.bakery?.staffed&&s.bakery.shipped>0&&Object.keys(s.tiles).length>=CANTEEN_TILES;
export const mealServedToday=(s:OneBlock)=>s.canteen?.last?.day===islandDay(s);
export const mealPrepaid=(s:OneBlock,id:ResidentId)=>s.canteen?.last?.day===islandDay(s)-1&&s.canteen.last.guests.includes(id)&&!s.canteen.last.used.includes(id);
export const CERAMIC_TILES=24,CERAMIC_CAP=8,CERAMIC_HOURS=3;
export const CERAMIC_RECIPE={soil:2,stone:1,wood:1} as const;
export const INN_TILES=28,INN_HOURS=3;
export const INN_REWARDS:Record<TravelRegion,Partial<Stock>>={grove:{wood:4,seed:2},coast:{grain:3,soil:3},alpine:{stone:5}};
export const canBuildInn=(s:OneBlock)=>(s.coop?.cooked??0)>0&&Object.keys(s.tiles).length>=INN_TILES&&hasFixture(s,'dock');
export const innRegions=(s:OneBlock):TravelRegion[]=>s.inn?.servedRegions??(s.inn?.lastReceipt?[s.inn.lastReceipt.region]:[]);
export const innServedToday=(s:OneBlock)=>s.inn?.lastDay===islandDay(s);
export const innMealCost=(s:OneBlock,id:ResidentId)=>1+Number(!mealPrepaid(s,id));
export const innHosts=(s:OneBlock)=>RESIDENT_IDS.filter(id=>{const r=s.residents[id];return !!r&&r.joinedAt!==undefined&&r.trust>=3&&!!reachableResidentFacility(s,r,'inn');});
export const ORCHARD_TILES=30,FRUIT_CAP=6,FRUIT_BATCH=3,FRUIT_HOURS=8;
export const canBuildOrchard=(s:OneBlock)=>innRegions(s).length>=2&&Object.keys(s.tiles).length>=ORCHARD_TILES&&!!s.cistern;
// Each completed stay supplies one unique letter of introduction. A regional
// souvenir parcel combines the orchard, ceramic studio and guesthouse.
export const PARCEL_REWARDS:Record<TravelRegion,Partial<Stock>>={grove:{wood:5,seed:2},coast:{soil:6,grain:3},alpine:{stone:6,wood:1}};
export const parcelAvailable=(s:OneBlock)=>!!s.orchard&&!!s.inn?.lastReceipt&&!s.inn.pending&&(s.orchard.parcels?.lastStay??0)<s.inn.stays&&s.orchard.parcels?.lastDay!==islandDay(s);
export const NURSERY_COST={plank:2,stone:2} as const;
export const NURSERY_HOURS=4,NURSERY_SEEDS=4;
export const canBuildNursery=(s:OneBlock)=>!!s.orchard?.parcels?.sent&&!!s.cistern;
export const nurseryWorkers=(s:OneBlock)=>RESIDENT_IDS.filter(id=>{const r=s.residents[id];return !!r&&r.joinedAt!==undefined&&r.trust>=3&&!!reachableResidentFacility(s,r,'orchard');});
export const nurseryStartedToday=(s:OneBlock)=>s.orchard?.nursery?.lastDay===islandDay(s);
// Repeatable two-delivery regional contracts. Each shipment needs a separate
// completed resident nursery batch and a separate island day.
export const SEED_CONTRACT_COST={seed:3,plank:1} as const;
export const SEED_CONTRACT_REWARDS:Record<TravelRegion,Partial<Stock>>={grove:{wood:7,soil:3},coast:{grain:8,soil:4},alpine:{stone:7,wood:3}};
export const seedContractBatchAvailable=(s:OneBlock)=>(s.orchard?.nursery?.collected??0)>(s.seedContract?.lastBatch??0);
export const seedContractSentToday=(s:OneBlock)=>s.seedContract?.lastDay===islandDay(s);
export const orchardStartedToday=(s:OneBlock)=>s.orchard?.lastDay===islandDay(s);
export const COOP_TILES=26,EGG_CAP=6,EGGS_PER_BATCH=3,COOP_HOURS=6;
export const canBuildCoop=(s:OneBlock)=>!!s.cistern&&s.cistern.used>0&&Object.keys(s.tiles).length>=COOP_TILES&&hasFixture(s,'oven');
export const coopFedToday=(s:OneBlock)=>s.coop?.lastDay===islandDay(s);
export const CISTERN_COST={jars:2,boards:3,stone:2} as const;
export const WATER_CAP=6,WATER_BATCH=3,WATER_HOURS=3;
export const waterStartedToday=(s:OneBlock)=>s.cistern?.lastDay===islandDay(s);
export const PANTRY_COST={jars:4,boards:2,hours:2} as const;
export const CERAMIC_ORDERS:Record<TravelRegion,Partial<Stock>>={grove:{wood:4,grain:1},coast:{grain:3,seed:2},alpine:{stone:5,wood:1}};
export const canBuildCeramics=(s:OneBlock)=>!!s.canteen?.meals&&(s.canteen.redeemed??s.canteen.last?.used.length??0)>0&&Object.keys(s.tiles).length>=CERAMIC_TILES;
export const ceramicStartedToday=(s:OneBlock)=>s.ceramics?.startedDay===islandDay(s);
export const ceramicSoldToday=(s:OneBlock)=>s.ceramics?.lastShipment?.day===islandDay(s);



// Crop residue is a separate renewable by-product, starting at zero when
// the composter is built. Fertilizer is charged upon application, not harvest.
export const RESIDUE_CAP=12,COMPOST_CAP=8,COMPOST_SEASON=4;
export const canBuildComposter=(s:OneBlock)=>s.crops>=3&&s.market.known.includes('grove')&&s.residents.koharu?.joinedAt!==undefined&&hasHome(s,s.residents.koharu.bed)&&s.residents.koharu.workCount>0;
export const freshCompost=()=>({residue:0,stored:0,made:0,used:0});
function harvestResidue(s:OneBlock,tile:Tile):number{
  const boosted=(tile.fertilized===true?2:0)+(tile.watered===true?1:0);
  if(s.compost)s.compost.residue=Math.min(RESIDUE_CAP,s.compost.residue+2);
  delete tile.fertilized;delete tile.watered;
  return boosted;
}
// Freight is an independent asynchronous route, not a player expedition.
// A paid shipment remains deliverable indefinitely, and waits when storage is full.
export const FREIGHT_CARGO:Record<TravelRegion,Partial<Stock>>={
  grove:{wood:6,seed:2},coast:{soil:8,grain:2},alpine:{stone:7,wood:1},
};
// Optional late-island investment: one extra cargo slot, but every load still pays
// one full ticket, board and provision. Existing v6 shipments are single loads.
export const FREIGHT_EXPANSION={tiles:25,delivered:2,cost:{stone:10,plank:6,grain:4},hours:3} as const;
export const freightCargo=(region:TravelRegion,loads:1|2=1):Partial<Stock>=>Object.fromEntries(Object.entries(FREIGHT_CARGO[region]).map(([k,v])=>[k,v*loads])) as Partial<Stock>;
// A completed trade pact permanently speeds up freight to that region. The
// original prices, quantity, and pending arrivals are untouched.
export const FREIGHT_PACT_HOURS=6;
export const freightPactCount=(s:OneBlock)=>Object.keys(s.freightPacts??{}).length;
export const freightPactCompleted=(s:OneBlock,region:TravelRegion)=>s.freightPacts?.[region]?.completedAt!==undefined;
export const freightPactWorkers=(s:OneBlock)=>RESIDENT_IDS.filter(id=>{const r=s.residents[id];return !!r&&r.joinedAt!==undefined&&r.trust>=3&&!!reachableResidentFacility(s,r,'dock');});
export const freightHours=(s:OneBlock,region:TravelRegion)=>(surveyDone(s,region)?4:6)-(freightPactCompleted(s,region)?2:0);
export const canBuildFreightpost=(s:OneBlock)=>Object.keys(s.tiles).length>=20&&hasFixture(s,'oven')&&s.defenseWins>0&&s.market.trades>0&&Object.values(s.residents).some(r=>r.joinedAt!==undefined&&r.trust>=3&&hasHome(s,r.bed));
export const TOOL_COST: Partial<Stock> = {wood: 2, stone: 3};
export const coord = (x: number, y: number) => `${x},${y}`;
export const xy = (cell: string) => cell.split(',').map(Number) as [number, number];
export const bounded = (cell: string) => {
  if (typeof cell !== 'string' || !/^-?\d+,-?\d+$/.test(cell)) return false;
  const [x,y] = xy(cell);
  return coord(x,y) === cell && Math.abs(x) <= RADIUS && Math.abs(y) <= RADIUS;
};
// East, south, west, north (matches the four quarter-view walking frames below).
export const neighbors = (cell: string) => {
  const [x,y] = xy(cell);
  return [coord(x+1,y),coord(x,y+1),coord(x-1,y),coord(x,y-1)];
};
export const near = (a: string, b: string) => a === b || neighbors(a).includes(b);
export const hasFixture = (s: OneBlock, fixture: Tile['fixture']) => Object.values(s.tiles).some(tile => tile.fixture === fixture);
export const nearFixture = (s: OneBlock, fixture: Tile['fixture']) => Object.entries(s.tiles).some(([cell,tile]) => tile.fixture === fixture && islandNear(s,cell,s.player));
export const frontierCells = (s: OneBlock): string[] => [...new Set(Object.keys(s.tiles).flatMap(neighbors))].filter(c => bounded(c) && !s.tiles[c]);
export const canAfford = (s: OneBlock, cost: Partial<Stock>) => MATERIALS.every(key => s.stock[key] >= (cost[key] ?? 0));
export const tileLimit = (s: OneBlock) => hasFixture(s,'workbench') ? (s.crops > 0 ? 289 : 49) : 9;
export const stockLimit = (s: OneBlock) => hasFixture(s,'chest') ? 999 : 60;
export const ISLAND_RESIDENTS = {
  koharu: {name:['コハル','Koharu','コハル'] as Text,role:['空の園芸家','Sky gardener','そらの えんげいか'] as Text,portrait:'f3',alt:'f4',tileCount:8,job:'garden' as const},
  sora: {name:['ソラ','Sora','ソラ'] as Text,role:['空の木工職人','Sky carpenter','そらの もっこうしょくにん'] as Text,portrait:'m4',alt:'m5',tileCount:16,job:'boards' as const},
};
export type ResidentId = keyof typeof ISLAND_RESIDENTS;
const RESIDENT_TALK:Record<ResidentId,Text[]>={
  koharu:[
    ['コハル「空の島にも根を張れるんだね。ここで育つ植物が楽しみ！」','Koharu: Even a sky island can grow roots. I cannot wait to see the plants!','コハル「そらの しまにも ねを はれるね。たのしみ！」'],
    ['コハル「星核の光を浴びた種、元気そう。私も菜園を手伝うよ。」','Koharu: Seeds in the core’s light look lively. I can help in the garden.','コハル「たねが げんき！さいえんを てつだうね。」'],
  ],
  sora:[
    ['ソラ「空の風を読むと板の組み方も変わる。面白い島だな。」','Sora: The sky winds change how I join boards. What an interesting island.','ソラ「そらの かぜで いたの くみかたも かわる。おもしろいな。」'],
    ['ソラ「道具を大切にする君なら、一緒に丈夫な足場を作れそうだ。」','Sora: You care for your tools. We could build sturdy platforms together.','ソラ「どうぐを たいせつに するね。じょうぶな あしばを つくろう。」'],
  ],
};
export const RESIDENT_IDS = Object.keys(ISLAND_RESIDENTS) as ResidentId[];
export type IslandJob = 'harvest'|'plant'|'boards'|'bake';
export type ResidentWorkPlan = 'grain'|'provision'|'bakery-grain'|'bakery-provision'|'kitchen-grain';
export const KITCHEN_PLAN:ResidentWorkPlan='kitchen-grain';
export const bakeryWorkPlan=(p:ResidentWorkPlan|undefined)=>p==='bakery-grain'||p==='bakery-provision';
export const bakeryStaffedToday=(s:OneBlock)=>s.bakery?.staffed?.day===islandDay(s);
export type IslandResident = {bed:string;joinedAt?:number;trust:number;talkDay?:number;giftDay?:number;workDay?:number;workCount:number;workPlan?:ResidentWorkPlan;automaticDay?:number};
export const residentPortrait = (s:OneBlock,id:ResidentId) => ISLAND_RESIDENTS[id].portrait===s.character.portrait?ISLAND_RESIDENTS[id].alt:ISLAND_RESIDENTS[id].portrait;
export const islandDay = (s:OneBlock) => Math.floor(s.time/24)+1;
export function walkRoute(s:OneBlock, target:string, approach=false):string[]|null {
  if (!bounded(target) || (!approach&&(!s.tiles[target]||s.tiles[target].fixture)))return null;
  const goals=approach?new Set(accessibleNeighbors(s,target).filter(c=>s.tiles[c]&&!s.tiles[c].fixture)):new Set([target]);
  if(goals.has(s.player))return [];
  const queue=[s.player],prev=new Map<string,string|null>([[s.player,null]]);
  for(const p of queue){
    for(const n of accessibleNeighbors(s,p)){
      if(!s.tiles[n]||s.tiles[n].fixture||prev.has(n))continue;
      prev.set(n,p);queue.push(n);
      if(goals.has(n)){const path:string[]=[];let at:string|null=n;while(at!==s.player&&at!==null){path.unshift(at);at=prev.get(at)??null;}return path;}
    }
  }
  return null;
}
// A resident needs a real, walkable route from the home to the oven. The
// player's own location is immaterial for an assigned shift.
export function residentBakeryOven(s:OneBlock,id:ResidentId):string|undefined {
  const r=s.residents[id];
  if(!r||r.joinedAt===undefined||r.trust<3||!hasHome(s,r.bed)||!s.bakery?.shipped)return;
  return reachableResidentFacility(s,r,'oven');
}
function residentCanApproach(s:OneBlock,r:IslandResident,cell:string){
  if(!hasHome(s,r.bed))return false;
  return accessibleNeighbors(s,r.bed).filter(c=>s.tiles[c]&&!s.tiles[c].fixture).some(player=>walkRoute({...s,player},cell,true)!==null);
}
function reachableResidentFacility(s:OneBlock,r:IslandResident,fixture:NonNullable<Tile['fixture']>):string|undefined {
  return Object.entries(s.tiles).find(([cell,tile])=>tile.fixture===fixture&&residentCanApproach(s,r,cell))?.[0];
}
export function mealGuests(s:OneBlock):ResidentId[]{
  return RESIDENT_IDS.filter(id=>{const r=s.residents[id];return !!r&&r.joinedAt!==undefined&&!!reachableResidentFacility(s,r,'canteen');});
}

/** Pantry target is a visibly planned minimum, not a lock on the shared stock.
 * Reserve the next supper for the reachable residents + player and two portions
 * for one un-prepaid guesthouse booking, if built. No passive resources. */
export function kitchenReserve(s:OneBlock){
  const guests=mealGuests(s);
  return s.canteen?guests.length+1+(s.inn?2:0):0;
}
/** Optional player-controlled business reserve. Never creates stock or restricts personal meals/production. */
export function pantryBusinessReserve(s:OneBlock){
 const guests=mealGuests(s);return s.pantryPolicy==='supper-first'&&guests.length?guests.length+1:0;
}
export function pantryBusinessAllowed(s:OneBlock,cost:number){
 return (s.provisions?.stored??0)-cost>=pantryBusinessReserve(s);
}
export function kitchenPlanAvailable(s:OneBlock,id:ResidentId){
  const r=s.residents[id];
  return !!s.canteen&&!!r&&!!residentBakeryOven(s,id)&&!!reachableResidentFacility(s,r,'canteen');
}
export type KitchenSupplyStatus='unavailable'|'stocked'|'worked'|'bake'|'harvest'|'plant'|'oven-busy'|'missing-grain'|'missing-wood'|'capacity';
export function kitchenSupply(s:OneBlock,id:ResidentId):{target:number;stored:number;status:KitchenSupplyStatus;job?:{job:IslandJob;cell:string}}{
  const target=kitchenReserve(s),stored=s.provisions?.stored??0,result={target,stored};
  const r=s.residents[id],oven=residentBakeryOven(s,id);
  if(!r||!oven||!kitchenPlanAvailable(s,id))return {...result,status:'unavailable'};
  if(stored>=target)return {...result,status:'stocked'};
  if(r.workDay===islandDay(s))return {...result,status:'worked'};
  const fee=Number(!mealPrepaid(s,id)),dayOvenBusy=bakeryStaffedToday(s);
  if(!dayOvenBusy&&s.stock.grain>=PROVISION_RECIPE.grain+fee&&s.stock.wood>=PROVISION_RECIPE.wood&&stored+3<=provisionCapacity(s))
    return {...result,status:'bake',job:{job:'bake',cell:oven}};
  // When the actual baking ingredients lack grain, Koharu can replenish the
  // upstream garden; Sora does not spend wood on unrelated board work. Both
  // still use the same resident daily slot, grain wage or prepaid supper fee.
  if(s.stock.grain<PROVISION_RECIPE.grain+fee&&id==='koharu'&&s.stock.grain>=fee){
    const gardens=Object.entries(s.tiles).filter(([cell,t])=>t.fixture==='garden'&&residentCanApproach(s,r,cell));
    const ripe=gardens.find(([,t])=>t.readyAt!==undefined&&t.readyAt<=s.time&&s.stock.grain+4+(t.fertilized?2:0)+(t.watered?1:0)-fee<=stockLimit(s)&&s.stock.seed+2<=stockLimit(s));
    if(ripe)return {...result,status:'harvest',job:{job:'harvest',cell:ripe[0]}};
    const empty=gardens.find(([,t])=>t.readyAt===undefined);
    if(empty&&s.stock.seed>0)return {...result,status:'plant',job:{job:'plant',cell:empty[0]}};
  }
  return {...result,status:dayOvenBusy?'oven-busy':s.stock.grain<PROVISION_RECIPE.grain+fee?'missing-grain':s.stock.wood<PROVISION_RECIPE.wood?'missing-wood':'capacity'};
}
export function residentRoutine(s:OneBlock,id:ResidentId){
  const r=s.residents[id];
  if(!r)return null;
  const hour=s.time%24;
  const present=hour>=6&&hour<21;
  const working=r.joinedAt!==undefined&&((hour>=8&&hour<12)||(hour>=13&&hour<17));
  const kitchen=working&&r.workPlan===KITCHEN_PLAN?kitchenSupply(s,id):undefined;
  const bakeTarget=working&&bakeryWorkPlan(r.workPlan)?residentBakeryOven(s,id):kitchen?.job?.job==='bake'?kitchen.job.cell:undefined;
  const supper=hour>=17&&present&&mealServedToday(s)&&s.canteen!.last!.guests.includes(id)?reachableResidentFacility(s,r,'canteen'):undefined;
  const hosting=s.inn?.pending?.host===id&&s.inn.pending.readyAt>s.time?reachableResidentFacility(s,r,'inn'):undefined;
  const tending=s.orchard?.nursery?.worker===id&&s.orchard.nursery.readyAt!==undefined&&s.orchard.nursery.readyAt>s.time?reachableResidentFacility(s,r,'orchard'):undefined;
  const target=hosting??tending??supper??(working?kitchen?.job?.cell??bakeTarget??Object.entries(s.tiles).find(([,tile])=>tile.fixture===(id==='koharu'?'garden':'workbench'))?.[0]:undefined);
  const findNear=(cell:string)=>accessibleNeighbors(s,cell).find(c=>s.tiles[c]&&!s.tiles[c].fixture);
  const position=present?(target?findNear(target):undefined)??findNear(r.bed)??r.bed:r.bed;
  return {position,present,working,activity:(tending?['共同育苗舎で種を育てている','Tending the community nursery','きょうどう いくびょうしゃで たねを そだてる']:hosting?['宿で接客中','Hosting a guest at the inn','やどで おきゃくさまを むかえる']:supper?['共同食堂で夕食中','Sharing supper at the kitchen','しょくどうで ゆうごはん']:!present?['寝床で休息中','Resting at home','ねどこで やすんでいる']:working?(kitchen&&!kitchen.job?['食堂の補充待ち','Waiting on kitchen supplies','しょくどうの ほじゅうまち']:bakeTarget?['パン窯で仕事中','Working at the bakery oven','パンがまで しごと']:id==='koharu'?['菜園で仕事中','Working at the garden','さいえんで しごと']:['作業台で仕事中','Working at the bench','さぎょうだいで しごと']):r.joinedAt===undefined?['移住先を探している','Looking for a home','すむところを さがしている']:['島を散策中','Strolling around the island','しまで さんぽちゅう']) as Text};
}
export function residentJobChoices(s:OneBlock,id:ResidentId):{job:IslandJob;cell?:string;label:Text}[]{
  const oven=residentBakeryOven(s,id);
  const bake=oven?[{job:'bake' as const,cell:oven,label:['保存食3つを焼く（穀物2・木材1＋お礼）','Bake 3 provisions (2 grain, 1 wood + fee)','ほぞんしょく3つ（こくもつ2・もくざい1＋おれい）'] as Text}]:[];
  if(id==='sora')return [...bake,{job:'boards',label:s.residents.sora&&hasHome(s,s.residents.sora.bed)?['板材3枚の加工','Craft three boards','いたを3まい つくる']:['板材2枚の加工','Craft two boards','いたを2まい つくる']}];
  const gardens=Object.entries(s.tiles).filter(([,t])=>t.fixture==='garden');
  const ripe=gardens.find(([,t])=>t.readyAt!==undefined&&t.readyAt<=s.time);
  const empty=gardens.find(([,t])=>t.readyAt===undefined);
  return [...bake,...(ripe?[{job:'harvest' as const,cell:ripe[0],label:['実った作物を収穫','Harvest mature crop','みのった さくもつを とる'] as Text}]:[]),...(empty?[{job:'plant' as const,cell:empty[0],label:['空の菜園に種まき','Plant an empty garden','さいえんに たねを まく'] as Text}]:[])];
}
function addArrival(s:OneBlock){
  if(s.crops===0||!hasFixture(s,'workbench'))return null;
  const beds=Object.entries(s.tiles).filter(([,t])=>t.fixture==='bed').map(([c])=>c);
  const assigned=new Set(Object.values(s.residents).map(r=>r.bed));
  const available=beds.find(c=>!assigned.has(c));
  if(!available)return null;
  const id=RESIDENT_IDS.find(key=>!s.residents[key]&&Object.keys(s.tiles).length>=ISLAND_RESIDENTS[key].tileCount&&(key==='koharu'||(s.residents.koharu?.joinedAt!==undefined&&(s.residents.koharu?.trust??0)>=2)));
  if(!id)return null;
  s.residents[id]={bed:available,trust:0,workCount:0};
  return id;
}
export function startOneBlock(character: Character, id: string): OneBlock | null {
  if (!validCharacter(character)) return null;
  return {schema:'frontier-one-block',version:6,id,revision:0,character:structuredClone(character),
    time:8,energy:MAX_ENERGY,gathers:0,crops:0,stock:{soil:0,wood:0,stone:0,plank:0,seed:0,grain:0},
    tiles:{[CORE]:{surface:'soil'}},player:CORE,facing:0,improvedTool:false,residents:{},tickets:0,tripSerial:0,successfulTrips:0,activeTrip:null,receipts:[],defenseSerial:0,defenseWins:0,defenseNextDay:1,activeDefense:null,lastDefense:null,market:freshMarket(),architecture:freshArchitecture(),
    log:['空に漂う一つの小さな足場。足元の星核を調べよう。','A tiny platform in the sky. Investigate the star core beneath your feet.','そらの ちいさな あしば。ほしの かくを しらべよう。']};
}
const gainTable: readonly Partial<Stock>[] = [
  {soil:2,wood:3}, {soil:2,stone:2}, {soil:2,wood:2,seed:1}, {soil:2,stone:3},
  {soil:2,wood:3,grain:1}, {soil:2,stone:2,seed:1}, {soil:2,wood:2}, {soil:2,stone:2,grain:1},
];
function spend(s: OneBlock, cost: Partial<Stock>) {for (const key of MATERIALS) s.stock[key] -= cost[key] ?? 0;}
function gain(s: OneBlock, amount: Partial<Stock>) {for (const key of MATERIALS) s.stock[key] = Math.min(stockLimit(s),s.stock[key]+(amount[key]??0));}
function clone(s: OneBlock, time = 1, energy = 0) {
  const next = structuredClone(s); next.revision++; next.time+=time; next.energy-=energy; return next;
}
function note(s: OneBlock, text: Text) {
  const visitor=addArrival(s);
  s.log=visitor?[ISLAND_RESIDENTS[visitor].name[0]+'が空の島を訪れた！住人メニューから招待しよう。',ISLAND_RESIDENTS[visitor].name[1]+' has arrived! Invite them from the Residents menu.',ISLAND_RESIDENTS[visitor].name[2]+'が しまに きた！じゅうにんから しょうたいしよう。']:text;
  return s;
}
export function oneBlockTransition(s:OneBlock,a:IslandAction):OneBlock {
  // Voice preferences are presentation-only, including during a trip/defense.
  // They never tick island time, resident jobs, resources, or an enemy turn.
  if(a.type==='hero-voice'){
    if(a.revision!==s.revision||!validFrontierHeroVoice(a.voice))return s;
    if(s.character.voice&&sameFrontierHeroVoice(heroVoiceFor(s.character),a.voice))return s;
    return {...s,revision:s.revision+1,character:{...s.character,voice:heroVoiceFor({portrait:s.character.portrait,voice:a.voice})}};
  }
  let n=transitionBase(s,a);
  // Work happens only when an ordinary on-island action advances game time into a
  // shift. No offline rewards, no work during travel or defense, and the usual
  // one-job-per-day quota and payment apply. Existing records default to manual.
  if(n===s||n.time<=s.time||s.activeTrip||s.activeDefense||n.activeTrip||n.activeDefense)return n;
  for(const id of RESIDENT_IDS){
    const r=n.residents[id];
    if(!r?.workPlan||!hasHome(n,r.bed)||!residentRoutine(n,id)?.working)continue;
    const kitchen=r.workPlan===KITCHEN_PLAN?kitchenSupply(n,id).job:undefined;
    const jobs=r.workPlan===KITCHEN_PLAN?(kitchen?[kitchen]:[]):residentJobChoices(n,id).filter(j=>bakeryWorkPlan(r.workPlan)?j.job==='bake':j.job!=='bake');
    for(const job of jobs){
      const next=completeResidentJob(n,{type:'commission',id,job:job.job,cell:job.cell,provision:r.workPlan==='provision'||r.workPlan==='bakery-provision'},true);
      if(next!==n){n=next;break;}
    }
  }
  return n;
}
function transitionBase(s: OneBlock, a: IslandAction): OneBlock {
  const occupied = Object.keys(s.tiles).length;
  const trip=s.activeTrip;
  // The island is not available from a ground excursion. Cargo only enters it on a landing return.
  if(trip&&!['expedition-move','expedition-collect','expedition-return'].includes(a.type))return s;
  if(a.type.startsWith('defense-'))return defend(s,a as DefenseAction);
  if(s.activeDefense)return s;
  if(a.type==='market-trade'||a.type==='market-request')return marketTransition(s,a);
  if(['build-edge','remove-edge','upgrade-edge','toggle-door','designate-home','clear-home'].includes(a.type))return buildArchitecture(s,a as ArchitectureAction);
  switch (a.type) {
    case 'workshop-upgrade': {
      if(!Object.hasOwn(WORKSHOP_UPGRADES,a.upgrade))return s;
      const spec=WORKSHOP_UPGRADES[a.upgrade];
      if(!nearFixture(s,'workbench')||!s.market.known.includes(spec.region)||s.workshop?.[a.upgrade]||!canAfford(s,spec.cost))return s;
      const n=clone(s,1);spend(n,spec.cost);n.workshop={...n.workshop,[a.upgrade]:true};
      return note(n,a.upgrade==='mill'?['精密治具が完成！ 自分で加工する板材が3枚になった。','Precision jig complete! Manual crafting now yields three boards.','せいみつ じぐが かんせい！いたが3まい つくれる。']:['給水設備が完成！ 新しくまいた種が2時間で育つ。','Irrigation complete! Newly planted seeds mature in two hours.','きゅうすい せつびが かんせい！たねが2じかんで そだつ。']);
    }
    case 'ticket': {
      const cost=TICKET_RECIPES[a.material];
      if(!cost||!nearFixture(s,'skyshop')||s.stock[a.material]<cost||s.tickets>=TICKET_LIMIT)return s;
      const n=clone(s,1);n.stock[a.material]-=cost;n.tickets++;
      return note(n,['余った資材を渡し、航路券を1枚受け取った。','Recycled materials for one travel ticket.','ざいりょうを わたして こうろけんを1まい もらった。']);
    }
    case 'depart': {
      if((a.priority!==undefined&&!SUPPLY_PRIORITIES.includes(a.priority))||!TRAVEL_REGIONS.includes(a.region)||!hasFixture(s,'skyshop')||!nearFixture(s,'dock')||s.tickets<travelTicketCost(s,a.region)||s.energy<1)return s;
      const n=clone(s,2,1);n.tickets-=travelTicketCost(s,a.region);n.tripSerial++;
      n.activeTrip={serial:n.tripSerial,region:a.region,returnCell:s.player,cell:LANDING,facing:0,spent:0,collected:[],startedAt:n.time,...(a.priority?{priority:a.priority}:{})};
      return note(n,['指定した地域へ到着した。資材を集め、航路が閉じる前に発着地点へ戻ろう。','Reached your chosen region. Gather resources and return to the landing before the flight window closes.','えらんだ ちいきに ついた。ざいりょうを とって もどろう。']);
    }
    case 'expedition-move': {
      if(!trip)return s;
      const next=expeditionMove(trip,a.cell);if(!next)return s;
      const n=clone(s,next.spent-trip.spent);n.activeTrip=next;
      return n;
    }
    case 'expedition-collect': {
      if(!trip)return s;
      const next=expeditionCollect(trip);if(!next)return s;
      const n=clone(s,2);n.activeTrip=next;
      return note(n,['資材を遠征袋に回収した。島に帰ると持ち物に移せる。','Resources secured in the expedition bag. Deliver them by returning home.','ざいりょうを えんせいぶくろに いれた。しまに もどろう。']);
    }
    case 'expedition-return': {
      if(!trip||trip.cell!==LANDING||s.player!==trip.returnCell||!nearFixture(s,'dock'))return s;
      const n=clone(s,1),cargo=tripCargo(trip.region,trip.serial,trip.collected),delivered:Partial<Stock>={};
      for(const key of MATERIALS){const value=cargo[key]??0;if(value)delivered[key]=Math.min(value,stockLimit(n)-n.stock[key]);}
      gain(n,delivered);n.activeTrip=null;
      if(trip.collected.length){n.successfulTrips++;if(!n.market.known.includes(trip.region))n.market.known.push(trip.region);}
      // Archive before dropping the oldest receipt, including old saves' evidence.
      n.surveys=archiveSurvey(s);
      const surveyed=receiptSurveyMask(trip);
      if(surveyed)n.surveys[trip.region]=(n.surveys[trip.region]??0)|surveyed;
      n.receipts=[...n.receipts,{serial:trip.serial,region:trip.region,collected:[...trip.collected],delivered,returnedAt:n.time}].slice(-RECEIPT_LIMIT);
      if(!surveyDone(s,trip.region)&&surveyDone(n,trip.region))return note(n,['地域の航路調査が完了！ 次回からこの地域への航路券が1枚少なくなる。','Regional survey completed! Future flights to this region cost one fewer ticket.','ちいきの こうろちょうさ かんりょう！つぎから こうろけんが1まい すくなくなる。']);
      return note(n,trip.collected.length?['空の島へ帰還した！回収した資材を保管した。','Returned safely to the sky island and stored the recovered materials.','そらの しまに もどった！ざいりょうを ほかんした。']:['資材を持たずに帰還した。次の航路を選べる。','Returned without cargo. Choose another route when ready.','ざいりょうを もたずに もどった。']);
    }
    case 'move': {
      if (!s.tiles[a.cell] || a.cell===s.player || !accessibleNeighbors(s,s.player).includes(a.cell) || s.tiles[a.cell].fixture) return s;
      const next=clone(s,0); next.facing=neighbors(s.player).indexOf(a.cell); next.player=a.cell;openCrossedDoors(next,s.player,[a.cell]); return next;
    }
    case 'walk':
    case 'approach': {
      const route=walkRoute(s,a.cell,a.type==='approach');
      if(!route?.length)return s;
      const next=clone(s,0),target=route.at(-1)!;
      next.facing=neighbors(route.length>1?route[route.length-2]:s.player).indexOf(target);next.player=target;openCrossedDoors(next,s.player,route);
      return next;
    }
    case 'invite':
    case 'talk':
    case 'gift': {
      const r=s.residents[a.id],routine=residentRoutine(s,a.id),day=islandDay(s);
      if(!r||!routine?.present||!islandNear(s,s.player,routine.position))return s;
      if(a.type==='invite'){
        if(r.joinedAt!==undefined||s.tiles[r.bed]?.fixture!=='bed')return s;
        const n=clone(s,0),resident=n.residents[a.id]!;resident.joinedAt=s.time;resident.trust=1;
        return note(n,['寝床を用意して迎え入れた。会話や贈り物で絆を深めよう。','You welcomed a new resident into their home. Talk and share gifts to build trust.','じゅうにんを むかえた。はなしや おくりもので なかよくなろう。']);
      }
      if(r.joinedAt===undefined||r.trust>=5||(a.type==='talk'?r.talkDay===day:r.giftDay===day||!s.stock.grain))return s;
      const n=clone(s,0),resident=n.residents[a.id]!;
      if(a.type==='talk'){resident.talkDay=day;resident.trust=Math.min(5,r.trust+1);}
      else{resident.giftDay=day;resident.trust=Math.min(5,r.trust+2);n.stock.grain--;}
      return note(n,a.type==='talk'?RESIDENT_TALK[a.id][r.trust>=3?1:0]:a.id==='koharu'?['コハル「わあ、穀物！菜園の次の季節も楽しみ。ありがとう。」','Koharu: Grain! I look forward to another season in the garden. Thank you.','コハル「こくもつ！つぎの きせつも たのしみ。ありがとう。」']:['ソラ「仕事のあとの食事は格別だ。ありがたくいただくよ。」','Sora: A meal after work is the best. Much appreciated.','ソラ「しごとのあとの ごはんは いいな。ありがとう。」']);
    }
    case 'work-plan': {
      const r=s.residents[a.id],routine=residentRoutine(s,a.id);
      if(!r||r.joinedAt===undefined||r.trust<3||!routine?.present||!islandNear(s,s.player,routine.position))return s;
      if(a.payment==='off'?!r.workPlan:(!hasHome(s,r.bed)||!hasFixture(s,'oven')||!['grain','provision','bakery-grain','bakery-provision',KITCHEN_PLAN].includes(a.payment)||(bakeryWorkPlan(a.payment)&&!residentBakeryOven(s,a.id))||(a.payment===KITCHEN_PLAN&&!kitchenPlanAvailable(s,a.id))||r.workPlan===a.payment))return s;
      const n=clone(s,0);
      if(a.payment==='off')delete n.residents[a.id]!.workPlan;
      else n.residents[a.id]!.workPlan=a.payment;
      return note(n,a.payment==='off'?['自動の仕事を停止した。','Stopped the recurring assignment.','じどうの しごとを とめた。']:['定期仕事を登録した。勤務時間の行動後、材料とお礼がある時だけ働く。','Assignment enabled: work follows an island action during a shift only when supplies and payment are available.','ていきの しごとを とうろく。きんむじかんに しごとを する。']);
    }
    case 'commission': return completeResidentJob(s,a);
    case 'lesson': {
      const day=Math.floor(s.time/24)+1;
      if(!Number.isInteger(a.correct)||a.correct<=0||s.gathers<1||s.studyDay===day)return s;
      const n=clone(s,0);n.studyDay=day;gain(n,{soil:1});
      return note(n,['学習の成果で星核が輝き、土を獲得した！','Your new knowledge resonated with the core and rewarded you with soil!','べんきょうの せいかで つちを てにいれた！']);
    }
    case 'gather-many': {
      // Repeat existing legal harvests, in sequence. Do not alter the reward cycle,
      // energy, time, inventory cap or construction unlocks.
      if (!hasFixture(s,'workbench') || s.energy < 2) return s;
      let n=s;
      for(let i=0;i<3;i++){
        const next=oneBlockTransition(n,{type:'gather'});
        if(next===n)break;
        n=next;
      }
      return n;
    }
    case 'gather': {
      if (!islandNear(s,s.player,CORE) || s.energy < 1) return s;
      const next=clone(s,1,1); next.gathers++;
      const amount = s.gathers === 0 ? {soil:3,wood:3,stone:2,seed:1,grain:2} : {...gainTable[(s.gathers-1)%gainTable.length]};
      if (s.improvedTool) amount.soil=(amount.soil??0)+1;
      gain(next,amount);
      return note(next,s.gathers===0 ? ['星核から最初の資材を受け取った！土を使って足場を広げよう。','You received the first supplies! Place soil to expand the platform.','はじめの ざいりょうを てにいれた！つちで あしばを ひろげよう。'] : ['星核は新しい資材を生み、再び輝いた。','The star core yielded more materials and shines again.','ほしの かくから ざいりょうが でた。']);
    }
    case 'rest': {
      const n=clone(s,2); n.energy=Math.min(MAX_ENERGY,s.energy+4);
      return note(n,['二時間の休息で体力が戻った。','Two hours of rest restore your energy.','2じかん やすんで たいりょくが もどった。']);
    }
    case 'eat': {
      if(s.energy===MAX_ENERGY||!s.stock.grain)return s;
      const n=clone(s,0);n.stock.grain--;n.energy=Math.min(MAX_ENERGY,s.energy+5);
      return note(n,['穀物を食べて元気になった。','A grain meal restored your energy.','こくもつを たべて げんきに なった。']);
    }
    case 'freight-pact-send': {
      const r=s.residents[a.id],day=islandDay(s),pacts=Object.values(s.freightPacts??{});
      if(!s.seedContract?.completed||!TRAVEL_REGIONS.includes(a.region)||!s.market.known.includes(a.region)||s.freightPacts?.[a.region]||
        pacts.some(p=>p&&(p.completedAt===undefined||Math.floor(p.sentAt/24)+1===day))||!nearFixture(s,'dock')||
        !s.orchard?.stored||!s.coop?.stored||!s.ceramics?.stored||!s.stock.plank||!s.stock.grain||
        !freightPactWorkers(s).includes(a.id)||!r||r.workDay===day||!residentRoutine(s,a.id)?.working)return s;
      const n=clone(s,1);n.orchard!.stored--;n.coop!.stored--;n.ceramics!.stored--;n.stock.plank--;n.stock.grain--;
      (n.freightPacts??={})[a.region]={sentAt:s.time,worker:a.id};n.residents[a.id]!.workCount++;n.residents[a.id]!.workDay=day;n.residents[a.id]!.trust=Math.min(5,r.trust+1);
      return note(n,['住人と島の特産品をまとめて出荷。6時間後に航路協定の返書が届きます。','Sent island produce with your resident. The trade pact reply arrives in six hours.','とくさんひんを じゅうにんと おくった。6じかんで へんじが とどく。']);
    }
    case 'freight-pact-collect': {
      const p=s.freightPacts?.[a.region];
      if(!TRAVEL_REGIONS.includes(a.region)||!p||p.completedAt!==undefined||s.time<p.sentAt+FREIGHT_PACT_HOURS||!nearFixture(s,'dock'))return s;
      const n=clone(s,1);n.freightPacts![a.region]!.completedAt=s.time;
      return note(n,['航路協定が成立！この地域からの貨物便が今後2時間早くなります。','Trade pact certified! Future freight from this region arrives two hours sooner.','こうろ きょうていが できた！この ちいきの かもつびんが 2じかん はやく なる。']);
    }
    case 'seed-contract': {
      const prior=s.seedContract,v=s.orchard?.nursery,region=a.region;
      if(!v||!seedContractBatchAvailable(s)||seedContractSentToday(s)||!nearFixture(s,'dock')||!TRAVEL_REGIONS.includes(region)||!s.market.known.includes(region)||prior?.active&&prior.active!==region||!canAfford(s,SEED_CONTRACT_COST))return s;
      const finishing=prior?.active===region,reward=SEED_CONTRACT_REWARDS[region];
      if(finishing&&!MATERIALS.every(k=>s.stock[k]-(SEED_CONTRACT_COST[k as keyof typeof SEED_CONTRACT_COST]??0)+(reward[k]??0)<=stockLimit(s)))return s;
      const n=clone(s,1);spend(n,SEED_CONTRACT_COST);
      n.seedContract={completed:(prior?.completed??0)+Number(finishing),shipments:(prior?.shipments??0)+1,lastBatch:v.collected,lastDay:islandDay(s),...(finishing?{}:{active:region}),...(finishing?{lastRegion:region}:prior?.lastRegion?{lastRegion:prior.lastRegion}:{})};
      if(finishing)gain(n,reward);
      return note(n,finishing&&!(prior?.completed)?['種苗の定期便を完納！契約報酬を受け取り、地域航路協定が解放された。','Seed contract completed! Payment received and regional freight pacts unlocked.','たねの ていきびんが かんりょう！ほうしゅうと こうろきょうていが ひらいた。']:finishing?['種苗の定期便を完納！地上の地域から契約報酬を受け取った。','Seed supply contract completed! Received the regional payment.','たねの ていきびんが かんりょう！ちいきの おれいを うけとった。']:['種苗定期便の1回目を出荷した。翌日以降の新しい育苗を待とう。','First seed shipment sent. Deliver a new nursery batch on a later day.','たねの ていきびん1かいめ。あすから あたらしい いくびょうを まとう。']);
    }
    case 'nursery-build': {
      if(!canBuildNursery(s)||s.orchard?.nursery||!nearFixture(s,'orchard')||!canAfford(s,NURSERY_COST))return s;
      const n=clone(s,1);spend(n,NURSERY_COST);n.orchard!.nursery={builtAt:n.time,started:0,collected:0};
      return note(n,['共同育苗舎が完成！果実の種を住人と育てよう。','The community nursery is ready! Raise fruit seeds with a resident.','きょうどう いくびょうしゃが かんせい！くだものの たねを そだてよう。']);
    }
    case 'nursery-start': {
      const o=s.orchard,v=o?.nursery,r=s.residents[a.id],day=islandDay(s);
      if(!o||!v||v.readyAt!==undefined||nurseryStartedToday(s)||!nearFixture(s,'orchard')||!o.stored||!s.cistern?.stored||!s.stock.grain||!nurseryWorkers(s).includes(a.id)||!r||r.workDay===day||!residentRoutine(s,a.id)?.working)return s;
      const n=clone(s,1);n.orchard!.stored--;n.cistern!.stored--;n.stock.grain--;n.orchard!.nursery={...v,started:v.started+1,lastDay:day,worker:a.id,readyAt:s.time+NURSERY_HOURS};n.residents[a.id]!.workCount++;n.residents[a.id]!.workDay=day;n.residents[a.id]!.trust=Math.min(5,r.trust+1);
      return note(n,['住人に果実と雲水を預け、穀物1で育苗を依頼した。4時間後に種を受け取ろう。','A resident plants fruit seeds with cloudwater and a grain fee. Collect the seeds in four hours.','くだものと くもみず、こくもつ1で いくびょうを たのんだ。4じかんごに たねを とろう。']);
    }
    case 'nursery-collect': {
      const v=s.orchard?.nursery;if(!v||v.readyAt===undefined||v.readyAt>s.time||!nearFixture(s,'orchard')||s.stock.seed+NURSERY_SEEDS>stockLimit(s))return s;
      const n=clone(s,1);n.stock.seed+=NURSERY_SEEDS;n.orchard!.nursery!.collected++;delete n.orchard!.nursery!.readyAt;
      return note(n,['育苗の種4つを受け取った。菜園や果樹園に再びまける！','Collected four seeds. Plant them in your garden or orchard again!','たね4つを うけとった。さいえんや かじゅえんに また まこう！']);
    }
    case 'orchard-grow': {
      const o=s.orchard;if(!o||!nearFixture(s,'orchard')||!s.cistern?.stored||!s.stock.seed||o.readyAt!==undefined||orchardStartedToday(s)||o.stored+FRUIT_BATCH>FRUIT_CAP)return s;
      const n=clone(s,1);n.stock.seed--;n.cistern!.stored--;n.orchard!.started++;n.orchard!.lastDay=islandDay(s);n.orchard!.readyAt=s.time+FRUIT_HOURS;
      return note(n,['果樹に種と雲水を与えた。実るまで8時間。','Gave the orchard seeds and cloudwater. Fruit ripens in 8 hours.','かじゅに たねと くもみず。8じかんで みが なる。']);
    }
    case 'orchard-harvest': {
      const o=s.orchard;if(!o||!nearFixture(s,'orchard')||o.readyAt===undefined||o.readyAt>s.time||o.stored+FRUIT_BATCH>FRUIT_CAP)return s;
      const n=clone(s,1);delete n.orchard!.readyAt;n.orchard!.stored+=FRUIT_BATCH;
      return note(n,['熟した果実を3個収穫した！','Harvested three ripe fruits!','くだものを 3こ とった！']);
    }
    case 'orchard-press': {
      const o=s.orchard;if(!o||!nearFixture(s,'orchard')||o.stored<2||!s.stock.wood||!s.provisions||s.provisions.stored+3>provisionCapacity(s))return s;
      const n=clone(s,2);n.orchard!.stored-=2;n.orchard!.pressed++;n.stock.wood--;n.provisions!.stored+=3;n.provisions!.baked+=3;
      return note(n,['果実から保存食を3つ作った。宿や食堂で使える！','Preserved three portions of fruit. Use them at the inn or kitchen!','くだものの ほぞんしょく3つ。やどや しょくどうで つかえる！']);
    }
    case 'inn-parcel': {
      if(!parcelAvailable(s)||!nearFixture(s,'inn')||!s.orchard?.stored||!s.ceramics?.stored||!s.stock.plank)return s;
      const region=s.inn!.lastReceipt!.region,reward=PARCEL_REWARDS[region];
      if(!MATERIALS.every(k=>s.stock[k]-Number(k==='plank')+(reward[k]??0)<=stockLimit(s)))return s;
      const n=clone(s,2);n.orchard!.stored--;n.ceramics!.stored--;n.stock.plank--;
      n.orchard!.parcels={sent:(s.orchard.parcels?.sent??0)+1,lastStay:s.inn!.stays,lastDay:islandDay(s),lastRegion:region};gain(n,reward);
      return note(n,['宿の旅人の紹介で果実の土産便を地上へ届け、特産資材を受け取った！','With the guest’s introduction, a fruit souvenir was delivered to the ground in exchange for regional supplies!','たびびとの しょうかいで くだものの おみやげを とどけ、ざいりょうを もらった！']);
    }
    case 'inn-host': {
      const inn=s.inn,r=s.residents[a.id],routine=residentRoutine(s,a.id),day=islandDay(s),prepaid=mealPrepaid(s,a.id),cost=innMealCost(s,a.id);
      if(!inn||inn.pending||innServedToday(s)||!nearFixture(s,'inn')||!TRAVEL_REGIONS.includes(a.region)||!s.market.known.includes(a.region)||!innHosts(s).includes(a.id)||!r||r.workDay===day||!routine?.working||!s.provisions||!pantryBusinessAllowed(s,cost)||s.stock.wood<1)return s;
      const n=clone(s,1);n.stock.wood--;n.provisions!.stored-=cost;n.inn!.meals++;n.inn!.lastDay=day;n.inn!.pending={region:a.region,host:a.id,readyAt:s.time+INN_HOURS,...(prepaid?{prepaid:true as const}:{})};
      n.residents[a.id]!.workCount++;n.residents[a.id]!.workDay=day;n.residents[a.id]!.trust=Math.min(5,r.trust+1);
      if(prepaid){n.canteen!.redeemed=(s.canteen!.redeemed??s.canteen!.last!.used.length)+1;n.canteen!.last!.used.push(a.id);}else n.provisions!.shared++;
      return note(n,['地上から旅人を迎え、住人が宿で接客を始めた。3時間後に宿泊料を受け取ろう。','A ground visitor arrived; your resident is hosting. Collect payment after three hours.','ちじょうの たびびとを むかえた。3じかんごに おれいを うけとろう。']);
    }
    case 'inn-collect': {
      const job=s.inn?.pending;if(!job||!nearFixture(s,'inn')||job.readyAt>s.time)return s;
      const reward=INN_REWARDS[job.region];if(!MATERIALS.every(key=>s.stock[key]+(reward[key]??0)<=stockLimit(s)))return s;
      const n=clone(s,1);gain(n,reward);n.inn!.stays++;n.inn!.servedRegions=[...new Set([...innRegions(s),job.region])];if(job.prepaid)n.inn!.prepaidStays=(s.inn!.prepaidStays??0)+1;n.inn!.lastReceipt={region:job.region,host:job.host,day:s.inn!.lastDay!};delete n.inn!.pending;
      return note(n,['旅人が宿泊料の資材を残し、地上へ帰った。','The visitor paid in supplies and returned to the ground.','たびびとが おれいの ざいりょうを のこして かえった。']);
    }
    case 'coop-feed': {
      const c=s.coop;if(!c||!s.cistern?.stored||!nearFixture(s,'coop')||!s.stock.grain||c.readyAt!==undefined||coopFedToday(s)||c.stored+EGGS_PER_BATCH>EGG_CAP)return s;
      const n=clone(s,1);n.stock.grain--;n.cistern!.stored--;n.coop!.fed++;n.coop!.lastDay=islandDay(s);n.coop!.readyAt=s.time+COOP_HOURS;
      return note(n,['鶏に穀物と雲水を与えた。6時間後に卵3個。','Fed the hens one grain and cloudwater. Three eggs in six hours.','にわとりに こくもつと くもみず。6じかんで たまご3こ。']);
    }
    case 'coop-collect': {
      const c=s.coop;if(!c||!nearFixture(s,'coop')||c.readyAt===undefined||c.readyAt>s.time||c.stored+EGGS_PER_BATCH>EGG_CAP)return s;
      const n=clone(s,1);delete n.coop!.readyAt;n.coop!.stored+=EGGS_PER_BATCH;
      return note(n,['卵3個を回収した。パン窯で焼き菓子にできる。','Collected three eggs. Use the oven to make provisions.','たまご3こを とった。パンがまで ほぞんしょくに できる。']);
    }
    case 'coop-cook': {
      if(!s.coop||s.coop.stored<2||!s.stock.wood||!nearFixture(s,'oven')||!s.provisions||s.provisions.stored+3>provisionCapacity(s))return s;
      const n=clone(s,2);n.coop!.stored-=2;n.coop!.cooked++;n.stock.wood--;n.provisions!.stored+=3;n.provisions!.baked+=3;
      return note(n,['卵2個と木材1つで卵焼き菓子を3食作った。','Baked three egg provisions using two eggs and one wood.','たまご2こ と もくざい1こで ほぞんしょく3つを つくった。']);
    }
    case 'cistern-build': {
      if(s.cistern||!s.ceramics||!nearFixture(s,'ceramics')||s.ceramics.stored<CISTERN_COST.jars||s.stock.plank<CISTERN_COST.boards||s.stock.stone<CISTERN_COST.stone)return s;
      const n=clone(s,1);n.ceramics!.stored-=CISTERN_COST.jars;n.stock.plank-=CISTERN_COST.boards;n.stock.stone-=CISTERN_COST.stone;
      n.cistern={builtAt:n.time,started:0,stored:0,used:0};
      return note(n,['雲水を集める水瓶を設置した。菜園の収穫を増やせる。','Installed a cloudwater cistern to improve garden yields.','くもみずの かめを おいた。さいえんの しゅうかくを ふやせる。']);
    }
    case 'cistern-start': {
      const c=s.cistern;if(!c||!nearFixture(s,'ceramics')||c.readyAt!==undefined||waterStartedToday(s)||c.stored+WATER_BATCH>WATER_CAP||s.stock.stone<1)return s;
      const n=clone(s,1);n.stock.stone--;n.cistern!.started++;n.cistern!.lastDay=islandDay(s);n.cistern!.readyAt=s.time+WATER_HOURS;
      return note(n,['石材のろ過材を使い雲水を集め始めた。3時間後に3杯。','Started filtering cloudwater with one stone. Three measures in three hours.','いしで くもみずを あつめる。3じかんで 3はい。']);
    }
    case 'cistern-collect': {
      const c=s.cistern;if(!c||!nearFixture(s,'ceramics')||c.readyAt===undefined||c.readyAt>s.time||c.stored+WATER_BATCH>WATER_CAP)return s;
      const n=clone(s,1);delete n.cistern!.readyAt;n.cistern!.stored+=WATER_BATCH;
      return note(n,['雲水3杯を水瓶に貯めた。','Stored three measures of cloudwater.','くもみずを 3はい ためた。']);
    }
    case 'water-garden':{
      const tile=s.tiles[a.cell];if(!s.cistern?.stored||tile?.fixture!=='garden'||tile.readyAt===undefined||tile.readyAt<=s.time||tile.watered||!islandNear(s,s.player,a.cell))return s;
      const n=clone(s,1);n.cistern!.stored--;n.cistern!.used++;n.tiles[a.cell].watered=true;
      return note(n,['雲水を1杯与えた。次の収穫に穀物+1。','Used one measure of cloudwater. Next harvest yields one extra grain.','くもみずを 1はい。つぎの しゅうかくで こくもつ+1。']);
    }
    case 'ceramics-start': {
      const c=s.ceramics;
      if(!c||!nearFixture(s,'ceramics')||c.readyAt!==undefined||ceramicStartedToday(s)||!canAfford(s,CERAMIC_RECIPE)||c.stored+2>CERAMIC_CAP)return s;
      const n=clone(s,1);spend(n,CERAMIC_RECIPE);n.ceramics!.batches++;n.ceramics!.startedDay=islandDay(s);n.ceramics!.readyAt=s.time+CERAMIC_HOURS;
      return note(n,['土・石材・木材から保存甕を仕込んだ。3時間後に完成。','Started two ceramic jars with soil, stone and wood. Ready in three hours.','つち・いし・もくざいで かめを つくる。3じかんで できる。']);
    }
    case 'ceramics-collect': {
      const c=s.ceramics;
      if(!c||!nearFixture(s,'ceramics')||c.readyAt===undefined||c.readyAt>s.time||c.stored+2>CERAMIC_CAP)return s;
      const n=clone(s,1);delete n.ceramics!.readyAt;n.ceramics!.stored+=2;n.ceramics!.made+=2;
      return note(n,['保存甕を2つ作った。食堂の保管設備や地上への出荷に使える。','Collected two jars. Use them for the kitchen pantry or ship to the ground.','ほぞんがめが2つ できた。しょくどうや ちじょうへの しゅっかに つかえる。']);
    }
    case 'ceramics-pantry': {
      const c=s.ceramics;
      if(!c||c.pantry||!nearFixture(s,'canteen')||c.stored<PANTRY_COST.jars||s.stock.plank<PANTRY_COST.boards)return s;
      const n=clone(s,PANTRY_COST.hours);n.ceramics!.stored-=PANTRY_COST.jars;n.ceramics!.pantry=true;n.stock.plank-=PANTRY_COST.boards;
      return note(n,['食堂に密閉保存甕を設置！保存食の保管上限が18になった。','Installed the sealed kitchen pantry! Provision capacity increased to 18.','しょくどうに かめを おいた！ほぞんしょくが18まで しまえる。']);
    }
    case 'ceramics-sell': {
      const c=s.ceramics;
      if(!c||!TRAVEL_REGIONS.includes(a.region)||!s.market.known.includes(a.region)||!nearFixture(s,'dock')||ceramicSoldToday(s)||c.stored<2||s.stock.plank<1)return s;
      const reward=CERAMIC_ORDERS[a.region];
      if(!MATERIALS.every(key=>s.stock[key]+(reward[key]??0)<=stockLimit(s)))return s;
      const n=clone(s,1);n.ceramics!.stored-=2;n.stock.plank--;gain(n,reward);n.ceramics!.shipped++;n.ceramics!.lastShipment={day:islandDay(s),region:a.region};
      return note(n,['陶器を地上に出荷し、資材を受け取った。','Shipped ceramic jars and received the material payment.','とうきを ちじょうへ とどけ、ざいりょうを もらった。']);
    }
    case 'pantry-policy': {
      if(!s.canteen||!nearFixture(s,'canteen')||a.revision!==s.revision||!['free','supper-first'].includes(a.policy)||(s.pantryPolicy??'free')===a.policy)return s;
      const n=clone(s,0);if(a.policy==='free')delete n.pantryPolicy;else n.pantryPolicy=a.policy;
      return note(n,a.policy==='free'?['自由な配分に戻した。','Returned to free allocation.','じゆうに わける。']:['夕食の保存食を優先する。','Prioritize supper provisions.','ゆうごはんを ゆうせんする。']);
    }
    case 'community-meal': {
      const hour=s.time%24,guests=mealGuests(s),cost=guests.length+1;
      if(!s.canteen||!nearFixture(s,'canteen')||mealServedToday(s)||hour<17||hour>=21||!guests.length||!s.provisions||s.provisions.stored<cost)return s;
      const n=clone(s,0),day=islandDay(s);
      n.energy=MAX_ENERGY;n.provisions!.stored-=cost;n.provisions!.shared+=guests.length;
      if(n.canteen!.redeemed===undefined&&n.canteen!.last?.used.length)n.canteen!.redeemed=n.canteen!.last.used.length;
      n.canteen!.meals++;n.canteen!.shared+=guests.length;n.canteen!.last={day,guests,used:[]};
      for(const id of guests)n.residents[id]!.trust=Math.min(5,n.residents[id]!.trust+1);
      return note(n,['共同の夕食を囲み、絆と体力が回復。住人の明日の仕事のお礼も支払い済み！','Shared supper restores energy, grows bonds, and prepays the residents’ next-day job fees!','みんなで ゆうごはん。たいりょくと きずなアップ。あすの しごとの おれいも はらった！']);
    }
    case 'bakery-open': {
      if(s.bakery||!nearFixture(s,'oven')||!Object.values(bakeryConditions(s)).every(Boolean)||!canAfford(s,BAKERY_LICENSE.cost))return s;
      const n=clone(s,BAKERY_LICENSE.hours);spend(n,BAKERY_LICENSE.cost);
      n.bakery={openedAt:n.time,shipped:0,used:0,receipts:[]};
      return note(n,['パン窯の共同出荷を始めた！ 桟橋で一日一件、地上からのパン注文を受けられる。','Opened the cooperative bakery! Take one ground bakery order per day at the pier.','パンがまの きょうどうしゅっかを はじめた！ さんばしで 1にち1けん、ちじょうの ちゅうもん。']);
    }
    case 'bakery-sell': {
      if(!s.bakery||!TRAVEL_REGIONS.includes(a.region)||!s.market.known.includes(a.region)||!nearFixture(s,'dock')||bakerySoldToday(s))return s;
      const order=BAKERY_ORDERS[a.region];
      if(!pantryBusinessAllowed(s,order.provisions)||s.stock.plank<order.boards||
         !MATERIALS.every(key=>s.stock[key]+(order.reward[key]??0)<=stockLimit(s)))return s;
      const day=islandDay(s),n=clone(s,1);n.provisions!.stored-=order.provisions;n.stock.plank-=order.boards;gain(n,order.reward);
      n.bakery!.used+=order.provisions;const serial=++n.bakery!.shipped;
      n.bakery!.receipts=[...n.bakery!.receipts,{serial,day,region:a.region}].slice(-BAKERY_RECEIPT_CAP);
      return note(n,['今日のパンを地上へ出荷した。代金の資材が島に届いた。','Dispatched today’s bakery order and received the material payment.','きょうの パンを ちじょうへ おくり、だいきんの ざいりょうを もらった。']);
    }
    case 'bake-provisions': {
      if(!nearFixture(s,'oven')||!canAfford(s,PROVISION_RECIPE)||(s.provisions?.stored??0)+3>provisionCapacity(s))return s;
      const n=clone(s,2);spend(n,PROVISION_RECIPE);n.provisions??=emptyProvisions();n.provisions.stored+=3;n.provisions.baked+=3;
      return note(n,['パン窯で保存食を3つ焼いた。自分の食事や住人の仕事のお礼に使える。','Baked three provisions. Eat one yourself or pay a resident for their work.','パンがまで ほぞんしょくを3つ やいた。たべたり しごとの おれいに したり できる。']);
    }
    case 'eat-provision': {
      if(s.energy>=MAX_ENERGY||!s.provisions?.stored)return s;
      const n=clone(s,0);n.provisions!.stored--;n.energy=MAX_ENERGY;
      return note(n,['焼いた保存食を食べ、体力が全回復した。','A baked provision completely restored your energy.','ほぞんしょくを たべて たいりょくが ぜんかいふくした。']);
    }
    case 'start-compost': {
      if(!nearFixture(s,'composter')||!s.compost||s.compost.readyAt!==undefined||s.compost.residue<3||!s.stock.soil||s.compost.stored+2>COMPOST_CAP)return s;
      const n=clone(s,1);n.stock.soil--;n.compost!.residue-=3;n.compost!.readyAt=n.time+COMPOST_SEASON;
      return note(n,['収穫くずと土を混ぜた。四時間後に堆肥が完成する。','Mixed crop residue with soil. Compost will be ready in four hours.','しゅうかくの くずと つちを まぜた。4じかんごに たいひが できる。']);
    }
    case 'collect-compost': {
      if(!nearFixture(s,'composter')||!s.compost||s.compost.readyAt===undefined||s.compost.readyAt>s.time||s.compost.stored+2>COMPOST_CAP)return s;
      const n=clone(s,1);delete n.compost!.readyAt;n.compost!.stored+=2;n.compost!.made+=2;
      return note(n,['堆肥が二つできた。種をまく前の菜園に使おう。','Collected two compost. Apply it to an empty garden before planting.','たいひが 2つ できた。たねを まく まえに つかおう。']);
    }
    case 'fertilize': {
      const tile=s.tiles[a.cell];
      if(!s.compost?.stored||!tile||tile.fixture!=='garden'||tile.readyAt!==undefined||tile.fertilized||!islandNear(s,s.player,a.cell))return s;
      const n=clone(s,1);n.compost!.stored--;n.compost!.used++;n.tiles[a.cell].fertilized=true;
      return note(n,['菜園に堆肥を施した。次の収穫で穀物が二つ増える。','Fertilized this garden. The next harvest will yield two more grain.','たいひを まいた。つぎの しゅうかくで こくもつが2つ ふえる。']);
    }
    case 'freight-expand': {
      if(!nearFixture(s,'freightpost')||!s.freight||s.freight.pending||s.freight.expanded||s.freight.delivered<FREIGHT_EXPANSION.delivered||occupied<FREIGHT_EXPANSION.tiles||!canAfford(s,FREIGHT_EXPANSION.cost))return s;
      const n=clone(s,FREIGHT_EXPANSION.hours);spend(n,FREIGHT_EXPANSION.cost);n.freight!.expanded=true;
      return note(n,['貨物受付を拡張した！ 2便分をまとめて注文できる。','Depot expanded! Order two loads in one shipment.','かもつうけつけを ひろげた！2びんぶんを まとめて おくれる。']);
    }
    case 'freight-send': {
      const loads=a.loads===undefined?1:a.loads;
      if((loads!==1&&loads!==2)||(loads===2&&!s.freight?.expanded)||!TRAVEL_REGIONS.includes(a.region)||!s.market.known.includes(a.region)||!nearFixture(s,'freightpost')||!s.freight||s.freight.pending||!pantryBusinessAllowed(s,loads)||s.stock.plank<loads||s.tickets<loads)return s;
      const n=clone(s,1);n.provisions!.stored-=loads;n.stock.plank-=loads;n.tickets-=loads;n.freight!.sent++;n.freight!.pending={region:a.region,readyAt:n.time+freightHours(s,a.region),...(loads===2?{loads:2 as const}:{})};
      return note(n,loads===2?['2便分の料金を払い、まとめて貨物を注文した。','Paid both loads and dispatched a consolidated shipment.','2びんぶんの りょうきんで まとめて ちゅうもん。']:['貨物便へ航路券・板材・保存食を渡した。到着まで島で自由に行動できる。','Paid a ticket, a board and a provision for a freight shipment. Continue island life until it arrives.','こうろけん・いた・ほぞんしょくを わたした。ついたら かもつを うけとろう。']);
    }
    case 'freight-collect': {
      const shipment=s.freight?.pending;
      if(!nearFixture(s,'freightpost')||!shipment||shipment.readyAt>s.time)return s;
      const cargo=freightCargo(shipment.region,shipment.loads);
      if(!MATERIALS.every(k=>s.stock[k]+(cargo[k]??0)<=stockLimit(s)))return s;
      const n=clone(s,1);gain(n,cargo);delete n.freight!.pending;n.freight!.delivered++;
      return note(n,['貨物便が到着した！荷物を島の持ち物に受け取った。','Freight has arrived! Collected all cargo into the island stock.','かもつびんが ついた！しまの もちものに うけとった。']);
    }
    case 'floor': {
      const material=a.surface==='soil'?'soil':'plank';
      if (!bounded(a.cell)||s.tiles[a.cell]||!neighbors(a.cell).some(c=>s.tiles[c])||!islandNear(s,s.player,a.cell)||occupied>=tileLimit(s)||!s.stock[material])return s;
      const n=clone(s,1); n.stock[material]--; n.tiles[a.cell]={surface:a.surface};if(!connectedArchitecture(n))return s;normalizeHomes(n);
      return note(n,['足場が一つ広がった！','The island grew by one tile!','あしばが ひとつ ひろがった！']);
    }
    case 'fixture': {
      const tile=s.tiles[a.cell];
      if(a.cell===CORE||!tile||tile.fixture||!accessibleNeighbors(s,s.player).includes(a.cell)||!canAfford(s,FIXTURE_COST[a.fixture])||hasFixture(s,a.fixture)&&!['garden','bed'].includes(a.fixture))return s;
      if(a.fixture==='workbench'&&occupied<4)return s;
      if(a.fixture!=='workbench'&&!hasFixture(s,'workbench'))return s;
      if(a.fixture==='bed'&&(s.crops===0||occupied<8))return s;
      if(a.fixture==='skyshop'&&(occupied<12||s.crops===0||!Object.values(s.residents).some(r=>r.workCount>0)))return s;
      if(a.fixture==='dock'&&(occupied<14||!hasFixture(s,'skyshop')))return s;
      if(a.fixture==='lookout'&&(occupied<14||!s.successfulTrips))return s;
      if(a.fixture==='garden'&&tile.surface!=='soil')return s;
      if(a.fixture==='oven'&&!canBuildOven(s))return s;
      if(a.fixture==='composter'&&!canBuildComposter(s))return s;
      if(a.fixture==='freightpost'&&!canBuildFreightpost(s))return s;
      if(a.fixture==='canteen'&&!canBuildCanteen(s))return s;
      if(a.fixture==='ceramics'&&!canBuildCeramics(s))return s;
      if(a.fixture==='coop'&&!canBuildCoop(s))return s;
      if(a.fixture==='inn'&&!canBuildInn(s))return s;
      if(a.fixture==='orchard'&&!canBuildOrchard(s))return s;
      // Never block the only path back to the renewable core.
      const n=clone(s,1); spend(n,FIXTURE_COST[a.fixture]); n.tiles[a.cell].fixture=a.fixture;if(a.fixture==='oven')n.provisions=emptyProvisions();if(a.fixture==='composter')n.compost=freshCompost();if(a.fixture==='freightpost')n.freight={sent:0,delivered:0};if(a.fixture==='canteen')n.canteen={builtAt:n.time,meals:0,shared:0};if(a.fixture==='ceramics')n.ceramics={builtAt:n.time,batches:0,stored:0,made:0,shipped:0};if(a.fixture==='coop')n.coop={builtAt:n.time,fed:0,stored:0,cooked:0};if(a.fixture==='inn')n.inn={builtAt:n.time,stays:0,meals:0};if(a.fixture==='orchard')n.orchard={builtAt:n.time,started:0,stored:0,pressed:0};
      if(neighbors(a.cell).some(c=>n.architecture.edges[[a.cell,c].sort().join('|')]?.kind==='door')||!connectedArchitecture(n))return s;normalizeHomes(n);
      return note(n,a.fixture==='orchard'?['果樹園が完成！果実を収穫し保存食にしよう。','Orchard complete! Grow fruit for preserves.','かじゅえんが かんせい！くだものの ほぞんしょくを つくろう。']:a.fixture==='inn'?['宿が完成！交易した地域の旅人を住人と迎えよう。','Guesthouse complete! Host visitors from known regions.','やどが かんせい！こうえきさきの たびびとを むかえよう。']:a.fixture==='coop'?['空の鶏小屋が完成！穀物と雲水で鶏を育てよう。','Sky henhouse complete! Feed and water the hens.','そらの にわとりごやが かんせい！こくもつと くもみずを あげよう。']:a.fixture==='ceramics'?['陶器工房が完成！保存甕を作り、食堂の保管設備を拡張しよう。','Ceramics studio complete! Make jars to expand your kitchen pantry.','とうき こうぼうが かんせい！かめを つくり、しょくどうを ひろげよう。']:a.fixture==='canteen'?['共同食堂が完成！夕方に保存食を持ち寄って夕食を囲もう。','Community kitchen complete! Share provisions for supper in the evening.','しょくどうが かんせい！ゆうがたに ほぞんしょくで ゆうごはん。']:a.fixture==='workbench'?['作業台が完成。板材や道具づくりが解禁された！','Workbench complete. Boards and tools are unlocked!','さぎょうだい かんせい。いたや どうぐを つくろう！'] : a.fixture==='garden'?['菜園を用意した。種をまいて育てよう。','Garden prepared. Sow a seed to grow food.','さいえんが できた。たねを まこう。'] : a.fixture==='skyshop'?['航路工房が完成。余った資材と航路券を交換できる。','Navigation workshop complete. Exchange surplus resources for flight tickets.','こうろ こうぼうが できた。ざいりょうを こうろけんに かえよう。']:a.fixture==='dock'?['空の発着桟橋が完成。地上の地域へ限定遠征ができるようになった！','The sky landing pier is ready. Limited ground expeditions are unlocked!','そらの さんばしが できた。ちじょうへ えんせいできる！']:a.fixture==='lookout'?['警戒灯が完成。星核で任意の防衛戦に挑める。','Watch beacon ready. Start an optional defense at the core.','けいかいとうが できた。ほしの かくで ぼうえいせん。']:a.fixture==='freightpost'?['貨物便受付が完成！守った島へ地上から資材を届けてもらおう。','Sky freight depot complete! Arrange ground shipments to your protected island.','かもつびん うけつけが かんせい！ちじょうから ざいりょうを とどけてもらおう。']:a.fixture==='composter'?['堆肥箱が完成！これから収穫くずを集めて肥料にできる。','Compost bin complete! Harvest residue can now become fertilizer.','たいひばこが かんせい！しゅうかくの くずを ひりょうに できる。']:a.fixture==='oven'?['共同のパン窯が完成！穀物と木材から保存食を作ろう。','Community oven complete! Bake provisions from grain and wood.','パンがまが かんせい！こくもつと もくざいで ほぞんしょくを つくろう。']:a.fixture==='bed'?['新しい寝床を用意した。空の仲間が住める場所になった。','A new bed offers a place for someone to settle.','あたらしい ねどこ。なかまが すめる ように なった。']:['収納箱を設置した。保管上限が増えた。','Storage expands the material capacity.','しゅうのうばこで たくさん しまえる。']);
    }
    case 'make-planks': {
      if(!nearFixture(s,'workbench')||!s.stock.wood||s.stock.plank+boardYield(s)>stockLimit(s))return s;
      const n=clone(s,1); n.stock.wood--;gain(n,{plank:boardYield(s)});return note(n,s.workshop?.mill?['板材を三枚作った。','Crafted three boards.','いたを3まい つくった。']:['板材を二枚作った。','Crafted two boards.','いたを 2まい つくった。']);
    }
    case 'make-tool': {
      if(!nearFixture(s,'workbench')||s.improvedTool||!canAfford(s,TOOL_COST))return s;
      const n=clone(s,1);spend(n,TOOL_COST);n.improvedTool=true;return note(n,['採取道具を改良した。星核から土を一つ多く得られる。','Improved your gathering tools. The star core yields one extra soil.','どうぐを かいりょうした。つちを ひとつ おおく とれる。']);
    }
    case 'plant': {
      const tile=s.tiles[a.cell];
      if(!tile||tile.fixture!=='garden'||tile.readyAt!==undefined||!islandNear(s,s.player,a.cell)||!s.stock.seed)return s;
      const n=clone(s,1);n.stock.seed--;n.tiles[a.cell].readyAt=n.time+gardenHours(s);return note(n,s.workshop?.irrigation?['種をまいた。給水設備で二時間後に収穫できる。','Seed planted. Irrigation brings a harvest in two hours.','たねを まいた。2じかんごに しゅうかくできる。']:['種をまいた。四時間後に収穫できる。','Seed planted. Harvest in four game hours.','たねを まいた。4じかんごに しゅうかくできる。']);
    }
    case 'harvest': {
      const tile=s.tiles[a.cell];
      if(!tile||tile.fixture!=='garden'||tile.readyAt===undefined||tile.readyAt>s.time||!islandNear(s,s.player,a.cell))return s;
      const n=clone(s,1);delete n.tiles[a.cell].readyAt;const bonus=harvestResidue(n,n.tiles[a.cell]);gain(n,{grain:3+bonus,seed:2});n.crops++;return note(n,bonus===2?['堆肥のおかげで穀物5つと種2つを収穫した！','Fertilizer yielded five grain and two seeds!','たいひで こくもつ5つと たね2つを とった！']:bonus?[`育て方の工夫で穀物${3+bonus}つと種2つを収穫した！`,`Garden care yielded ${3+bonus} grain and two seeds!`,`こくもつ${3+bonus}つと たね2つを とった！`]:s.crops===0?['初収穫！さらに広い島づくりが解禁された。','First harvest! The full island area is now unlocked.','はつしゅうかく！もっと ひろい しまを つくれる。']:['穀物三つと種二つを収穫した。','Harvested three grain and two seeds.','こくもつ3つと たね2つを しゅうかくした。']);
    }
  }
  return s;
}
export const milestones = (s: OneBlock) => [s.gathers > 0,Object.keys(s.tiles).length>=4,hasFixture(s,'workbench'),hasFixture(s,'chest'),s.crops>0,hasFixture(s,'bed'),Object.values(s.residents).some(r=>r.joinedAt!==undefined),Object.values(s.residents).some(r=>r.workCount>0),hasFixture(s,'skyshop'),hasFixture(s,'dock'),s.successfulTrips>0,hasFixture(s,'lookout'),s.defenseWins>0,s.market.trades>0,s.market.requests>0,s.market.known.length===3,Object.keys(s.architecture.edges).length>0,s.architecture.homes.length>0,hasFixture(s,'oven'),(s.provisions?.shared??0)>0,hasFixture(s,'composter'),(s.compost?.used??0)>0,hasFixture(s,'freightpost'),(s.freight?.delivered??0)>0,!!s.bakery,(s.bakery?.shipped??0)>0,!!s.bakery?.staffed,(s.canteen?.meals??0)>0,(s.canteen?.redeemed??s.canteen?.last?.used.length??0)>0,(s.ceramics?.made??0)>0,(s.cistern?.used??0)>0,(s.coop?.fed??0)>0&&s.coop!.fed>Number(s.coop!.readyAt!==undefined),(s.coop?.cooked??0)>0,!!s.inn,(s.inn?.stays??0)>0,innRegions(s).length>=2,(s.inn?.prepaidStays??0)>0,!!s.orchard,(s.orchard?.started??0)>Number(s.orchard?.readyAt!==undefined),(s.orchard?.pressed??0)>0,(s.orchard?.parcels?.sent??0)>0,!!s.orchard?.nursery,(s.orchard?.nursery?.collected??0)>0,(s.seedContract?.shipments??0)>0,(s.seedContract?.completed??0)>0];
function completeResidentJob(s:OneBlock,a:Extract<IslandAction,{type:'commission'}>,automatic=false){
      const r=s.residents[a.id],routine=residentRoutine(s,a.id),day=islandDay(s),prepaid=mealPrepaid(s,a.id);
      if(!r||r.joinedAt===undefined||r.trust<3||r.workDay===day||!routine?.working||(!automatic&&!islandNear(s,s.player,routine.position))||(automatic&&(!r.workPlan||!hasHome(s,r.bed)))||(!prepaid&&(a.provision===true?!(s.provisions?.stored):!s.stock.grain))||s.tiles[r.bed]?.fixture!=='bed')return s;
      const tile=a.cell?s.tiles[a.cell]:undefined;
      if(a.job==='bake'){
        if(!a.cell||residentBakeryOven(s,a.id)!==a.cell||!s.bakery||bakeryStaffedToday(s)||!s.provisions||
            s.stock.grain<PROVISION_RECIPE.grain+Number(!prepaid&&!a.provision)||s.stock.wood<PROVISION_RECIPE.wood||
            s.provisions.stored+3-Number(!prepaid&&a.provision===true)>provisionCapacity(s))return s;
      }else if(a.job==='boards'){
        if(a.id!=='sora'||!hasFixture(s,'workbench')||!s.stock.wood||s.stock.plank+(hasHome(s,r.bed)?3:2)>stockLimit(s))return s;
      }else if(a.id!=='koharu'||tile?.fixture!=='garden'||(a.job==='plant'?(tile.readyAt!==undefined||!s.stock.seed):(tile.readyAt===undefined||tile.readyAt>s.time)))return s;
      if(automatic&&a.job==='harvest'&&(s.stock.grain+4+(tile?.fertilized?2:0)+(tile?.watered?1:0)-Number(!prepaid&&!a.provision)>stockLimit(s)||s.stock.seed+2>stockLimit(s)))return s;
      const n=clone(s,0),resident=n.residents[a.id]!;resident.workDay=day;resident.workCount++;if(automatic)resident.automaticDay=day;if(prepaid){n.canteen!.redeemed=(s.canteen!.redeemed??s.canteen!.last!.used.length)+1;n.canteen!.last!.used.push(a.id);}else if(a.provision===true){n.provisions!.stored--;n.provisions!.shared++;}else n.stock.grain--;
      if(a.job==='bake'){
        spend(n,PROVISION_RECIPE);n.provisions!.stored+=3;n.provisions!.baked+=3;
        n.bakery!.staffed={day,batches:(s.bakery!.staffed?.batches??0)+1,resident:a.id};
      }else if(a.job==='boards'){n.stock.wood--;gain(n,{plank:hasHome(s,r.bed)?3:2});}
      else if(a.job==='plant'){n.stock.seed--;n.tiles[a.cell!].readyAt=n.time+(hasHome(s,r.bed)?3:4);}
      else{delete n.tiles[a.cell!].readyAt;const bonus=harvestResidue(n,n.tiles[a.cell!]);gain(n,{grain:(hasHome(s,r.bed)?4:3)+bonus,seed:2});n.crops++;}
      return automatic?n:note(n,['住人に仕事を頼んだ。頼んだ分は今日中に重複して依頼できない。','The resident completed the job. They cannot accept another request today.','じゅうにんに しごとを たのんだ。きょうは もう たのめない。']);
    }

export function validOneBlock(value: unknown): value is OneBlock {
  if (!value || typeof value !== 'object') return false;
  const s=value as OneBlock;
  const int=(v:unknown, min=0,max=1_000_000_000) => Number.isSafeInteger(v) && Number(v)>=min&&Number(v)<=max;
  if(s.schema!=='frontier-one-block'||s.version!==6||typeof s.id!=='string'||!s.id.length||s.id.length>128||!validCharacter(s.character)||
    !int(s.revision)||!int(s.time,8)||(s.studyDay!==undefined&&!int(s.studyDay,1,Math.floor(s.time/24)+1))||!int(s.gathers)||!int(s.crops)||!int(s.energy,0,MAX_ENERGY)||!int(s.facing,0,3)||typeof s.improvedTool!=='boolean'||
    !s.tiles||Array.isArray(s.tiles)||!s.tiles[CORE]||s.tiles[CORE].fixture||!s.tiles[s.player]||s.tiles[s.player].fixture||!s.stock||
    !MATERIALS.every(k=>int(s.stock[k],0,999))||!Array.isArray(s.log)||s.log.length<2||s.log.length>3||!s.log.every(t=>typeof t==='string'&&t.length<300)) return false;
  if(s.pantryPolicy!==undefined&&(s.pantryPolicy!=='supper-first'||!s.canteen))return false;
  const tiles=Object.entries(s.tiles);
  if(tiles.length>289||tiles.some(([c,t])=>!bounded(c)||!t||!['soil','plank'].includes(t.surface)||
      (t.fixture!==undefined&&!['workbench','chest','garden','bed','skyshop','dock','lookout','oven','composter','freightpost','canteen','ceramics','coop','inn','orchard'].includes(t.fixture))||
      (t.readyAt!==undefined&&(t.fixture!=='garden'||!int(t.readyAt,0,s.time+4)))||(t.fertilized!==undefined&&(t.fixture!=='garden'||t.fertilized!==true||!s.compost))||(t.watered!==undefined&&(t.fixture!=='garden'||t.watered!==true||t.readyAt===undefined||!s.cistern))))return false;
  if(['workbench','chest','skyshop','dock','lookout','oven','composter','freightpost','canteen','ceramics','coop','inn','orchard'].some(f=>tiles.filter(([,t])=>t.fixture===f).length>1))return false;
  if(!s.residents||Array.isArray(s.residents)||typeof s.residents!=='object')return false;
  const reservedBeds=new Set<string>();
  for(const [id,r] of Object.entries(s.residents)){
    if(!RESIDENT_IDS.includes(id as ResidentId)||!r||!bounded(r.bed)||s.tiles[r.bed]?.fixture!=='bed'||reservedBeds.has(r.bed)||
      !int(r.trust,0,5)||!int(r.workCount)||r.joinedAt!==undefined&&(!int(r.joinedAt,8,s.time)||r.trust<1)||
      r.joinedAt===undefined&&(r.trust!==0||r.talkDay!==undefined||r.giftDay!==undefined||r.workDay!==undefined||r.workCount!==0)||
      [r.talkDay,r.giftDay,r.workDay].some(d=>d!==undefined&&!int(d,1,islandDay(s)))||r.workCount>(r.workDay??0)||(r.workPlan!==undefined&&(r.joinedAt===undefined||r.trust<3||!['grain','provision','bakery-grain','bakery-provision',KITCHEN_PLAN].includes(r.workPlan)||!hasFixture(s,'oven')||(bakeryWorkPlan(r.workPlan)&&!s.bakery?.shipped)||(r.workPlan===KITCHEN_PLAN&&(!s.canteen||!s.bakery?.shipped))))||(r.automaticDay!==undefined&&(!int(r.automaticDay,1,r.workDay??0)||r.workCount===0)))return false;
    reservedBeds.add(r.bed);
  }
  if(!validArchitecture(s))return false;
  if(!int(s.tickets,0,TICKET_LIMIT)||!int(s.tripSerial)||!int(s.successfulTrips,0,s.tripSerial)||!Array.isArray(s.receipts)||s.receipts.length>RECEIPT_LIMIT)return false;
  if(s.activeTrip!==null){
    if(!s.activeTrip||typeof s.activeTrip!=='object'||!hasFixture(s,'skyshop')||!hasFixture(s,'dock')||s.activeTrip.returnCell!==s.player||!nearFixture(s,'dock')||!validTrip(s.activeTrip,s.tripSerial,s.time))return false;
  }
  const returned=s.tripSerial-Number(s.activeTrip!==null);
  if(returned<0||s.successfulTrips>returned||s.receipts.length!==Math.min(returned,RECEIPT_LIMIT)||
    s.receipts.some((r,i)=>!validReceipt(r,s.time)||r.serial!==returned-s.receipts.length+i+1||(i>0&&r.returnedAt<s.receipts[i-1].returnedAt)))return false;
  if(!validDefense(s)||!validMarket(s)||!validSurvey(s))return false;
  if(s.workshop!==undefined&&(!s.workshop||Array.isArray(s.workshop)||typeof s.workshop!=='object'||Object.entries(s.workshop).some(([k,v])=>!Object.hasOwn(WORKSHOP_UPGRADES,k)||v!==true||!hasFixture(s,'workbench')||!s.market.known.includes(WORKSHOP_UPGRADES[k as WorkshopUpgrade].region))))return false;
  if(hasFixture(s,'oven')!==Boolean(s.provisions))return false;
  if(s.provisions!==undefined&&(!s.provisions||typeof s.provisions!=='object'||Array.isArray(s.provisions)||!int(s.provisions.stored,0,provisionCapacity(s))||!int(s.provisions.baked)||s.provisions.baked%3!==0||!int(s.provisions.shared)||s.provisions.shared+s.provisions.stored>s.provisions.baked))return false;
  if(s.bakery!==undefined){
    const b=s.bakery;
    if(!b||typeof b!=='object'||Array.isArray(b)||!s.provisions||!hasFixture(s,'dock')||Object.keys(s.tiles).length<BAKERY_LICENSE.tiles||
       s.market.known.length<BAKERY_LICENSE.regions||s.market.trades<BAKERY_LICENSE.trades||s.provisions.baked<BAKERY_LICENSE.baked||
       !int(b.openedAt,8,s.time)||!int(b.shipped)||!int(b.used,3*b.shipped,4*b.shipped)||
       b.used+s.provisions.stored+s.provisions.shared>s.provisions.baked||
       !Array.isArray(b.receipts)||b.receipts.length!==Math.min(b.shipped,BAKERY_RECEIPT_CAP))return false;
    const openingDay=Math.floor(b.openedAt/24)+1;
    if(b.shipped>islandDay(s)-openingDay+1||!b.receipts.every((r,i)=>r&&typeof r==='object'&&r.serial===b.shipped-b.receipts.length+i+1&&
       int(r.day,openingDay,islandDay(s))&&(i===0||r.day>b.receipts[i-1].day)&&TRAVEL_REGIONS.includes(r.region)&&s.market.known.includes(r.region)))return false;
    const recent=b.receipts.reduce((sum,r)=>sum+BAKERY_ORDERS[r.region].provisions,0),older=b.shipped-b.receipts.length;
    if(b.used<recent+3*older||b.used>recent+4*older)return false;
    if(b.staffed!==undefined){
      const st=b.staffed,r=s.residents[st?.resident];
      if(!st||!int(st.day,openingDay,islandDay(s))||!int(st.batches,1,st.day-openingDay+1)||!b.shipped||
         !RESIDENT_IDS.includes(st.resident)||!r||r.joinedAt===undefined||r.workCount<1||(r.workDay??0)<st.day||
         st.batches>Object.values(s.residents).reduce((n,r)=>n+r.workCount,0)||
         st.batches*3+BAKERY_LICENSE.baked>s.provisions.baked)return false;
    }
  }
  if(hasFixture(s,'canteen')!==Boolean(s.canteen))return false;
  if(s.canteen!==undefined){
    const c=s.canteen;
    if(!c||Array.isArray(c)||!s.provisions||!canBuildCanteen(s)||!int(c.builtAt,s.bakery!.openedAt,s.time)||!int(c.meals,0,islandDay(s)-Math.floor(c.builtAt/24))||
       !int(c.shared,c.meals,c.meals*RESIDENT_IDS.length)||c.shared>s.provisions.shared||(c.redeemed!==undefined&&!int(c.redeemed,c.last?.used?.length??0,c.shared))||
       s.bakery!.used+s.provisions.stored+s.provisions.shared+c.meals>s.provisions.baked||
       (c.meals===0)!==(c.last===undefined)||(c.meals>0&&(!c.last||typeof c.last!=='object'||Array.isArray(c.last))))return false;
    if(c.last){const j=c.last;
      if(!int(j.day,Math.floor(c.builtAt/24)+c.meals,islandDay(s))||!Array.isArray(j.guests)||j.guests.length<1||new Set(j.guests).size!==j.guests.length||
        !j.guests.every(id=>RESIDENT_IDS.includes(id)&&s.residents[id]?.joinedAt!==undefined&&s.residents[id]!.joinedAt!<j.day*24)||
        !Array.isArray(j.used)||new Set(j.used).size!==j.used.length||!j.used.every(id=>j.guests.includes(id)&&islandDay(s)>j.day&&(s.residents[id]?.workDay??0)>=j.day+1)||
        c.shared<j.guests.length+c.meals-1||c.shared>j.guests.length+(c.meals-1)*RESIDENT_IDS.length)return false;
    }
  }
  if(hasFixture(s,'ceramics')!==Boolean(s.ceramics))return false;
  if(s.ceramics!==undefined){
    const c=s.ceramics;
    if(!c||Array.isArray(c)||!s.canteen?.meals||(s.canteen.redeemed??s.canteen.last?.used.length??0)<1||Object.keys(s.tiles).length<CERAMIC_TILES||!int(c.builtAt,s.canteen.builtAt,s.time)||
       !int(c.batches,0,islandDay(s)-Math.floor(c.builtAt/24))||!int(c.stored,0,CERAMIC_CAP)||!int(c.made)||
       c.made!==2*(c.batches-Number(c.readyAt!==undefined))||!int(c.shipped,0,islandDay(s)-Math.floor(c.builtAt/24))||
       c.stored+2*c.shipped+(c.pantry?PANTRY_COST.jars:0)+(s.cistern?CISTERN_COST.jars:0)+(s.orchard?.parcels?.sent??0)+freightPactCount(s)!==c.made||(c.pantry!==undefined&&c.pantry!==true)||
       (c.batches===0)!==(c.startedDay===undefined)||(c.shipped===0)!==(c.lastShipment===undefined)||
       (c.startedDay!==undefined&&!int(c.startedDay,Math.floor(c.builtAt/24)+c.batches,islandDay(s)))||
       (c.readyAt!==undefined&&(!int(c.readyAt,c.builtAt+CERAMIC_HOURS,s.time+CERAMIC_HOURS-1)||Math.floor((c.readyAt-CERAMIC_HOURS)/24)+1!==c.startedDay||c.stored+2>CERAMIC_CAP)))return false;
    if(c.shipped){const r=c.lastShipment;if(!r||!int(r.day,Math.floor(c.builtAt/24)+c.shipped,islandDay(s))||!TRAVEL_REGIONS.includes(r.region)||!s.market.known.includes(r.region))return false;}
  }
  if(s.cistern!==undefined){
    const c=s.cistern;
    if(!c||Array.isArray(c)||!s.ceramics||!int(c.builtAt,s.ceramics.builtAt,s.time)||!int(c.started,0,islandDay(s)-Math.floor(c.builtAt/24))||
      !int(c.stored,0,WATER_CAP)||!int(c.used)||c.stored+c.used+(s.coop?.fed??0)+(s.orchard?.started??0)+(s.orchard?.nursery?.started??0)!==WATER_BATCH*(c.started-Number(c.readyAt!==undefined))||
      tiles.filter(([,t])=>t.watered).length>c.used||(c.started===0)!==(c.lastDay===undefined)||
      (c.lastDay!==undefined&&!int(c.lastDay,Math.floor(c.builtAt/24)+c.started,islandDay(s)))||
      (c.readyAt!==undefined&&(!int(c.readyAt,c.builtAt+WATER_HOURS,s.time+WATER_HOURS-1)||Math.floor((c.readyAt-WATER_HOURS)/24)+1!==c.lastDay||c.stored+WATER_BATCH>WATER_CAP)))return false;
  }
  if(hasFixture(s,'coop')!==Boolean(s.coop))return false;
  if(s.coop!==undefined){
    const c=s.coop;
    if(!c||Array.isArray(c)||!canBuildCoop(s)||!int(c.builtAt,s.cistern!.builtAt,s.time)||
      !int(c.fed,0,islandDay(s)-Math.floor(c.builtAt/24))||!int(c.stored,0,EGG_CAP)||!int(c.cooked)||
      c.stored+2*c.cooked+freightPactCount(s)!==EGGS_PER_BATCH*(c.fed-Number(c.readyAt!==undefined))||
      3*c.cooked>(s.provisions?.baked??0)||(c.fed===0)!==(c.lastDay===undefined)||
      (c.lastDay!==undefined&&!int(c.lastDay,Math.floor(c.builtAt/24)+c.fed,islandDay(s)))||
      (c.readyAt!==undefined&&(!int(c.readyAt,c.builtAt+COOP_HOURS,s.time+COOP_HOURS-1)||Math.floor((c.readyAt-COOP_HOURS)/24)+1!==c.lastDay||c.stored+EGGS_PER_BATCH>EGG_CAP)))return false;
  }
  if(hasFixture(s,'orchard')!==Boolean(s.orchard))return false;
  if(s.orchard!==undefined){
    const o=s.orchard;
    if(!o||Array.isArray(o)||!canBuildOrchard(s)||!int(o.builtAt,s.inn!.builtAt,s.time)||
      !int(o.started,0,islandDay(s)-Math.floor(o.builtAt/24))||!int(o.stored,0,FRUIT_CAP)||!int(o.pressed)||
      o.stored+2*o.pressed+(o.parcels?.sent??0)+(o.nursery?.started??0)+freightPactCount(s)!==FRUIT_BATCH*(o.started-Number(o.readyAt!==undefined))||
      3*o.pressed+3*(s.coop?.cooked??0)>(s.provisions?.baked??0)||(o.started===0)!==(o.lastDay===undefined)||
      (o.lastDay!==undefined&&!int(o.lastDay,Math.floor(o.builtAt/24)+o.started,islandDay(s)))||
      (o.readyAt!==undefined&&(!int(o.readyAt,o.builtAt+FRUIT_HOURS,s.time+FRUIT_HOURS-1)||Math.floor((o.readyAt-FRUIT_HOURS)/24)+1!==o.lastDay||o.stored+FRUIT_BATCH>FRUIT_CAP)))return false;
  }
  if(s.seedContract!==undefined){
    const c=s.seedContract,v=s.orchard?.nursery;
    if(!c||Array.isArray(c)||!v||!hasFixture(s,'dock')||!int(c.completed,0)||!int(c.shipments,1,v.collected)||c.shipments!==2*c.completed+Number(c.active!==undefined)||!int(c.lastBatch,c.shipments,v.collected)||!int(c.lastDay,Math.floor(v.builtAt/24)+c.shipments,islandDay(s))||
     (c.active!==undefined&&(!TRAVEL_REGIONS.includes(c.active)||!s.market.known.includes(c.active)))||(c.completed===0)!==(c.lastRegion===undefined)||(c.lastRegion!==undefined&&(!TRAVEL_REGIONS.includes(c.lastRegion)||!s.market.known.includes(c.lastRegion))))return false;
  }
  if(s.freightPacts!==undefined){
    const p=s.freightPacts;if(!p||Array.isArray(p)||typeof p!=='object'||!s.seedContract?.completed||!hasFixture(s,'dock')||!s.orchard||!s.coop||!s.ceramics)return false;
    const records=Object.entries(p);if(!records.length||records.length>3)return false;
    const days=new Set<number>();let pending=0;const worked:Partial<Record<ResidentId,number>>={};
    for(const [region,record] of records){
      if(!TRAVEL_REGIONS.includes(region as TravelRegion)||!s.market.known.includes(region as TravelRegion)||!record||Array.isArray(record)||typeof record!=='object'||!Object.keys(record).every(k=>['sentAt','worker','completedAt'].includes(k))||
        !int(record.sentAt,Math.max(s.orchard.nursery!.builtAt,s.coop.builtAt,s.ceramics.builtAt),s.time-1)||
        ![8,9,10,11,13,14,15,16].includes(record.sentAt%24)||!RESIDENT_IDS.includes(record.worker))return false;
      const day=Math.floor(record.sentAt/24)+1,r=s.residents[record.worker];
      if(days.has(day)||!r||r.joinedAt===undefined||r.joinedAt>record.sentAt||r.workDay===undefined||r.workDay<day||
        record.completedAt!==undefined&&!int(record.completedAt,record.sentAt+FREIGHT_PACT_HOURS,s.time-1))return false;
      days.add(day);worked[record.worker]=(worked[record.worker]??0)+1;if((worked[record.worker]??0)>r.workCount)return false;
      if(record.completedAt===undefined)pending++;
    }
    if(pending>1)return false;
    const ordered=records.map(([,r])=>r!).sort((a,b)=>a.sentAt-b.sentAt);
    if(ordered.some((r,i)=>i>0&&(ordered[i-1].completedAt===undefined||ordered[i-1].completedAt!>=r.sentAt)))return false;
  }
  if(s.orchard?.nursery!==undefined){
    const v=s.orchard.nursery,o=s.orchard;
    if(!v||Array.isArray(v)||!canBuildNursery(s)||!int(v.builtAt,o.builtAt,s.time)||!int(v.started,0,islandDay(s)-Math.floor(v.builtAt/24))||!int(v.collected,0,v.started)||v.started-v.collected!==Number(v.readyAt!==undefined)||(v.started===0)!==(v.lastDay===undefined)||(v.started===0)!==(v.worker===undefined))return false;
    if(v.started>0){const r=s.residents[v.worker!];if(!RESIDENT_IDS.includes(v.worker!)||!r||r.joinedAt===undefined||r.workCount<1||!int(v.lastDay,Math.floor(v.builtAt/24)+v.started,islandDay(s))||(r.workDay??0)<v.lastDay!||v.started>Object.values(s.residents).reduce((n,r)=>n+r.workCount,0))return false;}
    if(v.readyAt!==undefined&&(!int(v.readyAt,v.builtAt+NURSERY_HOURS,s.time+NURSERY_HOURS-1)||Math.floor((v.readyAt-NURSERY_HOURS)/24)+1!==v.lastDay))return false;
  }
  if(s.orchard?.parcels!==undefined){
    const p=s.orchard.parcels,i=s.inn;
    if(!p||Array.isArray(p)||!i||!s.ceramics||!i.lastReceipt||!int(p.sent,1,i.stays)||!int(p.lastStay,p.sent,i.stays)||!int(p.lastDay,Math.floor(s.orchard.builtAt/24)+p.sent,islandDay(s))||!TRAVEL_REGIONS.includes(p.lastRegion)||!innRegions(s).includes(p.lastRegion)||(p.lastStay===i.stays&&(p.lastRegion!==i.lastReceipt.region||p.lastDay<i.lastReceipt.day)))return false;
  }
  if(hasFixture(s,'inn')!==Boolean(s.inn))return false;
  if(s.inn!==undefined){
    const i=s.inn;
    if(!i||Array.isArray(i)||!canBuildInn(s)||!int(i.builtAt,8,s.time)||!int(i.stays)||!int(i.meals,0,islandDay(s)-Math.floor(i.builtAt/24))||
      i.meals!==i.stays+Number(!!i.pending)||(i.meals===0)!==(i.lastDay===undefined)||(i.stays===0)!==(i.lastReceipt===undefined)||
      (i.lastDay!==undefined&&!int(i.lastDay,Math.floor(i.builtAt/24)+i.meals,islandDay(s)))||
      (s.bakery?.used??0)+(s.canteen?.meals??0)+s.provisions!.stored+s.provisions!.shared+i.meals>s.provisions!.baked)return false;
    if(i.servedRegions!==undefined&&(!Array.isArray(i.servedRegions)||i.servedRegions.length>i.stays||new Set(i.servedRegions).size!==i.servedRegions.length||i.servedRegions.some(k=>!TRAVEL_REGIONS.includes(k)||!s.market.known.includes(k))||(i.lastReceipt&&!i.servedRegions.includes(i.lastReceipt.region))))return false;
    if(i.prepaidStays!==undefined&&!int(i.prepaidStays,0,Math.min(i.stays,s.canteen?.redeemed??0)))return false;
    if(i.pending){const j=i.pending,r=s.residents[j.host];if((j.prepaid!==undefined&&j.prepaid!==true)||!TRAVEL_REGIONS.includes(j.region)||!s.market.known.includes(j.region)||!RESIDENT_IDS.includes(j.host)||!r||r.joinedAt===undefined||!r.workCount||(r.workDay??0)<i.lastDay!||!int(j.readyAt,i.builtAt+INN_HOURS,s.time+INN_HOURS-1)||Math.floor((j.readyAt-INN_HOURS)/24)+1!==i.lastDay)return false;}
    if(i.lastReceipt){const j=i.lastReceipt,r=s.residents[j.host];if(!TRAVEL_REGIONS.includes(j.region)||!s.market.known.includes(j.region)||!RESIDENT_IDS.includes(j.host)||!r||!int(j.day,Math.floor(i.builtAt/24)+i.stays,i.lastDay!)||(i.pending&&j.day>=i.lastDay!)||(r.workDay??0)<j.day)return false;}
  }
  if(hasFixture(s,'composter')!==Boolean(s.compost))return false;
  if(s.compost!==undefined&&(!s.compost||typeof s.compost!=='object'||Array.isArray(s.compost)||!int(s.compost.residue,0,RESIDUE_CAP)||!int(s.compost.stored,0,COMPOST_CAP)||!int(s.compost.made)||s.compost.made%2!==0||!int(s.compost.used)||s.compost.stored+s.compost.used!==s.compost.made||tiles.filter(([,t])=>t.fertilized).length>s.compost.used||(s.compost.readyAt!==undefined&&(!int(s.compost.readyAt,8,s.time+COMPOST_SEASON)||s.compost.stored+2>COMPOST_CAP))))return false;
  if(hasFixture(s,'freightpost')!==Boolean(s.freight))return false;
  if(s.freight!==undefined){
    const f=s.freight;
    if(!f||typeof f!=='object'||Array.isArray(f)||!int(f.sent)||!int(f.delivered)||f.sent-f.delivered!==Number(f.pending!==undefined)||!hasFixture(s,'oven')||(f.expanded!==undefined&&(f.expanded!==true||f.delivered<FREIGHT_EXPANSION.delivered||tiles.length<FREIGHT_EXPANSION.tiles))||
      (f.pending!==undefined&&(!f.pending||typeof f.pending!=='object'||!TRAVEL_REGIONS.includes(f.pending.region)||!s.market.known.includes(f.pending.region)||!int(f.pending.readyAt,8,s.time+6)||(f.pending.loads!==undefined&&(f.pending.loads!==2||!f.expanded)))))return false;
  }
  if(tiles.length>tileLimit(s)||!MATERIALS.every(k=>s.stock[k]<=stockLimit(s)))return false;
  return true;
}
export type IslandSave = 'saved'|'changed'|'unavailable';
export function migrateOneBlock(value:unknown): OneBlock|null {
  if(value&&typeof value==='object'&&(value as {schema?:unknown}).schema==='frontier-one-block'){
    let old=value as Omit<Partial<OneBlock>,'version'>&{version:number};
    // W94 voice is optional on all prior island saves. Unsupported or malformed
    // voice fields cannot invalidate the rest of a valid island.
    if(old.character?.voice!==undefined){
      const character={...old.character};
      if(validFrontierHeroVoice(character.voice))character.voice=heroVoiceFor(character);
      else delete character.voice;
      old={...old,character};value=old;
    }
    if(old.version===1||old.version===2||old.version===3||old.version===4||old.version===5){
      const upgraded={...old,...(old.version<3?{residents:old.version===1?{}:old.residents,tickets:0,tripSerial:0,successfulTrips:0,activeTrip:null,receipts:[]}:{}),...(old.version<4?{defenseSerial:0,defenseWins:0,defenseNextDay:1,activeDefense:null,lastDefense:null}:{}),...(old.version<5?{market:freshMarket(old.version>=3&&Array.isArray(old.receipts)?old.receipts.filter(r=>r&&Array.isArray(r.collected)):[])}:{}),version:6,architecture:freshArchitecture()} as OneBlock;
      return validOneBlock(upgraded)?upgraded:null;
    }
  }
  return validOneBlock(value)?value:null;
}
export function loadOneBlock(): OneBlock|null {
  try {return migrateOneBlock(JSON.parse(localStorage.getItem(ONE_BLOCK_KEY)??'null'));} catch {return null;}
}
export function saveOneBlock(s:OneBlock, expected: number|null): IslandSave {
  if(!validOneBlock(s))return 'unavailable';
  try {
    const raw=localStorage.getItem(ONE_BLOCK_KEY);
    if(raw!==null){const current=migrateOneBlock(JSON.parse(raw));if(!current||current.id!==s.id||current.revision!==expected)return 'changed';}
    else if(expected!==null)return 'changed';
    localStorage.setItem(ONE_BLOCK_KEY,JSON.stringify(s));return 'saved';
  }catch{return 'unavailable';}
}
