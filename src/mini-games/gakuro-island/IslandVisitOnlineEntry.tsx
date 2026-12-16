import React,{useEffect,useMemo,useRef,useState} from 'react';
import {islandVisitPublicEndpoints,isIslandVisitPublicAvailable} from './islandVisitPublicProtocol';
import {IslandVisitPanel,type IslandVisitTransportChoices} from './IslandVisitPanel';
import {createIslandVisitPeerAdapter,islandVisitPeerCode} from './islandVisitPeerTransport';
import {normalizeIslandVisitCode} from './islandVisitWire';
import type {IslandVisitPanelAdapter} from './islandVisitPanelState';
import {createIslandVisitBrowserAdapter} from './islandVisitBrowserAdapter';
import {createIslandVisitHostPreview,type IslandVisitHostGeometry,type IslandVisitHostScope,type IslandVisitPreview} from './islandVisitPreview';

const HOST_INVITE={read:(raw:string)=>{const value=raw.normalize('NFKC').toUpperCase().trim();
 return /^(?:H-)?[A-F0-9]{10}$/.test(value)?islandVisitPeerCode(value)||null:null;},display:(raw:string)=>'H-'+islandVisitPeerCode(raw),
 maxLength:22,help:['ホスト通信：H- と半角の 0–9・A–F を10文字','Host: H- plus 10 hex characters','ホスト：H- と 0〜9・A〜F を10もじ'] as const};
const SERVER_INVITE={read:(raw:string)=>{const input=raw.normalize('NFKC').toUpperCase().trim();
 return normalizeIslandVisitCode(input.startsWith('S-')?input.slice(2):input);},display:(raw:string)=>'S-'+raw,
 maxLength:18,help:['サーバー通信：S- と半角の 0–9・A–F を16文字','Server: S- plus 16 hex characters','サーバー：S- と 0〜9・A〜F を16もじ'] as const};

type Props={lang:0|1|2;project:()=>IslandVisitHostGeometry|null;surface:'title'|'picker';hostingAvailable:boolean;onStartIsland?:()=>void};

/** Online-only title entry. Authority stays with the selected host or dedicated service. */
export default function IslandVisitOnlineEntry({lang,project,surface,hostingAvailable,onStartIsland}:Props){
 const current=useRef(project);current.current=project;
 const staged=useRef<IslandVisitPreview|null>(null);
 const peerMode=import.meta.env.VITE_ISLAND_VISIT_PEER==='1';
 const localLocation=typeof window==='undefined'?'':window.location.protocol;
 const endpoints=import.meta.env.VITE_ISLAND_VISIT_PUBLIC==='1'?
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
   return createIslandVisitPeerAdapter({project:()=>staged.current,options:{host,port,path,secure:true,...(config?{config}:{})}});
  }catch{return;}
 },[peerMode]);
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
 const url=status&&verifiedStatus===status?endpoints?.socket:null;
 const serverAdapter=useMemo(()=>url?createIslandVisitBrowserAdapter({createSocket:()=>new WebSocket(url),project:()=>staged.current}):undefined,[url]);
 const transports:IslandVisitTransportChoices={
  host:{adapter:peerAdapter,invite:HOST_INVITE},server:{adapter:serverAdapter,invite:SERVER_INVITE},
 };
 const hostDraft=useMemo(()=>({
  preview:(scope:IslandVisitHostScope)=>{
   const geometry=current.current();
   return geometry?createIslandVisitHostPreview(geometry,scope):null;
  },
  open:(preview:IslandVisitPreview,_scope:IslandVisitHostScope,selected?:IslandVisitPanelAdapter)=>{
   // Only the reviewed projection is exposed to the selected transport.
   staged.current=preview;
   try{selected?.open({confirmed:true});}finally{staged.current=null;}
  },
 }),[]);
 return (serverAdapter||peerAdapter)?<IslandVisitPanel lang={lang} publicVisit={true} enabled={true} hostDraft={hostDraft}
  transports={transports} surface={surface} hostingAvailable={hostingAvailable} onStartIsland={onStartIsland}/>:null;
}
