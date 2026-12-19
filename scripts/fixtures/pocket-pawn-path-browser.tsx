import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import PawnPathPilot from '../../src/mini-games/after-school-rush/pocket/pawn-path/PawnPathPilot';
function Fixture(){
 const embedded=new URLSearchParams(location.search).has('rush');
 const [pause,setPause]=useState(false),[palette,setPalette]=useState<'original'|'pocket'>('original');
 const [signals,setSignals]=useState<string[]>([]);
 const add=(label:string)=>setSignals(s=>[...s,label]);
 return <>
  <button type="button" data-parent-pause onClick={()=>setPause(v=>!v)}>Host pause</button>
  <button type="button" data-parent-palette onClick={()=>setPalette(v=>v==='original'?'pocket':'original')}>Palette</button>
  <output data-pp-signals>{signals.join(',')}</output>
  <PawnPathPilot embedded={embedded} paused={pause} palette={palette} seed={3}
   onPlayable={()=>add('ready')} onScore={n=>add('score:'+n)} onTrialEnd={won=>add(won?'win':'loss')}/>
 </>;
}
document.body.style.cssText='margin:0;background:#111926;color:white';
createRoot(document.getElementById('root')!).render(<Fixture/>);
