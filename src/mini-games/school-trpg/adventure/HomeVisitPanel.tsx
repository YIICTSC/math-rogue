import type {Adventure,Garden} from './state';
import {GOODS,RESIDENT_ROLES} from './content';
import {homeVisit,VISIT_KINDS,VISIT_NAMES,VISIT_REQS} from './homeVisits';
import {ResidentPortrait,type Local,type Send} from './ui';
import {addressKey,dayAt} from './world';
import {useResidentConversation} from './ResidentConversation';
export function HomeVisitPanel({s,home,t,send}:{s:Adventure;home:Garden;t:Local;send:Send}){
 const npcConversation=useResidentConversation(addressKey(s.location),t);
 const count=VISIT_KINDS.filter(k=>home.visits?.[k]).length;
 return <details className="sa-memory" data-home-visit-panel onToggle={e=>{if(!e.currentTarget.open)npcConversation.close()}}>
  <summary style={{cursor:'pointer',color:'var(--sa-gold)',fontWeight:700}}>{t(['拠点の見どころ・見学記念帳','Home attractions · Visitor album','きょてんの みどころ・けんがく きねんちょう'])} · {count}/3</summary>
  <p className="sa-hint">{t(['施設を整えて、親しさ2以上の住民を休憩時間に招こう。各見学は町で一度だけ。記念札・地域の評判+1・親しさ+1を得ます。','Prepare real rooms, then invite a resident of Trust 2+ during a break. Each attraction is recorded once per town: a souvenir stamp, regional standing +1, Trust +1.','しせつを ととのえて、したしさ2いじょうの じゅうみんを きゅうけいに まねこう。まちで いちどだけ きねんふだ・ひょうばん+1・したしさ+1。'])}</p>
  <div style={{display:'grid',gap:8}}>
  {VISIT_KINDS.map(kind=>{const v=homeVisit(s,home,kind),p=v.attraction;
   return <article key={kind} data-home-visit={kind} style={{border:'1px solid var(--sa-line)',borderRadius:7,padding:8}}>
    <div className="sa-npc-head" style={{gap:8}}>
     <ResidentPortrait role={v.visitor.role} residentId={v.visitor.id}/>
     <div style={{minWidth:0}}>
      <strong>{t(VISIT_NAMES[kind])}</strong>
      <p style={{margin:'3px 0'}}>{t(v.visitor.name)} · {t(RESIDENT_ROLES[v.visitor.role].job)} · {t(['親しさ','Trust','したしさ'])} {v.trust}/8</p>
     </div>
    </div>
    {v.receipt? <p data-home-visit-complete={kind} className="sa-gold">✓ {t(['見学記念札','Souvenir stamp','けんがく きねんふだ'])} · {t([dayAt(v.receipt.time)+'日目','Day '+dayAt(v.receipt.time),dayAt(v.receipt.time)+'にちめ'])}{v.receipt.roomName?' · '+v.receipt.roomName:''}</p>:
    <>
     <p className="sa-hint">{t(VISIT_REQS[kind])}</p>
     {p?<small style={{display:'block'}}>{t(['見学先','Attraction','けんがくさき'])}: {p.name||t(VISIT_NAMES[kind])} · {t(GOODS[p.good].name)} {s.goods[p.good]}/1</small>:<small>{t(['まだ見学を受け付けられません。','Attraction not ready.','まだ けんがく できません。'])}</small>}
     <small style={{display:'block'}}>{v.free?t(['今は会える時間','Available during a break','いまは あえる じかん']):t(['住民の食事・休憩を待とう','Wait for a meal or break','しょくじ・きゅうけいを まとう'])}</small>
     <button type="button" data-home-visit-invite={kind} disabled={!v.ready} style={{width:'100%',marginTop:6}}
       onClick={()=>{if(p)npcConversation.start(s,v.visitor,'visit',()=>send({type:'home-visit',kind,room:p.room,good:p.good,resident:v.visitor.id,town:addressKey(s.location),revision:s.revision}))}}>
      {t(['見学に招待する','Invite to visit','けんがくに しょうたいする'])} · 1h
     </button>
    </>}
   </article>})}
  </div>
  {npcConversation.panel}
 </details>
}
