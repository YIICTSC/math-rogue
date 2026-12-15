import React from 'react';
import {BookOpen,ClipboardList,Gift,MessageCircle,Volume2,VolumeX} from 'lucide-react';
import type {IslandState,Item} from './engine';
import {RESIDENT_GIFT_ITEMS,residentFriendship} from './friendship';
import {residentErrand} from './residentErrands';
import {getResidentActivity} from './residentErrandRecords';
import './islandFriendship.css';

type Props={state:IslandState;id:string;name:string;schedule:string;dialogue:string;notice:string;lang:0|1|2;itemName:(item:Item)=>string;onGift:(item:Item)=>void;onAccept:()=>void;onDeliver:()=>void;onStudy:()=>void;onReplay?:()=>void;voiceMuted?:boolean;onToggleVoice?:()=>void;talkActions?:React.ReactNode;requestActions?:React.ReactNode};
export function IslandFriendshipPanel({state,id,name,schedule,dialogue,notice,lang,itemName,onGift,onAccept,onDeliver,onStudy,onReplay,voiceMuted,onToggleVoice,talkActions,requestActions}:Props){
 const L=(ja:string,en:string,kana:string)=>[ja,en,kana][lang];
 const info=residentFriendship(state,id),choices=RESIDENT_GIFT_ITEMS.filter(item=>state.inventory[item]>0);
 const errand=residentErrand(state,id);
 const activity=errand?.activity?getResidentActivity(errand.activity):null;
 const event=activity?.kind==='event';
 const sentences=dialogue.trim().split(/(?<=[。！？!?])\s*|(?<=\.)\s+/);
 const lead=sentences.length>=3&&sentences[0].length<12?2:1;
 const compact=sentences.length>lead&&dialogue.length>(lang===1?100:52);
 const caption=compact?sentences.slice(0,lead).join(lang===1?' ':''):dialogue;
 const [topic,setTopic]=React.useState<'intro'|'talk'|'request'|'gift'>('intro');
 const errandLine=errand?.status==='completed'?event?L('イベントのお手伝い、ありがとう！','Thanks for helping with the event!','イベントの おてつだい、ありがとう！'):L('おつかい、ありがとう！','Thanks for helping with the errand!','おつかい、ありがとう！'):errand&&(activity?.description[lang]??L(itemName(errand.item)+'を探しているんだ。ひとつ持ってきてくれる？','I’m looking for one '+itemName(errand.item)+'. Could you bring one?','だれか '+itemName(errand.item)+'を ひとつ もってきて くれないかな。'));
 const line=topic==='talk'?dialogue:topic==='request'?errandLine??L('今日は頼みごとはないよ。話しかけてくれてありがとう。','No errands today. Thanks for stopping by!','きょうは おねがいは ないよ。はなしてくれて ありがとう。'):topic==='gift'?(info.giftedToday?L('今日の贈り物、ありがとう！','Thank you for today’s gift!','きょうの おくりもの、ありがとう！'):L('わたしに？ どれをくれるの？','For me? What would you like to give?','わたしに？ どれを くれるの？')):caption;
 return <div className="island-friendship" data-island-resident={id} data-resident-friendship={info.points} title={schedule} data-resident-topic={topic}>
  <div className="island-resident-speech">
   <blockquote aria-live="polite">{line}</blockquote>
   {((onReplay&&(topic==='intro'||topic==='talk'))||onToggleVoice)&&<div className="island-resident-voice-tools">
    {onReplay&&(topic==='intro'||topic==='talk')&&<button type="button" data-island-resident-replay onClick={onReplay} aria-label={L('もう一度聞く','Replay voice (Japanese)','もういちど きく')} title={L('もう一度聞く','Replay voice','もういちど きく')}>↻</button>}
    {onToggleVoice&&<button type="button" onClick={onToggleVoice} aria-pressed={voiceMuted} aria-label={L('住人の声を消音','Mute resident voices','じゅうにんの こえを けす')} title={L('住人の声','Resident voices','じゅうにんの こえ')}>{voiceMuted?<VolumeX size={17}/>:<Volume2 size={17}/>}</button>}
   </div>}
  </div>
  <p className="island-friendship-notice" role="status">{notice}</p>
  <div className="island-resident-commands" role="group" aria-label={L('会話の選択肢','Conversation choices','かいわの せんたくし')}>
   <button type="button" data-resident-command="talk" aria-pressed={topic==='talk'} onClick={()=>{setTopic('talk');onReplay?.();}}><MessageCircle size={16} aria-hidden/>{L('はなす','Chat','はなす')}</button>
   <button type="button" data-resident-command="request" aria-pressed={topic==='request'} onClick={()=>setTopic('request')}><ClipboardList size={16} aria-hidden/>{L('おねがいをきく','Hear a request','おねがいを きく')}{errand?.status==='offered'&&<span aria-hidden>!</span>}</button>
   <button type="button" data-resident-command="gift" aria-pressed={topic==='gift'} onClick={()=>setTopic('gift')}><Gift size={16} aria-hidden/>{L('おくりもの','Give a gift','おくりもの')}</button>
  </div>
  {topic==='talk'&&talkActions&&<div className="island-resident-turn">{talkActions}</div>}
  {topic==='request'&&<div className="island-resident-turn">
  {requestActions}
  {errand&&<section className="island-errand" data-resident-errand={errand.status} data-resident-errand-item={errand.item} data-resident-errand-quantity={errand.quantity} data-resident-errand-activity={errand.activity}>
   <h3><ClipboardList size={17} aria-hidden/>{activity?.title[lang]??L('きょうのおつかい','Today’s errand','きょうの おつかい')}{event&&<small> · {L('住人イベント','Resident event','じゅうにんイベント')}</small>}</h3>
   {errand.status!=='completed'&&<>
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
  </div>}
  {topic==='gift'&&<div className="island-resident-turn">
  <p data-island-resident-favorites>{L('好物','Favorites','すきな もの')}: {[...new Set(info.likes.map(itemName))].join('・')}</p>
  {info.giftedToday?<p data-resident-gifted>{L('きょうの贈り物はもう渡しました。','A gift has already been given today.','きょうは もう おくりものを わたしたよ。')}</p>:
   !choices.length?<p>{L('渡せるものを持っていません。','You have nothing you can give.','わたせる ものを もっていないよ。')}</p>:
   <ul className="island-list">{choices.map(item=><li key={item}><span>{itemName(item)} × {state.inventory[item]}{info.likes.includes(item)&&<small className="island-friendship-liked">{L('好物','Favorite','すきな もの')}</small>}</span>
    <button data-resident-gift={item} onClick={()=>onGift(item)} disabled={state.energy<=0} aria-label={L(itemName(item)+'を渡す','Give '+itemName(item),itemName(item)+'を わたす')}>{L('渡す','Give','わたす')} · 1</button></li>)}</ul>}
  {state.energy<=0&&!info.giftedToday&&choices.length>0&&<p>{L('問題を解くとエネルギーを補充できます。','Solve a problem to replenish energy.','もんだいを とくと エネルギーが ふえるよ。')}</p>}
  </div>}
 </div>;
}
