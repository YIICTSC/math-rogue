import {useState} from 'react';
import {Music2} from 'lucide-react';
import {FurniturePreview} from './FurnitureCatalog';
import {GOODS,type Text} from './content';
import {ACT_IDS,STAGE_ACTS,canRehearse,stageAudience,stageGold,stageLearned,stageLikes,stageMastered,stageShowReady,type ActId} from './bardStage';
import {dayAt,hourAt,residentsAt,townAt} from './world';
import type {Adventure,Action} from './state';

type Props={s:Adventure;t:(text:Text)=>string;send:(a:Action)=>unknown};
export function BardStagePanel({s,t,send}:Props){
 const [chosen,setChosen]=useState<ActId>('rhythm'),[listener,setListener]=useState('');
 if(s.character.calling!=='bard')return null;
 const progress=s.journey.bardStage,act=STAGE_ACTS[chosen],audience=stageAudience(s.location,s.time,chosen);
 const selected=audience.find(person=>person.id===listener)??audience[0],matched=!!selected&&stageLikes(chosen,selected);
 const receipt=progress?.last,dailyUsed=receipt!==undefined&&dayAt(receipt.at)===dayAt(s.time);
 let next:number|null=null;for(let at=s.time;at<=s.time+48;at++)if(stageAudience(s.location,at,chosen).length&&(!dailyUsed||dayAt(at)>dayAt(s.time))){next=at;break;}
 return <section className="sa-panel" data-bard-stage>
  <div className="sa-section-row"><h2><span style={{width:39,height:39,display:'inline-block',verticalAlign:'middle'}} data-bard-organ-art><FurniturePreview id={20000276}/></span><Music2 size={20}/>{t(['旅芸の舞台','Traveling stage','たびげいの ぶたい'])}</h2><span className="sa-gold" data-stage-acclaim>{t(['好評','Acclaim','こうひょう'])} {progress?.acclaim??0}/3{stageMastered(s)?' ✓':''}</span></div>
  <p className="sa-hint">{t(['学習後に演目を練習。町の広場で休憩中の住人に合わせて公演しよう。町を変えても一日1回。','Learn a routine after a lesson, then play to residents on a real square break. One show per day across all towns.','がくしゅうの あとに げいを れんしゅう。ひろばで やすんでいる ひとに あわせよう。1にち1かい。'])}</p>
  <div className="sa-collection-grid">{ACT_IDS.map(id=>{const spec=STAGE_ACTS[id],known=stageLearned(s,id);return <article key={id} className="sa-panel" data-stage-act={id} style={{display:'grid',gap:5,minWidth:0,alignContent:'start'}}>
    <strong>{t(spec.name)} {known?'✓':''}</strong><small>{t(spec.hint)} · {spec.start}:00–{spec.end}:00</small>
    {known?<button type="button" data-stage-select={id} aria-pressed={chosen===id} onClick={()=>{setChosen(id);setListener('');}}>{t(['この演目','Choose routine','この げい'])}</button>:
     <button type="button" data-stage-rehearse={id} disabled={!canRehearse(s,id)} onClick={()=>send({type:'bard-rehearse',act:id,revision:s.revision})}>{t(['練習する','Rehearse','れんしゅう'])} · {t(GOODS[spec.material].name)} 1 ({s.goods[spec.material]}) · 2h</button>}
    {!s.counters.lessons&&<small>{t(['先に学園の復習','Review a lesson first','さきに がくえんの ふくしゅう'])}</small>}
  </article>;})}</div>
  {stageLearned(s,chosen)&&<div className="sa-panel" data-stage-booking={chosen} style={{display:'grid',gap:6,minWidth:0}}>
    <strong>{t(act.name)} · {t(townAt(s.location).name)}</strong>
    {dailyUsed&&<small data-stage-today>{t(['本日の公演は終了','Today’s show is complete','きょうの こうえんは おわり'])}</small>}
    {audience.length?<label className="sa-field"><span>{t(['観客：広場で休憩中','Audience on square break','ひろばで やすむ おきゃく'])}</span><select data-stage-audience value={selected?.id??''} onChange={e=>setListener(e.target.value)}>
      {audience.map(person=><option key={person.id} value={person.id}>{t(person.name)} · {stageLikes(chosen,person)?t(['好み','Enjoys this','すき']):t(['ふつう','Neutral','ふつう'])}</option>)}
    </select></label>:<p className="sa-hint">{t(['今は会場の条件が合わない','No suitable square audience now','いまは ひろばに おきゃくが いない'])}</p>}
    {selected&&<small data-stage-quote>{t(['予想報酬','Expected reward','よそう ほうしゅう'])}: +{stageGold(chosen,matched)}G · {t(['信頼','Trust','しんらい'])} +{Math.min(8-(s.friends[selected.id]?.trust??0),matched?2+Number(stageMastered(s)):1)} · {t(['ひらめき','Inspiration','ひらめき'])} +{chosen==='tale'&&matched&&s.inspiration<5?1:0} · XP +{matched?4:2}</small>}
    <button type="button" data-stage-show disabled={!selected||!stageShowReady(s,chosen,selected.id)} onClick={()=>selected&&send({type:'bard-show',act:chosen,listener:selected.id,revision:s.revision})}>{t(['公演する','Perform show','こうえんする'])} · 2h · {t(['集中','Focus','しゅうちゅう'])} 2</button>
    {next!==null&&<small>{t(['次の公演可能時刻','Next available show','つぎの こうえん'])}: {t(['日','Day','ひ'])} {dayAt(next)} · {String(hourAt(next)).padStart(2,'0')}:00</small>}
  </div>}
  {receipt&&<p className="sa-gold" data-stage-receipt data-stage-matched={receipt.matched}>{t(STAGE_ACTS[receipt.act].name)} · {t(residentsAt(receipt.place).find(p=>p.id===receipt.listener)?.name??['住人','Resident','じゅうにん'])} · {receipt.matched?t(['拍手喝采','Applauded','はくしゅ']):t(['耳を傾けた','Listened','きいてくれた'])} · +{receipt.gold}G · {t(['信頼','Trust','しんらい'])} +{receipt.trust} · {t(['ひらめき','Inspiration','ひらめき'])} +{receipt.inspiration}</p>}
  <small>{t(['好評3回で、以後の好評公演の信頼+1。','Three acclaimed shows master the stage: future matched shows grant +1 extra trust.','3かい こうひょうで、これから しんらい +1。'])}</small>
 </section>;
}
