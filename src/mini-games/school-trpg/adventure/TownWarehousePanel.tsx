import React,{useState} from 'react'
import {GOOD_IDS,GOODS,type Good,type Text} from './content'
import {FurniturePreview} from './FurnitureCatalog'
import {warehouseView,WAREHOUSE_CAPACITY,WAREHOUSE_SETUP,WAREHOUSE_WAGE,WAREHOUSE_HOURS,type WarehouseAction,type WarehouseOwner} from './townWarehouse'
import type {Adventure} from './state'
import type {Local,Send} from './ui'
import {addressKey,dayAt,hourAt,type Resident} from './world'
type Props={s:Adventure;t:Local;send:Send}
type Quote=(s:Adventure,g:Good,sell:boolean)=>number
const labels:Record<WarehouseOwner,Text>={personal:['個人保管','Your reserved stock','じぶんの びちく'],town:['町の備蓄','Town-owned stock','まちの びちく']}
const name:Text=['町の共同資材庫','Civic warehouse','まちの きょうどう しざいこ']
export function WarehouseDesk({s,t,send,resident,pick,quote}:Props&{resident:Resident;pick:(id:string)=>void;quote:Quote}){
 const v=warehouseView(s,quote),p=v.recipe,r=v.record,[good,select]=useState<Good>('grain')
 if(v.publicProject?.openedAt===undefined||!p)return null
 const act=(op:WarehouseAction['operation'],extra:Partial<WarehouseAction>={})=>send({type:'town-warehouse',operation:op,town:addressKey(s.location),revision:s.revision,resident:resident.id,...extra})
 const personal=r?.personal[good]??0,town=r?.town[good]??0,isInput=Object.hasOwn(p.inputs,good)
 const access=v.access&&resident.id===v.broker.id,steward=resident.id===v.steward.id
 const rows=r?GOOD_IDS.filter(g=>r.personal[g]||r.town[g]||g===p.output||Object.hasOwn(p.inputs,g)):[]
 return <section className="sa-memory sa-public-works" data-town-warehouse>
  <h3>{t(name)}</h3>
  <div style={{display:'flex',gap:8,alignItems:'center'}}><span style={{width:52,height:52,flex:'0 0 52px'}}><FurniturePreview id={20000280}/></span><p>{t(['自分の荷物と寄付した町の資材を分けて預かり、住民に加工を依頼できます。','Store your own goods separately from community donations. Commission residents to process real supplies.','じぶんの にもつと まちへ あげた そざいを わけて あずかるよ。じゅうみんに かこうを たのもう。'])}</p></div>
  {!r?<article className="sa-public-project"><strong>{t(['初期整備費','Setup fee','さいしょの おかね'])} {WAREHOUSE_SETUP} G · {t(GOODS.timber.name)} {s.goods.timber}/1 · 2h</strong>
   <small>{t(['公共事業の開所翌日以降、交易担当が勤務中・親しさ2以上。保管料や自動徴収なし。','After the civic project opens, meet a working broker with Trust 2 on the next day or later. No automatic storage charges.','こうきょうしせつの つぎの ひから。こうえきたんとうは しごとちゅう・したしさ2。じどうで おかねは へらないよ。'])}</small>
   {resident.id!==v.broker.id?<button type="button" data-warehouse-broker onClick={()=>pick(v.broker.id)}>{t(['交易担当へ','Meet the broker','こうえきたんとうへ'])} · {t(v.broker.name)}</button>:<button type="button" data-warehouse-install disabled={!v.canInstall} onClick={()=>act('install')}>{t(['共同資材庫を整備','Open civic warehouse','きょうどう しざいこを つくる'])}</button>}
  </article>:<>
   <article className="sa-public-project">
    <h4>{t(['保管台帳','Storage ledger','びちくの ちょうぼ'])} <span data-warehouse-count={v.count}>{v.count}/{WAREHOUSE_CAPACITY}</span></h4>
    <div style={{height:8,background:'#10292a',borderRadius:4,overflow:'hidden'}} aria-hidden="true"><div style={{width:(v.count/WAREHOUSE_CAPACITY*100)+'%',height:'100%',background:'#dbbd79'}}/></div>
    <div className="sa-civic-ledger" data-warehouse-ledger>
     <div style={{display:'grid',gridTemplateColumns:'minmax(0,1fr) 68px 68px',gap:4,fontWeight:700}}><span>{t(['資材','Goods','そざい'])}</span><span>{t(['個人','Personal','じぶん'])}</span><span>{t(['町','Town','まち'])}</span></div>
     {rows.map(g=><div key={g} data-warehouse-good={g} style={{display:'grid',gridTemplateColumns:'minmax(0,1fr) 68px 68px',gap:4,borderTop:'1px solid #65716b',paddingTop:3}}><span>{t(GOODS[g].name)}</span><span data-warehouse-personal={r.personal[g]??0}>{r.personal[g]??0}</span><span data-warehouse-public={r.town[g]??0}>{r.town[g]??0}</span></div>)}
     {v.pending&&<small className="sa-gold">{t(['加工中の資材枠は予約中です。','Processing materials still occupy reserved capacity.','かこうちゅうの そざいの ばしょも とってあるよ。'])}</small>}
    </div>
    <label>{t(['資材を選ぶ','Select an item','そざいを えらぶ'])}<select data-warehouse-select value={good} onChange={e=>select(e.target.value as Good)} style={{width:'100%',maxWidth:280,marginInlineStart:5,color:'#162b2c',background:'#fff'}}>{GOOD_IDS.map(g=><option key={g} value={g}>{t(GOODS[g].name)} ({s.goods[g]})</option>)}</select></label>
    <small>{t(['所持品','Inventory','もちもの'])} {s.goods[good]} · {t(labels.personal)} {personal} · {t(labels.town)} {town} · {t(['空き','Free','あき'])} {v.free}</small>
    {resident.id!==v.broker.id?<button type="button" data-warehouse-broker onClick={()=>pick(v.broker.id)}>{t(['保管担当へ','Meet the warehouse broker','びちくたんとうへ'])} · {t(v.broker.name)}</button>:<div className="sa-civic-materials">
     {[1,3].map(amount=><React.Fragment key={amount}><button type="button" data-warehouse-deposit={amount} disabled={!access||v.free<amount||s.goods[good]<amount} onClick={()=>act('deposit',{good,amount})}>{t(['預ける','Deposit','あずける'])} ×{amount}</button><button type="button" data-warehouse-withdraw={amount} disabled={!access||personal<amount} onClick={()=>act('withdraw',{good,amount})}>{t(['受け取る','Withdraw','うけとる'])} ×{amount}</button></React.Fragment>)}
     <button type="button" data-warehouse-donate disabled={!access||!personal||!isInput} onClick={()=>act('donate',{good,amount:1})}>{t(['町へ寄付 ×1','Donate to town ×1','まちへ きふ ×1'])}</button>
     <button type="button" data-warehouse-distribute disabled={!access||!town} onClick={()=>act('distribute',{good,amount:1})}>{t(['住民に配布 ×1','Distribute to residents ×1','じゅうみんへ わたす ×1'])}</button>
    </div>}
    <small>{t(['町への寄付は所有権が移り、個人としては引き出せません。余った町の資材は住民に配布できます。','Donations transfer ownership and cannot be withdrawn personally. Excess town stock can be distributed to residents.','きふした そざいは まちの もの。じぶんでは もどせないよ。あまったら じゅうみんへ わたせるよ。'])}</small>
   </article>
   <article className="sa-public-project" data-warehouse-production>
    <h4>{t(['住民の加工','Resident processing','じゅうみんの かこう'])}: {t(GOODS[p.output].name)}</h4>
    <small>{Object.entries(p.inputs).map(([g,n])=>t(GOODS[g as Good].name)+' ×'+n).join(' + ')} → {t(GOODS[p.output].name)} ×1 · {WAREHOUSE_WAGE} G · {WAREHOUSE_HOURS}h</small>
    {v.pending?<div className="sa-civic-ledger"><strong data-warehouse-pending={v.pending.owner}>{t(labels[v.pending.owner])} · {v.ready!==undefined&&s.time>=v.ready?t(['受取可能','Ready to collect','うけとれる']):t(['加工中','Processing','かこうちゅう'])}</strong><small>{t(['完了予定','Ready at','かんりょう よてい'])} {dayAt(v.ready!)}d {hourAt(v.ready!)}:00</small></div>:<small>{t(['1日1件、担当住民の仕事枠を使用。','One request per day using the resident’s work shift.','1にち1けん。じゅうみんの しごとわくを つかうよ。'])}</small>}
    {!steward?<button type="button" data-warehouse-steward onClick={()=>pick(v.steward.id)}>{t(['加工担当へ','Meet the processing resident','かこうたんとうへ'])} · {t(v.steward.name)}</button>:v.pending?<div className="sa-civic-materials">
     <button type="button" data-warehouse-finish disabled={!v.canFinish} onClick={()=>act('finish',{batch:v.pending!.at})}>{t(['完成品を棚へ受取','Collect into the shelf','たなへ うけとる'])}</button><button type="button" data-warehouse-cancel disabled={!v.canCancel} onClick={()=>act('cancel',{batch:v.pending!.at})}>{t(['取消し・資材返却（手当返金なし）','Cancel and return materials (wage not refunded)','とりけし・そざいを もどす（おかねは もどらない）'])}</button>
    </div>:<div className="sa-civic-materials">{v.options.map(o=><button key={o.owner} type="button" data-warehouse-process={o.owner} disabled={!o.canProcess} onClick={()=>act('process',{owner:o.owner})}>{t(labels[o.owner])} · {t(['加工を依頼','Commission','かこうを たのむ'])}</button>)}</div>}
    <small>{t(['個人加工品は個人棚へ返却。町の加工品は交易所で数量限定販売します。','Personal products return to your shelf. Town products become finite stock at the trading post.','じぶんの かこうひんは じぶんの たなへ。まちの かこうひんは こうえきじょで うるよ。'])}</small>
    <div className="sa-civic-ledger"><small data-warehouse-expense={v.expense}>{t(['支払済み整備・手当','Paid setup and wages','はらった おかね'])} {v.expense} G</small><small data-warehouse-receipts={v.receipts}>{t(['町の売上（所持金には入らない）','Town market receipts (not personal gold)','まちの うりあげ（じぶんの おかねではないよ）'])} {v.receipts} G · {r.sold}</small><small>{t(['完成品：個人/町','Completed: personal/town','かんりょう：じぶん/まち'])} {r.personalBatches}/{r.townBatches} · {t(['取消','Cancelled','とりけし'])} {r.cancelled}</small></div>
   </article>
  </>}
 </section>
}
export function WarehouseMarket({s,t,send,quote}:Props&{quote:Quote}){
 const v=warehouseView(s,quote),r=v.record,p=v.recipe
 if(!r||!p||!r.town[p.output])return null
 return <article className="sa-public-project" data-warehouse-market>
  <h4>{t(['共同備蓄の販売','Civic stock sale','まちの びちくの はんばい'])}</h4>
  <p>{t(GOODS[p.output].name)} ×{r.town[p.output]} · {v.price} G <small>({t(['通常','Regular','ふつう'])} {v.normal} G)</small></p>
  <button data-warehouse-buy type="button" disabled={!v.canPurchase} onClick={()=>send({type:'town-warehouse',operation:'purchase',good:p.output,town:addressKey(s.location),quote:v.price,revision:s.revision})}>{t(['備蓄から1個買う','Buy one from civic stock','びちくから 1つ かう'])} · {v.price} G</button>
  <small>{t(['実際の町の在庫を消費し、代金は町の帳簿に入ります。','Consumes actual town stock; payment is recorded in the town ledger.','まちの ざいこが へって、おかねは まちの ちょうぼに はいるよ。'])}</small>
 </article>
}
