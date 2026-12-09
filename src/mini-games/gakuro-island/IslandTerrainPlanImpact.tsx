import {useMemo,useState} from 'react';
import {CARE_AREAS} from './islandCareData';
import {islandLifeGuide} from './islandLifeGuideStats';
import type {IslandState} from './engine';

type Lang=0|1|2;
function ImpactComparison({before,after,lang}:{before:IslandState;after:IslandState;lang:Lang}){
 const current=useMemo(()=>islandLifeGuide(before),[before]);
 const projected=useMemo(()=>islandLifeGuide(after),[after]);
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const changed=projected.areas.filter(id=>current.counts[id]!==projected.counts[id]);
 return <div data-terrain-impact-comparison>
  <p>{L('現在 → 工事後の見込み','Now → after building','いま → こうじの あと')}</p>
  <dl>
   <div><dt>{L('出発地点から歩いて行ける施設の入口','Facility entrances walkable from the island start','スタートから あるける たてものの いりぐち')}</dt>
   <dd data-terrain-impact-entrances>{current.entrances} / {current.entries} → {projected.entrances} / {projected.entries}</dd></div>
   <div><dt>{L('歩ける道沿いの設備','Fixtures beside walkable paths','あるける みちぞいの どうぐ')}</dt>
   <dd data-terrain-impact-fixtures>{current.decoratedPaths} → {projected.decoratedPaths}</dd></div>
   {changed.map(id=><div key={id}><dt>{CARE_AREAS[id].title[lang]}</dt>
    <dd data-terrain-impact-area={id}>{current.counts[id]} → {projected.counts[id]}</dd></div>)}
  </dl>
  {!changed.length&&<p>{L('島のくらしガイドの数は変わりません。','No Island Life Guide counts change.','しまの くらしガイドの かずは かわらないよ。')}</p>}
  <small>{L('変わる項目だけを表示しています。順位や施設の解禁には影響しません。','Only changed guide counts are listed. This is not a ranking and does not affect facility unlocks.','かわる すうじだけ みせるよ。じゅんいも、たてものの かいきんも かわらないよ。')}</small>
 </div>;
}

export function IslandTerrainPlanImpact({before,after,lang}:{before:IslandState;after:IslandState;lang:Lang}){
 const [open,setOpen]=useState(false);
 return <details className="island-terrain-landmark-tools island-terrain-impact" data-terrain-impact onToggle={e=>setOpen(e.currentTarget.open)}>
  <summary>{['通り道と景色の見込み','Preview walkability and scenery','とおりみちと けしきの みこみ'][lang]}</summary>
  {open&&<ImpactComparison before={before} after={after} lang={lang}/>}
 </details>;
}
