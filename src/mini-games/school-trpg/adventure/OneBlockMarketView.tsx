import React,{useState} from 'react';
import { Package, ArrowRight, Ticket, Ship, Handshake, Check, MapPin } from 'lucide-react';
import type { Local } from './ui';
import { assetUrl } from '../../../utils/assetPaths';
import { MATERIAL_NAMES,ISLAND_RESIDENTS,islandDay,nearFixture,stockLimit, type OneBlock,type ResidentId,type IslandAction } from './oneBlockState';
import { TRAVEL_REGIONS,TRAVEL_ROUTES,TICKET_LIMIT,type TravelRegion } from './oneBlockExpedition';
import { regionalOffer,marketKey,requestKey,residentRequest } from './oneBlockMarket';

type Props={s:OneBlock;t:Local;act:(a:IslandAction)=>boolean;allowed:(a:IslandAction)=>boolean};
const REGION_ART:Record<TravelRegion,string>={grove:'wt-000063',coast:'wt-000075',alpine:'wt-000069'};
function RegionArt({region}:{region:TravelRegion}){
 return <svg className="ob-market-art" viewBox="0 0 1 1" aria-hidden="true"><image width={2} height={2} href={assetUrl('sprites/frontier-quarter/codex/webp/wataame/'+REGION_ART[region]+'.webp')}/></svg>;
}
export function ResidentRequestCard({s,id,t,act,allowed}:Props&{id:ResidentId}){
 const request=residentRequest(s,id);
 if(!request)return null;
 const done=s.market.uses[requestKey(id)]===islandDay(s);
 return <section className="ob-resident-request" data-ob-request-card={id}>
  <b><Package size={16}/>{t(['今日のお届け依頼','Today’s delivery request','きょうの おとどけ いらい'])}</b>
  <small>{t(TRAVEL_ROUTES[request.region].name)} · {t(['地域の資材を届けよう。手持ちの資材も使えます。','Bring regional supplies. Your stored materials count as well.','ちいきの ざいりょうを とどけよう。もちものも つかえる。'])}</small>
  <div className="ob-market-exchange"><span>{t(MATERIAL_NAMES[request.give])} ×{request.cost}<small>{t(['所持','Have','もっている'])} {s.stock[request.give]}</small></span><ArrowRight size={15}/><span><Ticket size={16}/> ×{request.tickets}<small>{t(['絆+1','Bond +1','きずな+1'])}</small></span></div>
  <button type="button" data-ob-market-request={id} disabled={!allowed({type:'market-request',id})} onClick={()=>act({type:'market-request',id})}>{done?<><Check size={15}/>{t(['配達済み','Delivered','とどけた'])}</>:t(['資材を届ける','Deliver supplies','ざいりょうを とどける'])}</button>
  <small>{t(['絆2以上・住人のそば・各住人1日1件。券は99枚まで。','Bond 2+, beside resident; one request per resident per day. Ticket limit 99.','きずな2いじょう・となりで 1にち1けん。けんは99まいまで。'])}</small>
 </section>;
}
export default function OneBlockMarketView({s,t,act,allowed}:Props){
 const [region,setRegion]=useState<TravelRegion>(s.market.known[0]??'grove');
 const day=islandDay(s),known=s.market.known.includes(region);
 const dock=Object.entries(s.tiles).find(([,tile])=>tile.fixture==='dock')?.[0];
 const receipts=s.market.receipts.slice(-4).reverse();
 return <section className="ob-control-body ob-market" data-ob-market>
  <header><Ship size={18}/><div><h2>{t(['空と地上の交易便','Sky & ground exchange','そらと ちじょうの こうえきびん'])}</h2><small>{t(['日','Day','にち'])} {day} · {t(['交易先','Contacts','こうえきさき'])} {s.market.known.length}/3</small></div></header>
  <small className="ob-market-intro">{t(['遠征で資材を回収して帰還すると、その地域の商人と桟橋で交易できます。日替わりの品を必要な分だけ交換しよう。','Return with collected resources to contact that region’s merchant at your pier. Offers rotate daily.','えんせいで ざいりょうを とって かえると こうえきできる。ひがわりの しなもの。'])}</small>
  <div className="ob-market-regions">{TRAVEL_REGIONS.map(r=><button type="button" key={r} data-ob-market-region={r} aria-pressed={r===region} onClick={()=>setRegion(r)}>
    <RegionArt region={r}/><span>{t(r==='grove'?['樹林','Woodlands','じゅりん']:r==='coast'?['海岸','Coast','かいがん']:['高山','Highlands','こうざん'])}<small>{s.market.known.includes(r)?t(['交易可','Open','こうえき か']):t(['未開通','Locked','みかいつう'])}</small></span>
   </button>)}</div>
  <div className="ob-market-heading"><MapPin size={17}/>{t(TRAVEL_ROUTES[region].name)}</div>
  {!known?<div className="ob-market-locked" data-ob-market-locked><RegionArt region={region}/><b>{t(['まだ交易路はありません','Trade route not established','まだ こうえきできない'])}</b><small>{t(['限定遠征でこの地域から資材を回収し、島へ帰還しよう。','Visit this region, collect supplies, then return to the island.','この ちいきへ えんせい。ざいりょうを とって しまへ かえろう。'])}</small></div>:<>
   {dock&&!nearFixture(s,'dock')&&<button type="button" data-ob-market-dock onClick={()=>act({type:'approach',cell:dock})} disabled={!allowed({type:'approach',cell:dock})}>{t(['桟橋の商人に会いに行く','Go to the pier merchant','さんばしの しょうにんへ'])}</button>}
   {([0,1] as const).map(slot=>{
     const offer=regionalOffer(region,slot,day),done=s.market.uses[marketKey(region,slot)]===day;
     return <article className="ob-market-offer" key={slot} data-ob-market-offer={slot}>
      <b>{t(['本日の取引','Daily offer','きょうの とりひき'])} {slot+1} · {done?'0/1':'1/1'}</b>
      <div className="ob-market-exchange"><span>{t(MATERIAL_NAMES[offer.give])} ×{offer.cost}<small>{t(['所持','Have','もっている'])} {s.stock[offer.give]}</small></span><ArrowRight size={20}/><span>{t(MATERIAL_NAMES[offer.get])} ×{offer.amount}<small>{t(['所持','Have','もっている'])} {s.stock[offer.get]}/{stockLimit(s)}</small></span></div>
      <button type="button" className={done?'':'sa-primary'} data-ob-market-buy={slot} disabled={!allowed({type:'market-trade',region,slot})} onClick={()=>act({type:'market-trade',region,slot})}><Handshake size={17}/>{done?t(['本日完売','Sold out today','きょうは うりきれ']):t(['資材を交換','Exchange supplies','ざいりょうを こうかん'])}</button>
     </article>;
   })}
   <small>{t(['各品1日1回。必要資材や受け取り容量が不足している場合は交換できません。','Each offer once daily. Requires sufficient goods and storage room.','しなものは 1にち1かい。ざいりょうや ほかんばしょが たりないと こうかんできない。'])}</small>
  </>}
  <div className="ob-ticket-count"><Ticket size={17}/>{t(['航路券','Tickets','こうろけん'])}<strong>{s.tickets}/{TICKET_LIMIT}</strong></div>
  <small>{t(['住人メニューでお届け依頼を引き受けると、航路券と絆が増えます。','Deliver requests from the Residents menu to earn tickets and improve bonds.','じゅうにんの おとどけ いらいで けんと きずなが ふえる。'])}</small>
  <section className="ob-market-ledger"><h3>{t(['取引記録','Trade ledger','とりひき きろく'])} · {s.market.serial}</h3>
   {!receipts.length&&<small>{t(['まだ取引はありません。','No trades yet.','まだ とりひきが ない。'])}</small>}
   {receipts.map(r=><div key={r.serial} data-ob-market-receipt={r.serial}><span>#{r.serial} · {t(['日','Day','にち'])} {r.day} · {r.key.startsWith('resident:')?t(ISLAND_RESIDENTS[r.key.split(':')[1] as ResidentId].name):t(TRAVEL_ROUTES[r.region].name)}</span><b>{t(MATERIAL_NAMES[r.give])} −{r.cost} → {r.get?t(MATERIAL_NAMES[r.get])+' +'+r.amount:t(['航路券','Tickets','こうろけん'])+' +'+r.tickets}</b></div>)}
  </section>
 </section>;
}
