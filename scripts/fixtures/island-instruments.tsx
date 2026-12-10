import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {IslandWindHall} from '../../src/mini-games/gakuro-island/IslandWindHall';
import {createIsland} from '../../src/mini-games/gakuro-island/engine';
import '../../src/mini-games/gakuro-island/island.css';

const raw=new URL(location.href).searchParams.get('lang');
const lang=raw==='en'?1:raw==='hi'?2:0;
const state=createIsland({seed:'ribbon-river',mode:'real',name:'こもれび島',playerName:'ひなた',avatar:'magic-minato'},new Date(2026,11,5,11).valueOf());
function App(){
 const [sound,setSound]=useState(true);
 return <main className="gakuro-island" data-island-phase="field" style={{height:'100dvh',background:'#fff5e8'}}>
  <button data-test-sound aria-pressed={sound} onClick={()=>setSound(!sound)}>Sound</button>
  <IslandWindHall state={state} lang={lang} sound={sound} paused={false} lowQuality
   onFinish={()=>'recorded'} onBack={()=>{}} onOuting={()=>'unavailable'}/>
 </main>;
}
createRoot(document.getElementById('root')!).render(<App/>);
