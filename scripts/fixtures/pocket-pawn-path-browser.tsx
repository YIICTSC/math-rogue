import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import PawnPathPilot from '../../src/mini-games/after-school-rush/pocket/pawn-path/PawnPathPilot';
import {hasPawnLcdKana,pawnLcdWords} from '../../src/mini-games/after-school-rush/pocket/pawn-path/pawnPathLcdKana';
document.documentElement.dataset.ppMissingKana=Object.values(pawnLcdWords).map(([kana])=>kana).filter(q=>!hasPawnLcdKana(q)).join(' ');
function Fixture(){
 const params=new URLSearchParams(location.search),embedded=params.has('rush'),language=params.has('en')?'en':'ja';
 const [pause,setPause]=useState(false),[palette,setPalette]=useState<'original'|'pocket'>('original');
 const [signals,setSignals]=useState<string[]>([]);
 const add=(label:string)=>setSignals(s=>[...s,label]);
 return <>
  <button type="button" data-parent-pause onClick={()=>setPause(v=>!v)}>Host pause</button>
  <button type="button" data-parent-palette onClick={()=>setPalette(v=>v==='original'?'pocket':'original')}>Palette</button>
  <output data-pp-signals>{signals.join(',')}</output>
  <PawnPathPilot language={language} embedded={embedded} paused={pause} palette={palette} seed={3}
   onPlayable={()=>add('ready')} onScore={n=>add('score:'+n)} onTrialEnd={won=>add(won?'win':'loss')}/>
 </>;
}
document.body.style.cssText='margin:0;background:#111926;color:white';
createRoot(document.getElementById('root')!).render(<Fixture/>);
