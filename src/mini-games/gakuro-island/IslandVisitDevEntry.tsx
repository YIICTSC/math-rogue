import React,{useMemo,useRef} from 'react';
import {IslandVisitPanel} from './IslandVisitPanel';
import {createIslandVisitBrowserAdapter,islandVisitLoopbackUrl} from './islandVisitBrowserAdapter';
import {createIslandVisitHostPreview,type IslandVisitHostGeometry,type IslandVisitHostScope,type IslandVisitPreview} from './islandVisitPreview';

type Props={lang:0|1|2;project:()=>IslandVisitHostGeometry|null};

/** Explicit loopback-only experiment. The live game and normal dev builds do not load it. */
export default function IslandVisitDevEntry({lang,project}:Props){
 const current=useRef(project);current.current=project;
 const staged=useRef<IslandVisitPreview|null>(null);
 const url=typeof window==='undefined'?null:islandVisitLoopbackUrl({
  dev:import.meta.env.DEV,
  enabled:import.meta.env.VITE_ISLAND_VISIT_LOOPBACK,
  port:import.meta.env.VITE_ISLAND_VISIT_LOOPBACK_PORT,
  protocol:window.location.protocol,
  hostname:window.location.hostname,
 });
 const adapter=useMemo(()=>url?createIslandVisitBrowserAdapter({createSocket:()=>new WebSocket(url),project:()=>staged.current,
  cooperativeEnabled:import.meta.env.VITE_ISLAND_VISIT_COOP==='1',giftEnabled:import.meta.env.VITE_ISLAND_VISIT_GIFT==='1',farmEnabled:import.meta.env.VITE_ISLAND_VISIT_FARM==='1',cookEnabled:import.meta.env.VITE_ISLAND_VISIT_COOK==='1'}):undefined,[url]);
 const hostDraft=useMemo(()=>({
  preview:(scope:IslandVisitHostScope)=>{
   const geometry=current.current();
   return geometry?createIslandVisitHostPreview(geometry,scope):null;
  },
  open:(preview:IslandVisitPreview)=>{
   // Only the frozen map the player reviewed is presented to the adapter.
   staged.current=preview;
   try{adapter?.open({confirmed:true});}finally{staged.current=null;}
  },
 }),[adapter]);
 return adapter?<IslandVisitPanel lang={lang} enabled={true} adapter={adapter} hostDraft={hostDraft}/>:null;
}
