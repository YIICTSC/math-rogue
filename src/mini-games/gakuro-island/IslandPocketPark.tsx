import {IslandHotelSightseeingPanel,IslandHotelSightseeingPin,useHotelParkSightseeing} from './IslandHotelSightseeingView';
import type {HotelSightseeingPlan} from './islandHotelSightseeing';
import {IslandHotelParkGuest,IslandHotelParkPin} from './IslandHotelParkGuest';
import {HOTEL_PARK_MEETING,type HotelParkResult,type ParkTourGuest} from './islandHotelParkTour';
import {HOTEL_WALKERS} from './islandHotelTourists';
import {IslandTownOuting,OutingMarker,outingColor,type OutingAction} from './IslandTownOuting';
import {townOuting} from './islandTownOutingActions';
import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,Check,Clock3,Leaf,Recycle} from 'lucide-react';
import {getConditions,type IslandPoint,type IslandState} from './engine';
import {CivicStaffMarker,IslandCivicSeason} from './IslandCivicSeason';
import {IslandDiningTheme} from './IslandDiningTheme';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import {IslandRetailRoom3d} from './IslandRetailRoom3d';
import IslandStick from './IslandStick';
import {limitMoveVector,movementCell,sweepFreeMovement} from './freeMovement';
import {PARK_ENTRY,PARK_STATION,nearParkSite,parkPlan,parkWalkable,type ParkAction,type ParkCode} from './islandParkActions';
import {PARK_FACILITY,PARK_BINS,PARK_HOURS,PARK_ITEMS,PARK_LITTER,PARK_NAMES,type ParkLitter} from './islandParkData';
import './islandPocketPark.css';

const keys:Record<string,readonly [number,number]>={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]};
const messages:Record<ParkCode,readonly[string,string,string]>={
 picked:['拾ったものをお片付け台へ持っていこう。','Take the item to the sorting station.','ひろった ものを おかたづけだいへ もっていこう。'],
 sorted:['分別できました。','Item sorted.','わけられたよ。'],
 finished:['今日の公園をきれいにしました！','You cleaned up the park today!','きょうの こうえんを きれいに したよ！'],
 closed:['公園のお片付けは受付時間内にできます。','Cleanup is available during park hours.','おかたづけは、あいている じかんに できるよ。'],
 far:['拾う場所か、お片付け台まで歩いてね。','Walk to the item or the sorting station.','ひろう ばしょか おかたづけだいまで あるいてね。'],
 already:['もう記録しています。','This item is already recorded.','もう きろく したよ。'],
 wrong:['違う箱みたい。ものの名前と箱の印を見比べよう。','Try a different bin. Match its label to the item.','べつの はこみたい。ものの なまえと はこの しるしを くらべよう。'],
 missing:['先に拾ってから持ってきてね。','Pick up the item before sorting it.','さきに ひろってから もってきてね。'],
 clock:['島の日付が戻ったため、記録は変えていません。','The island date went back. Records are unchanged.','しまの ひづけが もどったので、きろくは そのまま。'],
 stale:['記録が別のタブで変わりました。島を開き直してね。','Another tab changed this record. Reopen the island.','きろくが かわったよ。しまを ひらきなおしてね。'],
 'save-failed':['保存できなかったので、記録は変わっていません。','Could not save, so your record has not changed.','ほぞんできなかったので、きろくは そのまま だよ。'],
 unavailable:['ここではお片付けできません。','Cleanup is not available here.','ここでは おかたづけ できないよ。'],
};
function ItemDrawing({item}:{item:ParkLitter}){
 if(item==='paper')return <><path d="M-11-6 9-10l4 14-23 5z" fill="#fff2c5" stroke="#96794c" strokeWidth="2"/><path d="M-3-3h9M-2 1h6" stroke="#9c8257" strokeWidth="1.5"/></>;
 if(item==='can')return <><rect x="-8" y="-10" width="16" height="19" rx="4" fill="#ec8c5d" stroke="#825844" strokeWidth="2"/><ellipse cy="-9" rx="6.7" ry="2.6" fill="#f6d2af"/><path d="M-5-1h10M-5 4h9" stroke="#ffddba" strokeWidth="1.4"/></>;
 return <><path d="M-4-11h8v4L8-2v9q0 3-4 3h-8q-4 0-4-3V-2l4-5z" fill="#9bcad0" stroke="#4f7882" strokeWidth="2"/><path d="M-4-13h8M-6 3H6" stroke="#3e7782" strokeWidth="2"/></>;
}
export function IslandPocketPark({state,lang,paused,lowQuality,sound,onAction,onOuting,onBack,hotelGuest,onHotelVisit,hotelSightseeing}:{state:IslandState;lang:0|1|2;paused:boolean;lowQuality:boolean;sound:boolean;onAction:(p:IslandPoint,a:ParkAction)=>ParkCode;onOuting:OutingAction;onBack:()=>void;hotelSightseeing?:HotelSightseeingPlan;hotelGuest?:ParkTourGuest;onHotelVisit?:(p:IslandPoint)=>HotelParkResult}){

 const exitThroughDoor=useIslandIndoorDoor(PARK_ENTRY); const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang],v=parkPlan(state);
 const [p,setP]=useState<IslandPoint>(PARK_ENTRY),pos=useRef<IslandPoint>(PARK_ENTRY);
 const [sort,setSort]=useState<ParkLitter>(),[notice,setNotice]=useState<ParkCode>();
 const stick=useRef({x:0,z:0}),pressed=useRef(new Set<string>());
 const freeze=paused||Boolean(sort),cell=movementCell(p);
 const sightseer=useHotelParkSightseeing(state,hotelGuest===undefined?hotelSightseeing:undefined,freeze);
 const near=v.spots.find(t=>!v.picked.includes(t.id)&&nearParkSite(p,t)),station=nearParkSite(p,PARK_STATION);
 const carrying=v.picked.filter(id=>!v.sorted.includes(id)),ready=v.open&&!v.blocked&&!paused;
 const stop=()=>{pressed.current.clear();stick.current={x:0,z:0};};
 useEffect(()=>{
  if(freeze){stop();return;}
  let frame=0,last=performance.now();
  const down=(e:KeyboardEvent)=>{if(!Object.hasOwn(keys,e.code)||e.altKey||e.metaKey||e.ctrlKey)return;e.preventDefault();pressed.current.add(e.code);};
  const up=(e:KeyboardEvent)=>{pressed.current.delete(e.code);};
  const tick=(t:number)=>{
   const dt=Math.min(.05,Math.max(0,(t-last)/1000));last=t;
   let x=0,z=0;for(const k of pressed.current){x+=keys[k][0];z+=keys[k][1];}
   const w=limitMoveVector(Math.sign(x)+stick.current.x,Math.sign(z)+stick.current.z);
   if(w.x||w.z){if(exitThroughDoor(pos.current,w.x*dt*3.55,w.z*dt*3.55))return;const q=sweepFreeMovement(pos.current,w.x*dt*3.55,w.z*dt*3.55,parkWalkable);if(q.x!==pos.current.x||q.z!==pos.current.z){pos.current=q;setP(q);}}
   frame=requestAnimationFrame(tick);
  };
  frame=requestAnimationFrame(tick);window.addEventListener('keydown',down);window.addEventListener('keyup',up);
  window.addEventListener('blur',stop);document.addEventListener('visibilitychange',stop);
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);
   window.removeEventListener('blur',stop);document.removeEventListener('visibilitychange',stop);stop();};
 },[freeze]);
 const act=(a:ParkAction)=>{const r=onAction(pos.current,a);setNotice(r);if(r==='sorted'||r==='finished')setSort(undefined);};
 const outing=!sort?townOuting(state,PARK_FACILITY):undefined;
 return <section className="island-pocket-park" data-island-pocket-park data-park-pose={p.x.toFixed(3)+','+p.z.toFixed(3)} data-park-position={cell.x+','+cell.z}>
  <div className="island-park-stage">
   <strong><Leaf size={17}/>{PARK_NAMES[lang]}</strong>
   <IslandRetailRoom3d kind="park" owner={state} avatar={state.avatar} point={p} wear={state.wardrobe?.wear} look={state.clothesWardrobe?.wear} hair={state.salonStyle?.look} lowQuality={lowQuality}
    hotelVisitor={hotelGuest===undefined?sightseer?.pose:{id:HOTEL_WALKERS[hotelGuest],position:HOTEL_PARK_MEETING,heading:0}}
    outing={outing?.open&&outing.spot?{point:outing.spot.point,color:outingColor(outing),kind:outing.idea,step:outing.count}:undefined}
    staffVisible={v.open} active={ready&&station?0:-1} progress={v.pattern*8+PARK_LITTER.reduce((mask,id,i)=>mask+(v.picked.includes(id)?1<<i:0),0)}
    label={L('池とお片付け台のある3D公園','3D park with a pond and sorting station','いけと おかたづけだいの ある 3Dこうえん')} fallback={
   <svg viewBox="0 0 432 288" role="img" aria-label={L('池とお片付け台のある公園の地図','Park map with a pond and sorting station','いけと おかたづけだいの ある こうえんの ちず')}>
    <rect width="432" height="288" rx="14" fill="#528357"/>
    {Array.from({length:54},(_,i)=><rect key={i} x={i%9*48+1} y={Math.floor(i/9)*48+1} width="46" height="46" rx="3" fill={(i+Math.floor(i/9))%2?'#aacc80':'#b7d189'}/>)}
    <path d="M216 279V71M44 173H391" fill="none" stroke="#ded1a3" strokeWidth="23" strokeLinecap="round"/>
    <path d="M216 279V71M44 173H391" fill="none" stroke="#ede1b1" strokeWidth="17" strokeLinecap="round"/>
    <path d="M56 65q0-27 35-24 40 0 47 28 3 25-35 27-5 37-27 31-34-9-20-62z" fill="#6babaa" stroke="#d7db9d" strokeWidth="4"/>
    <path d="M70 74q19-5 32 0m-34 18q16-5 27 0m-8-28q18-5 31 0" stroke="#b0d8c5" fill="none" strokeWidth="3" strokeLinecap="round"/>
    {[28,317,393].map((x,i)=><g key={x} transform={'translate('+x+' '+(i<1?33:58)+')'}><ellipse cx="2" cy="16" rx="15" ry="7" fill="#5d8060" opacity=".42"/><path d="M0 12V-4" stroke="#795d46" strokeWidth="6" strokeLinecap="round"/><circle cy="-9" r="15" fill="#699255"/><circle cx="-7" cy="-15" r="10" fill="#7ba45c"/><circle cx="7" cy="-15" r="9" fill="#8ab46a"/></g>)}
    <g transform="translate(216 72)"><rect x="-46" y="-25" width="92" height="49" rx="9" fill="#6d6b47"/>
     {[['#5b8c60','P'],['#d89365','C'],['#6aa4a1','B']].map(([color,label],i)=><g key={label} transform={`translate(${(i-1)*28} 0)`}><rect x="-11" y="-13" width="22" height="29" rx="4" fill={color}/><path d="M-11-10h22" stroke="#ffebc4" strokeWidth="3"/><text y="9" textAnchor="middle" fill="#fff4de" fontSize="12" fontWeight="bold">{lang===1?label:(lang===0?['紙','缶','ボ']:['か','かん','ボ'])[i]}</text></g>)}
    </g>
    {v.spots.filter(t=>!v.picked.includes(t.id)).map(t=><g key={t.id} transform={`translate(${t.x*48+24} ${t.z*48+24})`}>
     <ellipse cy="11" rx="17" ry="6" fill="#557d57" opacity=".30"/><circle r="17" fill="#fff0c8" stroke={near?.id===t.id?'#416e4d':'#9aac66'} strokeWidth={near?.id===t.id?3:1}/><ItemDrawing item={t.id}/></g>)}
    {v.open&&<CivicStaffMarker kind="park" tile={48}/>}
    <OutingMarker plan={outing} tile={48}/>
    {hotelGuest!==undefined&&<IslandHotelParkPin guest={hotelGuest}/>}
    {sightseer&&<IslandHotelSightseeingPin moment={sightseer}/>}
    <IslandIndoorMarker avatar={state.avatar} lang={lang} x={p.x*48+24} z={p.z*48+24} scale={1.20}/>
   </svg>}/>
   <IslandStick disabled={freeze} label={L('公園を歩く','Walk in the park','こうえんを あるく')} onVector={(x,z)=>{stick.current={x,z};}}/>
  </div>
  <div className="island-park-content">
   <p className="island-park-guide"><b>{L('案内係 ナギ','Nagi · park guide','あんないがかり ナギ')}</b><span><Clock3 size={15}/>{L('受付','Hours','うけつけ')} {PARK_HOURS[0]}:00–{PARK_HOURS[1]}:00</span></p>
   {ready&&!sort&&<IslandCivicSeason kind="park" season={getConditions(state).season} lang={lang}/>}
   {!sort&&<IslandTownOuting state={state} venue={PARK_FACILITY} point={p} paused={paused} lang={lang} onAction={onOuting}/>}
   {!sort&&hotelGuest!==undefined&&onHotelVisit&&<IslandHotelParkGuest guest={hotelGuest} point={p} paused={!ready} lang={lang} onVisit={()=>onHotelVisit(pos.current)}/>}
   {!sort&&sightseer&&<IslandHotelSightseeingPanel key={sightseer.guest} moment={sightseer} point={p} paused={!ready} lang={lang}/>}
   <IslandDiningTheme kind="park" enabled={ready&&sound&&!sort} lang={lang}/>
   <article className="island-park-card">
    <h3><Recycle size={20}/>{L('公園のお片付け','Park cleanup','こうえんの おかたづけ')}</h3>
    <p>{L('見つけた3つを拾って、お片付け台の箱へ。ここでの分け方はゲーム内のルールです。','Pick up all three objects and sort them at the station. The bins follow this game’s rules.','3つを ひろって、おかたづけだいの はこへ。ここでの わけかたは ゲームの ルールだよ。')}</p>
    <div className="island-park-count"><strong data-park-finished={v.finishedDays}>{L('お片付けした日','Cleanup days','おかたづけ した ひ')} {v.finishedDays}</strong><strong data-park-sorted={v.sorted.length}>{L('今日の分別','Sorted today','きょう わけた もの')} {v.sorted.length}/3</strong></div>
   </article>
   {!v.open&&<p data-park-closed>{messages.closed[lang]}</p>}
   {v.blocked&&<p data-park-clock>{messages.clock[lang]}</p>}
   {near&&!sort&&<button className="island-primary" type="button" data-park-pick={near.id} disabled={!ready} onClick={()=>act({kind:'pick',item:near.id})}>{PARK_ITEMS[near.id][lang]}{L('を拾う',' · Pick up','を ひろう')}</button>}
   {!near&&!station&&!sort&&v.sorted.length<3&&<p>{L('もののそばか、お片付け台へ歩こう。','Walk to a marked object or to the sorting station.','ものの そばか、おかたづけだいへ あるこう。')}</p>}
   {carrying.length>0&&<div className="island-park-bag"><b>{L('持っているもの','Carrying','もっている もの')}</b>{carrying.map(id=>station&&!sort?<button key={id} type="button" data-park-sort={id} disabled={!ready}
     onClick={()=>{stop();setSort(id);setNotice(undefined);}}>{PARK_ITEMS[id][lang]}</button>:<span key={id}>{PARK_ITEMS[id][lang]}</span>)}</div>}
   {sort&&<article className="island-park-card">
    <h3>{PARK_ITEMS[sort][lang]} · {L('どの箱へ？','Which bin?','どの はこへ？')}</h3>
    <div className="island-park-bins">{PARK_LITTER.map(id=><button type="button" key={id} data-park-bin={id} disabled={!ready}
      onClick={()=>act({kind:'sort',item:sort,bin:id})}>{PARK_BINS[id][lang]}</button>)}</div>
    <button type="button" data-park-cancel onClick={()=>{setSort(undefined);setNotice(undefined);}}>{L('閉じる','Close','とじる')}</button>
   </article>}
   {v.sorted.length===3&&<p data-park-complete><Check size={17}/>{L('今日のお片付けは完了。次の日も自由に参加できます。','Today’s cleanup is complete. Join again whenever you like.','きょうの おかたづけは おわったよ。また すきな ひに できるよ。')}</p>}
   {notice&&notice!=='finished'&&<p role="status" data-park-result={notice}>{messages[notice][lang]}</p>}
   <button type="button" data-park-exit onClick={onBack}><ArrowLeft size={17}/>{L('公園の外へ','Leave the park','こうえんの そとへ')}</button>
  </div>
 </section>;
}
