import React from 'react';
import { LIFE_PRACTICE,LIFE_PRACTICE_GOAL,lifePracticeCount,lifePracticeMastered,dailyPracticeBonusReady,isDailyPractice,type PracticeActivity } from './lifePractice';
import type { Adventure } from './state';
import type { Local } from './ui';

export function LifePracticePanel({s,t}:{s:Adventure;t:Local}){
 return <section className="sa-panel" data-life-practice="">
  <h2>{t(['暮らしの実践','Life practice','くらしの じっせん'])}</h2>
  <p className="sa-hint">{t(['それぞれの活動に別々の3日で成功すると熟練。以降の成功報酬が増えます。同じ日に繰り返しても実践日数は増えません。','Master an activity by succeeding on three different days. A mastered activity grants the bonus described below. Repeating on the same day does not add a practice day.','べつべつの 3にちで せいこうすると じゅくれん。おなじ ひの くりかえしでは にっすうは ふえません。'])}</p>
  <dl className="sa-parameter-grid">{(Object.keys(LIFE_PRACTICE) as PracticeActivity[]).map(id=>{
   const record=LIFE_PRACTICE[id],count=lifePracticeCount(s,id),mastered=lifePracticeMastered(s,id);
   return <div key={id} data-life-practice-row={id} data-mastered={mastered}>
    <dt>{t(record.name)} · {count}/{LIFE_PRACTICE_GOAL}</dt>
    <dd>{record.requirement&&<small>{t(record.requirement)}<br/></small>}<progress aria-label={t(record.name)} value={count} max={LIFE_PRACTICE_GOAL}/><br/>{t(mastered?['習得済み','Mastered','しゅうとくずみ']:['習得時','When mastered','しゅうとく したら'])} · {t(record.reward)}{mastered&&isDailyPractice(id)&&<small data-practice-daily-ready={dailyPracticeBonusReady(s,id)}><br/>{t(dailyPracticeBonusReady(s,id)?['今日の報酬は未受取','Today’s bonus ready','きょうの ほうしゅうは まだ']:['今日は追加報酬なし','Today’s bonus used or mastery earned today','きょうは ついか ほうしゅうなし'])}</small>}</dd>
   </div>;
  })}</dl>
 </section>;
}
