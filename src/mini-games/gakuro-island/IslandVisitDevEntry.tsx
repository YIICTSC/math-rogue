import React,{useEffect,useMemo,useRef,useState} from 'react';
import {islandVisitPublicEndpoints,isIslandVisitPublicAvailable} from './islandVisitPublicProtocol';
import {IslandVisitPanel,type IslandVisitTransportChoices} from './IslandVisitPanel';
import {createIslandVisitPeerAdapter,islandVisitPeerCode} from './islandVisitPeerTransport';
import {normalizeIslandVisitCode} from './islandVisitWire';
import type {IslandVisitPanelAdapter} from './islandVisitPanelState';
import {createIslandVisitBrowserAdapter,islandVisitLoopbackUrl} from './islandVisitBrowserAdapter';
import {createIslandVisitHostPreview,type IslandVisitHostGeometry,type IslandVisitHostScope,type IslandVisitPreview} from './islandVisitPreview';

import {captureIslandCottageLayout} from './islandVisitCottageProposal';
import type {IslandState} from './engine';

const HOST_INVITE={read:(raw:string)=>{const value=raw.normalize('NFKC').toUpperCase().trim();
 return /^(?:H-)?[A-F0-9]{10}$/.test(value)?islandVisitPeerCode(value)||null:null;},display:(raw:string)=>'H-'+islandVisitPeerCode(raw),
 maxLength:22,help:['ホスト通信：H- と半角の 0–9・A–F を10文字','Host: H- plus 10 hex characters','ホスト：H- と 0〜9・A〜F を10もじ'] as const};
const SERVER_INVITE={read:(raw:string)=>{const input=raw.normalize('NFKC').toUpperCase().trim();
 return normalizeIslandVisitCode(input.startsWith('S-')?input.slice(2):input);},display:(raw:string)=>'S-'+raw,
 maxLength:18,help:['サーバー通信：S- と半角の 0–9・A–F を16文字','Server: S- plus 16 hex characters','サーバー：S- と 0〜9・A〜F を16もじ'] as const};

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
 const peerMode=import.meta.env.VITE_ISLAND_VISIT_PEER==='1';
 const peerCottages=import.meta.env.VITE_ISLAND_VISIT_COTTAGES_TRIAL==='1';
 const localLocation=typeof window==='undefined'?'':window.location.protocol;
 const endpoints=publicVisit&&import.meta.env.VITE_ISLAND_VISIT_PUBLIC==='1'?
  islandVisitPublicEndpoints(import.meta.env.VITE_ISLAND_VISIT_PUBLIC_URL,localLocation):null;
 const status=endpoints?.status;
 const peerAdapter=useMemo(()=>{
  if(!peerMode||typeof window==='undefined'||!['https:','http:'].includes(window.location.protocol))return;
  const host=import.meta.env.VITE_RPG_PEER_HOST,port=Number(import.meta.env.VITE_RPG_PEER_PORT||443),path=import.meta.env.VITE_RPG_PEER_PATH||'/';
  if(typeof host!=='string'||!/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(host)||
     !Number.isInteger(port)||port<1||port>65535||typeof path!=='string'||!/^\/[a-z0-9/_-]*$/i.test(path)||import.meta.env.VITE_RPG_PEER_SECURE==='false')return;
  const ice=import.meta.env.VITE_TENNIS_ICE_SERVERS||import.meta.env.VITE_GOLF_ICE_SERVERS||import.meta.env.VITE_KART_ICE_SERVERS;
  try{
   const config=ice?{iceServers:JSON.parse(ice)}:undefined;
   if(config&&!Array.isArray(config.iceServers))return;
   return createIslandVisitPeerAdapter({project:()=>staged.current,cottagesEnabled:peerCottages,options:{host,port,path,secure:true,...(config?{config}:{})}});
  }catch{return;}
 },[peerMode,peerCottages]);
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
 const transports:IslandVisitTransportChoices|undefined=peerMode?{
  host:{adapter:peerAdapter,invite:HOST_INVITE},server:{adapter:publicVisit?adapter:undefined,invite:SERVER_INVITE},
 }:undefined;
 const hostDraft=useMemo(()=>({
  preview:(scope:IslandVisitHostScope)=>{
   const geometry=current.current();
   return geometry?createIslandVisitHostPreview(geometry,scope):null;
  },
  opened:()=>opened.current,
  persistence:(cottagesEnabled||peerCottages&&peerAdapter)?{island:(recheck?:true)=>island.current?.(recheck)??null,layout:()=>local.current?.layout??null,session:()=>local.current?.session??null}:undefined,
  open:(preview:IslandVisitPreview,scope:IslandVisitHostScope,selected?:IslandVisitPanelAdapter)=>{
   const state=island.current?.(),session=Object.freeze({});
   local.current=state&&(cottagesEnabled||peerCottages&&peerAdapter&&selected===peerAdapter)?{session,layout:captureIslandCottageLayout(state,scope,preview,session)}:null;
   // Only the frozen map the player reviewed is presented to the adapter.
   opened.current=preview;staged.current=preview;
   try{(selected??adapter)?.open({confirmed:true});}finally{staged.current=null;}
  },
 }),[adapter,cottagesEnabled,peerAdapter,peerCottages]);
 return (adapter||peerAdapter)?<IslandVisitPanel lang={lang} publicVisit={publicVisit||Boolean(peerAdapter)} enabled={true} adapter={adapter} hostDraft={hostDraft} transports={transports} surface={surface} hostingAvailable={hostingAvailable} onStartIsland={onStartIsland}/>:null;
}

