import {IslandFacilityMenu,IslandFacilityNotes} from './IslandFacilityMenu';
import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {IslandDiningTheme} from './IslandDiningTheme';
import {IslandShopSeason} from './IslandShopSeason';
import {IslandRetailRoom3d} from './IslandRetailRoom3d';
import {useEffect,useRef,useState} from 'react';
import {Clock3,Coins,Scissors} from 'lucide-react';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import IslandStick from './IslandStick';
import {limitMoveVector,sweepFreeMovement} from './freeMovement';
import {getConditions,type IslandPoint,type IslandState} from './engine';
import {fittingCounter,fittingOpen,fittingQuote,type Fitting,type FittingResult,type FittingTicket} from './islandTailorActions';
import {SCARVES,TAILOR_NAME,type Scarf} from './islandTailorData';
import './islandMuseumDinosaur.css';
import './islandTailor.css';
const start={x:3,z:5.05}, styles=(Object.keys(SCARVES) as Scarf[]).filter(id=>!id.startsWith('festival-'));
const keys:Record<string,[number,number]>={ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0],ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1]};
const walkable=(p:IslandPoint)=>p.x>=.5&&p.x<=5.5&&p.z>=2.5&&p.z<=5.5;
const notices:Record<FittingResult,readonly[string,string,string]>={
 fitted:['着替えを保存しました。外でも身につけられます。','Outfit saved. Wear it outside, too.','きがえを ほぞんしたよ。そとでも つけられるよ。'],
 same:['すでにこのスカーフを着けています。','You are already wearing this style.','もう この スカーフを つけているよ。'],
 poor:['島コインが足りません。','Not enough island coins.','しまコインが たりないよ。'],
 closed:['営業時間外です。','Closed now.','いまは しまっています。'],
 far:['試着台の前へ歩いてください。','Walk to the fitting counter.','しちゃくだいの まえまで あるこう。'],
 stale:['内容が変わりました。もう一度ご確認ください。','Things changed. Review the fitting again.','かわったので、もういちど たしかめよう。'],
 invalid:['今は着替えられません。','Fitting is unavailable.','いまは きがえられないよ。'],
 'save-failed':['保存できず、衣装もコインも変えていません。','Could not save. Outfit and coins are unchanged.','ほぞん できず、ふくも コインも そのままだよ。'],
};
export function IslandTailor({state,lang,paused,lowQuality,sound,onFit}:{state:IslandState;lang:0|1|2;paused:boolean;lowQuality?:boolean;sound?:boolean;onFit:(p:IslandPoint,t:FittingTicket)=>FittingResult}){

 const exitThroughDoor=useIslandIndoorDoor(start); const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [pose,setPose]=useState(start),pos=useRef(start),held=useRef(new Set<string>()),stick=useRef({x:0,z:0});
 const [style,setStyle]=useState<Fitting>(state.wardrobe?.wear??'wave'),[pending,setPending]=useState<FittingTicket>(),[notice,setNotice]=useState<FittingResult>();
 const ready=fittingCounter(pose),open=fittingOpen(state),frozen=paused||!!pending;
 useEffect(()=>{
  const stop=()=>{held.current.clear();stick.current={x:0,z:0};};
  stop();if(frozen)return;
  const down=(e:KeyboardEvent)=>{if(Object.hasOwn(keys,e.code)&&!e.altKey&&!e.ctrlKey&&!e.metaKey){e.preventDefault();held.current.add(e.code);}};
  const up=(e:KeyboardEvent)=>held.current.delete(e.code);
  let frame=0,last=performance.now();
  const tick=(t:number)=>{const dt=Math.max(0,Math.min(.05,(t-last)/1000));last=t;
   let x=0,z=0;for(const k of held.current){x+=keys[k][0];z+=keys[k][1];}
   const v=limitMoveVector(Math.sign(x)+stick.current.x,Math.sign(z)+stick.current.z);
   if(v.x||v.z){if(exitThroughDoor(pos.current,v.x*3.1*dt,v.z*3.1*dt))return;const n=sweepFreeMovement(pos.current,v.x*3.1*dt,v.z*3.1*dt,walkable);pos.current=n;setPose(n);}
   frame=requestAnimationFrame(tick);
  };
  frame=requestAnimationFrame(tick);window.addEventListener('keydown',down);window.addEventListener('keyup',up);
  window.addEventListener('blur',stop);document.addEventListener('visibilitychange',stop);
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',stop);document.removeEventListener('visibilitychange',stop);stop();};
 },[frozen]);
 const quote=fittingQuote(state,style),scarf=style==='none'?undefined:SCARVES[style],wear=state.wardrobe?.wear;
 return <section className="island-dino-wing island-tailor" data-island-tailor data-tailor-ready={ready} data-tailor-wear={wear??'none'} data-tailor-pose={pose.x.toFixed(2)+','+pose.z.toFixed(2)}>
  <div className="island-dino-stage"><b>{TAILOR_NAME[lang]}</b><IslandRetailRoom3d kind="tailor" owner={state} avatar={state.avatar} point={pose} wear={wear} look={state.clothesWardrobe?.wear} hair={state.salonStyle?.look} staffVisible={open} active={ready?0:-1} lowQuality={lowQuality} label={L('仕立て屋の3D店内','3D tailor interior','したてやの 3Dてんない')} fallback={<svg viewBox="0 0 350 270" role="img" aria-label={L('仕立て屋の店内','Tailor shop floor','したてやの なか')}>
   <rect width="350" height="270" rx="15" fill="#6e4d67"/>
   {Array.from({length:42},(_,i)=><rect key={i} x={i%7*50+1} y={Math.floor(i/7)*45+1} width="48" height="43" rx="4" fill={(i+Math.floor(i/7))%2?'#ccb4a5':'#dcc5aa'}/>)}
   <rect x="106" y="90" width="138" height="37" rx="7" fill="#8c586b"/><rect x="138" y="123" width="74" height="40" rx="9" fill={ready?'#fbdfa0':'#ad8ca4'}/>
   {open&&<g data-shop-keeper-map><circle cx="175" cy="72" r="15" fill="#b37562"/><circle cx="170" cy="72" r="2.4" fill="#532d37"/><circle cx="180" cy="72" r="2.4" fill="#532d37"/></g>}
   {styles.map((name,i)=><g key={name} transform={`translate(${66+i*110} 42)`}><rect x="-37" y="-20" width="74" height="32" rx="5" fill="#765069"/><path d="M-23-12h46l-9 20h-30z" fill={SCARVES[name].tone}/><path d="M-12-9L11 4M0-9L17 2" stroke={SCARVES[name].trim} strokeWidth="3"/></g>)}
   <IslandIndoorMarker avatar={state.avatar} lang={lang} x={pose.x*50+25} z={pose.z*45+23}/>
  </svg>}/><IslandStick disabled={frozen} label={L('店内を歩く','Walk in the tailor shop','おみせを あるく')} onVector={(x,z)=>{stick.current={x,z};}}/></div>
  <div className="island-dino-content">
   <IslandFacilityNotes><header className="island-dino-count"><b><Clock3 size={14}/>9:00–18:00</b><b><Coins size={14}/>{state.coins}</b></header>


   {open&&<p>{L('店主のつむぎ：試着台で、島のお出かけ用スカーフを選んでね。','Tsumugi: Try an island scarf at the fitting counter.','てんしゅの つむぎ：しちゃくだいで スカーフを えらぼう。')}</p>}</IslandFacilityNotes>
   {!open?<p>{notices.closed[lang]}</p>:null}
   <IslandFacilityMenu status={notice&&<p role="status" data-tailor-result={notice}>{notices[notice][lang]}</p>} lang={lang} rows={[{id:'fitting',label:L('スカーフを試着','Try on scarves','スカーフを ためす'),icon:<Scissors size={16}/>},...(open?[{id:'season',label:L('季節の柄合わせ','Seasonal quiz','きせつの がらあわせ'),independent:true}]:[])]} closed={!(open)}>{category=>category===1?<> {open&&<IslandShopSeason kind="tailor" lang={lang} season={getConditions(state).season}/>} </>:
   !open?null:!ready?<p>{notices.far[lang]}</p>:<article className="island-dino-card">
    <h3><Scissors size={18}/>{L('スカーフの試着','Scarf fitting','スカーフの しちゃく')}</h3>
    <div className="island-path-tools">{[...styles,'none' as const].map(s=><button key={s} data-tailor-style={s} type="button" aria-pressed={style===s} disabled={frozen} onClick={()=>{setStyle(s);setNotice(undefined);}}>{s==='none'?L('着けない','No scarf','つけない'):SCARVES[s].names[lang]}</button>)}</div>
    <div className="tailor-preview"><svg viewBox="0 0 120 85" role="img" aria-label={L('スカーフの見本','Scarf preview','スカーフの みほん')}>
     <defs><pattern id="tailor-pattern" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill={scarf?.tone??'#b5a682'}/>{style==='petal'?<circle cx="5" cy="5" r="2.5" fill={scarf?.trim}/>:style==='forest'?<path d="M6 0v12M0 6h12" stroke={scarf?.trim}/>:<path d="m-4 0 12 12m0-12 12 12" stroke={scarf?.trim} strokeWidth="2"/>}</pattern></defs>
     <IslandIndoorMarker avatar={state.avatar} lang={lang} x={60} z={40} scale={2}/>
     {scarf&&<path d="M37 43Q60 57 83 43L60 78Z" fill="url(#tailor-pattern)" stroke={scarf.tone} strokeWidth="2"/>}</svg>
     <span>{L('見本。確定するまで衣装は変わりません。','Preview only until you confirm.','みほん。けっていまでは そのまま。')}</span>
    </div>
    {!pending&&quote&&<button type="button" data-tailor-review disabled={paused||style===(wear??'none')} onClick={()=>setPending(quote)}>{L('確認する','Review fitting','かくにん')} · {quote.cost} {L('島コイン','island coins','しまコイン')}</button>}
    {pending&&<div className="tailor-confirm"><p>{L(`${pending.cost} 島コインで着替えますか？`,`Confirm for ${pending.cost} island coins?`,`${pending.cost} しまコインで きがえる？`)}</p>
     <button type="button" data-tailor-confirm disabled={paused} onClick={()=>{const r=onFit(pos.current,pending);setNotice(r);if(r!=='save-failed'&&r!=='poor')setPending(undefined);}}>{L('着替える','Confirm','きがえる')}</button>
     <button type="button" data-tailor-cancel onClick={()=>setPending(undefined)}>{L('やめる','Cancel','やめる')}</button></div>}
   </article>
   }</IslandFacilityMenu>
   <IslandDiningTheme kind="tailor" lang={lang} enabled={Boolean(sound&&open&&!paused)}/>

  </div></section>;
}
