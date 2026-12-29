import React from 'react'
import {GOODS,type Good} from './content'
import {FurniturePreview} from './FurnitureCatalog'
import {QuarterResidentSvg} from './quarterActors'
import {tourismView,TOURISM_SETUP,TOURISM_MATERIALS,TOURISM_GUIDE_WAGE,TOURISM_REFRESHMENT} from './townTourism'
import type {Adventure} from './state'
import type {Local,Send} from './ui'
import {type Resident} from './world'
type Quote=(s:Adventure,good:Good,sell:boolean)=>number
type Props={s:Adventure;t:Local;send:Send}
const name=['地域観光案内所','Regional visitor desk','ちいき かんこう あんないじょ'] as const
export function TourismDesk({s,t,send,resident,pick}:{resident:Resident;pick:(id:string)=>void}&Props){
 const v=tourismView(s)
 if(v.civic?.openedAt===undefined)return null
 return <section className="sa-memory sa-public-works" data-town-tourism>
  <h3>{t([...name])}</h3>
  <div style={{display:'flex',gap:8,alignItems:'center'}}><span style={{width:56,height:56,flex:'0 0 56px'}}><FurniturePreview id={20000224}/></span><p>{t(['町の名所を案内する受付を設置。3日ごとに隣町から見学客が訪れ、案内料とおみやげの売上が得られます。','Open a desk to guide visitors to the local landmark. Neighbors visit every three days, paying admission and buying a souvenir.','まちの めいしょを あんないする うけつけ。3にちごとに となりまちから おきゃくさんが きて、おかねを もらえるよ。'])}</p></div>
  <article className="sa-public-project">
   <h4>{t(v.party.landmark)}</h4>
   <small>{t(['案内には穀物1個と1時間、地域のおみやげは','Guide each party with one grain and one hour. Local souvenir:','あんないに こくもつ1つ と 1じかん。ちいきの おみやげ：'])} {t(GOODS[v.party.specialty].name)}</small>
   {!v.record?<><strong>{t(['初期整備費','Initial setup','さいしょの せいびひ'])} {TOURISM_SETUP} G · 2h</strong><div className="sa-civic-materials">{Object.entries(TOURISM_MATERIALS).map(([g,n])=><small key={g}>{t(GOODS[g as Good].name)} {s.goods[g as Good]}/{n}</small>)}</div>
    {resident.id!==v.broker.id?<button type="button" onClick={()=>pick(v.broker.id)} data-tourism-broker>{t(['交易担当の住民へ','Meet the broker','こうえきたんとうへ'])} · {t(v.broker.name)}</button>:<button data-tourism-install type="button" disabled={!v.canInstall} onClick={()=>send({type:'town-tourism',operation:'install',resident:resident.id,revision:s.revision})}>{t(['観光案内所を整備する','Open the visitor desk','かんこう あんないじょを つくる'])}</button>}
    <small>{t(['公共施設開所の翌日以降、勤務中の交易担当（親しさ2以上）。','After the civic facility opens, visit a working broker with Trust 2 on the next day or later.','こうきょうしせつの つぎの ひから。こうえきたんとうが しごとちゅうで したしさ2いじょう。'])}</small></>:<>
    <strong data-tourism-next={v.nextArrival}>{t(['来訪予定','Next visiting day','らいほう よてい'])} {v.nextArrival} {t(['日','day','にち'])} · 9:00–17:00</strong>
    <small>{t(['案内係','Guide','あんない がかり'])}：{t(v.guide.name)} · {t(['親しさ','Trust','したしさ'])} {s.friends[v.guide.id]?.trust??0}/2</small>
    <div className="sa-civic-ledger">
     <strong data-tourism-attendance={v.attendance}>{t(['来訪者累計','Visitors welcomed','あんないした ひと'])} {v.attendance} · {v.visits} {t(['組','groups','くみ'])}</strong>
     <div className="sa-civic-materials"><small data-tourism-earned={v.earned}>{t(['案内料収入','Admission receipts','あんないりょう'])} {v.earned} G</small><small data-tourism-wages={v.wages}>{t(['住民手当','Guide wages','じゅうみんの てあて'])} {v.wages} G</small><small data-tourism-sold={v.sold}>{t(['おみやげ売上','Souvenir receipts','おみやげ うりあげ'])} {v.sold} G</small><small data-tourism-setup={v.setup}>{t(['初期投資','Setup expense','さいしょの おかね'])} {v.setup} G</small></div>
     <small data-tourism-net={v.earned+v.sold-v.wages-v.setup}>{t(['現金差引（資材別）','Cash balance (materials excluded)','おかねの さしひき（そざいは べつ）'])} {v.earned+v.sold-v.wages-v.setup} G · {t(GOODS[TOURISM_REFRESHMENT].name)} ×{v.visits}</small>
     {v.here&&<strong className="sa-gold" data-tourism-arrived>{v.served?t(['本日の案内済み','Today’s group has been guided','きょうの あんないは おわったよ']):t(['見学客が広場に到着！','Visitors have arrived at the square!','けんがくきゃくが ひろばに きたよ！'])}</strong>}
    </div>
    {resident.id!==v.guide.id&&<button type="button" data-tourism-guide onClick={()=>pick(v.guide.id)}>{t(['案内係へ','Meet the guide','あんないがかりへ'])} · {t(v.guide.name)}</button>}
    <small>{t(['町の広場に来た見学客に話しかけると案内できます。見送り後や不在時の自動収益はありません。','Approach the visitors in the town square to guide them. No automatic revenue after departure or while away.','まちの ひろばの おきゃくさんに はなしかけよう。いないときは おかねは ふえないよ。'])}</small>
   </>}
  </article>
 </section>
}
export function TourismWelcome({s,t,send,close}:Props&{close:()=>void}){
 const v=tourismView(s)
 return <article className="sa-public-project" data-tourism-welcome>
  <h3>{t([...name])} · {t(v.party.name)}</h3>
  <div style={{display:'flex',alignItems:'center',gap:8,flexWrap:'wrap'}}>
   <svg data-tourism-portrait width={132} height={62} viewBox="0 0 132 62" aria-hidden="true">
    {Array.from({length:v.party.count},(_,i)=><g key={i} transform={'translate('+(66+(i-(v.party.count-1)/2)*37)+' 57)'}><ellipse rx={14} ry={4} fill="#183a32" stroke="#bca56f"/><QuarterResidentSvg role={(['reader','grower','smith'] as const)[i]} carrier={57}/></g>)}
   </svg>
   <strong>{t(v.party.landmark)} · {v.party.count} {t(['人','visitors','にん'])}</strong>
  </div>
  <p>{t(['町の名所を巡る来訪客です。案内には穀物のお茶菓子と案内係の協力が必要です。','The guests will visit the local landmark with your guide. Prepare a grain refreshment and arrange the guide’s help.','めいしょを みに きたよ。おちゃがしの こくもつと あんないがかりの てつだいが いるよ。'])}</p>
  <div className="sa-civic-ledger"><small>{t(['案内料','Admission','あんないりょう'])} {v.party.fee} G − {t(['案内係手当','Guide wage','あんないがかりの てあて'])} {TOURISM_GUIDE_WAGE} G · +{v.party.net} G</small>
   <small>{t(GOODS[TOURISM_REFRESHMENT].name)} {s.goods[TOURISM_REFRESHMENT]}/1 · 1h · {t(v.guide.name)} ({t(['親しさ','Trust','したしさ'])} {s.friends[v.guide.id]?.trust??0}/2)</small>
   <small>{t(v.served?['案内が終わりました','The tour is complete','あんないが おわったよ']:v.canWelcome?['案内係が待機中','The guide is ready','あんないがかりが まっているよ']:['勤務・親しさ・食材を確認','Check guide shift, trust and supplies','しごと・したしさ・しょくざいを かくにん'])}</small></div>
  <button type="button" data-tourism-receive disabled={!v.canWelcome} onClick={()=>send({type:'town-tourism',operation:'welcome',revision:s.revision,day:v.day,resident:v.guide.id})}>{v.served?t(['案内済み','Already guided','あんないずみ']):t(['一緒に案内する','Guide the visitors','いっしょに あんないする'])}</button>
  {v.served&&<small className="sa-gold">{t(['交易所でおみやげを1個販売できます。','One souvenir can be sold at the trading post.','こうえきじょで おみやげを 1つ うれるよ。'])}</small>}
  <button type="button" onClick={close} data-tourism-back>{t(['広場へ戻る','Back to square','ひろばへ もどる'])}</button>
 </article>
}
export function TourismMarket({s,t,send,quote}:Props&{quote:Quote}){
 const v=tourismView(s,quote)
 if(!v.here||!v.served)return null
 return <article className="sa-public-project" data-tourism-market>
  <h4>{t(['観光客のおみやげ','Visitor souvenir','かんこうきゃくの おみやげ'])} · {t(v.party.name)}</h4>
  <p>{t(GOODS[v.party.specialty].name)} ×{s.goods[v.party.specialty]} · {v.salePrice} G <small>({t(['通常売値','Regular sell price','ふつうの うりね'])} {v.normal} G)</small></p>
  <button data-tourism-sale type="button" disabled={!v.canSell} onClick={()=>send({type:'town-tourism',operation:'souvenir',day:v.day,quote:v.salePrice,revision:s.revision})}>{v.today?.sale?t(['本日販売済み','Sold today','きょうは うったよ']):t(['見学客に1個売る','Sell one to the visitors','おきゃくさんに 1つ うる'])+' +'+v.salePrice+' G'}</button>
 </article>
}
