import {useState} from 'react';
import type {IslandState} from './engine';
import {hotelRound,type HotelCommand,type HotelResult} from './islandHotelActions';
import {HOTEL_GOODS,HOTEL_GOODS_IDS,HOTEL_GUESTS,HOTEL_STAFF,HOTEL_STAFF_IDS,HOTEL_THEMES,HOTEL_THEME_IDS,HOTEL_UPGRADE,islandHotelRating} from './islandHotelData';
import './islandHotel.css';

export function IslandHotel({state,lang,paused,onAction}:{state:IslandState;lang:0|1|2;paused:boolean;onAction:(key:string,command:HotelCommand)=>HotelResult}){
 const [tab,T]=useState(0),[notice,N]=useState<HotelResult>(),[confirm,C]=useState(false);
 const L=(ja:string,en:string,kana:string)=>[ja,en,kana][lang];
 const {ledger:h,key,open,guests}=hotelRound(state);
 const enabled=open&&!paused;
 const run=(cmd:HotelCommand)=>{if(enabled){const result=onAction(key,cmd);N(result);if(result==='done')C(false);}};
 const tabs=[L('客室・受付','Rooms & arrivals','へや・うけつけ'),L('スタッフ','Staff','スタッフ'),L('名産・増築','Souvenirs & expansion','めいさん・ぞうちく')];
 const results:Record<HotelResult,string>={
  done:L('島の記録に保存しました。','Saved in the island record.','しまの きろくに ほぞんしたよ。'),
  closed:L('受付は7:00～22:00です。','Reception opens from 07:00 to 22:00.','うけつけは 7じから 22じまで。'),
  unavailable:L('ここからは操作できません。','This action is unavailable here.','ここからは できないよ。'),
  stale:L('記録が変わりました。開き直してください。','Records changed. Reopen the hotel.','きろくが かわったよ。ひらきなおしてね。'),
  duplicate:L('すでに済んでいます。','Already done.','もう すんでいるよ。'),
  occupied:L('宿泊中の客室です。','The room is occupied.','おきゃくさんが とまっているよ。'),
  requirements:L('まだ条件を満たしていません。','Requirements are not met yet.','まだ じょうけんを みたしていないよ。'),
  'not-enough':L('持ち物か島コインが足りません。','Not enough items or island coins.','もちものか しまコインが たりないよ。'),
  'save-failed':L('保存できませんでした。報酬・持ち物は変わっていません。','Could not save. Rewards and inventory are unchanged.','ほぞんできなかったよ。ほうしゅうや もちものは そのままだよ。'),
 };
 const canExpand=h.guests>=HOTEL_UPGRADE.minStays&&islandHotelRating(h)>=HOTEL_UPGRADE.minStars&&state.coins>=HOTEL_UPGRADE.coins&&state.inventory.wood>=HOTEL_UPGRADE.wood&&state.inventory.stone>=HOTEL_UPGRADE.stone;
 return <details className="island-hotel" data-island-hotel data-hotel-rooms={h.rooms.length}>
  <summary><b>{L('凪の岬ホテル','Stillwater Cape Hotel','なぎの みさき ホテル')}</b><span>{h.rooms.length} {L('室','rooms','しつ')} ・ ★ {h.guests?islandHotelRating(h).toFixed(1):'—'}</span></summary>
  <div className="island-hotel-body">
   <p>{L('お客さまの希望に合った客室とスタッフを用意しよう。','Match rooms and staff to your visitors.','おきゃくさんの きぼうに あう へやと スタッフを よういしよう。')}</p>
   <nav aria-label={L('ホテルの操作','Hotel sections','ホテルの そうさ')}>{tabs.map((label,i)=><button key={i} type="button" data-hotel-tab={i} aria-pressed={i===tab} onClick={()=>{T(i);N(undefined);C(false);}}>{label}</button>)}</nav>
   {!open&&<p>{results.closed}</p>}
   {notice&&<p data-hotel-result={notice} role="status">{results[notice]}</p>}
   {tab===0&&<>
    <div className="island-hotel-rooms">{h.rooms.map((theme,room)=>{
      const occupant=h.stays.find(stay=>stay.room===room),info=HOTEL_THEMES[theme];
      return <div className="island-hotel-card" key={room}>
       <div className="island-hotel-template" style={{backgroundColor:info.color}} aria-hidden="true"><span>{info.icon}</span> ▰</div>
       <label>{L('客室','Room','へや')} {room+1}
        <select value={theme} data-hotel-theme={room} disabled={!enabled||!!occupant} onChange={e=>run({kind:'theme',room,theme:e.target.value as typeof theme})}>{HOTEL_THEME_IDS.map(id=><option key={id} value={id}>{HOTEL_THEMES[id].label[lang]}</option>)}</select>
       </label>
       {occupant&&<p data-hotel-stay={occupant.guest}>{HOTEL_GUESTS[occupant.guest].name[lang]} · ★ {occupant.stars}/5 · +{occupant.reward}</p>}
      </div>;
    })}</div>
    <ul className="island-hotel-guests">{guests.map(i=>{
     const g=HOTEL_GUESTS[i],stayed=h.stays.some(s=>s.guest===i);
     return <li key={i}><b>{g.name[lang]}</b><p>{g.clue[lang]}</p>
      {!stayed?h.rooms.map((_,room)=><button key={room} type="button" data-hotel-host={i+':'+room} disabled={!enabled||h.stays.some(s=>s.room===room)} onClick={()=>run({kind:'host',guest:i,room})}>{L('客室へ案内','Check into room','へやに あんない')} {room+1}</button>):<small>{L('案内済み','Checked in','あんないずみ')}</small>}
     </li>;
    })}</ul>
   </>}
   {tab===1&&<div className="island-hotel-staff">
    <p>{L('観光係は島巡り、サービス係はゆったり過ごしたいお客さまに合います。','Guides suit explorers; guest-services staff help visitors who want to unwind.','あんないは しまめぐり、サービスは ひとやすみに ぴったり。')}</p>
    {HOTEL_STAFF_IDS.map(id=><button key={id} type="button" data-hotel-staff={id} aria-pressed={h.staff===id} disabled={!enabled} onClick={()=>run({kind:'staff',staff:id})}>{HOTEL_STAFF[id].icon} {HOTEL_STAFF[id].label[lang]}</button>)}
   </div>}
   {tab===2&&<>
    <h3>{L('名産の出荷','Ship local goods','めいさんを おくる')}</h3>
    <p>{L('お迎えした日に、持ち物から1品を出荷できます。','Ship one item on a day you host a visitor.','おきゃくさんが きたひに、もちものから 1つ おくれるよ。')}</p>
    <div className="island-hotel-staff">{HOTEL_GOODS_IDS.map(id=><button key={id} type="button" data-hotel-ship={id} disabled={!enabled||!h.stays.length||h.shipped||state.inventory[id]<1} onClick={()=>run({kind:'ship',item:id})}>{HOTEL_GOODS[id].label[lang]} ({state.inventory[id]}) · +{HOTEL_GOODS[id].reward}</button>)}</div>
    <h3>{L('ホテル増築','Hotel expansion','ホテルの ぞうちく')}</h3>
    {h.rooms.length>1?<p>{L('2室に増築済み','Expanded to two rooms','2しつに ぞうちくずみ')}</p>:<>
     <p>{L('お客さま2人・平均★4以上、島コイン130・木材4・石3で2室目を増築。','Host two guests, average ★4 or above, then spend 130 coins, 4 wood and 3 stone for a second room.','ふたり・へいきん ★4いじょう。130コイン・もくざい4・いし3で 2つめの へやを つくるよ。')}</p>
     {!confirm?<button type="button" data-hotel-expand disabled={!enabled||!canExpand} onClick={()=>C(true)}>{L('増築する','Expand','ぞうちくする')}</button>:<div>
      <button type="button" data-hotel-confirm disabled={!enabled||!canExpand} onClick={()=>run({kind:'expand'})}>{L('費用を払って増築','Pay and build','はらって つくる')}</button>
      <button type="button" onClick={()=>C(false)}>{L('やめる','Cancel','やめる')}</button>
     </div>}
    </>}
   </>}
   <footer>{L('宿泊客','Guests hosted','きた おきゃくさん')} {h.guests} ・ {L('出荷','Shipments','おくった かず')} {h.shipments}</footer>
  </div>
 </details>;
}
