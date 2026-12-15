import type {IslandFieldStation} from './islandFieldStations';
import type {HairLook} from './islandSalonData';
import type {WearableDesigns} from './islandWearableDesignData';
import type {Look} from './islandClothesData';
import type {Scarf} from "./islandTailorData";
import type {IslandVisitorVisualPose} from './islandVisitorVisual';
import type {IslandOutdoorFixture} from './islandOutdoorTopology';
export type {IslandOutdoorFixture} from './islandOutdoorTopology';
import type {IslandSeasonalPickup} from './islandSeasonalPickupVisual';
import type {IslandPoint} from './engine';
import type {IslandWaterfallView} from './islandWaterfall';
import type {PathStyle} from './islandPathCatalog';

/** Structural view contract: rendering is read-only and independent of the save format. */
export type IslandSceneTerrain='grass'|'sand'|'sea'|'river'|'bridge'|'plaza'|'path';
export interface IslandScenePoint { x:number; z:number; }
export interface IslandSceneTile extends IslandScenePoint {terrain:IslandSceneTerrain}
export interface IslandSceneEntity extends IslandScenePoint {
  id:string; name:string;
  kind:'tree'|'flower'|'rock'|'house'|'shop'|'hall'|'dock'|'facility';
  item?:string;
}
export interface IslandSceneWorld {
  width:number;height:number;spawn:IslandScenePoint;
  tiles:readonly IslandSceneTile[];
  entities:readonly IslandSceneEntity[];
}
export interface IslandSceneResident extends IslandScenePoint {
  id:string;name:string;kind:string;
}
export interface IslandSceneConditions {
  day:number;hour:number;minute:number;season:string;weather:string;
}
export interface IslandFarmMarker extends IslandScenePoint {
  id:string;stage:'empty'|'planted'|'sprout'|'ripe';crop?:string;wet?:boolean;
}
export interface IslandScenePath extends IslandScenePoint {style:PathStyle;design?:string}
export interface IslandPathCursor extends IslandScenePoint {valid:boolean;style:PathStyle|'remove'}
export interface IslandHomeExterior extends IslandScenePoint {level:0|1}
export interface IslandHighlandRampVisual extends IslandScenePoint {dx:number;dz:number;style?:'stairs'}
export interface IslandSceneProps {
  world:IslandSceneWorld;
  state:{position:IslandScenePoint;seed?:string;mode?:'real'|'play';createdAt?:number;playerName?:string;gathered?:unknown;avatar?:string;wardrobe?:{wear?:Scarf};clothesWardrobe?:{wear?:Look};salonStyle?:{look?:HairLook}};
  residents:readonly IslandSceneResident[];
  conditions:IslandSceneConditions;
  lowQuality?:boolean;
  continuousMovement?:boolean;
  /** Optional render-only snapshot. Read from a stable callback/ref, with no
   * React updates during walking. A missing callback or empty array is off. */
  getVisitorPoses?:()=>readonly IslandVisitorVisualPose[];
  onVisitorPresented?:(pose:IslandVisitorVisualPose|null)=>void;
  seasonalPickups?:readonly IslandSeasonalPickup[];
  /** Local 32×32 design snapshot displayed on the hall flag; read-only. */
  islandFlagPixels?:string;
  /** Read-only local design ledger; unrelated to the world save. */
  wearableDesigns?:WearableDesigns;
  outdoorFixtures?:readonly IslandOutdoorFixture[];
  ponds?:readonly IslandPoint[];
  channel?:readonly IslandPoint[];
  waterfall?:IslandWaterfallView;
  highlands?:readonly IslandPoint[];
  highlandRamp?:IslandHighlandRampVisual;
  bridgeAxes?:Readonly<Record<string,'x'|'z'>>;
  paused?:boolean;
  /** Camera-only target while a local resident is speaking. Never persisted. */
  conversationResident?:string;
  /** Retain the rendered backdrop but yield GPU time to the map/work planner. */
  quietBackdrop?:boolean;
  oceanDive?:{submerged:boolean;spots:readonly IslandScenePoint[]};
  homeSite?:IslandHomeExterior;
  fieldStations?:readonly IslandFieldStation[];
  /** Explicitly built NW tile; callers must not pass a surveyed/bookmarked site. */
  builtLodgeOrigin?:Readonly<IslandScenePoint>;
  laidPaths?:readonly IslandScenePath[];
  pathCursor?:IslandPathCursor;
  farmPlots?:readonly IslandFarmMarker[];
  fossilSites?:readonly (IslandScenePoint&{id:string})[];
  nearbyBug?:IslandScenePoint&{color:string;winged:boolean};
  fishingFloat?:IslandScenePoint&{biting:boolean};
  label?:string;
  onTileSelect?:(x:number,z:number)=>void;
}


/** View-only framing for the 3×2 south-facing exterior, not a placement validator. */
export function islandSceneLodgeCenter(world:IslandSceneWorld,origin:IslandSceneProps['builtLodgeOrigin']){
  if(!origin||!Number.isSafeInteger(origin.x)||!Number.isSafeInteger(origin.z)
     ||origin.x<0||origin.z<0||origin.x>100||origin.z>100
     ||origin.x+3>world.width||origin.z+2>=world.height)return undefined;
  return {x:origin.x+1,z:origin.z+.5};
}


/** Match the scene's tile-centred projection. Ignore off-island and wet cells. */
export function islandSceneVisitorTile(world:IslandSceneWorld,ponds:IslandSceneProps['ponds'],x:number,z:number){
 if(!Number.isFinite(x)||!Number.isFinite(z))return;
 const a=Math.round(x),b=Math.round(z);
 if(a<0||b<0||a>=world.width||b>=world.height||ponds?.some(p=>p.x===a&&p.z===b))return;
 const terrain=world.tiles[b*world.width+a]?.terrain;
 return terrain==='sea'||terrain==='river'?undefined:terrain;
}
