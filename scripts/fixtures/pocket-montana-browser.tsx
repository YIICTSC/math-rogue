import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import MontanaStudyPilot from '../../src/mini-games/after-school-rush/pocket/montana/MontanaStudyPilot';
import {missingDeckKana} from '../../src/mini-games/after-school-rush/pocket/montana/montanaLcd';
const params=new URLSearchParams(location.search),embedded=params.has('rush'),language=params.has('en')?'en':'ja';
document.documentElement.dataset.mtMissing=missingDeckKana().join('');
function Fixture(){
 const [paused,pause]=useState(false),[palette,color]=useState<'original'|'pocket'>('original'),[events,set]=useState<string[]>([]);
 const send=(v:string)=>set(old=>[...old,v]);
 return <><button type="button" data-mt-pause onClick={()=>pause(x=>!x)}>Host pause</button>
 <button type="button" data-mt-color onClick={()=>color(x=>x==='original'?'pocket':'original')}>Palette</button>
 <output data-mt-events>{events.join(',')}</output>
 <MontanaStudyPilot language={language} palette={palette} paused={paused} embedded={embedded} seed={43}
  onPlayable={()=>send('start')} onScore={n=>send('score:'+n)} onTrialEnd={win=>send(win?'win':'loss')}/></>;
}
document.body.style.cssText='margin:0;background:#13281c;color:#f8faf8';
createRoot(document.getElementById('root')!).render(<Fixture/>);
