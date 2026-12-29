import {FOES,creatureArt} from './content';
import {wildlifeRecord,wildlifeReport,WILDLIFE_NAME} from './wildlifeWatch';
import {townAt,type Resident} from './world';
import {art,type Local,type Send} from './ui';
import type {Adventure} from './state';
export function WildlifeWatchPanel({s,keeper,t,send}:{s:Adventure;keeper:Resident;t:Local;send:Send}){
 const r=wildlifeRecord(s),report=wildlifeReport(s,keeper);
 return <section className="sa-memory" data-wildlife-report style={{display:'grid',gap:8}}>
  <h3>{t(WILDLIFE_NAME)}</h3>
  {!r?<p>{t(['町はずれで痕跡をたどり、野生の魔物を攻撃せずに観察しよう。','Follow traces outside town and watch a wild creature without fighting it.','まちはずれで あとを たどり、たたかわずに まものを かんさつしよう。'])}</p>:<>
   <div style={{display:'flex',alignItems:'center',gap:6}}><img src={art(creatureArt(FOES[r.template]))} alt="" style={{width:64,height:64,objectFit:'contain'}}/><strong>{t(FOES[r.template].name)} · {t(townAt(r.place).name)}</strong></div>
   {report?<button data-wildlife-file="" disabled={!report.ready} type="button" onClick={()=>send({type:'wildlife-file',time:s.time,reporter:keeper.id,observedAt:r.observedAt!})}>{t(['観察結果を報告する','File wildlife observation','かんさつの ほうこく'])} · +{report.gold} G · {t(['信用','Standing','しんよう'])} +{report.standing} · XP +{report.xp} · 1h</button>:r.filedAt!==undefined?<small data-wildlife-filed>{t(['観察報告済み','Observation filed','ほうこくずみ'])} · +{r.gold} G</small>:<p>{t(r.observedAt!==undefined?['観察した町の守り手に報告しよう。','Report to the keeper in the town where you watched.','かんさつした まちの ひとに ほうこく。']:['痕跡の先にある観察地点へ。','Follow the traces to the lookout.','あしあとを たどって かんさつちてんへ。'])}</p>}
  </>}
 </section>
}
