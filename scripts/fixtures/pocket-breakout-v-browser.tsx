import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import BreakoutVPilot from '../../src/mini-games/after-school-rush/pocket/breakout-v/BreakoutVPilot';
document.body.style.cssText='margin:0;min-height:100dvh;background:#080d1c';
function RushFixture(){
  const [paused,setPaused]=useState(true);
  const [signals,setSignals]=useState<string[]>([]);
  const push=(signal:string)=>setSignals(prev=>[...prev,signal]);
  return <main>
    <button type="button" onClick={()=>setPaused(v=>!v)} aria-pressed={paused}>Host pause toggle</button>
    <output data-rush-signals>{signals.join(',')}</output>
    <BreakoutVPilot embedded paused={paused} onPlayable={()=>push('ready')}
      onScore={n=>push(`score:${n}`)} onTrialEnd={won=>push(won?'win':'loss')}/>
  </main>;
}
createRoot(document.getElementById('root')!).render(new URLSearchParams(location.search).has('rush')?<RushFixture/>:<BreakoutVPilot/>);
