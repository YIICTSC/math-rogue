import type {IslandState,IslandTraversalBlock} from './engine';
import {inspectIslandLodgeConstruction,lodgeConstructionEditIssue,lodgeConstructionZone} from './islandLodgeConstruction';

/** Derive once from a current committed geometry snapshot, never inside a tile/RAF test.
 * Refresh after load, slot/geometry changes, and when a blocked legacy occupant leaves
 * the footprint; a blocked record itself never affects base movement. */
export function createIslandLodgeTraversal(state:IslandState){
 const view=inspectIslandLodgeConstruction(state);
 const blocks:IslandTraversalBlock=point=>lodgeConstructionZone(view,point)==='footprint';
 return {view,blocks} as const;
}

type EditIssue=NonNullable<ReturnType<typeof lodgeConstructionEditIssue>>;
type GuardedEdit<S,H>={readonly code:'ready';readonly state:S;readonly history:H}|
 {readonly code:EditIssue;readonly state:S;readonly history:H};

/** Apply to the NEXT state/history returned by an otherwise successful geometry
 * edit, including Undo/Redo/restore. Write only 'ready' and publish state/history
 * together only after persistence succeeds; no mutation or storage happens here. */
export function guardIslandLodgeGeometryEdit<S extends IslandState,H>(
 before:S,history:H,after:S,nextHistory:H
):GuardedEdit<S,H>{
 const issue=lodgeConstructionEditIssue(before,after);
 return issue?{code:issue,state:before,history}:{code:'ready',state:after,history:nextHistory};
}

type ReservationCache={key:readonly unknown[];x:number;z:number;reserved:IslandTraversalBlock};
const visibleEverywhere:IslandTraversalBlock=()=>false;
const resourceReservations=new WeakMap<NonNullable<IslandState['lodgeConstruction']>,ReservationCache>();

/** Resource occupancy is wider than movement: keep the entrance clear of loose
 * items without making it impassable. Never feed this mask into the planner or
 * daily rank; they assess ordinary terrain first. Cache current committed cell
 * and geometry, including genuinely blocked legacy records. */
export function islandLodgeResourceReservation(state:IslandState):IslandTraversalBlock{
 const record=state.lodgeConstruction;
 if(!record||state.bambooExpedition.active)return visibleEverywhere;
 const {x,z}=state.position;
 const key=[state.seed,state.mode,state.createdAt,state.customPaths,state.customBridges,state.customPonds,state.customChannel,
  state.outdoorFixtures,state.raisedTerrain,state.highlandRamp,state.districtLayout,state.facilityConstruction,state.campusSite,state.parkSite,state.windHallSite,state.retailSite];
 const old=resourceReservations.get(record);
 if(old&&old.x===x&&old.z===z&&key.every((value,i)=>value===old.key[i]))return old.reserved;
 const view=inspectIslandLodgeConstruction(state);
 const reserved:IslandTraversalBlock=view.code==='active'?point=>lodgeConstructionZone(view,point)!==null:visibleEverywhere;
 resourceReservations.set(record,{key,x,z,reserved});
 return reserved;
}
