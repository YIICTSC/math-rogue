import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import RooftopRescuePilot from '../../src/mini-games/after-school-rush/pocket/rooftop-rescue/RooftopRescuePilot';
import {hasRooftopKana,rooftopWords} from '../../src/mini-games/after-school-rush/pocket/rooftop-rescue/rooftopLcdWords';
const options=new URLSearchParams(location.search),embedded=options.has('rush'),language=options.has('en')?'en':'ja';
document.documentElement.dataset.rrMissing=Object.values(rooftopWords).map(([j])=>j).filter(s=>!hasRooftopKana(s)).join(' ');
function Fixture(){
 const [paused,setPaused]=useState(false),[palette,setPalette]=useState<'original'|'pocket'>('original'),[events,setEvents]=useState<string[]>([]);
 const send=(s:string)=>setEvents(a=>[...a,s]);
 return <>
  <button type="button" data-rr-pause onClick={()=>setPaused(s=>!s)}>Host pause</button>
  <button type="button" data-rr-palette onClick={()=>setPalette(s=>s==='original'?'pocket':'original')}>Palette</button>
  <output data-rr-events>{events.join(',')}</output>
  <RooftopRescuePilot embedded={embedded} paused={paused} palette={palette} language={language} seed={3}
    onPlayable={()=>send('start')} onScore={n=>send(`score:${n}`)} onTrialEnd={win=>send(win?'win':'loss')}/>
 </>;
}
document.body.style.cssText='margin:0;background:#0b1325;color:#fff';
createRoot(document.getElementById('root')!).render(<Fixture/>);
