import React,{useState} from 'react';
import {BUSINESS_NAMES,businessPeriod,canStartBusiness,type BusinessCash} from './businessAccounts';
import type {Adventure} from './state';
import type {Local,Send} from './ui';
import {addressKey,dayAt,hourAt,realmName,townAt} from './world';
const heading=['商いの収支手帳','Business cashbook','あきないの しゅうし てちょう'] as const;
const periods=[{days:1,label:['今日','Today','きょう']},{days:7,label:['7日間','7 days','7にちかん']},{days:28,label:['28日間','28 days','28にちかん']}] as const;
const signed=(n:number)=>n>0?'+'+n:n;
function Cash({cash,t}:{cash:BusinessCash;t:Local}){
 return <dl className="sa-business-amounts" data-business-cash={cash.received+','+cash.spent+','+(cash.received-cash.spent)+','+cash.entries}>
  <div><dt>{t(['入金','Received','はいった おかね'])}</dt><dd>{cash.received>0?'+':''}{cash.received} G</dd></div>
  <div><dt>{t(['出金','Spent','つかった おかね'])}</dt><dd>{cash.spent>0?'−':''}{cash.spent} G</dd></div>
  <div><dt>{t(['差引','Net cash','さしひき'])}</dt><dd>{signed(cash.received-cash.spent)} G</dd></div>
 </dl>;
}
export function BusinessAccountsPanel({s,t,send}:{s:Adventure;t:Local;send:Send}){
 const [span,setSpan]=useState<1|7|28>(7),[place,setPlace]=useState('');
 const a=s.businessAccounts,current=addressKey(s.location);
 const towns=[...new Set([current,...(a?.rows.map(r=>r.town)??[])])].filter(k=>Object.hasOwn(s.knownTowns,k));
 const town=towns.includes(place)?place:undefined, period=businessPeriod(s,span,town),week=businessPeriod(s,7).total;
 const townName=(key:string)=>t(townAt(s.knownTowns[key]).name)+' · '+t(realmName(s.knownTowns[key].world));
 return <details className="sa-panel sa-business-accounts" data-business-accounts="">
  <summary><strong>{t([...heading])}</strong>{a&&<small>{t(['直近7日','Last 7 days','さいきん 7にち'])} · {signed(week.received-week.spent)} G</small>}</summary>
  <p>{t(['市場、自宅の店と宿、施設の売上・委任手数料、住宅、飲食・補水、観光・資材庫・街道加工・仕事を記録します。','Records market trades, home shop/lodging, facility receipts and commissions, property, meals and water, tourism, warehouse, processing and work.','いちば・おみせ・やど・しせつの うりあげと てすうりょう、いえ・しょくじ・みず・かんこう・しざい・しごとの きろく。'])}</p>
  <p className="sa-business-note">{t(['実際の現金のみ。素材の価値、取消、救助費、戦闘報酬など記録対象外。差引は利益・総所持金の変化とは異なります。','Cash only. Materials, cancellations, rescue costs, battle rewards and other unlisted flows are excluded. Cash balance change is not profit or total wallet change.','おかねだけを きろく。ざいりょう・とりけし・きゅうじょ・たたかいの ほうしゅうは べつ。さしひきは もうけや すべての おかねの へんか ではないよ。'])}</p>
  {!a?<><p>{t(['今から記録します。以前の取引は推定して入れません（既存の累計帳簿はそのまま）。','Start recording now. Older transactions stay in existing ledgers and are not estimated here.','いまから きろくするよ。まえの うりかいを よそうして いれないよ。'])}</p><button type="button" className="sa-primary" data-business-start="" disabled={!canStartBusiness(s)} onClick={()=>send({type:'business-start',revision:s.revision})}>{t(['記録を始める','Start recording','きろくを はじめる'])}</button></>:
  <>
   <small data-business-started={a.startedAt}>{t(['記録開始','Recording since','きろく かいし'])}: {t(['日','Day','にち'])} {dayAt(a.startedAt)} · {hourAt(a.startedAt)}:00</small>
   <div className="sa-business-periods" aria-label={t(['集計期間','Report period','きかん'])}>
    {periods.map(v=><button key={v.days} type="button" data-business-span={v.days} aria-pressed={span===v.days} onClick={()=>setSpan(v.days)}>{t([...v.label])}</button>)}
   </div>
   <label className="sa-business-filter">{t(['町','Town','まち'])}<select data-business-town="" value={town??''} onChange={e=>setPlace(e.target.value)}><option value="">{t(['すべての町','All towns','すべての まち'])}</option>{towns.map(key=><option key={key} value={key}>{townName(key)}</option>)}</select></label>
   <section data-business-overview="">
    <h3>{t(['期間の収支','Period cashflow','きかんの しゅうし'])}</h3>
    <p>{t(['日','Day','にち'])} {period.first}–{period.today} · {t(['記録分のみ','Recorded only','きろくぶんだけ'])}　{t(['件数','Entries','けんすう'])}: {period.total.entries}</p>
    <Cash cash={period.total} t={t}/>
   </section>
   <h3>{t(['用途別','By activity','ようとべつ'])}</h3>
   {period.categories.length?period.categories.map(row=><section className="sa-business-row" key={row.category} data-business-category={row.category}><strong>{t(BUSINESS_NAMES[row.category])} · {row.entries}</strong><Cash cash={row} t={t}/></section>):<p>{t(['この期間の記録はまだありません。','No cash entries in this period.','この きかんの きろくは まだないよ。'])}</p>}
   {!town&&period.towns.length>0&&<details data-business-by-town=""><summary>{t(['町別の収支','By town','まちべつ'])} ({period.towns.length})</summary>{period.towns.map(row=><section className="sa-business-row" data-business-town-row={row.town} key={row.town}><strong>{townName(row.town)}</strong><Cash cash={row} t={t}/></section>)}</details>}
   <details data-business-by-day=""><summary>{t(['日別の収支','By day','ひごと'])} ({period.days.length})</summary>{period.days.map(row=><section className="sa-business-row" data-business-day={row.day} key={row.day}><strong>{t(['日','Day','にち'])} {row.day}</strong><Cash cash={row} t={t}/></section>)}</details>
   <small>{t(['最大28日を保持。開始日の途中からと今日の途中までを集計。','Keeps up to 28 days; includes partial start day and today so far.','さいだい 28にち。はじめた ひの とちゅうから きょうの いままで。'])}</small>
  </>}
 </details>;
}
