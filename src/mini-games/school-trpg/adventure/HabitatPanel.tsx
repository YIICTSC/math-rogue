import {Leaf,CloudRain,HeartHandshake} from 'lucide-react';
import {GOODS,type Good,type Text} from './content';
import {HABITAT_GOAL,HABITAT_YIELD,habitatView,type HabitatChoice} from './habitatRecovery';
import {SEASONS} from './journeyContent';
import {townAt} from './world';
import type {Adventure} from './state';
import type {Local,Send} from './ui';
const materialName=(id:Good):Text=>{const name:Text=GOODS[id].name;return [name[0],name[1],name[2]??({seed:'やさいのたね',timber:'もくざい',thread:'まいと'} as Partial<Record<Good,string>>)[id]??name[0]]};
const names={new:['保全を始める','Begin restoration','ほぜんを はじめる'],observe:['手入れを待つ','Await habitat care','ていれを まつ'],growing:['自然が再生中','Habitat recovering','しぜんが かいふくちゅう'],ready:['再生完了','Habitat restored','かいふく かんりょう'],complete:['保全の記録','Restoration record','ほぜんの きろく']} satisfies Record<string,Text>;
export function HabitatPanel({s,t,send,active,cell,event,day}:{s:Adventure;t:Local;send:Send;active:boolean;cell:number;event:boolean;day:number}){
 const v=habitatView(s),spec=v.spec,r=v.record;
 const act=(choice:HabitatChoice)=>send({type:'ecology',cell,event,day,choice,revision:s.revision});
 const button=(id:HabitatChoice,enabled:boolean,label:Text)=> <button type="button" data-habitat-action={id} disabled={!active||!enabled} onClick={()=>act(id)}>{t(label)}</button>;
 return <details data-habitat-panel data-habitat-phase={v.phase} className="sa-memory" open={!!r}>
  <summary><Leaf size={16}/> {t(['地域の自然保全','Local habitat restoration','ちいきの しぜんほぜん'])} · {t(names[v.phase])}{r?' · '+r.cycles:''}</summary>
  <div className="sa-panel" style={{display:'grid',gap:6,minWidth:0,overflowWrap:'anywhere',padding:8}}>
   <h4 style={{margin:0}}>{t(spec.name)}</h4>
   <small>{t(spec.method)}</small>
   <small>{t(['別々の日に観察と手入れを行い、自然に戻る力を観測します。','Observe and tend the habitat on different days, then watch it recover naturally.','べつべつの ひに かんさつと ていれをして、かいふくを みまもろう。'])}</small>
   <small><CloudRain size={14}/> {t(['再生を早める条件','Faster recovery','かいふくが はやい じょうけん'])}: {t(spec.weatherName)} · {t(SEASONS[spec.season].name)}</small>
   {r&&<small>{t(['保全する町','Restoration town','ほぜんする まち'])}: {t(townAt(r.place).name)} ({r.place.x}, {r.place.y})</small>}
   {r&&!v.local&&v.phase!=='complete'&&<p>{t(['保全中の町の生態地点に戻ろう。','Return to the ecology site of the town under restoration.','ほぜんちゅうの まちに もどろう。'])}</p>}
   {v.phase==='new'||v.phase==='complete'?<>
    {r?.outcome&&<small data-habitat-outcome={r.outcome}>{t(r.outcome==='harvest'?['再生した資源を一部採取','Collected a small portion','すこし しゅうかく']:['自然をそのまま残した','Left the habitat intact','しぜんを のこした'])}</small>}
    {button('habitat-start',v.start,['保全計画を記録する · 1h','Record a recovery plan · 1h','ほぜんの けいかくを きろく · 1h'])}
   </>:v.phase==='observe'?<>
    <small>{t(['必要材料','Required material','ひつような ざいりょう'])}: {t(materialName(spec.material))} {s.goods[spec.material]}/1 · 1h</small>
    <small>{t(['開始とは別の日の手入れが必要です。','Habitat care must take place on a later day.','ていれは べつの ひに しよう。'])}</small>
    {button('habitat-tend',v.tend,['生態環境を手入れする','Tend the habitat','しぜんの ていれを する'])}
   </>:<>
    <progress data-habitat-progress value={v.growth!.points} max={HABITAT_GOAL} style={{width:'100%'}}/>
    <small data-habitat-ready-day={v.growth!.readyDay}>{v.growth!.points}/{HABITAT_GOAL} · {t(['今日の再生','Today’s recovery','きょうの かいふく'])} +{v.growth!.today} · {t(['再生予定','Recovery expected','かいふく よてい'])}: {t(['日','Day','ひ'])} {v.growth!.readyDay}</small>
    {v.phase==='ready'?<>{button('habitat-harvest',v.finish,[GOODS[spec.output].name[0]+'を少し採取 ×'+HABITAT_YIELD,'Collect '+GOODS[spec.output].name[1]+' ×'+HABITAT_YIELD,'しげんを すこし とる ×'+HABITAT_YIELD])}
     {button('habitat-preserve',v.finish,['自然をそのまま残す · 評判＋2','Leave intact · Standing +2','しぜんを のこす · ひょうばん＋2'])}</>:<small>{t(['気候が再生を進めます。予定日以降にこの町で確認を。','Climate drives recovery. Return here on or after the expected day.','てんきで かいふくが すすむ。よていびに もどってね。'])}</small>}
   </>}
   {!active&&<small><HeartHandshake size={14}/> {t(['本日の生態活動は完了。次回の訪問を待とう。','Today’s ecology action is complete. Return on another day.','きょうの せいたいかつどうは おわり。また きてね。'])}</small>}
  </div>
 </details>;
}

export function HabitatJournal({s,t,guideMap}:{s:Adventure;t:Local;guideMap?:(address:import('./world').Address)=>void}){
 const records=Object.entries(s.fieldwork.habitats??{});
 return <section className="sa-memory" data-habitat-journal>
  <h3><Leaf size={17}/> {t(['自然保全記録','Habitat restoration journal','しぜんほぜん きろく'])} · {records.length}/6</h3>
  {!records.length&&<small>{t(['野外探索の生態地点から保全計画を記録できます。','Start a restoration plan at an outdoor ecology site.','そとの せいたいちてんで ほぜんを はじめられるよ。'])}</small>}
  {records.map(([id,r])=>{if(!r)return null;const v=habitatView({...s,location:r.place});return <article key={id} className="sa-panel" style={{display:'grid',gap:4,padding:8}} data-habitat-journal-place={id}>
   <strong>{t(v.spec.name)} · {t(townAt(r.place).name)} ({r.place.x}, {r.place.y})</strong><small>{t(names[v.phase])} · {t(['完了回数','Completed cycles','おわった かいすう'])} {r.cycles}</small>
   {v.growth&&v.phase!=='complete'&&<small>{v.growth.points}/{HABITAT_GOAL} · {t(['再生予定日','Expected recovery day','かいふく よていび'])} {v.growth.readyDay}</small>}
   {guideMap&&<button type="button" data-habitat-guide={id} onClick={()=>guideMap(r.place)}>{t(['保全地への地図を開く','Open map to habitat','ほぜんちの ちずを ひらく'])}</button>}
  </article>})}
 </section>;
}
