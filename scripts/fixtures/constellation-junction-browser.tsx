import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {ConstellationJunction} from '../../src/mini-games/after-school-rush/pocket/constellation-junction/ConstellationJunction';
import '../../src/mini-games/after-school-rush/arcade.css';
import '../../src/mini-games/after-school-rush/pocket/pocketOnly.css';
const config=new URLSearchParams(location.search),mode=config.get('mode')??'normal',lang=config.get('lang')??'JAPANESE';
const receipt={played:0,won:[] as boolean[],points:0,master:1};
Object.assign(window,{__junctionProof:receipt});
function Root(){
 const [cut,setCut]=useState(false);
 useEffect(()=>{if(mode!=='normal')return;const timer=setTimeout(()=>setCut(true),12000);return()=>clearTimeout(timer);},[]);
 return <div className="asr-root"><div className="asr-native-cabinet"><div className="asr-cabinet-content">
  <ConstellationJunction embedded={mode!=='full'} hostOwnsDeadline={mode!=='unhosted'} hostTimedOut={cut}
   palette={config.get('palette')==='original'?'original':'pocket'} languageMode={lang} getSfxLevel={()=>receipt.master}
   onPlayable={()=>receipt.played++} onTrialEnd={mode==='full'?undefined:won=>receipt.won.push(won)} onScore={n=>receipt.points=n}/>
 </div></div></div>;
}
createRoot(document.getElementById('root')!).render(<Root/>);
