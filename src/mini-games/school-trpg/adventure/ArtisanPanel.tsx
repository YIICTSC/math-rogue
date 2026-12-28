import {artisanOffer,artisanRoom,artisanStation,WORKSTATIONS} from './artisanOrders';
import {GOODS,GOOD_IDS,RECIPES,RESIDENT_ROLES,type Goods} from './content';
import {propFor,roomKey} from './plot';
import {courierShifts,marketPrice,workshopYield} from './life';
import {affordable,type Adventure,type Garden} from './state';
import {addressKey} from './world';
import type {Local,Send} from './ui';

export function ArtisanPanel({s,home,t,send}:{s:Adventure;home:Garden;t:Local;send:Send}){
 const offer=artisanOffer(s.location,s.time),active=home.artisanOrder?.round===offer.round;
 const done=active?home.artisanOrder!.delivered:0,complete=done===offer.quantity;
 const station=artisanStation(home,offer.good),room=artisanRoom(home,offer.good);
 const roomName=room&&home.roomSettings?.[roomKey(room)]?.name;
 const remaining=offer.until-s.time,goods=s.goods[offer.good];
 const final=done+1===offer.quantity,price=offer.price+(final?offer.completion+(room?2:0):0);
 const material:Partial<Goods>=RECIPES[offer.good].cost;
 const action=(mode:'accept'|'deliver',worker?:string)=>send({type:'artisan-order',mode,town:addressKey(s.location),round:offer.round,revision:s.revision,worker});
 const canDeliver=active&&!complete&&station&&goods>0;
 const baseSell=marketPrice(s,offer.good,true);
 return <details data-artisan-order="" style={{flexBasis:'100%',minWidth:0}}>
 <summary>{t(['町の工房特注','Town artisan commission','まちの こうぼう とくちゅう'])} · {t(GOODS[offer.good].name)} {done}/{offer.quantity} · {complete?'✓':remaining+'h'}</summary>
 <div style={{display:'grid',gap:8,paddingBlock:7}}>
  <div style={{background:'#2b4238',border:'1px solid #738a69',borderRadius:8,padding:10,display:'grid',gap:5}}>
   <strong>{t(offer.customer.name)} · {t(RESIDENT_ROLES[offer.customer.role].job)}</strong>
   <span>{t(GOODS[offer.good].name)} ×{offer.quantity} · {t(['所持','In stock','もっている'])} {goods}</span>
   <progress value={done} max={offer.quantity} style={{width:'100%'}} aria-label={t(['納品済み','Delivered','とどけた かず'])}/>
   <small>{t(['納品済み','Delivered','とどけた かず'])} {done}/{offer.quantity} · {t(['受付期限まで','Order closes in','しめきりまで'])} {remaining}h</small>
   <div style={{display:'flex',gap:'4px 12px',flexWrap:'wrap'}}><span>{t(['単価','Unit price','ひとつの ねだん'])} <b>{offer.price} G</b></span><span>{t(['通常の売値','Normal sale price','ふつうの うりね'])} {baseSell} G</span><span>{t(['完納','Completion','ぜんぶ とどける'])} +{offer.completion} G · {t(['評判＋1','Standing +1','ひょうばん＋1'])}</span></div>
  </div>
  {!station&&<strong>{t(['必要な設備','Required workstation','ひつような どうぐ'])} · {t(propFor(WORKSTATIONS[offer.good])!.name)}</strong>}
  <small>{room?t(['名前付き工房の設備で完納すると＋2G','Complete with your named workshop station for +2 G','なまえの ついた こうぼうで ぜんぶ とどけると ＋2G']):t(['屋根を張れる囲われた部屋に扉・作業設備を置き、名前と「工房」を設定すると完納＋2G。','For a +2 G completion bonus, enclose the matching station in a roofable room with a door and give it a workshop name/use.','とびらの ある やねつきの へやに どうぐを いれて、なまえと「こうぼう」を きめると ＋2G。'])} {roomName?' · '+roomName:''}</small>
  {!active?<button type="button" data-artisan-accept="" disabled={!station} onClick={()=>action('accept')}>{t(['特注を引き受ける','Accept commission','とくちゅうを うける'])} · 0 G</button>:complete?<strong data-artisan-complete="">{t(['完納済み！次の募集を待とう。','Complete! Wait for the next order.','ぜんぶ とどけたよ！つぎの とくちゅうを まとう。'])}</strong>:<>
   <div style={{display:'grid',gap:4}}><small>{t(['材料','Materials','ざいりょう'])} · {GOOD_IDS.filter(id=>material[id]).map(id=>t(GOODS[id].name)+' '+s.goods[id]+'/'+material[id]).join(' · ')}</small>
   <button type="button" data-artisan-craft="" disabled={!station||!affordable(s,material)} onClick={()=>send({type:'craft',recipe:offer.good})}>{t(['設備で加工する','Make a workshop batch','こうぼうで つくる'])} ×{workshopYield(s,offer.good)} · 1h</button>
   <button type="button" data-artisan-deliver="" disabled={!canDeliver} onClick={()=>action('deliver')}>{t(['完成品を1個納品','Deliver one finished item','できた しなを ひとつ とどける'])} · +{price} G · 1h</button></div>
   <details><summary>{t(['友達に納品を頼む','Ask a friend to deliver','ともだちに とどけてもらう'])} · 1 G · 0h</summary>
   <small>{t(['既存の施設委任と合わせて1人1日1回。1個の納品ごとに支払い。','One job per day shared with all other facility work. Each delivered item is paid.','ひとり いちにち いっかい。とどけた ぶんの おかねが もらえるよ。'])}</small>
   {courierShifts(s).map(({person,time})=><button key={person.id} type="button" data-artisan-worker={person.id} disabled={!canDeliver||time!==s.time||s.gold<1} onClick={()=>action('deliver',person.id)}>{t(person.name)} · {time===s.time?'+'+(price-1)+' G':'+'+(time-s.time)+'h'}</button>)}</details>
  </>}
  <small>{t(['72時間ごとの特注です。引受無料で、1個ずつ支払いを受けます。期限切れでも品物や受け取った代金を失いません。町ごとの注文で、ここへ戻ると確認できます。','New local commission every 72 hours. Free to accept; get paid per delivery. Expiry never takes your stock or previous earnings. Return to this town to continue.','72じかんごとに とくちゅうが かわるよ。おかねを はらわず うけて、ひとつずつ とどけて おかねを もらおう。しめきりが すぎても しなと おかねは きえないよ。'])}</small>
 </div></details>;
}
