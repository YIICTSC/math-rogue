import React,{useEffect,useMemo,useRef,useState} from 'react';
import {islandVisitPublicEndpoints,isIslandVisitPublicAvailable} from './islandVisitPublicProtocol';
import {IslandVisitPanel} from './IslandVisitPanel';
import {createIslandVisitBrowserAdapter,islandVisitLoopbackUrl} from './islandVisitBrowserAdapter';
import {createIslandVisitHostPreview,type IslandVisitHostGeometry,type IslandVisitHostScope,type IslandVisitPreview} from './islandVisitPreview';

import {captureIslandCottageLayout} from './islandVisitCottageProposal';
import type {IslandState} from './engine';

type Props={lang:0|1|2;project:()=>IslandVisitHostGeometry|null;cottageIsland?:(recheck?:true)=>IslandState|null;publicVisit?:boolean;surface?:'board'|'title'|'picker';hostingAvailable?:boolean;onStartIsland?:()=>void};

/** The explicit localhost experiment and the independently gated public read-only visit. */
export default function IslandVisitDevEntry({lang,project,cottageIsland,publicVisit=false,surface='board',hostingAvailable=true,onStartIsland}:Props){
 const current=useRef(project);current.current=project;
 const opened=useRef<IslandVisitPreview|null>(null);
 const island=useRef(cottageIsland);island.current=cottageIsland;
 const local=useRef<{session:object;layout:ReturnType<typeof captureIslandCottageLayout>}|null>(null);
 const staged=useRef<IslandVisitPreview|null>(null);
 const loopback=publicVisit||typeof window==='undefined'?null:islandVisitLoopbackUrl({
  dev:import.meta.env.DEV,
  enabled:import.meta.env.VITE_ISLAND_VISIT_LOOPBACK,
  port:import.meta.env.VITE_ISLAND_VISIT_LOOPBACK_PORT,
  protocol:window.location.protocol,
  hostname:window.location.hostname,
 });
 const localLocation=typeof window==='undefined'?'':window.location.protocol;
 const endpoints=publicVisit&&import.meta.env.VITE_ISLAND_VISIT_PUBLIC==='1'?
  islandVisitPublicEndpoints(import.meta.env.VITE_ISLAND_VISIT_PUBLIC_URL,localLocation):null;
 const status=endpoints?.status;
 const [verifiedStatus,verifyStatus]=useState<{url:string;cottages:boolean}|null>(null);
 useEffect(()=>{
  if(!status)return;
  const controller=new AbortController();
  const coldLimit=setTimeout(()=>controller.abort(),85_000);
  void fetch(status,{mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',signal:controller.signal})
   .then(async response=>{
    if(!response.ok)return;
    const value:unknown=await response.json();
    if(!controller.signal.aborted&&isIslandVisitPublicAvailable(value))verifyStatus({url:status,cottages:!!value&&typeof value==='object'&&'cottages' in value&&value.cottages===true});
   }).catch(()=>{}).finally(()=>clearTimeout(coldLimit));
  return ()=>{clearTimeout(coldLimit);controller.abort();};
 },[status]);
 const url=publicVisit?(status&&verifiedStatus?.url===status?endpoints?.socket:null):loopback;
 const cottagesEnabled=!!verifiedStatus?.cottages&&import.meta.env.VITE_ISLAND_VISIT_COTTAGES_TRIAL==='1';
 const adapter=useMemo(()=>url?createIslandVisitBrowserAdapter({createSocket:()=>new WebSocket(url),project:()=>staged.current,
  cottagesEnabled,cooperativeEnabled:!publicVisit&&import.meta.env.VITE_ISLAND_VISIT_COOP==='1',giftEnabled:!publicVisit&&import.meta.env.VITE_ISLAND_VISIT_GIFT==='1',farmEnabled:!publicVisit&&import.meta.env.VITE_ISLAND_VISIT_FARM==='1',cookEnabled:!publicVisit&&import.meta.env.VITE_ISLAND_VISIT_COOK==='1'}):undefined,[url,publicVisit,cottagesEnabled]);
 const hostDraft=useMemo(()=>({
  preview:(scope:IslandVisitHostScope)=>{
   const geometry=current.current();
   return geometry?createIslandVisitHostPreview(geometry,scope):null;
  },
  opened:()=>opened.current,
  persistence:cottagesEnabled?{island:(recheck?:true)=>island.current?.(recheck)??null,layout:()=>local.current?.layout??null,session:()=>local.current?.session??null}:undefined,
  open:(preview:IslandVisitPreview,scope:IslandVisitHostScope)=>{
   const state=island.current?.(),session=Object.freeze({});
   local.current=state&&cottagesEnabled?{session,layout:captureIslandCottageLayout(state,scope,preview,session)}:null;
   // Only the frozen map the player reviewed is presented to the adapter.
   opened.current=preview;staged.current=preview;
   try{adapter?.open({confirmed:true});}finally{staged.current=null;}
  },
 }),[adapter,cottagesEnabled]);
 return adapter?<IslandVisitPanel lang={lang} publicVisit={publicVisit} enabled={true} adapter={adapter} hostDraft={hostDraft} surface={surface} hostingAvailable={hostingAvailable} onStartIsland={onStartIsland}/>:null;
}

