import {dailyPracticeBonusReady,lifePracticeCount,lifePracticeMastered,LIFE_PRACTICE,LIFE_PRACTICE_GOAL} from './lifePractice';
import {apiaryFacilities,apiaryPlan} from './apiary';
import {seasonAt} from './journeyContent';
import {courierShifts} from './life';
import {addressKey} from './world';
import type {Garden,Adventure} from './state';
import type {Local,Send} from './ui';
export function ApiaryPanel({s,home,t,send}:{s:Adventure;home:Garden;t:Local;send:Send}){
 const {hive,flowers}=apiaryFacilities(home);
 const cycle=home.apiary,plan=apiaryPlan(s.time,flowers);
 const remaining=cycle?Math.max(0,cycle.ready-s.time):0;
 const town=addressKey(s.location);
 return <details data-apiary="" style={{flexBasis:'100%',minWidth:0}}>
 <summary>{t(['庭の養蜂','Garden apiary','にわの ようほう'])} · 🍯 {s.goods.honey} · {cycle?remaining?remaining+'h':t(['収穫可','Ready','とれる']):t(['準備','Prepare','じゅんび'])}</summary>
 <div style={{display:'grid',gap:8,paddingBlock:7}}>
 <div data-production-practice="beekeeper" className="sa-hint"><strong>{t(LIFE_PRACTICE.beekeeper.name)} · {lifePracticeCount(s,'beekeeper')}/{LIFE_PRACTICE_GOAL}</strong><br/><small>{t(LIFE_PRACTICE.beekeeper.requirement!)}</small><br/><small>{t(LIFE_PRACTICE.beekeeper.reward)}{lifePracticeMastered(s,'beekeeper')&&<> · {t(dailyPracticeBonusReady(s,'beekeeper')?['今日受取可','Bonus ready today','きょう うけとれる']:['今日は追加報酬なし','No more bonus today','きょうは ついか なし'])}</>}</small></div>
 <small>{t(['巣箱1つで町ごとに1群を世話します。旅の間にも蜜がたまり、収穫するまで待ってくれます。','Manage one colony per town with a beehive. Honey gathers while you travel and waits for collection.','すばこ ひとつで まちごとに みつばちを そだてよう。たびの あいだも みつは たまって まっているよ。'])}</small>
 {!hive&&<strong>{t(['蜜蜂の飼育箱を庭に設置してください。育成中の記録は消えません。','Place a beehive in the garden. Any existing cycle is preserved.','にわに すばこを おこう。そだてていた きろくは きえないよ。'])}</strong>}
 <div className="sa-inline"><span>{t(seasonAt(s.time).name)} · {t(['次の育成','Next cycle','つぎの しいく'])} {plan.hours}h</span><span>{t(['花のある庭','Flowering garden','はなの ある にわ'])} {flowers?'✓':'—'} · {t(['収穫見込','Expected honey','とれる みつ'])} ×{plan.yield}</span></div>
 <small>{t(['野花か梅の木を育成開始時に庭へ置くと収穫が2個に増加。雨と霜の週は育成に時間がかかります。','Wildflowers or a plum tree at the start doubles yield to two. Shower and frost weeks take longer.','はなか うめの きが あると みつが ふたつに なるよ。あめや しもの しゅうは じかんが かかるよ。'])}</small>
 {cycle?<><div data-apiary-progress="" style={{display:'grid',gap:4}}><strong>{t(['育成中の収穫','Current batch','いま そだてている みつ'])} ×{cycle.yield} · {remaining?remaining+'h':t(['収穫できます','Ready to collect','とれるよ'])}</strong><progress max={cycle.ready-cycle.started} value={Math.min(cycle.ready-cycle.started,s.time-cycle.started)} style={{width:'100%'}}/></div>
 <button data-apiary-collect="" type="button" disabled={!hive||remaining>0} onClick={()=>send({type:'apiary',mode:'collect',town,cycle:cycle.started})}>{t(['蜂蜜を収穫','Collect honey','はちみつを とる'])} ×{cycle.yield+Number(dailyPracticeBonusReady(s,'beekeeper'))} · 1h · +3 XP</button>
 {hive&&!remaining&&<details><summary>{t(['収穫を頼む','Ask a friend to collect','ともだちに たのむ'])} · 1 G · 0h</summary>
 <small>{t(['庭の収穫・養鶏・配達・加工・販売と合わせて1人1日1回。委任では経験値を得ません。','One shift per friend per day shared with garden harvests, poultry, deliveries, crafting and sales. Delegation earns no XP.','ともだちひとり いちにち いっかい。たのむと けいけんちは ふえないよ。'])}</small>
 {courierShifts(s).map(({person,time})=><button key={person.id} data-apiary-worker={person.id} type="button" disabled={time!==s.time||s.gold<1} onClick={()=>send({type:'apiary',mode:'collect',town,cycle:cycle.started,worker:person.id})}>{t(person.name)} · {time===s.time?'1 G':'+ '+(time-s.time)+'h'}</button>)}</details>}</>:
 <button type="button" data-apiary-tend="" disabled={!hive||s.goods.seed<1} onClick={()=>send({type:'apiary',mode:'tend',town,cycle:s.time})}>{t(['巣の世話と種まき','Tend hive and plant forage','すの せわと たねまき'])} · {t(['種','Seeds','たね'])} ×1 ({s.goods.seed}) · 1h</button>}
 <small>{t(['蜂蜜は売店・露店で販売するか、食事メニューで庭の蜂蜜茶に使えます。巣箱を外しても収穫予定は保たれます。','Sell honey in shops or at your stall, or use it for garden honey tea. Removing a hive preserves its current cycle.','はちみつは うったり、おちゃに したり できるよ。すばこを はずしても そだてた みつは きえないよ。'])}</small>
 </div></details>;
}
