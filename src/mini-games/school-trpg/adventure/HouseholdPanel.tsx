import {lodgingOccupied} from './homeLodging';
import {RoomComfortView} from './RoomComfortView';
import {roomComfort,studyPlan,STUDY_FOCUS,COMFORT_REST_HOURS,ORDINARY_BED_HOURS} from './roomComfort';
import type {Adventure,Garden} from './state';
import type {Local,Send} from './ui';
import {householdSpots,HOUSEHOLD_BED,HOUSEHOLD_TABLE,STUDY_DESKS,STUDY_SHELF} from './household';
import {addressKey} from './world';
import {canEat} from './life';
import {propFor,cellXY} from './plot';

export function HouseholdPanel({s,home,walker,t,send}:{s:Adventure;home:Garden;walker:number|null;t:Local;send:Send}){
 const spots=householdSpots(home);
 const studyPresent=Object.values(home.roomSettings??{}).some(r=>r.purpose==='study')||home.plot?.some(stack=>{const id=propFor(stack.at(-1)??-1)?.id??-1;return STUDY_DESKS.has(id)||id===STUDY_SHELF;});
 const diningPresent=Object.values(home.roomSettings??{}).some(r=>r.purpose==='dining');
 const storedRations=home.pantry?.ration??0;
 const legacyPresent=home.plot?.some(stack=>[HOUSEHOLD_BED,HOUSEHOLD_TABLE].includes(propFor(stack.at(-1)??-1)?.id??-1));
 if(!spots.length&&!studyPresent&&!legacyPresent&&!diningPresent)return null;
 const here=spots.filter(p=>p.cell===walker);
 return <div data-household-life="" style={{border:'1px solid #afaa72',borderRadius:8,padding:'8px',margin:'6px 0',background:'rgba(80,65,32,.14)'}}>
 <strong>{t(['住まいでの暮らし','Household life','すまいでの くらし'])}</strong>
 {legacyPresent&&<small style={{display:'block'}}>{t(['屋根と出入りできる扉のある部屋で、家具のそばまで歩こう。寝台は居間か客室、食卓には居間か食堂と椅子が必要です。','Walk beside a furnishing in a roofed, accessible room. A bed needs a living or guest room; a table needs a living or dining room and a seat.','やねと とびらの ある へやで、かぐの そばまで あるこう。ベッドは いまか きゃくしつ、しょくたくは いまか しょくどうと いすが ひつようだよ。'])}</small>}
 {!spots.length&&legacyPresent?<small data-household-blocked="" style={{display:'block'}}>{t(['利用できる家具がありません。部屋の用途・床の高さ・入口・椅子を確認しよう。','No usable furniture yet. Check the room purpose, floor levels, entrance and seating.','まだ つかえないよ。へやの つかいみち、ゆかの たかさ、とびら、いすを たしかめよう。'])}</small>:null}
 {studyPresent&&<small style={{display:'block'}} data-study-help="">{t(['書斎：屋根・入口・書見台または読書台・歩いて届く本棚が必要。扉を閉めて明るい間に読書すると集中が回復します。床材で短時間になります。','Study: a roof, entrance, lectern or reading stand and accessible bookcase. Close the door; read while illuminated to recover Focus. Finished flooring saves time.','しょさい：やね・いりぐち・しょけんだい または どくしょだい と あるいて とどく ほんだな。とびらを しめて あかるい あいだに ほんを よむと しゅうちゅうが もどるよ。ゆかざいで はやく なるよ。'])}</small>}
 {studyPresent&&!spots.some(p=>p.service==='study')&&<small data-study-blocked="" style={{display:'block'}}>{t(['書斎の用途・書見台（または読書台）・本棚・通路を確認しよう。','Check the study room purpose, reading desk, bookcase and walking route.','しょさいの つかいみち・しょけんだい・ほんだな・つうろを たしかめよう。'])}</small>}
 {diningPresent&&<small data-dining-help="" style={{display:'block'}}>{t(['食堂：屋根・入口・食卓・椅子・歩いて届く収納棚があれば、手持ちの弁当がなくても保管庫の弁当を食べられます。','Dining room: a roof, entrance, table, seat and accessible pantry cabinet let you serve stored rations even when your bag is empty.','しょくどう：やね・いりぐち・しょくたく・いす・あるいて とどく たなが あれば、てもとに なくても しまった べんとうを たべられるよ。'])}</small>}
 {diningPresent&&<small data-dining-stock={storedRations} style={{display:'block'}}>{t(['保管した弁当','Stored rations','しまった べんとう'])} · {storedRations}</small>}
 {diningPresent&&!spots.some(p=>p.service==='pantry-meal')&&<small data-dining-blocked="" style={{display:'block'}}>{t(['食堂の入口、食卓と椅子、収納棚までの通路を確認しよう。','Check the dining-room entrance, table, seat and path to the cabinet.','しょくどうの いりぐち・しょくたく・いす・たなへの みちを たしかめよう。'])}</small>}
 {walker===null?<small>{t(['試し歩きで利用できます。','Available during test walk.','ためしあるきで つかえるよ。'])}</small>:!here.length?<small>{t(['家具の使える場所に移動しよう。','Move to a usable spot beside the furniture.','かぐの そばに いこう。'])}</small>:null}
 {!!spots.length&&<small style={{display:'block'}}>{t(['利用位置（黄色）','Usable plots (yellow)','つかえる マス（きいろ）'])} · {Array.from(new Set(spots.map(p=>{const {x,y}=cellXY(p.cell);return (x+1)+','+(y+1)}))).join(' / ')}</small>}
 <div className="sa-inline">
 {here.map(p=>{const comfort=roomComfort(home,p,s.time);
 if(p.service==='study'){
  const plan=studyPlan(s,home,p);
  const reason={
   ready:t(['学習問題の成績やひらめきは増えません。','No quiz progress or Inspiration is awarded.','もんだいの せいせきや ひらめきは ふえないよ。']),
   door:t(['書斎の扉をすべて閉めよう。','Close all the study doors.','しょさいの とびらを ぜんぶ しめよう。']),
   light:t(['読書時間中ずっと明るさが必要です。照明を置くか昼間に読もう。','Light is needed for the whole session. Add a lamp or read by daylight.','ほんを よむ あいだは ずっと あかりが ひつようだよ。あかりを おくか ひるに よもう。']),
   full:t(['集中は満タンです。','Focus is already full.','しゅうちゅうは まんたんだよ。']),
   hungry:t(['空腹です。食事してから読書しよう。','Eat before reading.','おなかが すいているよ。たべてから よもう。']),
   away:t(['町の住まいで利用できます。','Available at your town home.','まちの すまいで つかえるよ。'])
  }[plan.block];
  return <div key={p.service+'-'+p.furniture} style={{minWidth:0,flex:'1 1 220px'}}>
   <button type="button" data-household-service="study" data-study-focus={plan.gain} data-study-hours={plan.hours} disabled={plan.block!=='ready'}
    onClick={()=>send({type:'household',service:p.service,cell:p.cell,room:p.room,furniture:p.furniture,town:addressKey(s.location),revision:s.revision})}>
    {p.name&&p.name+' · '}{t(['書斎で読書する','Read in the study','しょさいで ほんを よむ'])} · {plan.hours}h · {t(['集中','Focus','しゅうちゅう'])} +{plan.gain} {plan.gain!==STUDY_FOCUS?'('+t(['基本','Base','きほん'])+' '+STUDY_FOCUS+')':''}
   </button>
   <small data-study-status={plan.block} style={{display:'block'}}>{reason}</small>
   <RoomComfortView comfort={comfort} study t={t}/>
  </div>;
 }
 if(p.service==='pantry-meal')return <div key={p.service+'-'+p.furniture} style={{minWidth:0,flex:'1 1 220px'}}>
  <button type="button" data-household-service="pantry-meal" disabled={storedRations<=0||!canEat(s)||!!(s.delve||s.surfaceTrip||s.landmarkTrail||s.ecologyTrail||s.travelerTrail||s.shelterTrail||s.journey.expedition)||s.hp<=0}
   onClick={()=>send({type:'household',service:'pantry-meal',cell:p.cell,room:p.room,furniture:p.furniture,town:addressKey(s.location),revision:s.revision})}>
   {p.name&&p.name+' · '}{t(['保管庫の弁当で食事','Serve a stored ration','しまった べんとうで しょくじ'])} · −1 ({storedRations}) · 1h
  </button>
  <small style={{display:'block'}}>{storedRations>0?t(['手持ちの弁当は消費しません。食卓と同じ回復です。','Uses home stock, not your bag. Same recovery as table meals.','てもとの べんとうは へらないよ。ふつうの しょくたくと おなじ かいふくだよ。']):t(['先に保管庫へ弁当を預けよう。','Store rations in your pantry first.','さきに べんとうを あずけよう。'])}</small>
  {/* The ordinary meal at this same table already shows its room comfort. */}
 </div>;
 return <div key={p.service+'-'+p.furniture} style={{minWidth:0,flex:'1 1 220px'}}><button type="button" data-household-service={p.service}
 disabled={p.service==='meal'&&(!s.goods.ration||!canEat(s))||p.service==='sleep'&&lodgingOccupied(home,s.time,p.furniture)}
 onClick={()=>send({type:'household',service:p.service,cell:p.cell,room:p.room,furniture:p.furniture,town:addressKey(s.location),revision:s.revision})}>
 {p.name&&p.name+' · '}{p.service==='sleep'?t(['寝台で休む','Rest in bed','ベッドで やすむ'])+' · '+(comfort.cozy?COMFORT_REST_HOURS:ORDINARY_BED_HOURS)+'h':t(['食卓で食事','Dine at table','しょくたくで たべる'])+' · '+t(['弁当','Ration','べんとう'])+' −1 ('+s.goods.ration+') · 1h'}
 </button>{p.service==='sleep'&&lodgingOccupied(home,s.time,p.furniture)&&<small style={{display:'block'}}>{t(['旅人が宿泊中','Occupied by traveler','たびびとが とまっているよ'])}</small>}<RoomComfortView comfort={comfort} t={t}/></div>})}
 </div>
 {legacyPresent&&<small>{t(['寝台：全回復・疲労0・通常休息より2時間短縮。食卓：宿と同じ回復、HP+10／集中+6／疲労−5。','Bed: full recovery, fatigue cleared, two hours faster than ordinary rest. Table: inn meal recovery, HP+10 / Focus+6 / Fatigue−5.','ベッド：ぜんかいふく、ひろう0、2じかん はやい。しょくたく：HP+10／しゅうちゅう+6／ひろう−5。'])}</small>}
 </div>
}
