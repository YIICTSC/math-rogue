import {atIslandFacility} from './islandFacilityApproach';
import type {IslandPoint,IslandState} from './engine';
import {freePositionAllowed,movementCell} from './freeMovement';
import {orchardEntrance} from './orchardActions';
import {HISTORY_CASES,HISTORY_SOURCES_IDS,HISTORY_TABLE,isIslandHistorySource,parseIslandHistory,type HistorySource} from './museumIslandHistoryData';
const distance=(a:IslandPoint,b:IslandPoint)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
const furniture=[...Object.values(HISTORY_CASES),HISTORY_TABLE];
export const islandHistoryWalkable=(p:IslandPoint)=>Number.isInteger(p.x)&&Number.isInteger(p.z)&&p.x>=0&&p.x<7&&p.z>=0&&p.z<6&&!furniture.some(t=>distance(p,t)===0);
export const besideHistory=(p:IslandPoint,target:IslandPoint)=>freePositionAllowed(p,islandHistoryWalkable)&&distance(movementCell(p),target)===1;
export type IslandHistoryAction={kind:'read';source:HistorySource}|{kind:'timeline';order:readonly HistorySource[]};
export type IslandHistoryCode='read'|'arranged'|'saved'|'wrong-place'|'look-first'|'try-again'|'save-failed'|'stale';
export function actOnIslandHistory(s:IslandState,p:IslandPoint,a:IslandHistoryAction):{code:IslandHistoryCode;next?:IslandState}{
 if((!orchardEntrance(s)&&!atIslandFacility(s,'facility-museum'))||s.islandHistory&&!parseIslandHistory(s.islandHistory))return {code:'wrong-place'};
 const ledger=s.islandHistory??{version:1 as const,read:[],timeline:false};
 if(a.kind==='read'){
  if(!isIslandHistorySource(a.source)||!besideHistory(p,HISTORY_CASES[a.source]))return {code:'wrong-place'};
  if(ledger.read.includes(a.source))return {code:'saved'};
  const read=HISTORY_SOURCES_IDS.filter(id=>id===a.source||ledger.read.includes(id));
  return {code:'read',next:{...s,islandHistory:{...ledger,read}}};
 }
 if(a.kind!=='timeline'||!besideHistory(p,HISTORY_TABLE))return {code:'wrong-place'};
 if(ledger.timeline)return {code:'saved'};
 if(ledger.read.length!==HISTORY_SOURCES_IDS.length)return {code:'look-first'};
 if(!Array.isArray(a.order)||a.order.length!==HISTORY_SOURCES_IDS.length||!HISTORY_SOURCES_IDS.every((id,i)=>a.order[i]===id))return {code:'try-again'};
 return {code:'arranged',next:{...s,islandHistory:{...ledger,timeline:true}}};
}
