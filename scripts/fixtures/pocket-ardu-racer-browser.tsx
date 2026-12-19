import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import ResearchRallyPilot from '../../src/mini-games/after-school-rush/pocket/ardu-racer/ResearchRallyPilot';
import {missingRallyKana} from '../../src/mini-games/after-school-rush/pocket/ardu-racer/rallyPaint';
const params=new URLSearchParams(location.search),embedded=params.has('rush'),language=params.has('en')?'en':'ja';
document.documentElement.dataset.arMissing=missingRallyKana().join('');
function Fixture(){
 const [paused,pause]=useState(false),[palette,color]=useState<'original'|'pocket'>('original'),[events,set]=useState<string[]>([]);
 const send=(v:string)=>set(old=>[...old,v]);
 return <><button type="button" data-ar-pause onClick={()=>pause(x=>!x)}>Host pause</button>
 <button type="button" data-ar-color onClick={()=>color(x=>x==='original'?'pocket':'original')}>Palette</button>
 <output data-ar-events>{events.join(',')}</output>
 <ResearchRallyPilot language={language} palette={palette} paused={paused} embedded={embedded}
  onPlayable={()=>send('start')} onScore={n=>send('score:'+n)} onTrialEnd={win=>send(win?'win':'loss')}/></>;
}
document.body.style.cssText='margin:0;background:#102321;color:#f8faf8';
createRoot(document.getElementById('root')!).render(<Fixture/>);
