import {newHomestead,homesteadTraining} from './homestead';
import {
  AFFIXES,
  CALLINGS,
  GOOD_IDS,
  IDEALS,
  ORIGINS,
  STAT_IDS,
  type Affix,
  type Biome,
  type Calling,
  type Good,
  type Goods,
  type Ideal,
  type Origin,
  type Rarity,
  type Slot,
  type Stat,
  type Text,
  type Weapon,
} from './content';
import type { BadgeId } from './guild';
import {validFrontierHeroVoice,type FrontierHeroVoice} from './heroVoiceSettings';
import type { ExpeditionAction } from './expeditions';
import { newFieldwork, type Fieldwork } from './fieldworkState';
import { ADDRESS_NAMES, DISCIPLINES, ENCOUNTER_RULES, type AddressName, type Discipline, type MealTrigger, type RunKind } from './frontierContent';
import { fieldCheck, fieldCondition, fieldRecipe, mealTrigger, newFrontier, runSeed, thirst, validFieldRules, type Frontier, type FrontierRules } from './frontierState';
import type { FieldOperation } from './frontierActions';
import type { BattleResearch } from './combatResearch';
import type { TechniqueId } from './battleTechniques';
import type { Tactics } from './fieldTactics';
import { newJourney, relicPower, type Formation, type Journey } from './journeyState';
import { mealEffect, type MealId } from './provisions';
import type { RuinAction } from './ruinSystems';
import type { Boon } from './tales';
import {
  ACADEMY_WORLD,
  addressKey,
  hash,
  type Address,
  type Mission,
  type Resident,
} from './world';

export const ADVENTURE_VERSION = 5;
export const MAX_PARTY_SIZE = 6;
export const MAX_LIGHT = 24;
export const MEAL_INTERVAL = 24;
export const CREATION_POINTS = 5;
export const START_STATS: Record<Stat, number> = { might: 2, finesse: 2, insight: 2, presence: 3 };
export const PORTRAIT_IDS = [
  ...Array.from({ length: 20 }, (_, i) => 'f' + (i + 1)),
  ...Array.from({ length: 20 }, (_, i) => 'm' + (i + 1)),
];

export const DEATH_RULES = ['permadeath', 'return-town'] as const;
export type DeathRule = (typeof DEATH_RULES)[number];

export type Character = {
  name: string;
  portrait: string;
  calling: Calling;
  origin: Origin;
  ideal: Ideal;
  stats: Record<Stat, number>;
  world: string;
  deathRule: DeathRule;
  discipline?: Discipline;
  runKind?: RunKind;
  fieldRules?: FrontierRules;
  addressedAs?: AddressName;
  /** Optional for all previous save versions. */
  voice?: FrontierHeroVoice;
};
export type Gear = {
  id: string;
  slot: Slot;
  weapon?: Weapon;
  rarity: Rarity;
  power: number;
  affix?: Affix;
  masterwork?: import('./content').Masterwork;
  found: number;
  tempered?: "reinforced" | "refitted";
  serviced?: true;
  material?: import("./regionalMaterials").MaterialSample;
};
export type Journal = {
  text: Text;
  dayHour: number;
  tone: 'story' | 'good' | 'risk';
  check?: Check;
  category?: import('./journalRecords').JournalCategory;
  eventId?: string;
  serviceOutcome?: {slot:Slot;amount:number};
};
export type Check = {
  stat: Stat;
  faces: number[];
  natural: number;
  bonus: number;
  total: number;
  target: number;
  outcome: 'critical' | 'success' | 'partial' | 'fail';
  inspiration: boolean;
};
export type Garden = {
  /** New city lots remain undeveloped until the player constructs a room. */
  cityLand?: true;
  plot?: number[][];
  terrain?: number[];
  water?: number[];
  walls?: import('./plot').EdgeWalls;
  wallDecor?: import('./wallDecor').WallDecorLayer;
  roomSettings?: import('./plot').RoomSettings;
  furnitureOffsets?: import('./furnitureOffset').FurnitureOffsets;
  furnitureDyes?: import('./furnitureDye').FurnitureDyes;
  level: number;
  planted: number[];
  apiary?: import('./apiary').ApiaryCycle;
  hens?: import('./livestock').Hens;
  artisanOrder?: import('./artisanOrders').ArtisanProgress;
  visits?: import('./homeVisits').VisitHistory;
  lodging?: import('./homeLodging').LodgingHistory;
  shop?: import('./homeShop').ShopHistory;
  pantry?: import('./pantry').PantryStock;
  crops?: import('./crops').Crop[];
  seedBank?: import('./crops').SeedBank;
  additions?: Partial<Record<import('./building').Improvement, number>>;
};
export type Friend = {
  resident: Resident;
  trust: number;
  visitedDay: number;
  offeredDay: number;
  dispatchDay?: number;
  memories?: number;
  bondDay?: number;
  dailyMoments?: number;
  wish?: import('./residentWishes').ResidentWishRecord;
  travelMemory?: import('./companionTravel').CompanionMemory;
  creature?: number;
};
export type DungeonRecord = { layoutVersion?:2; seen: number[]; cleared: number[]; inspected: number[]; beacon?:number; revisit?:import("./dungeonRevisit").DungeonRevisit; supplyCache?:import("./dungeonSupply").DungeonSupply; survey?:import("./dungeonSurvey").DungeonSurvey; waymarks?:import("./dungeonWaymark").DungeonWaymark[]; recon?:import("./dungeonRecon").DungeonRecon[] };
export type Enemy = {
  template: number;
  hp: number;
  max: number;
  power: number;
  pattern: number;
  stagger: boolean;
  known: boolean;
  epithets?: Text;
  pinnedUntil?: number;
  markedUntil?: number;
};
export type Ally = { id: string; hp: number; max: number; braced?: boolean };
export type Encounter = {
  cell: number;
  guardian: boolean;
  guardianCountered?:true;
  research?:BattleResearch;
  preparedTurn?: number;
  supportAlly?: string;
  rescueUsed?: true;
  callingPractice?: "performed" | "bonus";
  bound: boolean;
  turn: number;
  enemies: Enemy[];
  allies?: Ally[];
  combo: number;
  guard: boolean;
  riposte?: boolean;
  coordinated?: boolean;
  tideWard?: boolean;
  surprise: boolean;
  tactics?: Tactics;
};
export type Delve = {
  surface?: true;
  floor: number;
  cell: number;
  previous: number | null;
  direction: number;
  light: number;
  threat: number;
  encounter: Encounter | null;
};
export type Counters = {
  combats: number;
  pacified: number;
  guardians: number;
  jobs: number;
  contracts: number;
  crafted: number;
  harvests: number;
  lessons: number;
  landmarks: number;
  trades: number;
};
export type ActiveMission = Mission & { baseline: number };
export type Adventure = {
  version: typeof ADVENTURE_VERSION;
  id: string;
  revision: number;
  tutorial?: import('./clearingTutorialModel').TutorialClearing;
  homestead?: import('./homestead').Homestead;
  character: Character;
  journey: Journey;
  fieldwork: Fieldwork;
  frontier: Frontier;
  location: Address;
  homeGate: Address;
  gates: Record<string, Address>;
  knownTowns: Record<string, Address>;
  marketJournal?: import('./marketJournal').MarketJournal;
  businessAccounts?: import('./businessAccounts').BusinessAccounts;
  exploredLandmarks: Record<string, boolean>;
  townTales: Record<string, { boon?: Boon; day: number }>;
  time: number;
  lastMealAt: number;
  fallenAt: number | null;
  defeats: number;
  level: number;
  xp: number;
  talent: number;
  gold: number;
  hp: number;
  focus: number;
  fatigue: number;
  inspiration: number;
  goods: Goods;
  gear: Gear[];
  equipment: Partial<Record<Slot, string>>;
  weaponTraining?: Partial<Record<Weapon, number>>;
  combatDiscipline?: import('./combatDiscipline').DisciplineChoice;
  callingPractice?: number;
  callingApprenticeship?: import('./callingApprenticeship').CallingApprenticeship;
  lifePractice?: import('./lifePractice').LifePractice;
  nextGear: number;
  workshop: Record<string, Garden>;
  friends: Record<string, Friend>;
  followers: string[];
  companionTrip?: import('./companionTravel').CompanionTrip;
  townWork: Record<string, number>;
  festivalHistory?: import('./festival').FestivalHistory;
  facilityLedger?: import('./facilityEconomy').FacilityLedger;
  communityCoops?: import('./communityCoop').CommunityCoops;
  guestContacts?: import('./marketGuests').GuestContacts;
  residentCorrespondence?: import('./residentCorrespondence').ResidentCorrespondence;
  circleHistory?: import('./diningCircle').CircleHistory;
  lastGather: { location: string; time: number } | null;
  inspirationLessonDay: number;
  mission: ActiveMission | null;
  fulfilled: string[];
  floors: Record<string, DungeonRecord>;
  deepest: Record<string, number>;
  delve: Delve | null;
  regionExpedition?: import('./expeditionRegions').RegionTrip;
  regionHistory?: import('./expeditionRegions').RegionHistory;
  regionDiscoveries?: import('./expeditionRegions').RegionDiscoveries;
  regionWorks?: import('./expeditionRegions').RegionWorks;
  surfaceTrip?: import('./outdoor').SurfaceTrip;
  surfaceClears?: Record<string, number>;
  landmarkTrail?: import('./landmarks').LandmarkTrail;
  ecologyTrail?: import('./ecology').EcologyTrail;
  travelerTrail?: import('./traveler').TravelerTrail;
  riverTrail?: import('./riverCrossing').RiverTrail;
  outpostVisit?: import('./roadsideOutposts').OutpostVisit;
  shelterTrail?: import('./shelter').ShelterTrail;
  counters: Counters;
  badges: Partial<Record<BadgeId, number>>;
  goals: Array<{ id: string; text: string; complete: boolean }>;
  journal: Journal[];
  rng: number;
};

export type LifeActivity =
  | 'work'
  | 'gather'
  | 'fish'
  | 'practice'
  | 'survey'
  | 'performance'
  | 'forage';
export type SocialActivity = 'talk' | 'gift' | 'assist' | 'recruit' | 'dismiss';
export type CombatMove =
  | 'strike'
  | 'heavy'
  | 'quick'
  | 'spark'
  | 'guard'
  | 'study'
  | 'parley'
  | 'befriend'
  | 'retreat'
  | TechniqueId;
export type DelveMove = 'forward' | 'backward' | 'left' | 'right';
export type DungeonVerb =
  | 'confront'
  | 'open'
  | 'inspect'
  | 'pick'
  | 'force'
  | 'harvest'
  | 'meditate'
  | 'sneak'
  | 'descend'
  | 'ascend';
export type Action =
  | import('./marketJournal').MarketJournalAction
  | import('./businessAccounts').BusinessAction
  | {type:'hero-voice';voice:FrontierHeroVoice;revision:number}
  | import('./roadsideOutposts').OutpostAction
  | {type:'calling-apprentice';revision:number}
  | import('./clearingTutorialModel').TutorialAction
  | import('./homestead').HomesteadAction
  | import('./cityProperty').CityLandAction
  | import('./specimenMuseum').MuseumAction
  | import('./bardStage').StageAction
  | ExpeditionAction
  | RuinAction
  | { type: 'field'; operation: FieldOperation }
  | { type:'place-dungeon-beacon'; cell:number; depth:number; revision:number }
  | import('./dungeonRevisit').DungeonRevisitAction
  | import('./dungeonSupply').DungeonSupplyAction
  | import('./dungeonSurvey').DungeonSurveyAction
  | import('./dungeonWaymark').DungeonWaymarkAction
  | import('./dungeonRecon').DungeonReconAction
  | import('./dungeonTrapCross').TrapCrossAction
  | { type: 'auto-walk'; target?: number }
  | { type: 'dungeon-itinerary'; goal:number; revision:number; lightPolicy?:'lit'|'oil' }
  | { type: 'tactical-step'; cell: number }
  | { type: 'tactical-leap'; cell:number; revision:number }
  | { type: 'tactical-ignite'; cell:number; revision:number }
  | { type: 'tactical-breach'; cell:number; revision:number }
  | { type: 'tactical-screen'; cell:number; revision:number }
  | { type: 'tactical-bind'; cell:number; revision:number }
  | { type: 'tactical-cool'; cell:number; revision:number }
  | { type: 'tactical-aim'; target: number }
  | { type: 'combat-discipline'; id: import('./combatDiscipline').DisciplineId; revision:number }
  | { type: 'party-tonic'; id:string; good:'tonic'|'strongTonic'; revision:number }
  | { type: 'party-support'; id:string; target:number; revision:number }
  | { type: 'party-reposition'; id:string; cell:number; revision:number }
  | { type: 'spear-draw'; target:number; revision:number }
  | { type: 'spell-seal'; target:number; revision:number }
  | { type: 'party-protect'; id:string; revision:number }
  | { type: 'combat-preparation'; id: import('./combatDiscipline').Preparation; target:number; revision:number }
  | { type: 'faction-favor'; resident: string }
  | { type: 'faction-mediation'; resident:string; revision:number }
  | { type: 'cook-dish' | 'eat-dish'; id: MealId }
  | import('./artisanExchange').ArtisanExchangeAction
  | { type:'file-tasting'; id:MealId; revision:number }
  | { type: 'formation'; id: Formation }
  | { type: 'tale'; option: number }
  | { type: 'travel'; direction: number }
  | { type: 'gate'; world: string }
  | { type: 'return-home' | 'set-home' }
  | { type: 'life'; activity: LifeActivity; separate?: true; revision?: number }
  | { type: 'rest'; rest: 'bench' | 'inn' | 'home'; hours?: number; quote?: number }
  | {type:'town-wait-hour';revision:number}
  | { type: 'trade'; good: Good; sell: boolean; supply?: boolean; courier?: string; bundleId?: string; stallOrder?: string; stallSale?: true; stallWorker?: string; stallQuote?: string; stallPrice?: number }
  | import('./communityCoop').CoopAction
  | import('./publicWorks').PublicProjectAction
  | import('./townTourism').TourismAction
  | import('./townWarehouse').WarehouseAction
  | import('./marketGuests').GuestAction
  | import('./diningCircle').CircleAction
  | { type: 'social'; id: string; verb: SocialActivity }
  | { type: 'bond'; id: string; approach: 'give' | 'talk' }
  | { type: 'creature-care'; id: string; revision: number }
  | import('./residentCorrespondence').CorrespondenceAction
  | { type: 'resident-wish'; id: string; operation: 'promise' | 'deliver' | import('./residentWishes').ProjectOperation; revision: number }
  | { type: 'yard-wall-decor'; cell:number; direction:import('./plot').EdgeDirection; art:import('./wallDecor').WallDecorId|null; revision:number }
  | { type: 'yard-room-blueprint'; source:string; target:number; revision:number }
  | { type: 'yard-wall-perimeter'; from:number; to:number; material:number; revision:number }
  | { type: 'yard-floor-area'; from:number; to:number; material:number; revision:number }
  | { type: 'plot'; cell:number; piece:number|null }
  | { type: 'terrain'; cell:number; radius:import('./plot').TerrainRadius; mode:import('./plot').TerrainMode }
  | { type: 'water'; cell:number; radius:import('./plot').TerrainRadius; mode:import('./plot').WaterMode }
  | { type: 'edge-wall'; cell:number; direction:import('./plot').EdgeDirection; operation:import('./plot').EdgeOperation; material?:number }
  | { type: 'yard-expand' }
  | { type: 'yard-expand-large'; revision:number }
  | { type: 'yard-expand-estate'; target:import('./plot').EstateSide; revision:number }
  | { type: 'yard-finish'; target:import('./plot').FinishTarget; material:number; revision:number }
  | { type: 'yard-dye'; anchor:number; piece:number; dye:import('./furnitureDye').FurnitureDye|null; revision:number }
  | { type: 'yard-offset'; anchor:number; piece:number; x:number; y:number; revision:number }
  | { type: 'yard-move'; source:number; target:number; direction:number; piece:number; revision:number }
  | { type: 'yard-room'; room:string; name:string; purpose:import('./plot').RoomUse; roof:import('./plot').RoomRoof }
  | { type: 'yard-undo' | 'yard-redo'; revision:number }
  | { type: 'build'; mode: 'buy' | 'raise' | 'upgrade' | 'plant' | 'harvest'; worker?: string }
  | { type: 'craft'; recipe: Good | Slot; worker?: string; count?: number; material?: Biome; revision?: number }
  | { type: 'apiary'; mode: 'tend'|'collect'; town: string; cycle: number; worker?: string }
  | { type: 'livestock'; mode:'adopt'|'feed'|'collect'; town:string; revision:number; worker?:string }
  | { type: 'artisan-order'; mode:'accept'|'deliver'; town:string; round:number; revision:number; worker?:string }
  | { type: 'festival'; mode:'sale'|'share'; town:string; week:number; revision:number }
  | { type: 'home-visit'; kind:import('./homeVisits').VisitKind; room:string;good:Good; resident:string; town:string; revision:number }
  | import('./homeLodging').LodgingAction
  | import('./homeShop').ShopAction
  | import('./companionTravel').CompanionTravelAction
  | { type: 'household'; service:import('./household').HouseholdService; cell:number; furniture:number; room:string; town:string; revision:number }
  | { type: 'pantry'; mode:'deposit'|'withdraw'; good:Good; amount:number; town:string; revision:number }
  | { type: 'crop'; mode:'sow'|'water'|'harvest'; kind:import('./crops').CropKind; town:string; revision:number; cropId?:number; worker?:string; selection?:import('./crops').SeedTrait }
  | { type: 'return-material'; biome: Biome; revision: number }
  | { type: 'equip' | 'salvage' | 'sell-gear'; id: string }
  | { type: 'recover-gear'; id: string; revision: number }
  | { type: 'temper-gear'; id: string; revision: number; choice: 'reinforce' | Affix }
  | { type: 'service-gear'; id:string; revision:number }
  | { type: 'use'; good: 'tonic' | 'lantern' | 'ration' | 'fieldKit' | 'strongTonic' }
  | { type: 'inn-meal'; quote?:number }
  | { type: 'fabricate'; recipe: import('./building').BlueprintId; material?: Biome; revision?: number }
  | { type: 'build-improvement'; improvement: import('./building').Improvement }
  | { type: 'train'; stat: Stat }
  | { type: 'lesson'; correct: number }
  | { type: 'mission'; id: string }
  | { type: 'claim-mission' | 'cancel-mission' }
  | { type: 'badge'; id: BadgeId }
  | { type: 'goal'; text: string }
  | { type: 'complete-goal'; id: string }
  | { type: 'bypass-encounter'; inspiration: boolean; revision: number }
  | { type: 'enter'; floor?: number; layoutVersion?:2 }
  | { type: 'surface-encounter'; cell: number; event: boolean }
  | { type: 'leave-surface' }
  | import('./regionalStories').RegionalStoryAction
  | import('./regionalExchange').RegionalExchangeAction
  | import('./landmarks').LandmarkAction
  | { type: 'leave-landmark' }
  | import('./ecology').EcologyAction
  | { type: 'leave-ecology' }
  | import('./traveler').TravelerAction
  | { type: 'leave-traveler' }
  | import('./shelter').ShelterAction
  | import('./cacheTrail').CacheAction
  | import('./routeSurvey').RouteSurveyAction
  | import('./rareHarvest').RareHarvestAction
  | import('./expeditionRegions').RegionAction
  | import('./wildlifeWatch').WildlifeAction
  | import('./weatherBulletin').BulletinAction
  | import('./weatherStudy').WeatherStudyAction
  | import('./riverCrossing').RiverAction
  | import('./subregions').SubregionAction
  | import('./trailFreight').FreightAction
  | { type: 'leave-shelter' }
  | { type: 'leave-delve' }
  | { type: 'move'; direction: DelveMove; target?: number }
  | { type: 'feature'; verb: DungeonVerb; symbol?: number; layoutVersion?:2 }
  | { type: 'combat'; move: CombatMove; target: number }
  | { type: 'auto-combat'; target: number }
  | { type: 'rescue-companion'; id: string; revision: number };

export function worldCode(input: string) {
  return input
    .trim()
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}-]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28);
}
export const freshWorldCode = () =>
  'world-' +
  (
    globalThis.crypto?.getRandomValues(new Uint32Array(1))[0] ??
    Math.floor(Math.random() * 0xffffffff)
  ).toString(36);
export const defaultCharacter = (): Character => ({
  name: '',
  portrait: 'f1',
  calling: 'vanguard',
  origin: 'academy',
  ideal: 'discovery',
  stats: { ...START_STATS },
  world: ACADEMY_WORLD,
  deathRule: 'permadeath',
});
export function validCharacter(c: Character) {
  return (
    c &&
    typeof c.name === 'string' &&
    c.name.trim().length > 0 &&
    c.name.length <= 24 &&
    PORTRAIT_IDS.includes(c.portrait) &&
    Object.hasOwn(CALLINGS, c.calling) &&
    Object.hasOwn(ORIGINS, c.origin) &&
    Object.hasOwn(IDEALS, c.ideal) &&
    typeof c.world === 'string' &&
    Boolean(worldCode(c.world)) &&
    DEATH_RULES.includes(c.deathRule) &&
    (c.discipline === undefined || Object.hasOwn(DISCIPLINES, c.discipline)) &&
    (c.runKind === undefined || Object.hasOwn(ENCOUNTER_RULES, c.runKind)) &&
    (c.fieldRules === undefined || validFieldRules(c.fieldRules)) &&
    (c.addressedAs === undefined || Object.hasOwn(ADDRESS_NAMES, c.addressedAs)) &&
    (c.voice===undefined||validFrontierHeroVoice(c.voice)) &&
    c.stats &&
    STAT_IDS.every((id) => Number.isInteger(c.stats[id]) && c.stats[id] >= 1 && c.stats[id] <= 4) &&
    STAT_IDS.reduce((sum, id) => sum + c.stats[id] - 1, 0) === CREATION_POINTS
  );
}

export function startAdventure(character: Character, id: string, tutorial: boolean|'homestead'=false): Adventure | null {
  if (!validCharacter(character)) return null;
  const origin = ORIGINS[character.origin];
  const calling = CALLINGS[character.calling];
  const fixedSeed = runSeed(character.runKind ?? 'classic');
  const region = fixedSeed ?? worldCode(character.world).slice(0, 14);
  const world = 'road-' + hash(fixedSeed ?? (region + '/' + id)).toString(36) + '-' + region;
  const location = { world, x: origin.start[0], y: origin.start[1] };
  const goods = Object.fromEntries(GOOD_IDS.map((good) => [good, 0])) as Goods;
  goods.herb = 1;
  goods.tonic = 2;
  goods.lantern = 2;
  goods.ration = 2;
  goods.timber = 1;
  goods[origin.good] += 2;
  goods[calling.good] += 2;
  const weapon: Gear = {
    id: 'starting-weapon',
    slot: 'weapon',
    weapon: calling.gear,
    rarity: 'common',
    power: 2,
    found: 1,
  };
  const gear: Gear[] = [weapon];
  const equipment: Adventure['equipment'] = { weapon: weapon.id };
  if (character.origin === 'hills') {
    gear.push({ id: 'wool-coat', slot: 'coat', rarity: 'common', power: 1, found: 1 });
    equipment.coat = 'wool-coat';
  }
  const state: Adventure = {
    version: ADVENTURE_VERSION,
    id,
    revision: 0,
    ...(tutorial==='homestead'?{homestead:newHomestead()}:tutorial ? {tutorial:{stage:'walk' as const,cell:12,direction:2}} : {}),
    character: { ...character, stats: { ...character.stats }, name: character.name.trim(), world, deathRule: character.runKind === 'wander' ? 'return-town' : character.deathRule },
    journey: newJourney(),
    fieldwork: newFieldwork(),
    frontier: newFrontier(location, 8, character.discipline, character.runKind, character.fieldRules),
    location,
    homeGate: location,
    gates: { [world]: location },
    knownTowns: { [addressKey(location)]: location },
    exploredLandmarks: {},
    townTales: {},
    time: 8,
    lastMealAt: 8,
    fallenAt: null,
    defeats: 0,
    level: 1,
    xp: 0,
    talent: 0,
    gold: character.origin === 'harbor' ? 44 : 32,
    hp: 0,
    focus: 0,
    fatigue: 0,
    inspiration: 1,
    goods,
    gear,
    equipment,
    weaponTraining: {},
    nextGear: 1,
    workshop: {},
    friends: {},
    followers: [],
    townWork: {},
    lastGather: null,
    inspirationLessonDay: 0,
    mission: null,
    fulfilled: [],
    floors: {},
    deepest: {},
    delve: null,
    counters: {
      combats: 0,
      pacified: 0,
      guardians: 0,
      jobs: 0,
      contracts: 0,
      crafted: 0,
      harvests: 0,
      lessons: 0,
      landmarks: 0,
      trades: 0,
    },
    badges: {},
    goals: [],
    journal: [],
    rng: hash(world + '/' + (fixedSeed ? character.origin : id)),
  };
  state.hp = maxHp(state);
  state.focus = maxFocus(state);
  note(state, [
    '旅の記録を開いた。行き先は自分で決めよう。',
    'You open your travel journal. The next page is yours.',
  ]);
  return state;
}

export const equipped = (s: Adventure, slot: Slot) =>
  s.gear.find((gear) => s.equipment[slot] === gear.id);
const wears = (s: Adventure, affix: Affix) =>
  (['weapon', 'coat', 'charm'] as Slot[]).filter((slot) => equipped(s, slot)?.affix === affix)
    .length;
export const scoreFor = (s: Adventure, stat: Stat) =>
  s.character.stats[stat] +
  (['weapon', 'coat', 'charm'] as Slot[]).filter((slot) => {
    const affix = equipped(s, slot)?.affix;
    return affix && AFFIXES[affix].stat === stat;
  }).length;
export const maxHp = (s: Adventure) =>
  20 + s.character.stats.might * 3 + s.level * 3 + wears(s, 'vigor') * 4;
export const maxFocus = (s: Adventure) =>
  5 +
  s.character.stats.insight +
  Math.floor(s.level / 2) +
  (s.character.calling === 'scholar' ? 3 : 0) +
  wears(s, 'focus') * 2 +
  (equipped(s, 'charm')?.power ?? 0);
export const armor = (s: Adventure) =>
  (equipped(s, 'coat')?.power ?? 0) + wears(s, 'sturdy') + relicPower(s, 'alpine') + mealEffect(s, 'armor') + Number(fieldCondition(s, 'ward')) * 2;
export const xpGoal = (level: number) => 18 + level * 8;
export const missedMeals = (s: Adventure) =>
  Math.floor(Math.max(0, s.time - s.lastMealAt) / MEAL_INTERVAL);
export const hoursUntilMeal = (s: Adventure) =>
  Math.max(0, MEAL_INTERVAL - (s.time - s.lastMealAt));
export const hungerPenalty = (s: Adventure) =>
  missedMeals(s) ? Math.min(9, 1 + 2 * missedMeals(s)) : 0;

export function advance(s: Adventure, hours: number) {
  const before = missedMeals(s);
  const beforeThirst = Math.floor(thirst(s) / 12);
  const infected = fieldCondition(s, 'spore');
  const priorTime = s.time;
  s.time += hours;
  const afterThirst = Math.floor(thirst(s) / 12);
  if (s.hp > 0 && afterThirst >= 2 && beforeThirst < afterThirst) {
    s.hp = Math.max(0, s.hp - (afterThirst - Math.max(1, beforeThirst)) * 2);
    s.focus = Math.max(0, s.focus - 2);
    note(s, ['水が足りず、体力と集中を失った。', 'Dehydration costs HP and Focus.'], 'risk');
  }
  if (s.hp > 0 && infected && Math.floor(priorTime / 8) < Math.floor(Math.min(s.time, s.frontier.conditions.spore ?? s.time) / 8)) {
    s.focus = Math.max(0, s.focus - 1);
  }
  const after = missedMeals(s);
  if (s.hp <= 0 || before >= after) return;
  for (let day = before + 1; day <= after && s.hp > 0; day++) {
    s.hp = Math.max(0, s.hp - Math.ceil(maxHp(s) * Math.min(0.56, 0.15 + day * 0.08)));
    s.focus = Math.max(0, s.focus - Math.ceil(maxFocus(s) * Math.min(1, 0.25 * day)));
    s.fatigue = Math.min(9, s.fatigue + 3);
  }
  note(s, [
    '食事を抜いた。体力と集中が落ち、判定が不利になった。',
    'You missed a meal. HP and Focus fell, and checks are harder.',
    'しょくじを ぬいた。たいりょくと しゅうちゅうが おち、はんていが ふりに なった。',
  ], 'risk');
}
export const recover = (s: Adventure, hp: number, focus: number) => {
  if (s.hp <= 0) return;
  const factor = missedMeals(s) >= 2 ? 0 : missedMeals(s) === 1 ? 0.35 : 1;
  const meal = hp > 0 ? mealEffect(s, 'recovery') : 0;
  s.hp = Math.min(maxHp(s), s.hp + Math.floor((hp + meal) * factor));
  s.focus = Math.min(maxFocus(s), s.focus + Math.floor(focus * factor));
};
export function consumeFieldRecipe(s: Adventure, trigger: MealTrigger) {
  const meal = fieldRecipe(s);
  if (!meal || mealTrigger(meal) !== trigger) return false;
  s.frontier.recipe = null;
  if (meal.id === 'blend') {
    if (meal.spice === 'seed') s.fatigue = Math.max(0, s.fatigue - 1);
    else if (meal.spice === 'herb') recover(s, 5, 0);
    else recover(s, 0, 3);
  }
  return true;
}
export function finishDefeat(s: Adventure) {
  if (s.hp > 0 || s.fallenAt !== null) return false;
  if(s.tutorial?.stage==='combat'||homesteadTraining(s)){
    // Training defeat is recoverable even for a future permadeath adventure.
    s.delve=null;delete s.surfaceTrip;s.hp=maxHp(s);s.focus=maxFocus(s);
    s.fatigue=0;s.frontier.injuries={};s.frontier.conditions={};
    if(homesteadTraining(s)){s.lastMealAt=s.time;s.frontier.hydration=s.time;}
    note(s,['練習中なので広場で立ち上がった。もう一度挑戦しよう。','You recover at the clearing during practice. Try again.','れんしゅう だから たちあがった。もういちど。'],'risk');
    return true;
  }
  // A completed homestead persists, but an ordinary rescue/permadeath leaves its active field.
  if(s.homestead?.active)s.homestead.active=false;
  s.defeats++;
  s.delve = null;
  if (s.character.deathRule === 'permadeath') {
    s.fallenAt = s.time;
    note(s, [
      'ここで旅が終わった。足跡は旅日誌に残る。',
      'Your adventure ends here. Your travels remain in the journal.',
      'ここで たびが おわった。あしあとは たびにっしに のこる。',
    ], 'risk');
  } else {
    const fee = Math.min(s.gold, 4 + Math.ceil(s.gold * 0.17));
    s.gold -= fee;
    advance(s, 7);
    s.lastMealAt = s.time;
    s.frontier.hydration = s.time;
    if (s.frontier.checkpoint) s.location = { ...s.frontier.anchor };
    s.frontier.injuries = {};
    s.frontier.conditions = {};
    s.fatigue = 4;
    s.hp = Math.ceil(maxHp(s) * 0.6);
    s.focus = Math.ceil(maxFocus(s) * 0.5);
    note(s, [
      '町に運ばれ、食事と手当てを受けた。救助費 ' + fee + ' G。',
      'You were taken to town, fed and treated. Rescue cost ' + fee + ' G.',
    ], 'risk');
  }
  return true;
}
export function awardExperience(s: Adventure, xp: number) {
  s.xp += xp;
  while (s.xp >= xpGoal(s.level)) {
    s.xp -= xpGoal(s.level);
    s.level++;
    s.talent++;
    recover(s, 8, 4);
    note(
      s,
      [
        `レベル${s.level}。能力を伸ばすポイントを1獲得した。`,
        `Level ${s.level}. You gained one attribute point.`,
      ],
      'good',
    );
  }
}
export function note(s: Adventure, copy: Text, tone: Journal['tone'] = 'story', check?: Check) {
  s.journal.unshift({ text: copy, dayHour: s.time, tone, ...(check ? { check } : {}) });
  if (s.journal.length > 36) s.journal.length = 36;
}
export function nextRandom(s: Pick<Adventure, 'rng'>, max: number) {
  s.rng = (Math.imul(1664525, s.rng) + 1013904223) >>> 0;
  return Math.floor((s.rng / 4294967296) * max);
}

export const checkBonus = (s: Adventure, stat: Stat) =>
  scoreFor(s, stat) +
  fieldCheck(s, stat) +
  mealEffect(s, stat) +
  (stat === 'insight' ? relicPower(s, 'academy') : 0) +
  (CALLINGS[s.character.calling].stat === stat ? 2 : 0) +
  Math.floor((s.level - 1) / 3) -
  Math.min(3, Math.floor(s.fatigue / 3)) -
  hungerPenalty(s) +
  (s.followers.some(
    (id) =>
      s.friends[id]?.resident.role &&
      ((stat === 'insight' && s.friends[id].resident.role === 'reader') ||
        (stat === 'presence' && s.friends[id].resident.role === 'broker')),
  )
    ? 1
    : 0);
export function rollCheck(
  s: Adventure,
  stat: Stat,
  target: number,
  spendInspiration = false,
  mod = 0,
): Check {
  const inspiration = spendInspiration && s.inspiration > 0;
  if (inspiration) s.inspiration--;
  const faces = [1 + nextRandom(s, 20)];
  if (inspiration) faces.push(1 + nextRandom(s, 20));
  if (fieldCondition(s, 'foresight')) {
    faces.push(1 + nextRandom(s, 20));
    delete s.frontier.conditions.foresight;
  }
  const natural = Math.max(...faces);
  const bonus = checkBonus(s, stat) + mod;
  const total = natural + bonus;
  const outcome =
    natural === 20
      ? 'critical'
      : natural === 1
        ? 'fail'
        : total >= target
          ? 'success'
          : total >= target - 2
            ? 'partial'
            : 'fail';
  return { stat, faces, natural, bonus, total, target, outcome, inspiration };
}
export const succeeded = (check: Check) =>
  check.outcome === 'success' || check.outcome === 'critical';
export const awardInspiration = (s: Adventure) => {
  s.inspiration = Math.min(s.inspiration + 1, 5);
};

export function affordable(s: Adventure, costs: Partial<Goods>) {
  return GOOD_IDS.every((good) => s.goods[good] >= (costs[good] ?? 0));
}
export function spendGoods(s: Adventure, costs: Partial<Goods>) {
  if (!affordable(s, costs)) return false;
  for (const good of GOOD_IDS) s.goods[good] -= costs[good] ?? 0;
  return true;
}

export function gearLabel(gear: Gear, base: Text, affix?: Text): Text {
  return [(affix ? affix[0] + 'の' : '') + base[0], (affix ? affix[1] + ' ' : '') + base[1]];
}
