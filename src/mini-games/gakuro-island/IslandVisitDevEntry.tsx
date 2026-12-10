import React,{useMemo,useRef} from 'react';
import {IslandVisitPanel} from './IslandVisitPanel';
import {createIslandVisitBrowserAdapter,islandVisitLoopbackUrl} from './islandVisitBrowserAdapter';
import {createIslandVisitPreview,type IslandVisitGeometry} from './islandVisitPreview';

type Props={lang:0|1|2;project:()=>IslandVisitGeometry|null};

/** Explicit loopback-only experiment. The live game and normal dev builds do not load it. */
export default function IslandVisitDevEntry({lang,project}:Props){
 const current=useRef(project);current.current=project;
 const url=typeof window==='undefined'?null:islandVisitLoopbackUrl({
  dev:import.meta.env.DEV,
  enabled:import.meta.env.VITE_ISLAND_VISIT_LOOPBACK,
  port:import.meta.env.VITE_ISLAND_VISIT_LOOPBACK_PORT,
  protocol:window.location.protocol,
  hostname:window.location.hostname,
 });
 const adapter=useMemo(()=>url?createIslandVisitBrowserAdapter({createSocket:()=>new WebSocket(url),project:()=>{
  const geometry=current.current();
  return geometry?createIslandVisitPreview(geometry):null;
 }}):undefined,[url]);
 return adapter?<IslandVisitPanel lang={lang} enabled={true} adapter={adapter}/>:null;
}
