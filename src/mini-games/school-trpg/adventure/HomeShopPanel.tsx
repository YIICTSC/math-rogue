import {useState} from 'react';
import {GOODS,type Good,type Text} from './content';
import {shopAction,shopView,shopPrice,SHOP_TIERS,type ShopTier} from './homeShop';
import {QuarterResidentSvg} from './quarterActors';
import type {Adventure,Garden} from './state';
import type {Local,Send} from './ui';
import {dayAt,hourAt} from './world';

const tiers:Record<ShopTier,Text>={value:['お買い得','Value','おかいどく'],standard:['標準','Standard','ふつう'],premium:['特上','Premium','とくじょう']};
const kana:Partial<Record<Good,string>>={herb:'やくそう',timber:'もくざい',ore:'こうせき',fish:'さかな',tonic:'かいふくやく',lantern:'とうゆ',ration:'あたたかい べんとう',relic:'いぶつへん',thread:'まいと'};
const goodsName=(g:Good):Text=>[GOODS[g].name[0],GOODS[g].name[1],(GOODS[g].name as Text)[2]??kana[g]??GOODS[g].name[0]];
const hour=(n:number)=>String(hourAt(n)).padStart(2,'0')+':00';
export function HomeShopPanel({s,home,t,send}:{s:Adventure;home:Garden;t:Local;send:Send}){
 const v=shopView(s,home),[selection,setSelection]=useState<Good|undefined>(),[tier,setTier]=useState<ShopTier>('standard'),[qty,setQty]=useState(1);
 const good=selection&&v.offer.goods.includes(selection)?selection:v.offer.featured;
 const q=shopPrice(s.location,s.time,good,tier,home.shop)!;
 const stock=shopAction(s,home,'stock',good,tier,qty);
 const act=(kind:'stock'|'serve'|'cancel',invite?:true)=>{const a=kind==='stock'?stock:shopAction(s,home,kind,undefined,undefined,undefined,invite);if(a)send(a);};
 return <details className="sa-memory" data-home-shop-panel>
  <summary style={{cursor:'pointer',color:'var(--sa-gold)',fontWeight:700}}>{t(['自分の商店・売上帳','My shop · Sales ledger','じぶんの おみせ・うりあげちょう'])} · {v.sales}</summary>
  <p className="sa-hint">{t(['部屋の用途を「商店」にして、屋根・入口扉・床・陳列棚を整えます。朝8～11時に商品を並べて、予約したお客さんを指定時刻に店で迎えよう。売れ残りは閉店時に戻ります。','Build a shop room with a roof, door, flooring and a display counter. Stock it from 8–11, then attend your scheduled customer at the shop. Unsold stock returns on closing.','へやを「おみせ」にして、やね・とびら・ゆか・たなを ととのえよう。あさ8～11じに しなものを ならべ、よやくの おきゃくさんを むかえよう。のこりは しめると もどるよ。'])}</p>
  <div data-shop-ledger style={{display:'flex',gap:6,flexWrap:'wrap',justifyContent:'space-between'}}><small>{t(['販売実績','Items sold','うれた かず'])} {v.sales}</small><strong>{t(['売上','Revenue','うりあげ'])} {v.revenue} G</strong></div>
  <div className="sa-npc-head" style={{margin:'6px 0',gap:6}}><svg viewBox="-34 -65 68 75" width={58} height={65}><ellipse rx={16} ry={5} fill="#132c2899"/><QuarterResidentSvg role={v.offer.buyer.role} residentId={v.offer.buyer.id} direction={0} carrier={65}/></svg><div style={{minWidth:0}}><strong>{t(v.offer.buyer.name)}</strong><small style={{display:'block'}}>{t(['お客様の予約','Customer appointment','おきゃくさんの よやく'])} · {t([dayAt(v.offer.at)+'日目','Day '+dayAt(v.offer.at),dayAt(v.offer.at)+'にちめ'])} {hour(v.offer.at)}</small></div></div>
  {v.offer.returning&&<small className="sa-gold" data-shop-return-today>{t(['再来店の希望','Returning customer request','また かいに くる きぼう'])} · {t(goodsName(v.offer.featured))}</small>}
  {v.booked&&dayAt(s.time)===dayAt(v.booked.opened)&&<small className="sa-gold" data-shop-return-tomorrow>{t(['明日の再来店予約','Tomorrow’s return visit','あしたも くる よやく'])} · {hour(v.booked.close!.at+24)} · {t(goodsName(v.booked.good))}</small>}
  {v.r?<div style={{display:'grid',gap:6}} data-shop-status={v.customerPresent?'customer':s.time>v.offer.at?'missed':'stocked'}>
   <strong className="sa-gold">{v.customerPresent?t(['来店中','Customer here','いらっしゃいませ']):s.time>v.offer.at?t(['来店時間を過ぎました','Appointment missed','らいてん じかんを すぎたよ']):t(['陳列中','On display','ならべたよ'])}</strong>
   <span>{t(goodsName(v.r.good))} ×{v.r.quantity} · {t(tiers[v.r.tier])} · {v.price?.price} G/{t(['個','item','こ'])}</span>
   <small>{t(['販売予定','Sale at appointment','うれる よてい'])} {Math.min(v.r.quantity,v.price?.demand??0)}/{v.r.quantity} · {Math.min(v.r.quantity,v.price?.demand??0)*(v.price?.price??0)} G</small>
   {s.time<v.offer.at&&<button type="button" data-shop-wait-hour disabled={!v.canCancel} onClick={()=>send({type:'town-wait-hour',revision:s.revision})}>{t(['1時間待つ（回復なし）','Wait one hour (no recovery)','1じかん まつ（かいふくなし）'])} · {t(['来店まで','Until appointment','らいてんまで'])} {v.offer.at-s.time}h</button>}
   <button type="button" data-shop-serve disabled={!v.canServe} onClick={()=>act('serve')}>{t(['接客して会計','Serve customer','せっきゃくして かいけい'])} · 1h</button>
   {v.customerPresent&&v.canInvite&&<button type="button" data-shop-invite disabled={!v.canInvite} onClick={()=>act('serve',true)} style={{minHeight:44}}>{t(['会計して明日の希望を聞く','Serve and ask about tomorrow','かいけいして あしたを きく'])} · 1h</button>}
   {v.customerPresent&&!v.canInvite&&<small>{t(v.offer.returning?['再来店への応対は今日1回。次の予約は通常のお客様から受けましょう。','A returning customer cannot book another repeat visit.','また きた おきゃくさんは きょう 1かい。つぎの よやくは ふつうの おきゃくさんから。']:['需要数を標準またはお買い得価格で満たすと、明日の希望を聞けます。','Meet the full demand at standard or value price to ask about tomorrow.','ふつうか おかいどくの ねだんで ほしい かずを そろえると、あしたの きぼうを きけるよ。'])}</small>}
   {v.customerPresent&&!v.canServe&&<small>{t(['需要がありません。閉店して商品を回収できます。','No demand at this price. Close and recover stock.','この ねだんでは うれないよ。おみせを しめて かいしゅうしよう。'])}</small>}
   <button type="button" data-shop-cancel disabled={!v.canCancel} onClick={()=>act('cancel')}>{t(['閉店・陳列品を回収','Close and recover stock','しめて しなものを もどす'])}</button>
  </div>:<div style={{display:'grid',gap:6}}>
   <small data-shop-feature>{t(['今日の人気商品','Today’s featured good','きょうの にんき'])} · {t(goodsName(v.offer.featured))}</small>
   {!v.spot?<small>{t(['利用できる陳列棚・床・入口のある商店を建てよう。','Build a shop with reachable counter, flooring and a door.','たな・ゆか・いりぐちの ある おみせを たてよう。'])}</small>:!v.canStock?<small>{t(['朝8～11時、まだ今日出店していない時に準備できます。','Stock once each day from 8–11 when the customer is available.','あさ8～11じ、まだ きょう みせを だしていない ときに ならべるよ。'])}</small>:null}
   <div style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:6}}>
    <label style={{display:'grid',gap:3,minWidth:0}}>{t(['商品','Product','しなもの'])}<select data-shop-good value={good} onChange={e=>setSelection(e.target.value as Good)}>{v.offer.goods.map(g=><option value={g} key={g}>{t(goodsName(g))} ×{s.goods[g]}</option>)}</select></label>
    <label style={{display:'grid',gap:3,minWidth:0}}>{t(['陳列数','Stock count','ならべる かず'])}<select data-shop-quantity value={qty} onChange={e=>setQty(Number(e.target.value))}>{[1,2,3].map(n=><option key={n}>{n}</option>)}</select></label>
   </div>
   <small>{t(['価格 × 需要数','Price × demand','ねだん × ほしい かず'])}</small>
   <div data-shop-tier-grid="" style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:4}}>
    {SHOP_TIERS.map(p=>{const a=shopPrice(s.location,s.time,good,p,home.shop)!;return <button key={p} type="button" data-shop-tier={p} aria-pressed={p===tier} onClick={()=>setTier(p)} style={{borderColor:p===tier?'#d8bf75':undefined,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:2,padding:'5px 2px',minWidth:0,minHeight:44,lineHeight:1.2}}><span data-shop-tier-label="" style={{whiteSpace:'nowrap',overflowWrap:'normal'}}>{t(tiers[p])}</span><small data-shop-tier-quote="" style={{display:'block',whiteSpace:'nowrap',overflowWrap:'normal'}}>{a.price} G ×{a.demand}</small></button>})}
   </div>
   <small data-shop-preview>{t(['予想売上','Forecast','うりあげ よそう'])} {q.price*Math.min(q.demand,qty)} G · {t(['売れ残り','Unsold','のこり'])} {qty-Math.min(q.demand,qty)}</small>
   <button type="button" data-shop-stock-action disabled={!stock} onClick={()=>act('stock')}>{t(['商品を陳列する','Stock the display','しなものを ならべる'])} · 1h</button>
   {v.last?.close&&<small data-shop-last={v.last.close.kind}>{t(['前回','Last session','まえの うりあげ'])} · {v.last.close.sold} {t(['個','items','こ'])}</small>}
  </div>}
  {!!home.shop?.some(r=>r.close)&&<details style={{marginTop:8}} data-shop-history><summary>{t(['直近の営業記録','Recent business records','さいきんの えいぎょう きろく'])}</summary>
   {home.shop.filter(r=>r.close).slice(-5).reverse().map(r=>{const quote=shopPrice(s.location,r.opened,r.good,r.tier)!;return <div key={r.opened} data-shop-receipt={r.close!.kind} style={{display:'flex',gap:5,justifyContent:'space-between',flexWrap:'wrap',borderBottom:'1px solid #47615a',padding:'4px 0'}}><small>{t([dayAt(r.opened)+'日目','Day '+dayAt(r.opened),dayAt(r.opened)+'にちめ'])} · {t(goodsName(r.good))} · {r.close!.kind==='cancel'?t(['閉店','Closed','へいてん']):r.close!.sold+'/'+r.quantity}</small><strong>{r.close!.sold*quote.price} G</strong>{r.returnVisit&&<small>{t(['再来店の希望あり','Return requested','また くる よやく'])}</small>}</div>})}
  </details>}
 </details>;
}
