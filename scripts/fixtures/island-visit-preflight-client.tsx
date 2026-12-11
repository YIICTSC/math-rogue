import React,{useMemo,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {IslandVisitPanel} from '../../src/mini-games/gakuro-island/IslandVisitPanel';
import {createIslandVisitBrowserAdapter} from '../../src/mini-games/gakuro-island/islandVisitBrowserAdapter';
import {createIslandVisitHostPreview,type IslandVisitHostGeometry,type IslandVisitPreview} from '../../src/mini-games/gakuro-island/islandVisitPreview';

const ground:IslandVisitHostGeometry={width:15,height:15,center:{x:7,z:7},tiles:Array.from({length:225},(_,i)=>{
 const x=i%15,z=Math.floor(i/15);
 return {x,z,terrain:x===3&&z!==7?'river':x===3?'bridge':z===7?'path':x===7?'sand':'grass'};
})};

function Preflight(){
 const role=document.getElementById('root')?.dataset.trialRole;
 const guestOnly=role==='visitor'||role==='operator';
 const operator=role==='operator';
 const reviewed=useRef<IslandVisitPreview|null>(null);
 const adapter=useMemo(()=>createIslandVisitBrowserAdapter({
  createSocket:()=>new WebSocket('wss://'+location.host+'/island-visit-preflight/ws'),
  project:()=>reviewed.current,cooperativeEnabled:false,
 }),[]);
 return <main>
  <h1>友だちの島を見学する試験</h1>
  <p>これは試験用の島です。通常の島のデータは読み込みません。</p>
  {operator&&<form method="post" action="/island-visit-preflight/operator/stop"><button type="submit">試験のアクセスを停止</button></form>}
  <IslandVisitPanel lang={0} enabled guestOnly={guestOnly&&!operator} adapter={adapter} hostDraft={{
   preview:scope=>createIslandVisitHostPreview(ground,scope),
   open:map=>{reviewed.current=map;try{adapter.open({confirmed:true});}finally{reviewed.current=null;}},
  }}/>
 </main>;
}
createRoot(document.getElementById('root')!).render(<Preflight/>);
