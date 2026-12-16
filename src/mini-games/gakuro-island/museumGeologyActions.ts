import {atIslandFacility} from './islandFacilityApproach';
import {canWalk,getTile,getIslandForState,type IslandPoint,type IslandState} from './engine';
import {getIslandTraversal} from './islandBridgeTopology';
import {isIslandChannelTile} from './islandChannel';
import {isIslandPondTile} from './islandPondTopology';
import {isIslandOutdoorOccupied} from './islandOutdoorTopology';
import {spendIslandEnergy} from './islandEnergy';
import {freePositionAllowed,movementCell} from './freeMovement';
import {orchardEntrance} from './orchardActions';
import {GEOLOGY_CASES,GEOLOGY_DESK,GEOLOGY_MODEL,isGeologyId,parseGeology, type GeologyId} from './museumGeologyData';

const distance=(a:IslandPoint,b:IslandPoint)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
const neighbors=(p:IslandPoint)=>[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dz])=>({x:p.x+dx,z:p.z+dz}));
const blocked=[GEOLOGY_DESK,GEOLOGY_MODEL,...Object.values(GEOLOGY_CASES)];
export const geologyWalkable=(p:IslandPoint)=>Number.isInteger(p.x)&&Number.isInteger(p.z)&&p.x>=0&&p.x<7&&p.z>=0&&p.z<6&&!blocked.some(q=>distance(p,q)===0);
export const besideGeology=(p:IslandPoint,target:IslandPoint)=>freePositionAllowed(p,geologyWalkable)&&distance(movementCell(p),target)===1;
export type GeologyCode='sampled'|'donated'|'wrong-site'|'already'|'no-sample'|'energy'|'stale'|'save-failed';
export function geologyFieldChoices(s:IslandState):GeologyId[]{
 if(s.bambooExpedition.active)return [];
 const world=getIslandForState(s),view=getIslandTraversal(s),p=s.position,tile=getTile(view,p.x,p.z);
 if(!tile||tile.terrain==='bridge'||!canWalk(view,p)||isIslandOutdoorOccupied(s,p)||isIslandPondTile(s,p)||isIslandChannelTile(s,p))return [];
 const adjacent=neighbors(p).map(q=>getTile(world,q.x,q.z)?.terrain);
 const result:GeologyId[]=[];
 if(!s.geology?.specimens.angular&&world.entities.some(e=>e.kind==='rock'&&distance(e,p)===1))result.push('angular');
 if(!s.geology?.specimens.pebble&&adjacent.includes('river'))result.push('pebble');
 if(!s.geology?.specimens.sand&&tile.terrain==='sand'&&adjacent.includes('sea'))result.push('sand');
 return result;
}
export function sampleGeology(s:IslandState,id:GeologyId):{code:GeologyCode;next?:IslandState}{
 if(!isGeologyId(id)||s.geology&&!parseGeology(s.geology))return {code:'wrong-site'};
 if(s.geology?.specimens[id])return {code:'already'};
 if(!geologyFieldChoices(s).includes(id))return {code:'wrong-site'};
 const paid=spendIslandEnergy(s);if(!paid)return {code:'energy'};
 return {code:'sampled',next:{...paid,geology:{version:1,specimens:{...s.geology?.specimens,[id]:'held'}}}};
}
export function donateGeology(s:IslandState,p:IslandPoint,id:GeologyId):{code:GeologyCode;next?:IslandState}{
 if(!isGeologyId(id)||(!orchardEntrance(s)&&!atIslandFacility(s,'facility-museum'))||!besideGeology(p,GEOLOGY_DESK)||s.geology&&!parseGeology(s.geology))return {code:'wrong-site'};
 if(s.geology?.specimens[id]==='displayed')return {code:'already'};
 if(s.geology?.specimens[id]!=='held')return {code:'no-sample'};
 return {code:'donated',next:{...s,geology:{version:1,specimens:{...s.geology.specimens,[id]:'displayed'}}}};
}
