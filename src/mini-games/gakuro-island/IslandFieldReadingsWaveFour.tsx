import {useState} from 'react';
import {getConditions,type IslandState} from './engine';
import {GARDEN_SHRUBS,GARDEN_SPECIES} from './flowerGardenData';
import {libraryView} from './islandLibraryActions';
import {LIBRARY_BOOKS,LIBRARY_HOURS} from './islandLibraryData';
import {FRUIT} from './orchardData';
import {POST_OFFICE_HOURS} from './residentMail';
import type {FIELD_TOOL_WAVE_FOUR} from './islandFieldToolCatalog';
import {readBloomClock,readFestivalDial,readFruitGauge,readMailFlag,readPocketGauge} from './islandFieldSurveyWaveFour';

const STOCK=['wood','stone','shell','flower','apple','pear','peach','orange'] as const;
type Props={id:keyof typeof FIELD_TOOL_WAVE_FOUR;state:IslandState;lang:0|1|2;itemName:(id:string)=>string};
export function IslandFieldReadingsWaveFour({id,state,lang,itemName}:Props){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [item,setItem]=useState<typeof STOCK[number]>('wood');
 const days=(n:number)=>L(`あと ${n} 日`,`${n} day(s) left`,`あと ${n} にち`);
 const hours=(h:{open:number;close:number})=>`${h.open}:00–${h.close}:00`;
 if(id==='fieldMailFlag'){
  const read=readMailFlag(state);
  return <><p>{L('未読の返信','Unread replies','まだ よんでいない へんじ')}: {read.newReplies}</p>
   {read.nextReplyDay!==null&&<p>{L('次の返信予定','Next reply expected','つぎの へんじ よてい')}: {days(read.nextReplyDay-getConditions(state).day)}</p>}
   <small>{L('返信はポストや郵便局で読みます。','Read replies at the mailbox or post office.','へんじは ポストか ゆうびんきょくで よもう。')} {L('郵便局','Post office','ゆうびんきょく')} {hours(POST_OFFICE_HOURS)} · {read.postOpen?L('営業中','Open','あいている'):L('営業時間外','Closed','しまっている')}</small></>;
 }
 if(id==='fieldFestivalDial'){
  const {month,events}=readFestivalDial(state);
  return <><p>{L(`${month}月の開催中のお祭り`,`Live public festivals in month ${month}`,`${month}がつの いまの おまつり`)}</p>
   {events.length?<ul>{events.map(({event,stamped})=><li key={event.id}>{event.icon} {event.name[lang]}{stamped?' ✓':''}</li>)}</ul>:<p>{L('今は開催中のお祭りがありません。','No public festival is live right now.','いまは おまつりが ないよ。')}</p>}
   <small>{L('住人主催の催しは、お祭りカレンダーで確認できます。','Check the full festival calendar for resident-hosted events.','じゅうみんの もよおしは おまつりカレンダーで みよう。')}</small></>;
 }
 if(id==='fieldBloomLens'){
  const r=readBloomClock(state);
  const statuses={bloomed:L('開花中','Blooming','さいている'),water:L('最初の水やりが必要','Needs first watering','さいしょの みずやりが ひつよう'),season:L('花の季節を待つ','Waiting for bloom season','はなの きせつまで まつ'),growing:L('成長中','Growing','そだっている')};
  return <><p>{L('空き鉢','Empty pots','あいている はち')}: {r.total-r.pots.length}/{r.total}</p>
   <ul>{r.pots.map(p=><li key={p.index}>{p.index}. {p.shrub?GARDEN_SHRUBS[p.shrub].label[lang]:p.flower?GARDEN_SPECIES[p.flower][lang]:''} · {statuses[p.stage]}{p.stage==='growing'?' · '+days(p.days):''}</li>)}</ul><small>{L('案内所から見に行けます。','Visit through the guide hall.','あんないじょから みに いけるよ。')}</small></>;
 }
 if(id==='fieldFruitGauge'){
  const r=readFruitGauge(state);
  return <><p>{L('収穫できる木','Trees ready to harvest','しゅうかく できる き')}: {r.trees.filter(t=>t.stage==='ripe').length} · {L('空き区画','Empty plots','あいている ばしょ')}: {r.total-r.trees.length}</p>
   <ul>{r.trees.map(t=><li key={t.index}>{t.index}. {FRUIT[t.fruit].names[lang]} · {t.stage==='ripe'?L('収穫できます','Ready to pick','しゅうかく できる'):t.stage==='growing'?days(t.days):t.waterToday?L('今日、水やりできます','Can water today','きょう、みずやり できる'):L('今日は水やり済み','Watered today','きょうは みずやり ずみ')}</li>)}</ul><small>{L('案内所から見に行けます。','Visit through the guide hall.','あんないじょから みに いけるよ。')}</small></>;
 }
 if(id==='fieldLibrarySleeve'){
  const v=libraryView(state);
  return <><p>{L('借りている本','Books on loan','かりている ほん')}: {v.loans.length} · {L('貸出時間','Borrowing hours','かりられる じかん')} {hours(LIBRARY_HOURS)}</p>
   <ul>{v.loans.map(loan=><li key={loan.id}>{LIBRARY_BOOKS[loan.id].name[lang]} · {L('しおり','Bookmark','しおり')} {loan.page+1}/3 · {loan.overdue?L('返却期限を過ぎています','Overdue','かえす ひを すぎています'):loan.due===v.day?L('今日が返却期限','Due today','きょうまでに かえそう'):days(loan.due-v.day)}</li>)}</ul>
   <small>{L('本は図書室のカウンターで返せます。','Return books at the library desk.','ほんは としょしつの カウンターで かえそう。')}</small></>;
 }
 const v=readPocketGauge(state,item);
 return <><label>{L('素材・果物','Material or fruit','そざい・くだもの')} <select value={item} onChange={e=>setItem(e.target.value as typeof item)}>{STOCK.map(key=><option key={key} value={key}>{itemName(key)}</option>)}</select></label>
  <p>{L('持っている数','Carried','もっている かず')}: {v.count}/{v.limit} · {L('あと持てる数','Space remaining','あと もてる かず')}: {v.remaining}</p>
  <small>{L('種類ごとの上限です。','The limit applies per item type.','しゅるい ごとの じょうげんだよ。')}</small></>;
}
