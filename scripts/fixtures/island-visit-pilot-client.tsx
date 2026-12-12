import React,{useMemo,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {IslandVisitPanel} from '../../src/mini-games/gakuro-island/IslandVisitPanel';
import {createIslandVisitBrowserAdapter} from '../../src/mini-games/gakuro-island/islandVisitBrowserAdapter';
import {createIslandVisitHostPreview,type IslandVisitHostGeometry,type IslandVisitPreview} from '../../src/mini-games/gakuro-island/islandVisitPreview';
import {syntheticIsland} from '../island-visit-pilot-fixture.mjs';

const entry='/__island-visit-pilot/';
const root=document.getElementById('root')!;
const isHost=root.dataset.role==='operator';
function Pilot(){
 const reviewed=useRef<IslandVisitPreview|null>(null);
 const adapter=useMemo(()=>createIslandVisitBrowserAdapter({
  createSocket:()=>new WebSocket(location.origin.replace(/^https:/,'wss:')+entry+'ws'),
  project:()=>reviewed.current,
  cooperativeEnabled:false,
 }),[]);
 return <main>
  <h1>合成島の見学試験</h1>
  <p>普段の島・学習・持ち物・名前は読み込みません。</p>
  {isHost&&<form method="post" action={entry+'operator/stop'}><button type="submit">試験のアクセスを停止</button></form>}
  <IslandVisitPanel lang={0} enabled guestOnly={!isHost} adapter={adapter} hostDraft={{
   preview:scope=>createIslandVisitHostPreview(syntheticIsland as IslandVisitHostGeometry,scope),
   open:map=>{reviewed.current=map;try{adapter.open({confirmed:true});}finally{reviewed.current=null;}},
  }}/>
 </main>;
}
createRoot(root).render(<Pilot/>);
