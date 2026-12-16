import {useEffect,useMemo,useState} from 'react';
import type {IslandState} from './engine';
import type {LocalCottageMarker} from './islandVisitCottageProposal';
import {islandCottageSaveId,readIslandCottageStore} from './islandVisitCottageStore';
import {EMPTY_COTTAGE_EXTERIORS,exteriorCottageAt,exteriorTerrainParts,safeIslandCottageExteriors} from './islandCottageExterior';

export function useIslandCottageExteriors(state:IslandState|null,enabled:boolean){
 const key=enabled&&state?islandCottageSaveId(state):null;
 const [loaded,load]=useState<{key:string;markers:readonly LocalCottageMarker[]}|null>(null);
 useEffect(()=>{
  if(!key||!globalThis.indexedDB)return;
  let active=true,epoch=0;
  const read=()=>{
   const round=++epoch;
   void readIslandCottageStore(globalThis.indexedDB,key).then(result=>{
    if(active&&round===epoch)load({key,markers:'draft' in result?result.draft.markers:EMPTY_COTTAGE_EXTERIORS});
   });
  };
  read();
  window.addEventListener('focus',read);
  window.addEventListener('island-private-cottage-saved',read);
  return()=>{active=false;window.removeEventListener('focus',read);window.removeEventListener('island-private-cottage-saved',read);};
 },[key]);
 const markers=loaded&&key===loaded.key?loaded.markers:EMPTY_COTTAGE_EXTERIORS;
 const terrain=state?exteriorTerrainParts(state):undefined;
 const occupied=Boolean(state&&exteriorCottageAt(markers,state.position));
 const field=[...(terrain??Array(23).fill(null)), occupied,markers,state?Math.floor(state.clockMinutes/1440):0];
 return useMemo(()=>state&&key?safeIslandCottageExteriors(state,markers):EMPTY_COTTAGE_EXTERIORS,[key,...field]);
}
