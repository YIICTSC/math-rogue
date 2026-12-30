import React from 'react';
import {GOODS,BIOMES} from './content';
import {guestView} from './marketGuests';
import {marketPrice} from './life';
import {ResidentIdentityView} from './ResidentIdentityView';
import {individualResidentArt} from './residentIndividualArt';
import {useResidentConversation} from './ResidentConversation';
import {QuarterResidentSvg} from './quarterActors';
import type {Adventure} from './state';
import type {Local,Send} from './ui';
export function MarketGuestPanel({s,t,send,id}:{s:Adventure;t:Local;send:Send;id:string}){
 const v=guestView(s,marketPrice);
 const npcConversation=useResidentConversation(v?.guest.id===id?id:undefined,t);
 if(!v||v.guest.id!==id)return null;
 const {guest}=v,hasArt=!!individualResidentArt(guest.id,guest.resident.role),act=(operation:'talk'|'trade')=>send({type:'market-guest',id,operation,revision:s.revision,...(operation==='trade'?{quote:v.price}:{})});
 return <article data-market-guest={guest.id} data-interior-dialogue="">
  <div className="sa-market-guest-heading">
   {hasArt&&<svg data-market-guest-preview={guest.id} viewBox="-34 -64 68 73" width={48} height={52} aria-hidden="true"><ellipse rx={16} ry={5} fill="#132c2899"/><QuarterResidentSvg role={guest.resident.role} residentId={guest.id} direction={0} carrier={66}/></svg>}
   <strong>{t(guest.resident.name)} · {t(guest.profession)} · {t(['親しさ','Trust','したしさ'])} {v.trust}/8</strong>
  </div>
  <ResidentIdentityView resident={guest.resident} home={s.location} background={guest.origin} t={t}/>
  <small>{t(BIOMES[guest.origin].name)} · {t(['旅先の品を一日1つ販売します。三日周期でまた訪れます。','Sells one imported item daily. Returns every three days.','たびさきの しなを 1にち 1つ うる。3にちごに また くるよ。'])}</small>
  <button type="button" data-guest-talk="" disabled={!v.canTalk} onClick={()=>npcConversation.start(s,guest.resident,'guest-talk',()=>act('talk'),guest.origin)}>{t(['旅の話を聞く','Share travel stories','たびの はなしを きく'])} · 1h</button>
  <button type="button" data-guest-trade={guest.good} disabled={!v.canTrade} onClick={()=>npcConversation.start(s,guest.resident,'guest-trade',()=>act('trade'),guest.origin)}>{t(GOODS[guest.good].name)} ×1 · {v.price} G</button>
  {npcConversation.panel}
  <small>{t(['会話','Chats','かいわ'])} {v.r?.talks??0} · {t(['取引','Trades','とりひき'])} {v.r?.trades??0}</small>
 </article>;
}
