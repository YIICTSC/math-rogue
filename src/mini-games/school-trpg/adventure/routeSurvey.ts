import type {Biome,Text} from './content';
import {dailyCache} from './cacheTrail';
import {dailyEcology} from './ecology';
import {dailyShelter} from './shelter';
import {dailyTraveler} from './traveler';
import {landmarkCell} from './landmarks';
import {grid,landscape,worldCell} from './landscape';
import {dailySurface,surfaceEncounterMembers,surfaceTrailPath,validTrailCell} from './outdoor';
import {changeStanding} from './factions';
import {advance,awardExperience,note,type Adventure} from './state';
import {addressKey,dayAt,hash,townAt,type Address} from './world';

export const ROUTE_SURVEYS={
 academy:['通学路の測量','Academy road survey','つうがくろの そくりょう'],
 grove:['森道の測量','Woodland route survey','もりみちの そくりょう'],
 coast:['海岸線の測量','Coastal approach survey','かいがんの そくりょう'],
 alpine:['峠道の測量','Mountain pass survey','とうげみちの そくりょう'],
 ember:['谷道の測量','Valley road survey','たにみちの そくりょう'],
 sky:['風渡り道の測量','Windward trail survey','かぜの みちの そくりょう'],
} satisfies Record<Biome,Text>;
export type RouteRecord={place:Address;station:number;attempt:number;through:number;phase:'miss'|'ready'|'done'};
export type RouteSurveyAction={type:'route-survey';cell:number;operation:'answer'|'file';answer?:number};
export const routeRecord=(s:Adventure)=>s.fieldwork.routeSurveys?.[townAt(s.location).biome];
function displacement(station:number,destination:number){
 const a=grid(station),b=grid(destination);
 return {dx:Math.abs(a.x-b.x),dy:Math.abs(a.y-b.y)};
}
export function routeSurvey(s:Adventure){
 const biome=townAt(s.location).biome,day=dayAt(s.time),last=routeRecord(s);
 if(last?.phase==='done'||last?.phase==='miss'&&last.through>=day)return null;
 const destination=landmarkCell(s),map=landscape(biome,s.location.x,s.location.y);
 if(last?.phase==='ready'){
  if(addressKey(last.place)!==addressKey(s.location))return null;
  return {biome,station:last.station,destination,cell:destination,stage:'file' as const,...displacement(last.station,destination)};
 }
 const encounter=dailySurface(s),blocked=new Set(encounter?surfaceEncounterMembers(encounter).map(m=>m.cell):[]);
 const cache=dailyCache(s);
 const excluded=new Set([destination,dailyEcology(s)?.cell,dailyTraveler(s)?.cell,dailyShelter(s)?.cell,cache?.sign,cache?.cache,
  worldCell(2,-10),worldCell(-10,2),worldCell(14,2),worldCell(2,14)]);
 const candidates=map.cells.filter(i=>{
  if(i<25||!map.available(i)||blocked.has(i)||excluded.has(i))return false;
  const {dx,dy}=displacement(i,destination);
  if(Math.min(dx,dy)<2||dx+dy<6||dx+dy>11)return false;
  return true;
 }).sort((a,b)=>hash(addressKey(s.location)+'/route/'+day+'/'+a)-hash(addressKey(s.location)+'/route/'+day+'/'+b));
 const station=candidates.find(i=>surfaceTrailPath(map,12,i,blocked).length>0&&surfaceTrailPath(map,i,destination,blocked).length>0);
 if(station===undefined)return null;
 return {biome,station,destination,cell:station,stage:'answer' as const,...displacement(station,destination)};
}
export function routeAnswers(site:{dx:number;dy:number}){
 const correct=site.dx+site.dy;
 return [correct-2,correct,correct+2].sort((a,b)=>hash(a+'/'+site.dx+'/'+site.dy)-hash(b+'/'+site.dx+'/'+site.dy));
}
export function applyRouteSurvey(s:Adventure,a:RouteSurveyAction){
 const site=routeSurvey(s);if(s.delve||!site||site.cell!==a.cell)return false;
 const day=dayAt(s.time);
 if(site.stage==='answer'){
  if(a.operation!=='answer'||!routeAnswers(site).includes(a.answer!))return false;
  const correct=a.answer===site.dx+site.dy;
  advance(s,1);
  (s.fieldwork.routeSurveys??={})[site.biome]={place:{...s.location},station:site.station,attempt:day,through:dayAt(s.time),phase:correct?'ready':'miss'};
  note(s,correct?['最短歩数を計算できた。名所の調査台に届けよう。','Minimum step count calculated. Report it at the landmark.']:['横と縦の歩数を足して、明日もう一度挑戦しよう。','Add horizontal and vertical steps and retry tomorrow.'],correct?'good':'risk');
  return true;
 }
 if(a.operation!=='file')return false;
 advance(s,1);
 const record=routeRecord(s)!;record.phase='done';record.through=dayAt(s.time);
 changeStanding(s,site.biome,2);awardExperience(s,4);
 note(s,['測量記録を届け、地域の地図が詳しくなった。','You filed the survey and improved the regional map.'],'good');
 return true;
}
export function validRouteRecord(r:RouteRecord,biome:Biome,day:number,validAddress:(p:Address)=>boolean,state:Adventure){
 if(!r||!validAddress(r.place)||townAt(r.place).biome!==biome||!Number.isSafeInteger(r.attempt)||r.attempt<1||r.attempt>day||!Number.isSafeInteger(r.through)||r.through<r.attempt||r.through>day||!['miss','ready','done'].includes(r.phase)||!validTrailCell(r.station)||r.station<25)return false;
 const destination=landmarkCell({...state,location:r.place}),map=landscape(biome,r.place.x,r.place.y),{dx,dy}=displacement(r.station,destination);
 return map.available(r.station)&&map.path(r.station,destination).length>0&&Math.min(dx,dy)>=2&&dx+dy>=6&&dx+dy<=11;
}
