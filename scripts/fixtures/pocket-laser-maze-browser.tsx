import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import LightGreenhousePilot from '../../src/mini-games/after-school-rush/pocket/laser-maze/LightGreenhousePilot';
import {greenhouseWords,hasGreenhouseKana} from '../../src/mini-games/after-school-rush/pocket/laser-maze/greenhouseLcd';
const params=new URLSearchParams(location.search),embedded=params.has('rush'),language=params.has('en')?'en':'ja';
document.documentElement.dataset.lgMissing=Object.values(greenhouseWords).filter(([ja])=>!hasGreenhouseKana(ja)).map(x=>x[0]).join(' ');
function Fixture(){
 const [paused,pause]=useState(false),[palette,color]=useState<'original'|'pocket'>('original'),[events,set]=useState<string[]>([]);
 const send=(value:string)=>set(old=>[...old,value]);
 return <>
  <button type="button" data-lg-pause onClick={()=>pause(x=>!x)}>Host pause</button>
  <button type="button" data-lg-color onClick={()=>color(x=>x==='original'?'pocket':'original')}>Palette</button>
  <output data-lg-events>{events.join(',')}</output>
  <LightGreenhousePilot language={language} palette={palette} embedded={embedded} paused={paused}
   onPlayable={()=>send('start')} onScore={n=>send('score:'+n)} onTrialEnd={won=>send(won?'win':'loss')}/>
 </>;
}
document.body.style.cssText='margin:0;background:#102123;color:white';
createRoot(document.getElementById('root')!).render(<Fixture/>);
