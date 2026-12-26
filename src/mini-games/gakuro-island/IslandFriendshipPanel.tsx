import React from 'react';
import {BookOpen,ClipboardList,Gift,MessageCircle,Volume2,VolumeX} from 'lucide-react';
import type {IslandState,Item} from './engine';
import {RESIDENT_GIFT_ITEMS,residentFriendship} from './friendship';
import {residentErrand} from './residentErrands';
import {getResidentActivity,residentActivityVoiceLine} from './residentErrandRecords';
import type {IslandResidentVoiceLine} from './islandResidentVoice';
import {primeIslandResidentVoice,type IslandResidentUtterance} from './islandResidentChibi';
import {useIslandResidentVoice} from './useIslandResidentVoice';
import './islandFriendship.css';

type Props={state:IslandState;id:string;name:string;schedule:string;dialogue:string;notice:string;lang:0|1|2;itemName:(item:Item)=>string;onGift:(item:Item)=>void;onAccept:()=>void;onDeliver:()=>void;onStudy:()=>void;conversation?:IslandResidentVoiceLine;voiceEnabled?:boolean;voiceMuted?:boolean;onToggleVoice?:()=>void;talkActions?:React.ReactNode;requestActions?:React.ReactNode};
export function IslandFriendshipPanel({state,id,name,schedule,dialogue,notice,lang,itemName,onGift,onAccept,onDeliver,onStudy,conversation,voiceEnabled=false,voiceMuted,onToggleVoice,talkActions,requestActions}:Props){
 const L=(ja:string,en:string,kana:string)=>[ja,en,kana][lang];
 const info=residentFriendship(state,id),choices=RESIDENT_GIFT_ITEMS.filter(item=>state.inventory[item]>0);
 const errand=residentErrand(state,id);
 const activity=errand?.activity?getResidentActivity(errand.activity):null;
 const event=activity?.kind==='event';
 const [topic,setTopic]=React.useState<'intro'|'talk'|'request'|'gift'>('intro');
 // Snapshot the conversational greeting/weather/topic at the moment this
 // resident's panel opens. A clock tick or an online save update must not
 // replace an utterance or replay the greeting while it is being spoken.
 const [opening]=React.useState(()=>conversation);
 const [page,setPage]=React.useState(0);
 const base=opening??conversation;
 const initialLife=base?.turns.slice(0,base.lifeTurnCount)??[];
 const currentActivity=conversation?.turns.slice(conversation.lifeTurnCount)??[];
 const turns=[...initialLife,...currentActivity];
 const index=Math.max(0,Math.min(page,turns.length-1));
 const speakingChat=topic==='intro'||topic==='talk';
 const profile=opening?.profile??conversation?.profile;
 const authored=(ja:string,english:string,kana:string,reading=kana):IslandResidentUtterance=>({ja,english,kana,reading});
 const heardErrand=event?authored('イベントのお手伝い、ありがとう！','Thanks for helping with the event!','イベントの おてつだい、ありがとう！'):authored('おつかい、ありがとう！','Thanks for helping with the errand!','おつかい、ありがとう！');
 const noErrand=authored('今日は頼みごとはないよ。話しかけてくれてありがとう。','No errands today. Thanks for stopping by!','きょうは おねがいは ないよ。はなしてくれて ありがとう。','きょうわ おねがいわ ないよ。はなしてくれて ありがとう。');
 const errandTurn=errand?.status==='completed'?heardErrand:errand?(errand.activity?residentActivityVoiceLine(id,errand.activity):undefined):noErrand;
 const errandLine=errand?.status==='completed'?L(heardErrand.ja,heardErrand.english,heardErrand.kana):errand&&(activity?.description[lang]??L(itemName(errand.item)+'を探しているんだ。ひとつ持ってきてくれる？','I’m looking for one '+itemName(errand.item)+'. Could you bring one?','だれか '+itemName(errand.item)+'を ひとつ もってきて くれないかな。'));
 const giftTurn=info.giftedToday?authored('今日の贈り物、ありがとう！','Thank you for today’s gift!','きょうの おくりもの、ありがとう！'):authored('わたしに？ どれをくれるの？','For me? What would you like to give?','わたしに？ どれを くれるの？','わたしに？ どれお くれるの？');
 const turn=speakingChat?turns[index]:topic==='request'?errandTurn:giftTurn;
 // Unauthored or unavailable Japanese readings remain text-only, never a
 // guess at a player's message or a mixed-language synthesized sentence.
 const line=turn?L(turn.ja,turn.english,turn.kana):topic==='request'?(errandLine??L(noErrand.ja,noErrand.english,noErrand.kana)):dialogue;
 const voice=useIslandResidentVoice(voiceEnabled);
 const {play,stop}=voice;
 React.useEffect(()=>{
  if(voiceEnabled&&profile&&turn)play(profile,turn);
  else stop();
  return stop;
 // Stable authored fields, not a newly-created value object or a timer tick.
 },[voiceEnabled,profile,turn?.ja,turn?.reading,topic,speakingChat?index:0,play,stop]);
 const priorLang=React.useRef(lang);
 React.useEffect(()=>{if(priorLang.current!==lang){priorLang.current=lang;stop();}},[lang,stop]);
 const go=(target:number)=>{
  if(target<0||target>=turns.length||target===index)return;
  stop();if(voiceEnabled)primeIslandResidentVoice();setPage(target);setTopic('talk');
 };
 const choose=(target:'talk'|'request'|'gift')=>{
  if(topic===target)return;
  stop();if(voiceEnabled)primeIslandResidentVoice();
  // From the greeting, Chat continues to the next authored utterance.
  if(target==='talk'&&topic==='intro'&&turns.length>1)setPage(1);
  setTopic(target);
 };
 const replay=()=>{if(profile&&turn&&voiceEnabled){primeIslandResidentVoice();play(profile,turn);}};
 const voiceLabel=voice.state==='preparing'?L('音声を準備中','Preparing voice','おんせいを じゅんびちゅう'):voice.state==='speaking'?L('お話し中','Speaking','おはなしちゅう'):voice.state==='unavailable'?L('文字でお読みください','Read the text instead','もじで よんでね'):'';
 return <div className="island-friendship" data-island-resident={id} data-resident-friendship={info.points} title={schedule} data-resident-topic={topic} data-resident-page={speakingChat?index+1:undefined} data-resident-page-count={speakingChat?turns.length:undefined} data-island-resident-voice-state={voice.state}>
  <div className="island-resident-speech">
   <blockquote aria-live="polite">{line}</blockquote>
   {((speakingChat&&turns.length>1)||(voiceEnabled&&profile&&turn)||onToggleVoice)&&<div className="island-resident-voice-tools">
    {speakingChat&&turns.length>1&&<div className="island-resident-pages" role="group" aria-label={L('会話を進める','Conversation pages','かいわを すすめる')}>
     <button type="button" data-island-resident-prev disabled={index===0} onClick={()=>go(index-1)} title={L('前の話','Previous','まえの はなし')} aria-label={L('前の話','Previous','まえの はなし')}>‹ {L('前へ','Back','まえへ')}</button>
     <span data-island-resident-page-progress aria-label={L('会話','Conversation','かいわ')+' '+(index+1)+' / '+turns.length}>{index+1}/{turns.length}</span>
     <button type="button" data-island-resident-next disabled={index+1>=turns.length} onClick={()=>go(index+1)} title={L('次の話','Next','つぎの はなし')} aria-label={L('次の話','Next','つぎの はなし')}>{L('次へ','Next','つぎへ')} ›</button>
    </div>}
    {voiceEnabled&&profile&&turn&&<button type="button" data-island-resident-replay onClick={replay} aria-label={L('もう一度聞く','Replay voice (Japanese)','もういちど きく')} title={L('もう一度聞く','Replay voice','もういちど きく')}>↻</button>}
    {onToggleVoice&&<button type="button" data-island-resident-mute onClick={()=>{stop();primeIslandResidentVoice();onToggleVoice();}} aria-pressed={voiceMuted} aria-label={L('住人の声を消音','Mute resident voices','じゅうにんの こえを けす')} title={L('住人の声','Resident voices','じゅうにんの こえ')}>{voiceMuted?<VolumeX size={17}/>:<Volume2 size={17}/>}</button>}
   </div>}
   {voiceEnabled&&<small className="island-resident-voice-status" role="status">{voiceLabel||" "}</small>}
  </div>
  <p className="island-friendship-notice" role="status">{notice}</p>
  <div className="island-resident-commands" role="group" aria-label={L('会話の選択肢','Conversation choices','かいわの せんたくし')}>
   <button type="button" data-resident-command="talk" aria-pressed={topic==='talk'} onClick={()=>choose('talk')}><MessageCircle size={16} aria-hidden/>{L('はなす','Chat','はなす')}</button>
   <button type="button" data-resident-command="request" aria-pressed={topic==='request'} onClick={()=>choose('request')}><ClipboardList size={16} aria-hidden/>{L('おねがいをきく','Hear a request','おねがいを きく')}{errand?.status==='offered'&&<span aria-hidden>!</span>}</button>
   <button type="button" data-resident-command="gift" aria-pressed={topic==='gift'} onClick={()=>choose('gift')}><Gift size={16} aria-hidden/>{L('おくりもの','Give a gift','おくりもの')}</button>
  </div>
  {topic==='talk'&&talkActions&&<div className="island-resident-turn" onClickCapture={event=>{if((event.target as HTMLElement).closest('button'))stop();}}>{talkActions}</div>}
  {topic==='request'&&<div className="island-resident-turn" onClickCapture={event=>{if((event.target as HTMLElement).closest('button'))stop();}}>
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
  {topic==='gift'&&<div className="island-resident-turn" onClickCapture={event=>{if((event.target as HTMLElement).closest('button'))stop();}}>
  <p data-island-resident-favorites>{L('好物','Favorites','すきな もの')}: {[...new Set(info.likes.map(itemName))].join('・')}</p>
  {info.giftedToday?<p data-resident-gifted>{L('きょうの贈り物はもう渡しました。','A gift has already been given today.','きょうは もう おくりものを わたしたよ。')}</p>:
   !choices.length?<p>{L('渡せるものを持っていません。','You have nothing you can give.','わたせる ものを もっていないよ。')}</p>:
   <ul className="island-list">{choices.map(item=><li key={item}><span>{itemName(item)} × {state.inventory[item]}{info.likes.includes(item)&&<small className="island-friendship-liked">{L('好物','Favorite','すきな もの')}</small>}</span>
    <button data-resident-gift={item} onClick={()=>onGift(item)} disabled={state.energy<=0} aria-label={L(itemName(item)+'を渡す','Give '+itemName(item),itemName(item)+'を わたす')}>{L('渡す','Give','わたす')} · 1</button></li>)}</ul>}
  {state.energy<=0&&!info.giftedToday&&choices.length>0&&<p>{L('問題を解くとエネルギーを補充できます。','Solve a problem to replenish energy.','もんだいを とくと エネルギーが ふえるよ。')}</p>}
  </div>}
 </div>;
}
