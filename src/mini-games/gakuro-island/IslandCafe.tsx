import {IslandHotelCafeTasting,type HotelTastingHandler} from './IslandHotelCafeTastingView';
import {IslandHotelSightseeingPin,useHotelFacilitySightseeing} from './IslandHotelSightseeingView';
import type {HotelSightseeingPlan} from './islandHotelSightseeing';
import {IslandFacilityMenu,IslandFacilityNotes} from './IslandFacilityMenu';
import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,Check,ChefHat,Clock3,Coffee,Coins,Footprints} from 'lucide-react';
import {getConditions,type IslandPoint,type IslandState} from './engine';
import {IslandCivicSeason} from './IslandCivicSeason';
import {limitMoveVector,movementCell,sweepFreeMovement} from './freeMovement';
import IslandStick from './IslandStick';
import {DISH_CATALOG} from './farmCatalog';
import {CAFE_COUNTER,CAFE_DEPTH,CAFE_DOOR,CAFE_FURNITURE,CAFE_WIDTH,atCafeCounter,cafeMenu,cafeWalkable,prepareCafeServing,type CafeCode,type CafeTicket} from './islandCafeActions';
import {CAFE_HOURS} from './islandCafeData';
import './islandCafe.css';
import './islandDiningRoom.css';
import {IslandRetailRoom3d} from './IslandRetailRoom3d';
import {IslandDiningTheme} from './IslandDiningTheme';
import {diningDisplay} from './islandDiningDisplay';

const keys:Record<string,readonly [number,number]>={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]};
const notices={
 'too-far':['カウンターの隣まで歩いてください。','Walk up to the counter.','カウンターの となりまで あるいてね。'],
 closed:['営業時間外です。次の営業をお待ちください。','The café is closed. Come back during opening hours.','いまは しまっています。あいている ときに きてね。'],
 wait:['今は注文を受けられません。','The order is unavailable right now.','いまは ちゅうもんを うけられないよ。'],
 already:['この注文は今日すでに配膳済みです。','This order was already served today.','この ちゅうもんは きょう もう とどけたよ。'],
 'not-enough':['料理台で必要な皿数を作ってください。','Prepare the required servings first.','りょうりだいで ひつような さらを つくろう。'],
 'wallet-full':['手持ちの島コインに空きがありません。','There is no room for more Island coins.','しまコインを これいじょう もてないよ。'],
 stale:['島の記録が変わりました。島を開き直してください。','The record changed. Reopen the island.','しまの きろくが かわったよ。しまを ひらきなおしてね。'],
 'save-failed':['保存できなかったため、料理もコインも変えていません。','Could not save. Meals and coins are unchanged.','ほぞんできなかったので、りょうりも コインも そのままです。'],
 served:['配膳しました。報酬が手持ちに入りました。','Order served. The reward is in your wallet.','りょうりを とどけたよ。おれいの コインを もらったよ。'],
} as const;
type Props={hotelSightseeing?:HotelSightseeingPlan;onHotelTasting?:HotelTastingHandler;lowQuality?:boolean;sound:boolean;studyOpen:boolean;state:IslandState;lang:0|1|2;onServe:(p:IslandPoint,t:CafeTicket)=>CafeCode|'served';onBack:()=>void};
export function IslandCafe({state,lang,onServe,onBack,lowQuality,sound,studyOpen,hotelSightseeing,onHotelTasting}:Props){

 const exitThroughDoor=useIslandIndoorDoor(CAFE_DOOR); const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [p,paint]=useState<IslandPoint>(CAFE_DOOR),pose=useRef<IslandPoint>(CAFE_DOOR);
 const stick=useRef({x:0,z:0}),pressed=useRef(new Set<string>()),[ticket,review]=useState<CafeTicket>(),[notice,status]=useState<keyof typeof notices>();
 const stop=()=>{pressed.current.clear();stick.current={x:0,z:0};};
 const paused=Boolean(ticket)||studyOpen;
 const sightseeing=useHotelFacilitySightseeing(state,hotelSightseeing,paused,'cafe');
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
   if(v.x||v.z){if(exitThroughDoor(pose.current,v.x*dt*3.3,v.z*dt*3.3))return;const moved=sweepFreeMovement(pose.current,v.x*dt*3.3,v.z*dt*3.3,cafeWalkable);
    if(moved.x!==pose.current.x||moved.z!==pose.current.z){pose.current=moved;paint(moved);}
   }
   frame=requestAnimationFrame(next);
  };
  window.addEventListener('keydown',down);window.addEventListener('keyup',release);window.addEventListener('blur',stop);
  document.addEventListener('visibilitychange',stop);frame=requestAnimationFrame(next);
  return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',release);window.removeEventListener('blur',stop);
   document.removeEventListener('visibilitychange',stop);cancelAnimationFrame(frame);stop();};
 },[paused]);
 const view=cafeMenu(state),at=atCafeCounter(p),cell=movementCell(p);
 const current=ticket?view.orders[ticket.index]:undefined;
 const today=[L('島の定番','Island classics','しまの ていばん'),L('畑からの便り','From the garden','はたけからの たより'),L('季節のごちそう','Garden specials','きせつの ごちそう')][view.menu];
 const select=(index:number)=>{
  const checked=prepareCafeServing(state,pose.current,index);
  if('code' in checked){status(checked.code);return;}
  stop();review(checked.ticket);status(undefined);
 };
 return <section className="island-cafe" data-island-cafe={view.open?'open':'closed'} data-cafe-position={cell.x+','+cell.z}>
  <div className="island-cafe-room">
   <div className="island-cafe-sign"><Coffee size={18}/>{L('こもれび喫茶','Sunbeam Café','こもれび きっさ')}</div>
   <IslandRetailRoom3d kind="cafe" hotelVisitor={sightseeing?.pose} point={p} owner={state} avatar={state.avatar} wear={state.wardrobe?.wear} look={state.clothesWardrobe?.wear} hair={state.salonStyle?.look} active={at?0:-1} progress={diningDisplay(view.open,view.completed.length,view.menu)} lowQuality={lowQuality} label={L('喫茶店の3D客席とカウンター','3D café seats and serving counter','きっさの 3D きゃくせきと カウンター')}
    fallback={<svg viewBox="0 0 280 240" aria-label={L('喫茶店の客席とカウンター','Café interior and serving counter','きっさの きゃくせきと カウンター')} role="img">
    <rect width="280" height="240" rx="12" fill="#f4dbad"/>
    {Array.from({length:CAFE_WIDTH*CAFE_DEPTH},(_,i)=><rect key={i} x={i%CAFE_WIDTH*40+1} y={Math.floor(i/CAFE_WIDTH)*40+1} width="38" height="38" rx="3" fill={i%2?'#e6be87':'#f2d3a0'}/>)}
    <rect x="14" y="5" width="80" height="11" rx="5" fill="#a4caba"/>
    <rect x="186" y="5" width="80" height="11" rx="5" fill="#a4caba"/>
    <rect x="121" y="201" width="38" height="38" rx="4" fill="#87aa90"/>
    {CAFE_FURNITURE.slice(0,2).map(f=><g key={f.x} transform={'translate('+(f.x*40+20)+' '+(f.z*40+20)+')'}>
      <ellipse cx="0" cy="7" rx="18" ry="12" fill="#c99974"/><circle r="15" fill="#a55e45"/><circle r="12" fill="#f1e4ba"/><path d="M-5 1h10M-9 4h18" stroke="#83a98d" strokeWidth="2" strokeLinecap="round"/>
    </g>)}
    <g transform={'translate('+(CAFE_COUNTER.x*40+20)+' '+(CAFE_COUNTER.z*40+20)+')'}>
     <ellipse cx="0" cy="-12" rx="11" ry="10" fill="#9c705f"/><circle cy="-9" r="8" fill="#f6d2b0"/>
     <path d="M-8-14q8-8 16 0l-8 2z" fill="#385d56"/><circle cx="-3" cy="-9" r="1" fill="#45352d"/><circle cx="3" cy="-9" r="1" fill="#45352d"/>
     <rect x="-18" y="0" width="36" height="18" rx="5" fill="#95573e"/><rect x="-16" y="2" width="32" height="5" rx="2" fill="#edc68e"/><path d="M-5 0h10" stroke="#fff2cf" strokeWidth="3" strokeLinecap="round"/>
    </g>
    {sightseeing&&<IslandHotelSightseeingPin moment={sightseeing} tile={40}/>}
    <IslandIndoorMarker avatar={state.avatar} lang={lang} x={p.x*40+20} z={p.z*40+20}/>
   </svg>}/>
   <div className="island-cafe-stick"><IslandStick disabled={paused} label={L('店内を歩く','Walk in the café','きっさを あるく')} onVector={(x,z)=>{stick.current={x,z};}}/></div>
   <IslandDiningTheme kind="cafe" lang={lang} enabled={sound&&view.open&&!studyOpen}/>
  </div>
  <div className="island-cafe-content">
   <IslandFacilityNotes><p className="island-cafe-hours"><Clock3 size={16}/>{CAFE_HOURS.open}:00–{CAFE_HOURS.close}:00 · {view.open?L('営業中','Open','あいています'):L('営業時間外','Closed','しまっています')}</p>
   <h3><ChefHat size={19}/>{L('店主ノワの注文メモ','Noa’s order board','ノワの ちゅうもんメモ')}</h3>
   <p>{today} · {L(view.completed.length+'/3件 配膳済み',view.completed.length+'/3 served',view.completed.length+'/3けん とどけたよ')}</p></IslandFacilityNotes>
   {sightseeing&&onHotelTasting&&!ticket&&<IslandHotelCafeTasting key={sightseeing.guest} state={state} moment={sightseeing} point={p} paused={paused} lang={lang}
       onServe={key=>onHotelTasting(pose.current,sightseeing.guest,key)}/>}
   {!at&&<p className="island-cafe-guide"><Footprints size={16}/>{L('店内を歩いてカウンターへ。','Walk to the serving counter.','あるいて カウンターへ。')}</p>}
   {at&&view.open&&!paused&&<IslandCivicSeason kind="cafe" lang={lang} season={getConditions(state).season}/>}
   <IslandFacilityMenu status={<p role="status" className="island-cafe-status" data-cafe-status>{notice?notices[notice][lang]:''}</p>} lang={lang} rows={[{id:'serve',label:L('注文を確認して配膳','See orders and serve','ちゅうもんを みて とどける')}]}>{()=><><ul className="island-cafe-orders">{view.orders.map(r=>{
    const done=view.completed.includes(r.order),stock=state.inventory[r.dish];
    return <li key={r.order} data-cafe-complete={done}>
     <div><strong>{DISH_CATALOG[r.dish].names[lang]}</strong>
      <small>{L('必要 '+r.servings+'皿 / 手持ち '+stock+'皿','Need '+r.servings+' / Have '+stock,'いる かず '+r.servings+' / もちもの '+stock)}</small></div>
     <span><Coins size={15}/>{r.coins}</span>
     {done?<b><Check size={16}/>{L('配膳済み','Served','とどけた')}</b>:
      <button type="button" data-cafe-order={r.order} disabled={!at||!view.open||stock<r.servings||paused} onClick={()=>select(r.order)}>{L('配膳する','Serve','とどける')}</button>}
    </li>;
   })}</ul>
   {ticket&&current&&<div className="island-cafe-review">
    <p>{DISH_CATALOG[current.dish].names[lang]} × {current.servings} → {current.coins} {L('島コイン','Island coins','しまコイン')}</p>
    <button type="button" data-cafe-confirm onClick={()=>{const result=onServe(pose.current,ticket);status(result);if(result!=='save-failed')review(undefined);}}>{L('この内容で配膳','Confirm serving','この かずで とどける')}</button>
    <button type="button" data-cafe-cancel onClick={()=>{review(undefined);status(undefined);}}>{L('やめる','Cancel','やめる')}</button>
   </div>}</>}</IslandFacilityMenu>

   <button type="button" data-cafe-leave onClick={()=>{stop();onBack();}}><ArrowLeft size={16}/>{L('建物の外へ','Go outside','たてものの そとへ')}</button>
  </div>
 </section>;
}
