import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import ArduSkiingPilot from '../../src/mini-games/after-school-rush/pocket/ardu-skiing/ArduSkiingPilot';
import {missingSkiKana} from '../../src/mini-games/after-school-rush/pocket/ardu-skiing/slalomLcd';
const query=new URLSearchParams(location.search),embedded=query.has('rush'),language=query.has('en')?'en':'ja';
document.documentElement.dataset.skMissing=missingSkiKana().join('');
function Proof(){
 const [paused,pause]=useState(false),[palette,color]=useState<'original'|'pocket'>('original'),[events,set]=useState<string[]>([]);
 const send=(n:string)=>set(old=>[...old,n]);
 return <><button type="button" data-sk-pause onClick={()=>pause(x=>!x)}>Host pause</button>
 <button type="button" data-sk-color onClick={()=>color(x=>x==='original'?'pocket':'original')}>Palette</button>
 <output data-sk-events>{events.join(',')}</output>
 <ArduSkiingPilot language={language} palette={palette} paused={paused} embedded={embedded}
  onPlayable={()=>send('start')} onScore={n=>send('score:'+n)} onTrialEnd={yes=>send(yes?'win':'loss')}/></>;
}
document.body.style.cssText='margin:0;background:#17293e;color:#f8faff';
createRoot(document.getElementById('root')!).render(<Proof/>);
