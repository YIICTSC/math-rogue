import {hotelCareRound,type HotelCareCommand,type HotelCareResult} from './islandHotelCare';
import {IslandHotel} from './IslandHotel';
import type {HotelCommand,HotelResult} from './islandHotelActions';
import {IslandFacilityMenu,IslandFacilityNotes} from './IslandFacilityMenu';
import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {useEffect,useRef,useState} from 'react';
import {Clock3,Music2,Image as Picture, Waves} from 'lucide-react';
import {IslandRetailRoom3d} from './IslandRetailRoom3d';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import IslandStick from './IslandStick';
import {limitMoveVector,sweepFreeMovement} from './freeMovement';
import {getConditions,type IslandPoint,type IslandState} from './engine';
import {atRetailStand,retailWalkable,RETAIL_ENTRY} from './islandRetailActions';
import {FARM_SEASON_NAMES} from './islandFarmSeasons';
import {RESORT_NAME,RESORT_SEASONS,RESORT_EVENTS,RESORT_VIEWS,RESORT_VIEW_IDS,RESORT_MOOD_IDS,RESORT_MOODS,type ResortView,type ResortMood,type ResortCard} from './islandResortData';
import {resortRound,type ResortResult} from './islandResortActions';
import './islandMuseumDinosaur.css';
import './islandResort.css';
const keys:Record<string,readonly [number,number]>={KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0],KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1]};

function Postcard({card,lang}:{card:ResortCard;lang:0|1|2}){
 const v=RESORT_VIEWS[card.view],m=RESORT_MOODS[card.mood];
 return <figure className="resort-postcard" data-resort-card={card.season} data-resort-card-view={card.view} data-resort-card-mood={card.mood}>
  <svg viewBox="0 0 150 62" aria-hidden="true" focusable="false">
   <rect width="150" height="62" fill={m.sky}/><rect y="34" width="150" height="28" fill={m.sea}/>
   <path d="M0 49Q36 43 52 49T110 49T150 47M7 55Q25 53 46 55M96 57Q110 54 141 57" stroke={m.light} fill="none"/>
   <circle cx={card.mood==='dusk'?110:95} cy={card.mood==='dusk'?30:15} r="7" fill={m.light}/>
   {card.view==='reef'?<g><path d="M0 42L17 30H47L65 42Z" fill={m.island}/><path d="M26 30h9l-2-17h-5z" fill="#fff0cf"/><path d="M25 14l5-5 6 5z" fill="#a75948"/></g>
    :card.view==='lantern'?<g><path d="M109 52Q125 29 150 42V62H97Z" fill={m.island}/>{[113,129,145].map(x=><rect key={x} x={x} y="36" width="5" height="8" rx="2" fill={m.light}/>)}</g>
    :<path d="M0 40L33 28L64 40L96 41V47H0Z" fill={m.island}/>}
  </svg>
  <figcaption><b>{FARM_SEASON_NAMES[card.season][lang]}</b> · {v.label[lang]} · {m.label[lang]}</figcaption>
 </figure>;
}

export function IslandResort({state,lang,paused:externalPause,lowQuality,sound,onSave,onHotelAction,onHotelCare}:{
 state:IslandState;lang:0|1|2;paused:boolean;lowQuality?:boolean;sound:boolean;
 onHotelCare?:(key:string,command:HotelCareCommand,p?:IslandPoint)=>HotelCareResult|'save-failed';
 onHotelAction?:(key:string,command:HotelCommand)=>HotelResult;
 onSave:(p:IslandPoint,key:string,v:ResortView,m:ResortMood)=>ResortResult;
}){

 const [visitingRoom,setVisitingRoom]=useState(false);const paused=externalPause||visitingRoom;
 const exitThroughDoor=useIslandIndoorDoor(RETAIL_ENTRY); const L=(a:string,b:string,c:string)=>[a,b,c][lang];
 const [point,setPoint]=useState<IslandPoint>(RETAIL_ENTRY),pos=useRef<IslandPoint>(RETAIL_ENTRY);
 const stick=useRef({x:0,z:0}),held=useRef(new Set<string>());
 const round=resortRound(state),active=[0,1,2].find(i=>atRetailStand(point,i))??-1;
 const [notice,setNotice]=useState<ResortResult>(),[mood,setMood]=useState<ResortMood>('day');
 const [confirm,setConfirm]=useState(false);
 const seasonalCard=state.resortAlbum?.cards.find(c=>c.season===round.season);
 const view=RESORT_VIEW_IDS[active],chosen=RESORT_MOODS[mood],cards=state.resortAlbum?.cards??[];
 const care=hotelCareRound(state.hotel?.care,getConditions(state).day);
 const excursions=care.ledger.guests.filter(g=>g.state==='prepared'&&g.station===view);
 const [careResult,careNotice]=useState<HotelCareResult|'save-failed'>();

 const changed=!!seasonalCard&&(view!==seasonalCard.view||mood!==seasonalCard.mood);
 useEffect(()=>{setNotice(undefined);setConfirm(false);},[active,round.key,round.open]);
 const choose=(next:ResortMood)=>{setMood(next);setNotice(undefined);setConfirm(false);};
 const capture=()=>{
  if(paused||!view||!round.open)return;
  if(changed&&!confirm){setConfirm(true);return;}
  const code=onSave(pos.current,round.key,view,mood);setNotice(code);
  if(code!=='save-failed')setConfirm(false);
 };
 const messages:Record<ResortResult,string>={
  recorded:L('今季の眺めを絵はがきに残しました。','This season’s view was saved as a postcard.','いまの きせつの ながめを はがきに したよ。'),
  updated:L('今季の絵はがきを入れ替えました。','This season’s postcard was replaced.','いまの きせつの はがきを いれかえたよ。'),
  duplicate:L('同じ眺めは保存済みです。','This view is already saved.','おなじ ながめは ほぞんしてあるよ。'),
  'too-far':L('展望席の前まで歩いてください。','Walk up to a viewpoint.','てんぼうせきの まえまで あるこう。'),
  closed:L('営業時間は7:00〜22:00です。','The resort is open from 07:00 to 22:00.','リゾートは 7じから 22じまで。'),
  stale:L('島の記録が変わりました。開き直してください。','Island records changed. Please reopen.','しまの きろくが かわったよ。ひらきなおしてね。'),
  unavailable:L('この場所では保存できません。','This viewpoint is unavailable.','ここでは ほぞん できないよ。'),
  'save-failed':L('保存できませんでした。絵はがきは変更していません。','Could not save. Your postcard is unchanged.','ほぞん できなかったよ。はがきは かわっていないよ。'),
 };
 const [playing,setPlaying]=useState(false),audio=useRef<AudioContext|null>(null);
 const stopTheme=()=>{const c=audio.current;audio.current=null;if(c)void c.close().catch(()=>{});};
 useEffect(()=>{if(paused||!sound||!round.open){stopTheme();setPlaying(false);}return stopTheme;},[paused,sound,round.open]);
 function theme(){
  if(playing){stopTheme();setPlaying(false);return;} if(!sound||paused||!round.open)return;
  try{
   const ctx=new AudioContext();audio.current=ctx;setPlaying(true);
   const notes=[62,69,74,76,73,69,66,64,62],start=ctx.currentTime+.06;
   notes.forEach((n,i)=>{
    const o=ctx.createOscillator(),g=ctx.createGain(),t=start+i*.36;
    o.type=i%3===0?'triangle':'sine';o.frequency.value=440*2**((n-69)/12);
    g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.042,t+.05);g.gain.exponentialRampToValueAtTime(.001,t+.48);
    o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+.50);
    if(i===notes.length-1)o.onended=()=>{if(audio.current===ctx){stopTheme();setPlaying(false);}};
   });
   void ctx.resume().catch(()=>{if(audio.current===ctx){stopTheme();setPlaying(false);}});
  }catch{stopTheme();setPlaying(false);}
 }
 useEffect(()=>{
  const clear=()=>{held.current.clear();stick.current={x:0,z:0};};clear();if(paused)return;
  let frame=0,last=performance.now();
  const down=(e:KeyboardEvent)=>{if(!Object.hasOwn(keys,e.code)||e.ctrlKey||e.metaKey||e.altKey)return;e.preventDefault();held.current.add(e.code);};
  const up=(e:KeyboardEvent)=>held.current.delete(e.code);
  const loop=(time:number)=>{
   const dt=Math.min(.045,(time-last)/1000);last=time;let x=0,z=0;
   for(const k of held.current){x+=keys[k][0];z+=keys[k][1];}
   const v=limitMoveVector(Math.sign(x)+stick.current.x,Math.sign(z)+stick.current.z);
   if(v.x||v.z){if(exitThroughDoor(pos.current,v.x*dt*3.05,v.z*dt*3.05))return;const next=sweepFreeMovement(pos.current,v.x*dt*3.05,v.z*dt*3.05,retailWalkable);if(next!==pos.current){pos.current=next;setPoint(next);}}
   frame=requestAnimationFrame(loop);
  };
  frame=requestAnimationFrame(loop);window.addEventListener('keydown',down);window.addEventListener('keyup',up);
  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);clear();};
 },[paused]);
 return <section className="island-dino-wing island-camp island-resort" data-island-resort data-resort-room={visitingRoom?'guest':undefined} data-resort-pose={point.x.toFixed(3)+','+point.z.toFixed(3)} data-resort-station={active} data-resort-mood={mood}>
  {!visitingRoom&&<div className="island-dino-stage"><b>{RESORT_NAME[lang]}</b>
   <IslandRetailRoom3d kind="resort" owner={state} avatar={state.avatar} wear={state.wardrobe?.wear} point={point} active={active} progress={RESORT_MOOD_IDS.indexOf(mood)} lowQuality={lowQuality}
    label={L('季節の景色を眺める3Dテラス','3D scenic terrace','きせつの けしきを ながめる テラス')}
    fallback={<svg viewBox="0 0 350 270" role="img" aria-label={L('展望テラスの平面図','Terrace floor plan','テラスの ちず')}>
     <rect width="350" height="270" rx="14" fill="#ead2a2"/><path d="M0 79H350V131H0z" fill={chosen.sea}/><rect width="350" height="79" fill={chosen.sky}/>
     {[1,3,5].map((x,i)=><g key={x}><rect x={x*50} y={46} width="50" height="57" rx="8" fill={active===i?'#f3cd78':'#486b61'}/><text x={x*50+25} y={83} textAnchor="middle" fill={active===i?'#3e3022':'#fff7e3'}>{RESORT_VIEWS[RESORT_VIEW_IDS[i]].mark}</text></g>)}
     <IslandIndoorMarker avatar={state.avatar} lang={lang} x={point.x*50+25} z={point.z*45+23}/>
    </svg>}/>
   <IslandStick disabled={paused} label={L('展望テラスを歩く','Walk around the terrace','テラスを あるく')} onVector={(x,z)=>{stick.current={x,z};}}/>
  </div>}
  <div className="island-dino-content">
   {!visitingRoom&&<><IslandFacilityNotes><div className="island-dino-count"><b><Clock3 size={15}/>07:00–22:00</b><b><Picture size={16}/>{L('絵はがき','Postcards','はがき')} {cards.length}/4</b></div>
   <p><b><Waves size={15}/> {RESORT_EVENTS[RESORT_SEASONS.indexOf(round.season)][lang]}</b></p>
   <p>{L('案内係のなぎさ：お気に入りの席まで歩いて、好きな光の景色を絵はがきにしよう。島の時刻は変わらないよ。','Nagisa: Walk up to a favorite viewpoint and choose its light for a postcard. The island clock won’t change.','あんないの なぎさ：すきな せきまで あるいて、けしきを はがきに しよう。しまの とけいは かわらないよ。')}</p>
   <ol className="island-camp-steps">{RESORT_VIEW_IDS.map((id,i)=><li key={id} aria-current={active===i?'step':undefined}><span>{i+1}</span>{RESORT_VIEWS[id].label[lang]}</li>)}</ol></IslandFacilityNotes>
   {!round.open?<p data-resort-closed>{messages.closed}</p>:null}
   <IslandFacilityMenu status={notice&&<p data-resort-result={notice} role="status">{messages[notice]}</p>} lang={lang} rows={RESORT_VIEW_IDS.map(id=>RESORT_VIEWS[id].label[lang])} nearby={active} closed={!(round.open)}>{()=>
   !round.open?null:!view?<p>{L('好きな展望席の前へ歩いてください。','Walk up to a viewpoint.','すきな てんぼうせきの まえへ あるこう。')}</p>:<div className="island-dino-card">
    <h3>{RESORT_VIEWS[view].label[lang]}</h3>
    {onHotelCare&&excursions.map(v=><button key={v.guest} type="button" data-hotel-tour-complete={v.guest} disabled={paused} onClick={()=>careNotice(onHotelCare(care.key,{kind:'complete',guest:v.guest,station:v.station},pos.current))}>
      {L('お客さまに景色を案内する','Show the guest this viewpoint','おきゃくさんに けしきを あんないする')}</button>)}
    {careResult&&<p data-hotel-tour-result={careResult} role="status">{careResult==='done'?L('案内を終え、ホテルの記録に残しました。','Tour completed and saved in the hotel log.','あんないを おえて、ホテルに きろくしたよ。'):L('案内を保存できませんでした。','The tour was not saved.','あんないを ほぞんできなかったよ。')}</p>}

    <p>{L('景色の明るさを変えて見比べてみよう。','Try the three lighting previews.','みっつの あかるさを みくらべよう。')}</p>
    <div className="resort-picks">{RESORT_MOOD_IDS.map(id=><button key={id} data-resort-pick={id} aria-pressed={mood===id} disabled={paused} onClick={()=>choose(id)}>
     <span aria-hidden="true">{RESORT_MOODS[id].mark} </span>{RESORT_MOODS[id].label[lang]}
    </button>)}</div>
    {confirm&&<p data-resort-confirm>{L('今季の絵はがきを入れ替えますか？','Replace this season’s postcard?','いまの きせつの はがきを いれかえる？')}</p>}
    <div className="resort-picks">
     {confirm&&<button data-resort-cancel onClick={()=>setConfirm(false)}>{L('やめる','Cancel','やめる')}</button>}
     <button data-resort-record disabled={paused} onClick={capture}>{confirm?L('入れ替える','Replace','いれかえる'):L('この眺めを絵はがきに','Save this view as a postcard','この ながめを はがきに')}</button>
    </div>
   </div>
   }</IslandFacilityMenu></>}


   {onHotelAction&&<IslandHotel state={state} lang={lang} paused={externalPause} lowQuality={lowQuality} onRoomOpen={setVisitingRoom} onAction={onHotelAction} onCare={onHotelCare}/>}
   {!visitingRoom&&cards.length>0&&<details className="resort-album" open={notice==='recorded'||notice==='updated'||undefined}>
    <summary>{L('絵はがき帳を見る','Open postcard album','はがきちょうを みる')}</summary>
    <div className="resort-cards">{cards.map(c=><Postcard key={c.season} card={c} lang={lang}/>)}</div>
   </details>}
   {!visitingRoom&&<button type="button" data-resort-music disabled={!round.open||!sound||paused} aria-pressed={playing} onClick={theme}><Music2 size={15}/>{playing?L('音楽を止める','Stop music','おんがくを とめる'):L('リゾートの曲を聴く','Play the resort theme','リゾートの おんがくを きく')}</button>}
  </div>
 </section>;
}
