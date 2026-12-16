import {CONSTRUCTION_TUTORIAL_RESIDENTS,type ConstructionTutorial} from './islandConstructionTutorialData';
import {canWalk,getIslandForState,getResidents,getTile,islandFacilityDoor,type IslandPoint,type IslandState} from './engine';
import {districtLayoutIssue,districtRoutes} from './islandDistrictActions';
import {lodgeConstructionEditIssue} from './islandLodgeConstruction';
import {CONSTRUCTIBLE_FACILITIES,CONSTRUCTION_PARCELS,constructionParcel,facilityTier,isParcel,parseFacilityConstruction,type FacilityConstruction} from './islandFacilityConstructionData';
import type {IslandFacilityId} from './islandDistrictLayout';

export const FACILITY_MILESTONES=[0,3,7,12,18] as const;
export type ConstructionCode='built'|'moved'|'existing'|'locked'|'tutorial'|'occupied'|'would-block'|'unavailable'|'stale'|'save-failed';
const key=(p:IslandPoint)=>p.x+','+p.z;
const distance=(a:IslandPoint,b:IslandPoint)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
const cap=(n:number)=>Math.min(6,n);
export function facilityAchievement(s:IslandState){
 // Unique discoveries, recipes and completed goals stay recorded when items are spent.
 const gathered=cap(Object.keys(s.gathered).length),wild=cap(Object.keys(s.fishLog).length+Object.keys(s.insectLog).length+
  Object.keys(s.seaLog).length+Object.keys(s.fossilLog).length);
 const donated=cap(Object.keys(s.fishDonations).length+Object.keys(s.insectDonations).length+
  Object.keys(s.seaDonations).length+Object.keys(s.fossilDonations).length);
 const recipes=cap(s.recipeJournal?.made.length??0),goals=s.consultation?.stamps.length??0;
 const score=gathered+wild+donated+recipes+goals;
 return {gathered,wild,donated,recipes,goals,score,stage:FACILITY_MILESTONES.filter(n=>score>=n).length-1};
}
export function constructionTutorialStatus(s:IslandState){
 const tutorial=s.constructionTutorial;
 if(!tutorial||tutorial.completed===4)return;
 const step=(tutorial.completed+1) as 1|2|3|4;
 const progress=facilityAchievement(s),target=FACILITY_MILESTONES[step];
 return {step,progress:progress.score,target,resident:CONSTRUCTION_TUTORIAL_RESIDENTS[step-1],
  status:tutorial.accepted?'accepted' as const:progress.score>=target?'offered' as const:'locked' as const};
}
export function acceptConstructionTutorial(s:IslandState,id:string,step:number):IslandState|null{
 const tutorial=s.constructionTutorial,milestone=constructionTutorialStatus(s);
 if(!tutorial||!milestone||milestone.step!==step||milestone.status!=='offered'||milestone.resident!==id||s.bambooExpedition.active)return null;
 const requester=getResidents(s).find(r=>r.id===id);
 if(!requester||distance(s.position,requester)>1)return null;
 return {...s,constructionTutorial:{...tutorial,accepted:true}};
}
/** A placement preview may include the next badge; only committing its real build awards it. */
export function facilityConstructionLock(s:IslandState,id:IslandFacilityId):'locked'|'tutorial'|null{
 if(ownsPlannedFacility(s,id)||isProtectedLegacyFacility(s,id))return null;
 const tier=facilityTier(id);
 if(facilityAchievement(s).stage<tier)return 'locked';
 if(!s.constructionTutorial||s.constructionTutorial.completed>=tier)return null;
 const tutorial=constructionTutorialStatus(s);
 return tutorial?.step===tier&&tutorial.status==='accepted'?null:'tutorial';
}
export function canPlanFacilities(s:IslandState){
 const w=getIslandForState(s),hall=w.entities.find(e=>e.id==='hall');
 return !s.bambooExpedition.active&&!!hall&&distance(hall,s.position)===1&&canWalk(w,s.position)&&w.civicCauseway?.at(-1)!==undefined;
}
export type ConstructionChoice=Readonly<{id:IslandFacilityId;lot:number;revision:number;owner:string}>;
// No legacy conversion or disk write merely for opening the planner.
export const ownsPlannedFacility=(s:IslandState,id:IslandFacilityId)=>
 s.facilityConstruction?.lots[id]!==undefined||!!s.facilityConstruction?.retained?.includes(id);
export const isProtectedLegacyFacility=(s:IslandState,id:IslandFacilityId)=>
 (!s.facilityConstruction||s.facilityConstruction.legacy===true)&&!ownsPlannedFacility(s,id)&&!!islandFacilityDoor(getIslandForState(s),id);
const owner=(s:IslandState)=>s.mode+':'+s.createdAt+':'+s.seed;
export const constructionChoice=(s:IslandState,id:IslandFacilityId,lot:number):ConstructionChoice=>
 ({id,lot,owner:owner(s),revision:s.facilityConstruction?.revision??0});
export function listConstructionParcels(s:IslandState,id:IslandFacilityId){
 const w=getIslandForState(s),axis=w.civicCauseway?.at(-1)?.z;if(axis===undefined)return [];
 return CONSTRUCTION_PARCELS.flatMap((_,lot)=>{
  const p=constructionParcel(lot,w.width,axis)!;
  return getTile(w,p.x,p.z)?.terrain!=='plaza'||!['plaza','path'].includes(getTile(w,p.x,p.z+1)?.terrain??'')||s.facilityConstruction?.lots[id]===lot?[]:[{lot,...p}];
 });
}
export function prepareFacilityConstruction(s:IslandState,c:ConstructionChoice):
 {code:'built'|'moved';next:IslandState;door:IslandPoint;route:readonly IslandPoint[]}|
 {code:Exclude<ConstructionCode,'built'|'moved'|'save-failed'>}{
 const previous:FacilityConstruction=s.facilityConstruction??{version:1 as const,revision:0,lots:{},legacy:true as const};
 if(!canPlanFacilities(s))return {code:'unavailable'};
 if(c.owner!==owner(s)||c.revision!==previous.revision||!CONSTRUCTIBLE_FACILITIES.some(id=>id===c.id)||!isParcel(c.lot))return {code:'stale'};
 if(isProtectedLegacyFacility(s,c.id))return {code:'existing'};
 const existing=ownsPlannedFacility(s,c.id);
 const blocked=facilityConstructionLock(s,c.id);
 if(blocked)return {code:blocked};
 if(previous.lots[c.id]===c.lot||Object.values(previous.lots).includes(c.lot))return {code:'occupied'};
 const w=getIslandForState(s),site=listConstructionParcels(s,c.id).find(p=>p.lot===c.lot);
 if(!site||!canWalk(w,site)||distance(s.position,site)===0)return {code:'occupied'};
 const retained=previous.retained?.filter(id=>id!==c.id);
 const plan=parseFacilityConstruction({version:1,revision:previous.revision+1,lots:{...previous.lots,[c.id]:c.lot},...(retained?.length?{retained}:{}),...(previous.legacy?{legacy:true}:{})});
 if(!plan)return {code:'stale'};
 const tutorial=s.constructionTutorial;
 const completed=facilityTier(c.id) as ConstructionTutorial['completed'];
 const lessonFinished=!existing&&tutorial?.accepted&&completed===tutorial.completed+1;
 const next:IslandState={...s,facilityConstruction:plan,
  ...(lessonFinished?{constructionTutorial:{version:1,completed}}:{})};
 const proposed=getIslandForState(next),door=islandFacilityDoor(proposed,c.id);
 if(!door||lodgeConstructionEditIssue(s,next))return {code:'occupied'};
 const after=districtRoutes(next,true),issue=districtLayoutIssue(next,after);
 if(issue)return {code:issue==='occupied'?'occupied':'would-block'};
 const before=districtRoutes(s,true);
 if(!after.reachable.has(key(s.position))||[...before.reachable].some(p=>p!==key(site)&&!after.reachable.has(p)))return {code:'would-block'};
 return {code:existing?'moved':'built',next,door,route:after.pathTo(door)};
}
