import React from 'react';
import {createRoot} from 'react-dom/client';
import {getIsland} from './engine';
import {islandVisitDevAvailable,IslandVisitPanel} from './IslandVisitPanel';

const lang=new URLSearchParams(location.search).get('lang')==='en'?1:0;
if(lang)document.documentElement.lang='en';
const L=(ja:string,en:string)=>lang?en:ja;
const allowed=import.meta.env.MODE==='island-closed-trial'&&islandVisitDevAvailable;
function Trial(){
 return <main style={{maxWidth:900,margin:'auto',padding:'max(18px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right)) 32px max(12px, env(safe-area-inset-left))'}}>
  <h1 style={{fontSize:'clamp(1.35rem,4vw,2rem)'}}>{L('学ロアイランド：友だちとの島暮らし','Island life with friends')}</h1>
  <p>{L('招待された人だけの試遊版です。通常の島のセーブ・問題成績・持ち物には触れません。','This is an invite-only trial. It does not read or change your regular island save, learning progress, or inventory.')}</p>
  {allowed?<IslandVisitPanel world={getIsland('ribbon-river')} lang={lang}/>:<p role="status">{L('この場所では試遊できません。案内された専用の入口を開いてください。','This address is not enabled. Use the address provided by the trial organizer.')}</p>}
 </main>;
}
createRoot(document.getElementById('root')!).render(<Trial/>);
