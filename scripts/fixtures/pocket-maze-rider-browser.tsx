import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import MazeRiderPilot from '../../src/mini-games/after-school-rush/pocket/maze-rider/MazeRiderPilot';
import {mazeHasKana,mazeLcdWords} from '../../src/mini-games/after-school-rush/pocket/maze-rider/mazeRiderLcd';
const params=new URLSearchParams(location.search),embedded=params.has('rush'),language=params.has('en')?'en':'ja';
document.documentElement.dataset.mrMissing=Object.values(mazeLcdWords).map(([j])=>j).filter(j=>!mazeHasKana(j)).join(' ');
function Fixture(){
 const [paused,pause]=useState(false),[palette,color]=useState<'original'|'pocket'>('original'),[events,setEvents]=useState<string[]>([]);
 const send=(x:string)=>setEvents(e=>[...e,x]);
 return <>
  <button type="button" data-mr-pause onClick={()=>pause(x=>!x)}>Host pause</button>
  <button type="button" data-mr-palette onClick={()=>color(x=>x==='original'?'pocket':'original')}>Palette</button>
  <output data-mr-events>{events.join(',')}</output>
  <MazeRiderPilot language={language} palette={palette} embedded={embedded} paused={paused}
    onPlayable={()=>send('start')} onScore={n=>send(`score:${n}`)} onTrialEnd={win=>send(win?'win':'loss')}/>
 </>;
}
document.body.style.cssText='margin:0;background:#0b1721;color:white';
createRoot(document.getElementById('root')!).render(<Fixture/>);
