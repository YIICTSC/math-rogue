import {FurniturePreview} from './FurnitureCatalog';
import React from 'react'
import {GOODS,type Good} from './content'
import {CIVIC_SERVICE_IDS,civicServiceView,type CivicServiceId} from './civicService'
import {publicProject} from './publicWorks'
import type {Adventure} from './state'
import type {Local,Send} from './ui'
import {dayAt,residentsAt,type Resident} from './world'

export default function CivicServicePanel({s,resident,t,send,pick}:{s:Adventure;resident:Resident;t:Local;send:Send;pick:(id:string)=>void}){
 const project=publicProject(s)
 if(project?.openedAt===undefined)return null
 const ids=project.service?[project.service.kind]:CIVIC_SERVICE_IDS,people=residentsAt(s.location)
 const act=(id:CivicServiceId,renew:boolean)=>send({type:'public-project',id:resident.id,kind:project.kind,operation:renew?'service-renew':'service-install',service:id,revision:s.revision})
 return <section className="sa-memory sa-public-works" data-civic-service>
  <h3>{t(['町の共同運営','Community service investment','まちの きょうどう うんえい'])}</h3>
  <div data-civic-service-art style={{display:"flex",alignItems:"center",gap:8}}><span style={{width:56,height:56,flex:"0 0 56px"}}><FurniturePreview id={20000232}/></span>  <p>{t(['公共施設と連携するサービスを町ごとに一つ選びます。7日間の運営費は任意で支払い、自動徴収・借金はありません。','Choose one linked service for this town. Each seven-day operating term is prepaid voluntarily. No automatic fees or debt.','こうきょうしせつと つながる しせつを まちごとに 1つ えらびます。7にちかんの おかねは じぶんで はらうよ。じどうの しはらいや しゃっきんは ないよ。'])}</p></div>
  <div className={project.service?'sa-public-choice-single':'sa-public-choice-grid'}>
   {ids.map(id=>{
    const v=civicServiceView(s,resident,id),p=v.plan,worker=people.find(x=>x.role===p.role)!
    const now=p.base-v.actualSaving
    return <article className="sa-public-project" key={id} data-service-kind={id}>
     <h4>{t(p.name)} {v.installed&&<b className="sa-gold">{v.active?t(['運営中','Operating','うんえいちゅう']):t(['休止中','Paused','きゅうしちゅう'])}</b>}</h4>
     <p>{t(p.description)}</p>
     <div className="sa-civic-ledger">
      <strong>{t(v.installed?['料金','Service rate','りょうきん']:['導入後の料金','Rate after installation','せいびごの りょうきん'])} <span data-service-current-rate={v.installed?now:p.base-p.discount}>{v.installed?now:p.base-p.discount} G</span> <small>({t(['通常','Regular','ふつう'])} {p.base} G)</small></strong>
      <small>{t(['割引は1日1回、7日間に最大','One discounted use per day, maximum per seven-day term:','わりびきは 1にち 1かい、7にちかんで さいだい'])} {p.quota} {t(['回','uses','かい'])} · −{p.discount} G</small>
      {v.installed&&<><small data-service-remaining={v.remaining}>{t(['残利用枠','Remaining discounted uses','のこりの わりびき'])} {v.remaining}/{p.quota} · {v.active?t([String(v.until!-1)+'日まで','Through day '+String(v.until!-1),String(v.until!-1)+'にちまで']):t(['期間終了','Term ended','きかん しゅうりょう'])}</small>
       <small data-service-status>{!v.active?t(['期間終了・通常料金','Term ended · standard rate','きかん おわり・ふつうの りょうきん']):!v.remaining?t(['今期の割引を使い切りました。','Term allowance used up.','こんきの わりびきは つかいきったよ。']):!v.actualSaving?t(['本日の割引は利用済みです。','Today’s discount has been used.','きょうの わりびきは つかったよ。']):t(['本日の割引が使えます。','Today’s discount is available.','きょうの わりびきが つかえるよ。'])}</small>
       <small data-service-next={v.until??0}>{t(['次回更新','Next renewal','つぎの こうしん'])}：{v.active?t([String(v.until)+'日','Day '+String(v.until),String(v.until)+'にち']):t(['受付中','Available now','うけつけちゅう'])}</small>
       <div className="sa-civic-materials"><small data-service-expense={v.expense}>{t(['実整備・運営費','Actual investment and upkeep','じっさいの せいび・うんえいひ'])} {v.expense} G</small><small data-service-fees={v.fees}>{t(['割引利用料の収入','Discounted service receipts','わりびき りようりょうの しゅうにゅう'])} {v.fees} G</small><small data-service-saved={v.saved}>{t(['実節約','Actual gold saved','じっさい せつやくした おかね'])} {v.saved} G</small><small data-service-net={v.saved-v.expense}>{t(['差引（資材除く）','Net (excludes materials)','さしひき（そざいは べつ）'])} {v.saved-v.expense} G</small></div>
       <small>{t(['納入資材合計','Total materials paid','そざいの ごうけい'])}：{Object.entries(v.materials).map(([g,n])=>t(GOODS[g as Good].name)+' ×'+n).join(' · ')}</small>
      </>}
     </div>
     <strong>{v.installed?t(['更新費','Renewal cost','こうしんひ']):t(['整備費（初回7日込み）','Installation (includes first term)','せいびひ（さいしょの 7にちこみ）'])} {v.cost} G</strong>
     <div className="sa-civic-materials">{Object.entries(v.goods).map(([g,n])=><small data-service-material={g} data-short={s.goods[g as Good]<n} key={g}>{t(GOODS[g as Good].name)} {s.goods[g as Good]}/{n}</small>)}</div>
     <small>{t(['地域の更新資材','Local renewal material','ちいきの こうしん そざい'])}：{t(GOODS[v.material].name)} ×1 · {p.renewGold} G · 1h</small>
     {v.installed&&v.active?<small>{t(['期間中は追加の支払いなし。次の更新までは通常料金に戻る場合があります。','No additional payment during this term. Standard prices return when the daily or term allowance is exhausted.','きかんちゅうは ついかの しはらい なし。わりびきを つかいきると ふつうの りょうきんに もどるよ。'])}</small>:worker.id!==resident.id?<button type="button" data-service-visit={id} onClick={()=>pick(worker.id)}>{t(['担当住民へ','Meet the responsible resident','たんとうの じゅうみんへ'])} · {t(worker.name)}</button>:
      <button type="button" data-service-act={id} disabled={v.installed?!v.canRenew:!v.canInstall} onClick={()=>act(id,v.installed)}>{v.installed?t(['7日間更新（1時間）','Renew seven days (1 hour)','7にちかん こうしん（1じかん）']):t(['このサービスを整備（2時間）','Install this service (2 hours)','この しせつを せいび（2じかん）'])}</button>}
     <small className="sa-hint">{t(['担当住民は勤務中・親しさ2以上。公共施設開所の翌日から整備できます。','The responsible resident must be working, with Trust 2 or above. Installation begins on the day after the civic facility opens.','たんとうの じゅうみんは しごとちゅう、したしさ2いじょう。こうきょうしせつが できた つぎの ひから せいびできるよ。'])}</small>
    </article>
   })}
  </div>
 </section>
}
