import {useEffect,useRef,useState} from 'react';
import {LODGE_ROOM_DETAILS,LODGE_ROOM_THEMES,type LodgeRoomTheme} from './islandLodgeThemes';
import {LODGE_GUESTS} from './islandLodgeGuests';
import {islandLodgeStayHistory,lodgeStayGuest,type IslandLodgeStay} from './islandLodgeStayData';
import type {islandLodgeStayReceipt,LodgeStayClaim,lodgePostcardOffer,LodgePostcardClaim} from './islandLodgeStay';

export type LodgeStaySaveResult='stayed'|'save-failed'|'stale';
export function IslandLodgeStayPanel({lang,receipt,latest,history,onStay,souvenir,onSouvenir}:{
 lang:0|1|2;latest?:IslandLodgeStay;history?:readonly IslandLodgeStay[];receipt:ReturnType<typeof islandLodgeStayReceipt>;onStay:(claim:LodgeStayClaim)=>LodgeStaySaveResult;
 souvenir:ReturnType<typeof lodgePostcardOffer>;onSouvenir:(claim:LodgePostcardClaim)=>'received'|'save-failed'|'stale';
}){
 const [selection,setSelection]=useState<LodgeRoomTheme|null>(null);
 const [claim,setClaim]=useState<LodgeStayClaim|null>(null);
 const [notice,setNotice]=useState<LodgeStaySaveResult|null>(null);
 const [postcardError,setPostcardError]=useState<'save-failed'|'stale'|null>(null);
 const cancel=useRef<HTMLButtonElement>(null);
 const backToChoice=useRef<HTMLButtonElement>(null);
 const wasConfirming=useRef(false);
 const title=useRef<HTMLHeadingElement>(null);
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 useEffect(()=>{
  if(claim){cancel.current?.focus();wasConfirming.current=true;}
  else if(wasConfirming.current){(backToChoice.current??title.current)?.focus();wasConfirming.current=false;}
 },[claim]);
 if(receipt.code==='unavailable')return null;
 const rows=islandLodgeStayHistory(latest,history);
 const option=selection?LODGE_ROOM_DETAILS[selection]:null;
 const guestId=receipt.code==='stayed'?lodgeStayGuest(receipt.record):receipt.code==='available'?receipt.base.guestId:undefined;
 const guest=guestId?LODGE_GUESTS[guestId]:undefined;
 const preferred=receipt.code==='stayed'&&guest?.preference===receipt.record.theme;
 return <section data-island-lodge-stay={receipt.code} data-island-lodge-daily-guest={guestId} className="island-lodge-guest">
  <div>
  <h4 tabIndex={-1} ref={title}>{guest?L('旅人'+guest.name[lang]+'の一泊','A night for '+guest.name[lang],'たびびと '+guest.name[lang]+'の いっぱく'):
   L('旅人の宿泊','Traveler’s stay','たびびとの おとまり')}</h4>
  {receipt.code==='stayed'?<>
   <p role="status" data-island-lodge-stayed={receipt.record.theme}>
    {L('今日の宿泊を記録しました。','Today’s stay is recorded.','きょうの おとまりを きろくしたよ。')} · {LODGE_ROOM_DETAILS[receipt.record.theme].name[lang]}
   </p>
   {guest&&<p data-island-lodge-stay-feedback={preferred?'preferred':'alternative'}>
    <strong>{guest.name[lang]}</strong> · {(preferred?guest.preferred:guest.alternative)[lang]}
   </p>}
  </>:receipt.code==='rollback'?<p role="status">{L('島の日付が前に戻っています。宿泊の記録は上書きしません。','The island date moved back. The stay record will not be overwritten.','しまの ひづけが まえに もどったよ。おとまりの きろくは かえないよ。')}</p>:<>
   {guest&&<p data-island-lodge-stay-clue><strong>{guest.name[lang]}</strong> · {guest.clue[lang]}</p>}
   <p>{L('旅人の好きそうな部屋を選べます。どちらも泊まれ、時間は進まず、料金や報酬もありません。','Choose a room the traveler might enjoy. Either works; no time passes, and there is no cost or reward.','たびびとが すきそうな へやを えらべるよ。どちらでも とまれるよ。じかんは すすまず、おかねや ごほうびは ないよ。')}</p>
   {!claim&&<>
    <div className="island-lodge-actions" role="group" aria-label={L('今日の客室','Today’s room','きょうの へや')}>
     {LODGE_ROOM_THEMES.map(theme=><button key={theme} type="button" data-island-lodge-stay-choice={theme}
      aria-pressed={theme===selection} onClick={()=>{setSelection(theme);setNotice(null);}}>{LODGE_ROOM_DETAILS[theme].name[lang]}</button>)}
    </div>
    {option&&<p>{option.detail[lang]}</p>}
    <button type="button" ref={backToChoice} data-island-lodge-stay-request disabled={!selection} onClick={()=>{
     if(selection){setNotice(null);setClaim({...receipt.base,theme:selection});}
    }}>{L('この客室に決める','Choose this room','この へやに きめる')}</button>
   </>}
   {claim&&<div className="island-lodge-actions" role="group" aria-label={L('宿泊の確認','Confirm in-game stay','おとまりの かくにん')}>
    <p>{LODGE_ROOM_DETAILS[claim.theme].name[lang]} · {L('確認すると今日の記録が残ります。','Confirm to record today’s stay.','かくにんすると、きょうの きろくが のこるよ。')}</p>
    <button type="button" ref={cancel} data-island-lodge-stay-cancel onClick={()=>{setClaim(null);setNotice(null);}}>{L('やめる','Cancel','やめる')}</button>
    <button type="button" data-island-lodge-stay-confirm onClick={()=>{
     const result=onStay(claim);setNotice(result);if(result!=='save-failed')setClaim(null);
    }}>{L('宿泊を記録する','Record the stay','おとまりを きろくする')}</button>
   </div>}
   {notice==='save-failed'&&<p role="status" data-island-lodge-stay-error="save-failed">{L('保存できませんでした。宿泊は記録していません。','The save failed. No stay was recorded.','ほぞんが できなかったよ。おとまりは きろくしていないよ。')}</p>}
   {notice==='stale'&&<p role="status" data-island-lodge-stay-error="stale">{L('島の状態が変わりました。宿泊は記録していません。','The island changed. No stay was recorded.','しまの ようすが かわったよ。おとまりは きろくしていないよ。')}</p>}
  </>}
  {souvenir.code!=='unavailable'&&<section data-island-lodge-souvenir={souvenir.code} aria-label={L('宿の記念コレクション','Lodge keepsake collection','やどの きねん コレクション')}>
   <p><strong>{L('浜辺の絵はがき','Seaside postcard','はまべの えはがき')}</strong></p>
   {souvenir.code==='owned'?<p role="status">{L('記念コレクションにあります。','In your keepsake collection.','きねん コレクションに あるよ。')}</p>:
    <button type="button" data-island-lodge-souvenir-claim onClick={()=>{
     const result=onSouvenir(souvenir.claim);setPostcardError(result==='received'?null:result);
    }}>{L('絵はがきを受け取る','Collect the postcard','えはがきを うけとる')}</button>}
  </section>}
  {postcardError&&<p role="status" data-island-lodge-souvenir-error={postcardError}>
   {postcardError==='save-failed'?L('保存できず、絵はがきは受け取っていません。','The save failed. The postcard was not collected.','ほぞん できなかったから、えはがきは うけとって いないよ。'):
    L('島の状態が変わりました。絵はがきは受け取っていません。','The island changed. The postcard was not collected.','しまの ようすが かわったから、えはがきは うけとって いないよ。')}
  </p>}
  <details data-island-lodge-guestbook>
   <summary>{L('宿帳','Guestbook','やどちょう')}</summary>
   <p>{L('最後の宿泊から7日分の島の記録です。','Island stays from the seven days ending with the last recorded stay.','さいごに とまった ひまでの 7にちぶんの きろくだよ。')}</p>
   {rows.length===0?<p data-island-lodge-guestbook-empty>{L('まだ宿泊の記録はありません。','No stays recorded yet.','まだ おとまりの きろくは ないよ。')}</p>:
    <ol>{rows.map(row=><li key={row.day} data-island-lodge-guestbook-row={row.day} data-island-lodge-guestbook-guest={lodgeStayGuest(row)}>
     {L(row.day+'日目','Day '+row.day,row.day+'にちめ')} · {LODGE_GUESTS[lodgeStayGuest(row)].name[lang]} · {LODGE_ROOM_DETAILS[row.theme].name[lang]}
    </li>)}</ol>}
  </details>
  </div>
 </section>;
}
