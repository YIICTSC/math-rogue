import { BIOMES, CALLINGS } from './content';
import { apprenticeshipEligible, apprenticeshipName, apprenticeshipPlan, canEnrollApprenticeship } from './callingApprenticeship';
import { dayAt, townAt } from './world';
import type { Adventure } from './state';
import type { Local, Send } from './ui';

export function CallingApprenticeshipPanel({s,t,send}:{s:Adventure;t:Local;send?:Send}){
 const a=s.callingApprenticeship,plan=apprenticeshipPlan(s),n=a?.records.length??0,complete=n===3;
 const d=dayAt(s.time),biome=townAt(s.location).biome;
 const title=t(['職業の巡回修行','Travelling apprenticeship','しょくぎょうの じゅんかい しゅぎょう']);
 return <section className="sa-panel sa-stack" data-apprenticeship={a?(complete?'certified':'active'):'unstarted'} data-apprenticeship-count={n}>
  <div className="sa-section-row"><strong>{title}</strong><b>{n}/3</b></div>
  <p>{t(CALLINGS[s.character.calling].name)} · <b>{t(plan.title)}</b></p>
  <progress aria-label={title} max={3} value={n}/>
  <p className="sa-hint">{t(['別々の3日・3地方で順に実地課題を成功させる。自分で行った活動のみ。以前の記録は対象外。','Complete these field tasks in order on three different days and in three different regions. Personal successes only; past records do not count.','べつべつの 3にち・3ちほうで じゅんに かだいを せいこうさせる。じぶんで した かつどうだけ。まえの きろくは のぞく。'])}</p>
  {plan.steps.map((id,index)=>{const r=a?.records[index],place=r&&s.knownTowns[r.town];return <div key={index} data-apprenticeship-stage={index+1} data-apprenticeship-earned={!!r}>
   <b>{r?'✓':index+1}. {t(apprenticeshipName(id))}</b>
   {place&&<small>{t(townAt(place).name)} · {t(BIOMES[townAt(place).biome].name)} · {t(['日','Day','ひ'])} {r!.day}</small>}
  </div>})}
  {!a? <button type="button" disabled={!send||!canEnrollApprenticeship(s)} onClick={()=>send?.({type:'calling-apprentice',revision:s.revision})}>{t(['巡回修行を始める','Enroll in apprenticeship','じゅんかい しゅぎょうを はじめる'])}</button>
   :complete?<b className="sa-gold">{t(['資格取得済み','Certificate earned','しかく しゅとくずみ'])} · {t(d>(a.lastBonusDay??a.records[2]!.day)?['今日の特典は未受取','Today’s bonus ready','きょうの とくてんは まだ']:['今日は追加報酬なし','Bonus unavailable today','きょうの ついか ほうしゅうは なし'])}</b>
   :<div data-apprenticeship-eligible={apprenticeshipEligible(s)}>
     <b>{t(['次の課題：','Next task: ','つぎの かだい：'])}{t(apprenticeshipName(plan.steps[n as 0|1|2]))}</b>
     <p className="sa-hint">{t(['現在地：','Current region: ','いまの ちほう：'])}{t(BIOMES[biome].name)} · {t(apprenticeshipEligible(s)?['ここで実践できる','Eligible here today','ここで じっせん できる']:['別の地方・別の日に実践しよう','Practice in a different region on a later day','べつの ちほう・べつの ひに じっせん'])}</p>
    </div>}
  <small>{t(['資格特典：3番目の専門活動の成功で翌日から1日1回経験＋2。','Certificate bonus: +2 XP once daily from tomorrow when you succeed at the third specialty activity.','しかく とくてん：3ばんめの せんもん かつどうに せいこうすると あしたから 1にち1かい けいけん＋2。'])}</small>
 </section>;
}
