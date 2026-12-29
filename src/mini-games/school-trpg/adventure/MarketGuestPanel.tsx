import React from 'react';
import {GOODS,BIOMES} from './content';
import {guestView} from './marketGuests';
import {marketPrice} from './life';
import {ResidentIdentityView} from './ResidentIdentityView';
import type {Adventure} from './state';
import type {Local,Send} from './ui';
export function MarketGuestPanel({s,t,send,id}:{s:Adventure;t:Local;send:Send;id:string}){
 const v=guestView(s,marketPrice);if(!v||v.guest.id!==id)return null;
 const {guest}=v,act=(operation:'talk'|'trade')=>send({type:'market-guest',id,operation,revision:s.revision,...(operation==='trade'?{quote:v.price}:{})});
 return <article data-market-guest={guest.id} data-interior-dialogue="">
  <strong>{t(guest.resident.name)} · {t(guest.profession)} · {t(['親しさ','Trust','したしさ'])} {v.trust}/8</strong>
  <ResidentIdentityView resident={guest.resident} home={s.location} background={guest.origin} t={t}/>
  <small>{t(BIOMES[guest.origin].name)} · {t(['旅先の品を一日1つ販売します。三日周期でまた訪れます。','Sells one imported item daily. Returns every three days.','たびさきの しなを 1にち 1つ うる。3にちごに また くるよ。'])}</small>
  <button type="button" data-guest-talk="" disabled={!v.canTalk} onClick={()=>act('talk')}>{t(['旅の話を聞く','Share travel stories','たびの はなしを きく'])} · 1h</button>
  <button type="button" data-guest-trade={guest.good} disabled={!v.canTrade} onClick={()=>act('trade')}>{t(GOODS[guest.good].name)} ×1 · {v.price} G</button>
  <small>{t(['会話','Chats','かいわ'])} {v.r?.talks??0} · {t(['取引','Trades','とりひき'])} {v.r?.trades??0}</small>
 </article>;
}
