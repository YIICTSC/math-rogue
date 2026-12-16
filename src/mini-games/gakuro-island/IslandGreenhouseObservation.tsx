import {useState} from 'react';
import {Sprout,Droplets} from 'lucide-react';
import type {FarmPlot} from './farm';
import type {FarmPanelCrop} from './IslandFarmPanel';
import {IslandFacilityInspection} from './IslandFacilityMenu';
import {greenhouseNextStep} from './greenhouseObservation';
import {IslandDiningTheme} from './IslandDiningTheme';

type Lang=0|1|2;
type Props={lang:Lang;plots:readonly FarmPlot[];labels:Record<string,string>;crops:readonly FarmPanelCrop[];sound:boolean;onClose:()=>void};
const stages={
 empty:['空き','Empty','あき'],planted:['種をまいた','Seed sown','たねを まいた'],
 sprout:['芽が出た','Sprouting','めが でた'],ripe:['実った','Ripe','みのった'],
} as const;
const next={
 'find-seed':['次は種をまけるね。','You can sow a seed here next.','つぎは たねを まけるね。'],
 'check-water':['今日はまだ水をやっていないね。','This bed has not been watered today.','きょうは まだ みずを あげていないね。'],
 'ready-to-harvest':['今すぐ収穫できるよ。','It is ready to harvest.','いま しゅうかく できるよ。'],
 'wait-until-next-day':['今日は水やり済み。明日また見てみよう。','Watered today. Come back tomorrow.','きょうは みずやりずみ。あした また みよう。'],
} as const;
export function IslandGreenhouseObservation({lang,plots,labels,crops,sound,onClose}:Props){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [selected,setSelected]=useState<readonly string[]>(()=>plots.slice(0,2).map(p=>p.id));
 const choose=(id:string)=>{
  setSelected(old=>old.includes(id)?old:old.length>=2?[old[1],id]:[...old,id]);
 };
 return <IslandFacilityInspection lang={lang} title={L('温室の観察ノート','Greenhouse field notes','おんしつの かんさつノート')} onClose={onClose}>
  <div className="island-greenhouse-observation-head"><p>{L('区画を選んで、育ち方と今日の水やりを見比べよう。','Choose a bed to compare its growth and watering today.','くかくを えらんで、そだちかたと きょうの みずやりを くらべよう。')}</p><IslandDiningTheme kind="greenhouse" lang={lang} enabled={sound}/></div>
  <div className="island-greenhouse-observation-tabs" role="group" aria-label={L('見たい区画','Beds to compare','みたい くかく')}>
   {plots.map(p=><button key={p.id} type="button" data-greenhouse-observe-bed={p.id} aria-pressed={selected.includes(p.id)} onClick={()=>choose(p.id)}>{labels[p.id]}</button>)}
  </div>
  <div data-greenhouse-observation-results className="island-greenhouse-observation-grid" aria-live="polite">
   {selected.map(id=>plots.find(p=>p.id===id)).map(plot=>{
    if(!plot)return null;const label=crops.find(c=>c.id===plot.crop)?.label[lang];
    return <article key={plot.id} data-greenhouse-observation-stage={plot.stage}>
     <h4>{labels[plot.id]}</h4>
     <p><Sprout size={16} aria-hidden="true"/>{label?label+' · ':''}{stages[plot.stage][lang]}</p>
     {plot.stage!=='empty'&&<p><Droplets size={16} aria-hidden="true"/>{plot.wateredToday?L('今日の水やり済み','Watered today','きょうの みずやりずみ'):L('今日はまだ','Not watered today','きょうは まだ')}</p>}
     <small>{next[greenhouseNextStep(plot)][lang]}</small>
    </article>;
   })}
  </div>
 </IslandFacilityInspection>;
}
