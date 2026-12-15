import React,{useEffect,useMemo,useRef,useState} from 'react';
import {islandVisitPublicEndpoints,isIslandVisitPublicAvailable} from './islandVisitPublicProtocol';
import {IslandVisitPanel} from './IslandVisitPanel';
import {createIslandVisitBrowserAdapter,islandVisitLoopbackUrl} from './islandVisitBrowserAdapter';
import {createIslandVisitHostPreview,type IslandVisitHostGeometry,type IslandVisitHostScope,type IslandVisitPreview} from './islandVisitPreview';

type Props={lang:0|1|2;project:()=>IslandVisitHostGeometry|null;publicVisit?:boolean};

/** The explicit localhost experiment and the independently gated public read-only visit. */
export default function IslandVisitDevEntry({lang,project,publicVisit=false}:Props){
 const current=useRef(project);current.current=project;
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
 const [verifiedStatus,verifyStatus]=useState<string|null>(null);
 useEffect(()=>{
  if(!status)return;
  const controller=new AbortController();
  const coldLimit=setTimeout(()=>controller.abort(),85_000);
  void fetch(status,{mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',signal:controller.signal})
   .then(async response=>{
    if(!response.ok)return;
    const value:unknown=await response.json();
    if(!controller.signal.aborted&&isIslandVisitPublicAvailable(value))verifyStatus(status);
   }).catch(()=>{}).finally(()=>clearTimeout(coldLimit));
  return ()=>{clearTimeout(coldLimit);controller.abort();};
 },[status]);
 const url=publicVisit?(status&&verifiedStatus===status?endpoints?.socket:null):loopback;
 const adapter=useMemo(()=>url?createIslandVisitBrowserAdapter({createSocket:()=>new WebSocket(url),project:()=>staged.current,
  cooperativeEnabled:!publicVisit&&import.meta.env.VITE_ISLAND_VISIT_COOP==='1',giftEnabled:!publicVisit&&import.meta.env.VITE_ISLAND_VISIT_GIFT==='1',farmEnabled:!publicVisit&&import.meta.env.VITE_ISLAND_VISIT_FARM==='1',cookEnabled:!publicVisit&&import.meta.env.VITE_ISLAND_VISIT_COOK==='1'}):undefined,[url,publicVisit]);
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
 return adapter?<IslandVisitPanel lang={lang} publicVisit={publicVisit} enabled={true} adapter={adapter} hostDraft={hostDraft}/>:null;
}
