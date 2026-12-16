import {IslandFacilityMenu,IslandFacilityNotes} from './IslandFacilityMenu';
import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,Check,Coins,Timer,Utensils} from 'lucide-react';
import {getConditions,type IslandPoint,type IslandState} from './engine';
import {IslandCivicSeason} from './IslandCivicSeason';
import {limitMoveVector,movementCell,sweepFreeMovement} from './freeMovement';
import IslandStick from './IslandStick';
import {DISH_CATALOG} from './farmCatalog';
import {ISLAND_ALL_LUNCH_MENUS,LUNCH_HOURS,isLocalLunchMenu} from './islandLunchMenu';
import {LUNCH_COUNTER,LUNCH_ENTRY,LUNCH_TABLES,atLunchCounter,lunchMenu,lunchWalkable,reviewIslandLunch,type LunchCode,type LunchTicket} from './islandLunchActions';
import './islandLunchRoom.css';
import './islandDiningRoom.css';
import {IslandRetailRoom3d} from './IslandRetailRoom3d';
import {IslandDiningTheme} from './IslandDiningTheme';
import {diningDisplay} from './islandDiningDisplay';
const keys:Record<string,readonly [number,number]>={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]};
const notices:Record<LunchCode,readonly [string,string,string]>={
 served:['人数分を配膳しました。島コインを受け取りました。','Everyone was served. Your Island coins were added.','にんずうぶんを とどけたよ。しまコインを もらったよ。'],
 'too-far':['配膳台の隣まで歩いてください。','Walk beside the serving counter.','はいぜんだいの となりまで あるこう。'],
 closed:['営業時間外です。食事はそのままです。','The lunch room is closed. The meals are unchanged.','いまは しまっています。りょうりは そのままだよ。'],
 clock:['島の日付を確認できません。','The island date cannot be used right now.','いまは しまの ひづけを つかえないよ。'],
 already:['今日の給食は配膳済みです。','Today’s lunch has been served.','きょうの きゅうしょくは とどけたよ。'],
 stock:['人数分の献立がそろっていません。','The menu is not ready for everyone.','にんずうぶんの りょうりが そろっていないよ。'],
 'wallet-full':['これ以上コインを持てません。','There is no space for more coins.','これいじょう しまコインを もてないよ。'],
 stale:['島の記録か献立が変わりました。','The save or menu changed.','きろくか こんだてが かわったよ。'],
 'save-failed':['保存できなかったため、料理もコインもそのままです。','Could not save. Food and coins are unchanged.','ほぞん できなかったので、りょうりも コインも そのままです。'],
};
type Props={lowQuality?:boolean;sound:boolean;studyOpen:boolean;state:IslandState;lang:0|1|2;onServe:(p:IslandPoint,t:LunchTicket)=>LunchCode;onBack:()=>void};
export function IslandLunchRoom({state,lang,onServe,onBack,lowQuality,sound,studyOpen}:Props){

 const exitThroughDoor=useIslandIndoorDoor(LUNCH_ENTRY); const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [p,paint]=useState<IslandPoint>(LUNCH_ENTRY),pose=useRef<IslandPoint>(LUNCH_ENTRY);
 const stick=useRef({x:0,z:0}),pressed=useRef(new Set<string>()),[ticket,review]=useState<LunchTicket>(),[notice,status]=useState<keyof typeof notices>();
 const [selected,setSelected]=useState<number>();
 const stop=()=>{pressed.current.clear();stick.current={x:0,z:0};};
 const paused=Boolean(ticket)||studyOpen;
 useEffect(()=>{
  if(paused)return;
  let frame=0,last=performance.now();
  const release=(e:KeyboardEvent)=>{pressed.current.delete(e.code);};
  const down=(e:KeyboardEvent)=>{
   if(!Object.hasOwn(keys,e.code)||e.ctrlKey||e.metaKey||e.altKey||
      (e.target instanceof HTMLElement&&e.target.closest('select,input,textarea')))return;
   e.preventDefault();pressed.current.add(e.code);
  };
  const next=(now:number)=>{
   const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
   let x=0,z=0;
   for(const code of pressed.current){x+=keys[code][0];z+=keys[code][1];}
   const v=limitMoveVector(Math.sign(x)+stick.current.x,Math.sign(z)+stick.current.z);
   if(v.x||v.z){if(exitThroughDoor(pose.current,v.x*dt*3.3,v.z*dt*3.3))return;const moved=sweepFreeMovement(pose.current,v.x*dt*3.3,v.z*dt*3.3,lunchWalkable);
    if(moved.x!==pose.current.x||moved.z!==pose.current.z){pose.current=moved;paint(moved);}
   }
   frame=requestAnimationFrame(next);
  };
  window.addEventListener('keydown',down);window.addEventListener('keyup',release);window.addEventListener('blur',stop);
  document.addEventListener('visibilitychange',stop);frame=requestAnimationFrame(next);
  return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',release);window.removeEventListener('blur',stop);
   document.removeEventListener('visibilitychange',stop);cancelAnimationFrame(frame);stop();};
 },[paused]);
 const v=lunchMenu(state,selected),at=atLunchCounter(p),cell=movementCell(p),menu=v.menu;
 const foods=[menu.tray,menu.extra] as const,ready=foods.every(id=>state.inventory[id]>=menu.guests);
 const begin=()=>{
  const r=reviewIslandLunch(state,pose.current,v.index);if('code'in r){status(r.code);return;}
  stop();review(r.ticket);status(undefined);
 };
 return <section className="island-lunch" data-island-lunch data-lunch-pos={cell.x+','+cell.z}>
  <div className="lunch-room">
   <strong><Utensils size={18}/>{L('島の給食室','Island lunch room','しまの きゅうしょくしつ')}</strong>
   <IslandRetailRoom3d kind="lunch" point={p} owner={state} avatar={state.avatar} wear={state.wardrobe?.wear} look={state.clothesWardrobe?.wear} hair={state.salonStyle?.look} active={at?0:-1} progress={diningDisplay(v.open,v.served?1:0,v.index)} lowQuality={lowQuality} label={L('給食室の3D配膳台とテーブル','3D lunch counter and tables','きゅうしょくしつの 3D はいぜんだいと テーブル')}
    fallback={<svg viewBox="0 0 280 240" className="lunch-floor" role="img" aria-label={L('配膳台と給食のテーブルがある部屋','Room with serving counter and lunch tables','はいぜんだいと テーブルの ある へや')}>
    <rect width="280" height="240" rx="14" fill="#e9dcb3"/>
    {Array.from({length:42},(_,i)=><rect key={i} x={i%7*40+1} y={Math.floor(i/7)*40+1} width="38" height="38" rx="4" fill={i%2?'#dfcc9f':'#eddab2'}/>)}
    <path d="M15 13H265" stroke="#9da88b" strokeWidth="9" strokeLinecap="round"/>
    <rect x="122" y="202" width="36" height="36" rx="5" fill="#8ba49a"/>
    {LUNCH_TABLES.map((q,i)=><g key={q.x} transform={'translate('+(q.x*40+20)+' '+(q.z*40+20)+')'}>
     <ellipse cy="16" rx="19" ry="9" fill="#8b684d" opacity=".35"/>
     <path d="M-13-22v45M13-22v45" stroke={i?'#9b6d53':'#638d77'} strokeWidth="6" strokeLinecap="round"/>
     <rect x="-16" y="-17" width="32" height="34" rx="7" fill="#b48555"/>
     <rect x="-13" y="-14" width="26" height="28" rx="5" fill={i?'#f1d8a7':'#d7dcad'}/>
     <path d="M-9-3h18M-9 8h18" stroke="#af896b" strokeWidth="2" strokeLinecap="round"/>
     {v.served&&<><ellipse cy="-6" rx="7" ry="5" fill="#eaf1cd"/><ellipse cy="6" rx="7" ry="5" fill="#f7e4be"/><path d="M-3-6h6m-6 12h6" stroke="#839967" strokeWidth="2"/>
      {v.index===4&&<path d="M-4 5Q0 12 5 5L0 2Z" fill="#df7978" stroke="#547c52"/>}
      {v.index===5&&<ellipse cy="5" rx="5" ry="2.6" fill="#bf884e"/>}
     </>}
    </g>)}
    <g transform={'translate('+(LUNCH_COUNTER.x*40+20)+' '+(LUNCH_COUNTER.z*40+20)+')'}>
     <circle cy="-11" r="9" fill="#e8b98d"/><path d="M-9-14q9-11 18 0z" fill="#5a7464"/>
     <circle cx="-3" cy="-10" r="1" fill="#50423d"/><circle cx="3" cy="-10" r="1" fill="#50423d"/>
     <rect x="-19" y="-2" width="38" height="20" rx="5" fill="#8c7058"/><path d="M-15 2h30" stroke="#e6c594" strokeWidth="6" strokeLinecap="round"/>
     <path d="M-8 0h16" stroke="#fcf3d7" strokeWidth="3" strokeLinecap="round"/>
    </g>
    <g transform={'translate('+(p.x*40+20)+' '+(p.z*40+20)+')'} aria-hidden="true">
     <IslandIndoorMarker avatar={state.avatar} lang={lang} x={0} z={0}/>
    </g>
   </svg>}/>
   <IslandStick disabled={paused} label={L('給食室を歩く','Walk in the lunch room','きゅうしょくしつを あるく')} onVector={(x,z)=>{stick.current={x,z};}}/>
   <IslandDiningTheme kind="lunch" lang={lang} enabled={sound&&v.open&&!studyOpen}/>
  </div>
  <div className="lunch-content">
   <IslandFacilityNotes><p className="lunch-hours"><Timer size={16}/>{LUNCH_HOURS.open}:00–{LUNCH_HOURS.close}:00 · {v.open?L('営業中','Open','あいています'):L('営業時間外','Closed','しまっています')}</p></IslandFacilityNotes>
   {at&&v.open&&!paused&&<IslandCivicSeason kind="lunch" lang={lang} season={getConditions(state).season}/>}
   <IslandFacilityMenu status={<p role="status" className="lunch-status">{notice&&notices[notice][lang]}</p>} lang={lang} rows={[{id:'serve',label:L('献立を選んで配膳','Choose a menu and serve','こんだてを えらんで はいぜん')}]}>
    {()=><><div className="lunch-menu-tabs" role="group" aria-label={L('配膳する献立','Choose a lunch menu','はいぜんする こんだて')}>
     {v.choices.map((index,i)=><button type="button" key={index} data-lunch-menu={index} aria-pressed={index===v.index} disabled={v.served||Boolean(ticket)}
      onClick={()=>{setSelected(i===0?undefined:index);status(undefined);}}>{i===0?L('日替わり','Daily menu','ひがわり'):ISLAND_ALL_LUNCH_MENUS[index].title[lang]}</button>)}
   </div>
   {isLocalLunchMenu(v.index)&&<p className="lunch-local-note" data-lunch-local>{L('富里市の学校給食をヒントにした、島オリジナルの献立です。ゲーム内の食材と個数で作れます。','An island menu inspired by Tomisato’s school lunches. Use the game ingredients and portions.','とみさとの がっこうきゅうしょくを ヒントに した しまの こんだて。ゲームの ざいりょうで つくるよ。')}</p>}
   <h3>{menu.title[lang]} · {menu.guests} {L('人分','guests','にんぶん')}</h3>
   <p>{L('1人に、お盆と組み合わせる1品を1つずつ。人数と同じ数を用意しよう。','Each guest needs one tray and one addition. Prepare one of each per guest.','ひとりに おぼんと もう1ぴんを ひとつずつ。にんずうと おなじ かずを よういしよう。')}</p>
   <ul className="lunch-inventory">{foods.map(id=><li key={id}><span>{DISH_CATALOG[id].names[lang]}</span><strong>{v.served?L('配膳 '+menu.guests+' / '+menu.guests,'Served '+menu.guests+' / '+menu.guests,'とどけた '+menu.guests+' / '+menu.guests):L('手持ち '+state.inventory[id]+' / 必要 '+menu.guests,'Have '+state.inventory[id]+' / Need '+menu.guests,'もっている '+state.inventory[id]+' / いる かず '+menu.guests)}</strong></li>)}</ul>
   <p className="lunch-reward"><Coins size={16}/>{L('配膳のお礼','Serving reward','はいぜんの おれい')} {v.reward} {L('島コイン','Island coins','しまコイン')}</p>
   {v.served?<p data-lunch-served><Check size={17}/>{L('本日の給食を配膳しました','Today’s lunch was served','きょうの きゅうしょくを とどけたよ')}</p>:<>
    {!at&&<p>{L('配膳台の隣まで歩いてください。','Walk beside the serving counter.','はいぜんだいの となりまで あるこう。')}</p>}
    {!ready&&<p>{L('足りない料理は工作台の料理台などで作れます。','Use the cooking station and bakehouse for missing dishes.','たりない りょうりは りょうりだいなどで つくろう。')}</p>}
    {!ticket&&<button type="button" data-lunch-review disabled={!v.open||!at||!ready} onClick={begin}>{L('人数分の配膳を確認','Review all portions','にんずうぶんの かくにん')}</button>}
   </>}
   {ticket&&<div className="lunch-confirm">
    {foods.map(id=><p key={id}>{DISH_CATALOG[id].names[lang]} × {menu.guests}</p>)}
    <button type="button" data-lunch-confirm onClick={()=>{const r=onServe(pose.current,ticket);status(r);if(r!=='save-failed')review(undefined);}}>{L('この内容で配膳する','Confirm serving','この かずで はいぜん')}</button>
    <button type="button" data-lunch-cancel onClick={()=>{review(undefined);status(undefined);}}>{L('やめる','Cancel','やめる')}</button>
   </div>}</>}
   </IslandFacilityMenu>

   <button type="button" data-lunch-leave onClick={()=>{stop();onBack();}}><ArrowLeft size={16}/>{L('建物の外へ','Go outside','たてものの そとへ')}</button>
  </div>
 </section>;
}
