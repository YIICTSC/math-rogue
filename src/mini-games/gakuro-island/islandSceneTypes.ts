import type {IslandSeasonalPickup} from './islandSeasonalPickupVisual';
import type {IslandPoint} from './engine';
import type {PathStyle} from './islandPathCatalog';

/** Structural view contract: rendering is read-only and independent of the save format. */
export type IslandSceneTerrain='grass'|'sand'|'sea'|'river'|'bridge'|'plaza'|'path';
export interface IslandScenePoint { x:number; z:number; }
export interface IslandSceneTile extends IslandScenePoint {terrain:IslandSceneTerrain}
export interface IslandSceneEntity extends IslandScenePoint {
  id:string; name:string;
  kind:'tree'|'flower'|'rock'|'house'|'shop'|'hall'|'dock';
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
export interface IslandScenePath extends IslandScenePoint {style:PathStyle}
export interface IslandPathCursor extends IslandScenePoint {valid:boolean;style:PathStyle|'remove'}
export interface IslandHomeExterior extends IslandScenePoint {level:0|1}
export interface IslandOutdoorFixture extends IslandScenePoint {
  fixture:'low-fence'|'flower-planter'|'wayfinding-sign';
  rotation:0|1|2|3;
}
export interface IslandHighlandRampVisual extends IslandScenePoint {dx:number;dz:number}
export interface IslandSceneProps {
  world:IslandSceneWorld;
  state:{position:IslandScenePoint;playerName?:string;gathered?:unknown;avatar?:string};
  residents:readonly IslandSceneResident[];
  conditions:IslandSceneConditions;
  lowQuality?:boolean;
  continuousMovement?:boolean;
  seasonalPickups?:readonly IslandSeasonalPickup[];
  outdoorFixtures?:readonly IslandOutdoorFixture[];
  ponds?:readonly IslandPoint[];
  highlands?:readonly IslandPoint[];
  highlandRamp?:IslandHighlandRampVisual;
  bridgeAxes?:Readonly<Record<string,'x'|'z'>>;
  paused?:boolean;
  oceanDive?:{submerged:boolean;spots:readonly IslandScenePoint[]};
  homeSite?:IslandHomeExterior;
  laidPaths?:readonly IslandScenePath[];
  pathCursor?:IslandPathCursor;
  farmPlots?:readonly IslandFarmMarker[];
  fossilSites?:readonly (IslandScenePoint&{id:string})[];
  nearbyBug?:IslandScenePoint&{color:string;winged:boolean};
  fishingFloat?:IslandScenePoint&{biting:boolean};
  label?:string;
  onTileSelect?:(x:number,z:number)=>void;
}
