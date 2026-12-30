import React,{useState} from 'react';
import {GOODS} from './content';
import {CORRESPONDENCE_COOLDOWN,CORRESPONDENCE_TRUST,correspondenceCanAccept,correspondenceCanCancel,correspondenceCanHand,correspondenceDestinations,correspondenceGood,correspondenceNextDay,correspondenceTarget} from './residentCorrespondence';
import type {Adventure} from './state';
import type {Local,Send} from './ui';
import {addressKey,dayAt,residentRoutine,residentsAt,townAt,type Address,type Resident} from './world';

/** Lives below the existing personal conversation/wish, not in its dialog. */
export default function ResidentCorrespondencePanel({s,resident,t,send,pick,showMap}:{s:Adventure;resident:Resident;t:Local;send:Send;pick:(id:string)=>void;showMap?:(a:Address)=>void}){
 const [selection,setSelection]=useState('');
 const ledger=s.residentCorrespondence,route=ledger?.active;
 const last=ledger?.last,trust=s.friends[resident.id]?.trust??0;
 const lastHere=last?.sender===resident.id;
 if(!route&&trust<CORRESPONDENCE_TRUST&&!lastHere)return null;
 const choices=!route?correspondenceDestinations(s,resident):[];
 const chosen=choices.find(c=>addressKey(c.target)===selection)??choices[0];
 const nextDay=correspondenceNextDay(s);
 const sender=route?residentsAt(route.source).find(r=>r.id===route.sender)!:resident;
 const recipient=route?residentsAt(route.target).find(r=>r.id===route.recipient)!:chosen?.recipient;
 const target=route?correspondenceTarget(route):undefined;
 const sameTown=target&&addressKey(s.location)===addressKey(target.place);
 const atTarget=sameTown&&resident.id===target?.person.id;
 const hand=route&&atTarget&&correspondenceCanHand(s,route,resident);
 const cancel=route&&correspondenceCanCancel(s,route,resident);
 const canAccept=!route&&chosen&&correspondenceCanAccept(s,resident);
 return <section className="sa-memory" data-resident-correspondence={route?(route.deliveredAt===undefined?'outbound':'reply'):'offer'}>
  <h3>{t(['街を結ぶ往復書簡','Letters between towns','まちを むすぶ おうふく しょかん'])}</h3>
  {route&&target?<>
   <strong data-letter-stage className="sa-gold">{target.returning?t(['返書を届ける','Return the reply','へんじを とどける']):t(['手紙を届ける','Deliver the letter','てがみを とどける'])}</strong>
   <p data-letter-route>{target.returning?<>{t(townAt(route.target).name)}・{t(recipient!.name)} → {t(townAt(route.source).name)}・{t(sender.name)}</>:<>{t(townAt(route.source).name)}・{t(sender.name)} → {t(townAt(route.target).name)}・{t(recipient!.name)}</>}</p>
   <p>{t(['次に会う人','Next recipient','つぎに あう ひと'])}：{t(townAt(target.place).name)}・{t(target.person.name)} · {t([target.readyDay+'日目以降','Day '+target.readyDay+' or later',target.readyDay+'にちめ いこう'])}</p>
   <small>{t(['封入品は手持ちから預かり、返書達成でお礼1品。期限なし。','The sealed gift stays in transit; one regional gift on return. No deadline.','しなを あずけて、へんじで おれい1こ。きげんなし。'])} · {t(GOODS[correspondenceGood(route.target)].name)} ×1</small>
   {atTarget?<>
    <button className="sa-primary" type="button" data-letter-hand={target.returning?'reply':'letter'} disabled={!hand}
     onClick={()=>send({type:'resident-correspondence',id:resident.id,operation:target.returning?'return':'deliver',revision:s.revision})}>{target.returning?t(['返書を手渡す','Hand over reply','へんじを てわたす']):t(['手紙と品を手渡す','Hand over letter and gift','てがみと しなを てわたす'])}</button>
    {!hand&&<small>{dayAt(s.time)<target.readyDay?t(['明日以降に訪ねよう。','Come back tomorrow or later.','あした いこうに たずねよう。']):!residentRoutine(resident,s.time).present?t(residentRoutine(resident,s.time).activity):t(['本人が町にいる時に届けよう。','Deliver while they are in town.','ほんにんが まちに いるときに とどけよう。'])}</small>}
   </>:sameTown?<button type="button" data-letter-meet onClick={()=>pick(target.person.id)}>{t(target.person.name)} · {t(['会いに行く','Meet resident','あいに いく'])}</button>:showMap?<button type="button" data-letter-route-map onClick={()=>showMap(target.place)}>{t(['目的地を地図で見る','View destination on map','いきさきを ちずで みる'])}</button>:null}
   {cancel&&<button type="button" data-letter-cancel onClick={()=>send({type:'resident-correspondence',id:resident.id,operation:'cancel',revision:s.revision})}>{route.deliveredAt===undefined?t(['取りやめ（預けた品を回収）','Cancel and reclaim gift','とりやめ・しなを かえして もらう']):t(['取りやめ（渡した品は戻らない）','Cancel; delivered gift is not returned','とりやめ・わたした しなは もどらない'])}</button>}
  </>:<>
   {lastHere&&<small data-letter-last={last!.outcome}>{last!.outcome==='returned'?t(['前回の返書は届け済み','Previous reply delivered','まえの へんじは とどけずみ']):t(['前回は取りやめ','Previous exchange cancelled','まえは とりやめ'])} · {t(['完了','Completed','かんりょう'])} {ledger?.completed??0}</small>}
   <p>{t(['地元の品1個と手紙を、訪ねたことのある隣町の同業者に。翌日以降に渡し、その翌日以降に返書を持ち帰ろう。','Carry one local product and a letter to a fellow worker in a visited neighboring town. Deliver from tomorrow, then return their reply the following day or later.','じもとの しな1こと てがみを、いったことのある となりまちへ。あしたから とどけ、そのまた あしたから へんじを もちかえろう。'])}</p>
   {chosen?<>
    <label className="sa-field">{t(['届け先','Destination','とどけさき'])}<select data-letter-target value={addressKey(chosen.target)} onChange={event=>setSelection(event.target.value)}>{choices.map(c=><option key={addressKey(c.target)} value={addressKey(c.target)}>{t(townAt(c.target).name)}・{t(c.recipient.name)}</option>)}</select></label>
    <small>{t(['預ける','Seal','あずける'])}：{t(GOODS[chosen.cost].name)} {s.goods[chosen.cost]}/1 · {t(['返書のお礼','Reply gift','へんじの おれい'])}：{t(GOODS[chosen.reward].name)} 1</small>
    <button className="sa-primary" type="button" data-letter-accept disabled={!canAccept} onClick={()=>send({type:'resident-correspondence',id:resident.id,operation:'accept',target:addressKey(chosen.target),revision:s.revision})}>{t(['手紙を預かる','Accept the letter','てがみを あずかる'])}</button>
    {!canAccept&&<small>{dayAt(s.time)<nextDay?t([`次の受付は${nextDay}日目`,`Next available on day ${nextDay}`,`つぎは ${nextDay}にちめ`]):trust<CORRESPONDENCE_TRUST?t(['親しさ3以上で預かれます。','Available at Trust 3.','したしさ3いじょう。']):s.goods[chosen.cost]<1?t(['地元の品が1個必要です。','Bring one local product.','じもとの しなが 1こ ひつよう。']):t(['本人が町にいる時に会おう。','Meet them while they are in town.','ほんにんが まちに いるときに あおう。'])}</small>}
   </>:<small>{t(['異なる特産を持つ隣の町を訪ねると、届け先が増えます。','Visit a neighboring town with a different local product to open an exchange.','ちがう とくさんを もつ となりまちに いくと、とどけさきが ふえます。'])}</small>}
   <small>{t([`任意・期限なし／返書または取りやめから${CORRESPONDENCE_COOLDOWN}日後に再受付。`,`Optional, no deadline. Available again ${CORRESPONDENCE_COOLDOWN} days after closure.`,`きげんなし。おわって ${CORRESPONDENCE_COOLDOWN}にちごに また あずかれます。`])}</small>
  </>}
 </section>;
}
