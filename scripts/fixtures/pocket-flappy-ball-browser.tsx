import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import FlappyBallPilot from '../../src/mini-games/after-school-rush/pocket/flappy-ball/FlappyBallPilot';
function Fixture(){
  const embedded=new URLSearchParams(location.search).has('rush');
  const [paused,setPaused]=useState(embedded);
  const [palette,setPalette]=useState<'original'|'pocket'>('original');
  const [signals,setSignals]=useState<string[]>([]);
  const signal=(value:string)=>setSignals(s=>[...s,value]);
  return <>
     <button type="button" data-host-pause onClick={()=>setPaused(v=>!v)}>Host pause</button>
     <button type="button" data-host-palette onClick={()=>setPalette(v=>v==='original'?'pocket':'original')}>Palette</button>
     <output data-fb-signals>{signals.join(',')}</output>
     <FlappyBallPilot embedded={embedded} paused={paused} palette={palette} seed={3}
       onPlayable={()=>signal('ready')} onScore={n=>signal(`score:${n}`)} onTrialEnd={w=>signal(w?'win':'loss')}/>
  </>;
}
document.body.style.cssText='margin:0;background:#0c1421;color:white;';
createRoot(document.getElementById('root')!).render(<Fixture/>);
