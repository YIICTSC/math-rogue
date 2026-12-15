import React from 'react';
import {BookOpen,ClipboardList,Gift,Heart,Volume2,VolumeX} from 'lucide-react';
import type {IslandState,Item} from './engine';
import {RESIDENT_GIFT_ITEMS,residentFriendship} from './friendship';
import {residentErrand} from './residentErrands';
import {getResidentActivity} from './residentErrandRecords';
import './islandFriendship.css';

type Props={state:IslandState;id:string;name:string;schedule:string;dialogue:string;notice:string;lang:0|1|2;itemName:(item:Item)=>string;onGift:(item:Item)=>void;onAccept:()=>void;onDeliver:()=>void;onStudy:()=>void;onReplay?:()=>void;voiceMuted?:boolean;onToggleVoice?:()=>void;children?:React.ReactNode};
export function IslandFriendshipPanel({state,id,name,schedule,dialogue,notice,lang,itemName,onGift,onAccept,onDeliver,onStudy,onReplay,voiceMuted,onToggleVoice,children}:Props){
 const L=(ja:string,en:string,kana:string)=>[ja,en,kana][lang];
 const info=residentFriendship(state,id),choices=RESIDENT_GIFT_ITEMS.filter(item=>state.inventory[item]>0);
 const errand=residentErrand(state,id);
 const activity=errand?.activity?getResidentActivity(errand.activity):null;
 const event=activity?.kind==='event';
 const sentences=dialogue.trim().split(/(?<=[。！？!?])\s*|(?<=\.)\s+/);
 const lead=sentences.length>=3&&sentences[0].length<12?2:1;
 const compact=sentences.length>lead&&dialogue.length>(lang===1?100:52);
 const caption=compact?sentences.slice(0,lead).join(lang===1?' ':''):dialogue;
 const levels=[L('知り合い','Acquaintance','しりあい'),L('顔なじみ','Familiar face','かおなじみ'),L('友だち','Friend','ともだち'),L('大切な友だち','Close friend','たいせつな ともだち')];
 return <div className="island-friendship" data-island-resident={id} data-resident-friendship={info.points}>
  <div className="island-resident-speech">
   <blockquote>{caption}{compact&&<details className="island-resident-full-line">
    <summary tabIndex={0}>{L('全文','Full line','ぜんぶ よむ')}</summary><span>{sentences.slice(lead).join(lang===1?' ':'')}</span>
   </details>}</blockquote>
   {(onReplay||onToggleVoice)&&<div className="island-resident-voice-tools">
    {onReplay&&<button type="button" data-island-resident-replay onClick={onReplay} aria-label={L('もう一度聞く','Replay voice (Japanese)','もういちど きく')} title={L('もう一度聞く','Replay voice','もういちど きく')}>↻</button>}
    {onToggleVoice&&<button type="button" onClick={onToggleVoice} aria-pressed={voiceMuted} aria-label={L('住人の声を消音','Mute resident voices','じゅうにんの こえを けす')} title={L('住人の声','Resident voices','じゅうにんの こえ')}>{voiceMuted?<VolumeX size={17}/>:<Volume2 size={17}/>}</button>}
   </div>}
  </div>
  <p className="island-friendship-notice" role="status">{notice}</p>
  <details className="island-resident-details" key={id}>
   <summary tabIndex={0}>{L('お願い・贈り物','Requests and gifts','おねがい・おくりもの')}{errand&&errand.status!=='completed'&&<span aria-hidden> · !</span>}</summary>
   <div className="island-resident-details-body">
    <div className="island-friendship-card"><div><h3>{name}</h3><p>{schedule}</p></div>
      <div className="island-friendship-level"><Heart size={14} aria-hidden/><strong>{levels[info.level]}</strong><span aria-label={L('なかよし度','Friendship points','なかよしど')}>{info.points}</span></div></div>
  {children}
  {errand&&<section className="island-errand" data-resident-errand={errand.status} data-resident-errand-item={errand.item} data-resident-errand-quantity={errand.quantity} data-resident-errand-activity={errand.activity}>
   <h3><ClipboardList size={17} aria-hidden/>{activity?.title[lang]??L('きょうのおつかい','Today’s errand','きょうの おつかい')}{event&&<small> · {L('住人イベント','Resident event','じゅうにんイベント')}</small>}</h3>
   {errand.status==='completed'?<p>{event?L('イベントのお手伝い完了。ありがとう！','Event contribution complete. Thank you!','イベントの おてつだい おわり。ありがとう！'):L('おつかい完了。ありがとう！','Errand complete. Thank you!','おつかい おわり。ありがとう！')}</p>:<>
    <p>{activity?.description[lang]??L(itemName(errand.item)+'を1つ探しているんだ。時間があったらお願い。','I’m looking for one '+itemName(errand.item)+'. Help if you have time.','だれか '+itemName(errand.item)+'を ひとつ もってきて くれないかな。')}</p>
    <dl>{activity&&<div><dt>{L('必要なもの','Needed','ひつような もの')}</dt><dd>{itemName(errand.item)} × {errand.quantity}</dd></div>}<div><dt>{L('お礼','Reward','おれい')}</dt><dd>{errand.coins} {L('島コイン','island coins','しまコイン')}</dd></div>
     <div><dt>{L('なかよし度','Friendship','なかよしど')}</dt><dd>+{errand.friendship}</dd></div></dl>
    {errand.status==='offered'?<button type="button" data-resident-errand-action="accept" onClick={onAccept}>{event?L('手伝う','Help out','てつだう'):L('引き受ける','Accept the errand','ひきうける')}</button>:
     <div className="island-errand-actions">
      <button type="button" data-resident-errand-action="deliver" onClick={onDeliver} disabled={state.energy<=0||state.inventory[errand.item]<errand.quantity}>{L('おつかいの品を渡す','Deliver the item','おつかいの しなを わたす')} · {errand.quantity}</button>
      {state.energy<=0&&<button type="button" onClick={onStudy}><BookOpen size={15}/>{L('問題','Study','もんだい')}</button>}
      {state.inventory[errand.item]<errand.quantity&&<small>{L('必要な数がそろっていません。','You don’t have enough yet.','まだ かずが たりないよ。')}</small>}
     </div>}
   </>}
  </section>}
  <h3><Gift size={17} aria-hidden/>{L('贈り物','Gifts','おくりもの')}</h3>
  <p data-island-resident-favorites>{L('好物','Favorites','すきな もの')}: {[...new Set(info.likes.map(itemName))].join('・')}</p>
  {info.giftedToday?<p data-resident-gifted>{L('きょうの贈り物はもう渡しました。','A gift has already been given today.','きょうは もう おくりものを わたしたよ。')}</p>:
   !choices.length?<p>{L('渡せるものを持っていません。','You have nothing you can give.','わたせる ものを もっていないよ。')}</p>:
   <ul className="island-list">{choices.map(item=><li key={item}><span>{itemName(item)} × {state.inventory[item]}{info.likes.includes(item)&&<small className="island-friendship-liked">{L('好物','Favorite','すきな もの')}</small>}</span>
    <button data-resident-gift={item} onClick={()=>onGift(item)} disabled={state.energy<=0} aria-label={L(itemName(item)+'を渡す','Give '+itemName(item),itemName(item)+'を わたす')}>{L('渡す','Give','わたす')} · 1</button></li>)}</ul>}
  {state.energy<=0&&!info.giftedToday&&choices.length>0&&<p>{L('問題を解くとエネルギーを補充できます。','Solve a problem to replenish energy.','もんだいを とくと エネルギーが ふえるよ。')}</p>}
   </div>
  </details>
 </div>;
}
