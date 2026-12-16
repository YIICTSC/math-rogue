import React,{useState} from 'react';
import type {IslandState} from './engine';
import {previewWinterResidentEvent,WINTER_RESIDENT_CONVERSATION as text,type WinterResidentTicket} from './islandWinterResidentEvent';

type Result='heard'|'save-failed'|'unavailable';
export function IslandWinterResidentConversation({state,id,lang,disabled,onHear}:{
 state:IslandState;id:string;lang:0|1|2;disabled:boolean;onHear:(ticket:WinterResidentTicket)=>Result;
}) {
 const [status,setStatus]=useState<Result|null>(null);
 const offer=previewWinterResidentEvent(state,state.winterResidentEvent,id);
 if(offer.code!=='available'&&status===null)return null;
 return <section className="island-errand" data-island-winter-event={status??'available'}>
  <h3>{text.title[lang]}</h3>
  {status!=='heard'&&offer.code==='available'&&<button type="button" disabled={disabled}
    onClick={()=>setStatus(onHear(offer.ticket))} data-island-winter-hear>{[
     '冬の話を聞く','Hear the winter story','ふゆの はなしを きく',
  ][lang]}</button>}
  <p role="status">{status==='heard'?text.line[lang]:status==='save-failed'?[
     '保存できませんでした。もう一度試せます。','Could not save. You can still try again.','ほぞん できなかったよ。もういちど ためせるよ。',
  ][lang]:status==='unavailable'?[
     '今は冬の話を聞けません。','The winter story is not available right now.','いまは ふゆの はなしを きけないよ。',
  ][lang]:''}</p>
 </section>;
}
