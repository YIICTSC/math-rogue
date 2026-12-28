import React,{useState} from 'react';
import { GOODS, type Good, type Text } from './content';
import {courierShifts,marketPrice,stallMarket} from './life';
import {accountNet,accountTotal,FACILITIES,FACILITY_NAMES,type FacilityAccount,type TownFacilityLedger} from './facilityEconomy';
import {addressKey, dayAt, hourAt, realmName, townAt} from './world';
import type {Adventure} from './state';
import type {Local,Send} from './ui';

const layout:React.CSSProperties={display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,165px),1fr))',gap:7};
const full:React.CSSProperties={flexBasis:'100%',minWidth:0};
const actionButton:React.CSSProperties={minHeight:44,width:'100%',whiteSpace:'normal'};
const signed=(n:number)=>(n>0?'+':'')+n+' G';

export function StallSales({s,t,send}:{s:Adventure;t:Local;send:Send}){
 const market=stallMarket(s);
 const [selected,choose]=useState<Good>('grain');
 const choices:Good[]=['grain','honey','egg','herb','vegetable','berry',...market.offers.map(v=>v.good)];
 const grainPrice=marketPrice(s,'grain',true);
 const offer=market.offers.find(v=>v.good===selected);
 const price=offer?.price??marketPrice(s,selected,true);
 const workers=courierShifts(s);
 const sale=(good:Good,worker?:string)=>send({
  type:'trade',good,sell:true,stallSale:true,stallQuote:market.id,
  stallPrice:market.offers.find(v=>v.good===good)?.price??marketPrice(s,good,true),
  stallOrder:market.offers.find(v=>v.good===good&&v.bonus)?market.id:undefined,
  stallWorker:worker
 });
 return <>
  <button type="button" data-sell-grain="" disabled={!s.goods.grain} onClick={()=>sale('grain')}>
   {t(['露店で穀物を売る','Sell grain at stall','みせで こくもつを うる'])} · +{grainPrice} G
  </button>
  <button type="button" data-sell-honey="" disabled={!s.goods.honey} onClick={()=>sale('honey')}>
   {t(['露店で蜂蜜を売る','Sell honey at stall','みせで はちみつを うる'])} · +{marketPrice(s,'honey',true)} G
  </button>
  <button type="button" data-sell-egg="" disabled={!s.goods.egg} onClick={()=>sale('egg')}>{t(['露店で卵を売る','Sell eggs at stall','みせで たまごを うる'])} · +{marketPrice(s,'egg',true)} G</button>
  {(['herb','vegetable','berry'] as const).filter(good=>s.goods[good]>0).map(good=><button type="button" key={good} data-sell-crop={good} onClick={()=>sale(good)}>{t(GOODS[good].name)} · {t(['露店で売る','Sell at stall','みせで うる'])} +{marketPrice(s,good,true)} G</button>)}
  <details data-shop="" style={full}>
   <summary>{t(['加工品を売る','Sell crafted goods','つくったものを うる'])} · {t(GOODS[market.featured].name)} {market.claimed?t(['特別分完売','Special sold','とくべつぶん かんばい']):'+4 G'}</summary>
   <small>{t(['町ごとに本日の人気商品1個だけ＋4G。差額は1回分の完成品をすべて売る場合と材料を売る場合の比較（手数料を除く）。','One local favorite earns 4 G extra daily. Difference compares selling a whole batch with selling its ingredients before fees.','まちごとに にんきの しな ひとつだけ ＋4G。さがくは いっかいぶんの しなと ざいりょうの うりねの ちがい。てすうりょうは べつ。'])}</small>
   <div style={layout}>
    {market.offers.map(({good,price,bonus,difference,yieldCount})=><div className="sa-inline" key={good}>
     <button type="button" style={actionButton} data-stall-good={good} data-special={bonus} data-price={price} disabled={!s.goods[good]} onClick={()=>sale(good)}>
      {t(GOODS[good].name)} ×{s.goods[good]} · {t(['1個売る','Sell one','ひとつ うる'])} +{price} G
     </button>
     <small>{bonus?'+4 G '+t(['込み','included','こみ'])+' · ':''}{t(['差額','Difference','さがく'])} ×{yieldCount} {difference>0?'+':''}{difference} G</small>
    </div>)}
   </div>
  </details>
  <details data-stall-delegate="" style={full}>
   <summary>{t(['友達に販売を頼む','Ask a friend to sell','ともだちに はんばいを たのむ'])} · 1 G · 0h</summary>
   <small>{t(['信頼4以上で勤務中・同行していない友達に依頼できます。庭・養蜂・養鶏の収穫・加工・配達と合わせて1人1日1回。時間と経験値は増えません。','Ask a local friend with at least 4 trust, on duty and not in the party. One job per friend per day, including garden/bee/hen harvests, crafting and deliveries. No time or XP gained.','しんらい4いじょうの はたらく ともだちに たのもう。にわ・はちみつ・たまごの しゅうかく・かこう・はいたつと あわせて ひとり いちにち いっかい。じかんと けいけんちは ふえないよ。'])}</small>
   <label className="sa-field" style={{marginBlock:8}}>
    <span>{t(['販売する商品（1個）','Item to sell (one)','うる しな（ひとつ）'])}</span>
    <select data-stall-delegate-good="" value={selected} onChange={e=>choose(e.target.value as Good)} style={{width:'100%',minHeight:44,color:'#232729',background:'#fff'}}>
     {choices.map(good=><option key={good} value={good}>
      {t(GOODS[good].name)} ×{s.goods[good]} · {market.offers.find(v=>v.good===good)?.price??marketPrice(s,good,true)} G
     </option>)}
    </select>
   </label>
   <div className="sa-inline" data-stall-quote="" style={{flexWrap:'wrap'}}>
    <span>{t(['売上','Revenue','うりあげ'])} {price} G</span><span>{t(['手数料','Fee','てすうりょう'])} −1 G</span>
    <strong>{t(['受取','Received','うけとり'])} +{price-1} G</strong>
    {offer?.bonus?<small>+4 G {t(['特売込み','special included','とくばい こみ'])}</small>:null}
   </div>
   <div style={layout}>
    {workers.map(({person,time})=>time===s.time?<button type="button" key={person.id} data-stall-worker={person.id}
      disabled={!s.goods[selected]||s.gold<1} style={actionButton} onClick={()=>sale(selected,person.id)}>
     {t(person.name)} · +{price-1} G · 0h
    </button>:<small key={person.id} data-stall-next-worker={person.id}>
     {t(person.name)} · {dayAt(time)>dayAt(s.time)?t(['明日','Tomorrow','あした']):t(['今日','Today','きょう'])} {hourAt(time)}:00
    </small>)}
   </div>
   {!workers.length&&<small>{t(['町に残る友達が必要です。','Befriend a local who stays in town.','まちに のこる ともだちが ひつようです。'])}</small>}
   {s.gold<1&&<small>{t(['依頼には手元に1 Gが必要です。','Keep 1 G on hand to commission a sale.','たのむには 1Gが ひつようです。'])}</small>}
  </details>
 </>;
}

const metrics:[Text,keyof Pick<FacilityAccount,'gross'|'fees'>|'net'][]=[
 [['売上','Revenue','うりあげ'],'gross'],
 [['委任手数料','Commission','てすうりょう'],'fees'],
 [['差引収支','Net cash flow','さしひき'],'net']
];
function MoneyTotals({ledger,t}:{ledger:TownFacilityLedger|undefined;t:Local}){
 const row=accountTotal(ledger);
 return <div style={{...layout,gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,100px),1fr))'}}>{metrics.map(([label,key])=>
  <div key={key} style={{padding:'7px 10px',border:'1px solid #6b827e',borderRadius:7,minWidth:0}}>
   <small style={{display:'block'}}>{t(label)}</small>
   <strong data-ledger-metric={key} style={{fontVariantNumeric:'tabular-nums',overflowWrap:'anywhere'}}>{key==='net'?signed(accountNet(row)):row[key]+' G'}</strong>
  </div>)}</div>;
}
function TownLedger({ledger,t}:{ledger:TownFacilityLedger|undefined;t:Local}){
 return <>
  <MoneyTotals ledger={ledger} t={t}/>
  <div style={{display:'grid',gap:5,marginTop:8}}>
   {FACILITIES.map(id=>{
    const row=ledger?.[id];if(!row)return null;
    return <div key={id} data-ledger-facility={id} style={{borderBottom:'1px solid #496b65',padding:'5px 0',minWidth:0}}>
     <strong>{t(FACILITY_NAMES[id])}</strong>
     <div style={{display:'flex',flexWrap:'wrap',gap:'4px 12px'}}>
      <small>{t(['件数','Jobs','けんすう'])} {row.jobs} · {t(['委任','Delegated','おまかせ'])} {row.delegated}</small>
      <small>{t(id==='harvest'?['収穫区画','Plots harvested','しゅうかく くかく']:['数量','Units','すうりょう'])} {row.units}</small>
      <small>{t(['売上','Revenue','うりあげ'])} {row.gross} G − {t(['手数料','Fee','てすうりょう'])} {row.fees} G = <b>{signed(accountNet(row))}</b></small>
     </div>
    </div>;
   })}
  </div>
  {!ledger&&<small>{t(['まだ記録がありません。','No entries recorded yet.','まだ きろくが ないよ。'])}</small>}
 </>;
}
export function FacilityAccounts({s,t}:{s:Adventure;t:Local}){
 const current=addressKey(s.location);
 const ledger=s.facilityLedger??{};
 const others=Object.entries(ledger).filter(([key])=>key!==current&&s.knownTowns[key]);
 return <details data-facility-ledger="" style={full}>
  <summary>{t(['町別 施設の帳簿','Town facility ledger','まちべつ しせつの ちょうぼ'])} · {signed(accountNet(accountTotal(ledger[current])))}</summary>
  <small>{t(['ここに記録された売上と住民への手数料の累計です。材料費・建設費や町の店との売買は含みません。機能追加前の取引は記録されません。','Recorded lifetime revenue and resident commissions. Materials, construction costs and ordinary shop trades are excluded. Older trades are not retroactively recorded.','きろくされた うりあげと ともだちへの てすうりょう。ざいりょう・たてものの おかねと まちの みせは ふくまないよ。まえの うりかいは きろく されないよ。'])}</small>
  <section data-town-ledger={current} style={{marginBlock:9}}>
   <h4 style={{margin:'6px 0'}}>{t(townAt(s.location).name)} · {t(['現在地','Current town','いまの まち'])}</h4>
   <TownLedger ledger={ledger[current]} t={t}/>
  </section>
  {others.length>0&&<div style={{display:'grid',gap:8}}>
   {others.map(([key,row])=><details key={key} data-town-ledger={key}>
    <summary>{t(townAt(s.knownTowns[key]).name)} · {t(realmName(s.knownTowns[key].world))} · {signed(accountNet(accountTotal(row)))}</summary>
    <TownLedger ledger={row} t={t}/>
   </details>)}
  </div>}
 </details>;
}
