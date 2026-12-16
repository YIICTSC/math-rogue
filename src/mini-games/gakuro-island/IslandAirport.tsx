import type {VoyageDestination} from './islandVoyages';
import {IslandVoyageBoard} from './IslandVoyage';
import {IslandFacilityMenu,IslandFacilityNotes} from './IslandFacilityMenu';
import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {useEffect,useRef,useState} from 'react';
import {Clock3,Music2,Plane} from 'lucide-react';
import {IslandRetailRoom3d} from './IslandRetailRoom3d';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import IslandStick from './IslandStick';
import {limitMoveVector,sweepFreeMovement} from './freeMovement';
import type {IslandPoint,IslandState} from './engine';
import {atRetailStand,retailWalkable,RETAIL_ENTRY} from './islandRetailActions';
import {AIR_NAME,AIR_SEASONS,AIR_STATIONS,AIR_ROUTES,AIR_CARGO,type AirCargo} from './islandAirportData';
import {airRound,airWeight,type AirResult} from './islandAirportActions';
import {FARM_SEASON_NAMES} from './islandFarmSeasons';
import './islandMuseumDinosaur.css';
import './islandAirport.css';
const keys:Record<string,readonly [number,number]>={KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0],KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1]};
type Draft={key:string;route:number;cargo:readonly AirCargo[];stage:0|1|2};
const fresh=(key:string):Draft=>({key,route:-1,cargo:[],stage:0});
export function IslandAirport({state,lang,paused,lowQuality,sound,onCheck,onVoyage,voyageNotice}:{
 state:IslandState;lang:0|1|2;paused:boolean;lowQuality?:boolean;sound:boolean;
 onVoyage?:(d:VoyageDestination)=>void;voyageNotice?:string;
 onCheck:(p:IslandPoint,key:string,route:number,cargo:readonly AirCargo[],station:0|1|2)=>AirResult;
}){

 const exitThroughDoor=useIslandIndoorDoor(RETAIL_ENTRY); const L=(a:string,b:string,c:string)=>[a,b,c][lang];
 const [point,setPoint]=useState<IslandPoint>(RETAIL_ENTRY),pos=useRef<IslandPoint>(RETAIL_ENTRY);
 const stick=useRef({x:0,z:0}),held=useRef(new Set<string>());
 const round=airRound(state),active=[0,1,2].find(i=>atRetailStand(point,i))??-1;
 const [session,setSession]=useState(()=>fresh(round.key)),[notice,setNotice]=useState<AirResult>();
 const draft=session.key===round.key?session:fresh(round.key);
 const [flight,setFlight]=useState(0),flightActive=flight>=10;
 const count=state.airPassport?.postcards.length??0;
 const collect=state.airPassport?.postcards.includes(round.season);
 const edit=(d:Draft)=>{setSession(d);setNotice(undefined);};
 const check=(i:0|1|2)=>{
  const result=onCheck(pos.current,round.key,draft.route,draft.cargo,i);
  if(result==='ready'&&i<2)setSession({...draft,stage:i===0?1:2});
  if(result==='recorded'||result==='duplicate')setFlight(10);
  setNotice(result);
 };
 const messages:Record<AirResult,string>={
  ready:L('確認できました。次の場所へどうぞ。','Checked. Head to the next station.','かくにん できたよ。つぎの ばしょへ。'),
  recorded:L('今季の空の絵はがきを受け取りました。','You collected this season’s sky postcard.','いまの きせつの そらの はがきを もらったよ。'),
  'wrong-route':L('季節と行き先の案内を見比べてみよう。','Match the destination to the season.','きせつと いきさきを みくらべよう。'),
  'wrong-weight':L('荷物を2つ選び、合計を指定の重さに合わせよう。','Choose two bags with the requested total weight.','にもつを ふたつ えらび、あわせた おもさを ぴったりに。'),
  'too-far':L('窓口の前に移動してください。','Walk up to the station.','まどぐちの まえまで あるこう。'),
  closed:L('受付は7:00〜19:00です。','The airfield is open from 07:00 to 19:00.','うけつけは 7じから 19じまで。'),
  stale:L('島の記録が変わりました。開き直してください。','Island records changed. Please reopen.','しまの きろくが かわったよ。ひらきなおしてね。'),
  unavailable:L('この窓口は使えません。','This station is unavailable.','この まどぐちは つかえないよ。'),
  duplicate:L('今季の絵はがきは受け取り済みです。','This season’s postcard is already in your collection.','この きせつの はがきは もう もっているよ。'),
  'save-failed':L('保存できませんでした。もう一度受け取れます。','Could not save. You can collect it again.','ほぞん できなかったよ。もういちど うけとれるよ。'),
 };
 const [playing,setPlaying]=useState(false),audio=useRef<AudioContext|null>(null);
 const stopTheme=()=>{const c=audio.current;audio.current=null;if(c)void c.close().catch(()=>{});};
 useEffect(()=>{if(paused||!sound||!round.open){stopTheme();setPlaying(false);}return stopTheme;},[paused,sound,round.open]);
 useEffect(()=>setNotice(undefined),[round.key,active]);
 useEffect(()=>{
  if(!flightActive)return;
  if(paused||matchMedia('(prefers-reduced-motion: reduce)').matches){setFlight(0);return;}
  let frame=0;const start=performance.now();
  const fly=(t:number)=>{const fraction=Math.min(1,(t-start)/1250);if(fraction===1){setFlight(0);return;}setFlight(10+Math.round(fraction*60)/60);frame=requestAnimationFrame(fly);};
  frame=requestAnimationFrame(fly);
  return()=>cancelAnimationFrame(frame);
 },[flightActive,paused]);

 function theme(){
  if(playing){stopTheme();setPlaying(false);return;} if(!sound||paused||!round.open)return;
  try{
   const ctx=new AudioContext();audio.current=ctx;setPlaying(true);
   const notes=[64,67,71,74,76,74,71,69,72],start=ctx.currentTime+.06;
   notes.forEach((n,i)=>{
    const o=ctx.createOscillator(),g=ctx.createGain(),t=start+i*.23;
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
 return <section className="island-dino-wing island-camp island-airport" data-island-airport data-air-pose={point.x.toFixed(3)+','+point.z.toFixed(3)} data-air-station={active} data-air-postcards={count} data-air-flight={flightActive?'launching':'rest'}>
  <div className="island-dino-stage"><b>{AIR_NAME[lang]}</b>
   <IslandRetailRoom3d kind="airport" owner={state} avatar={state.avatar} wear={state.wardrobe?.wear} point={point} active={active} progress={flightActive?flight:collect?3:draft.stage} lowQuality={lowQuality}
    label={L('飛行機と荷物のはかりがある3Dターミナル','3D terminal with an airplane and luggage scales','ひこうきと はかりが ある ターミナル')}
    fallback={<svg viewBox="0 0 350 270" role="img" aria-label={L('飛行場の平面図','Airfield floor plan','ひこうじょうの ちず')}>
     <rect width="350" height="270" rx="14" fill="#e6eff7"/><path d="M10 143H340v54H10zM150 56h50v206h-50z" fill="#9dbbd0"/>
     {[1,3,5].map((x,i)=><g key={x}><rect x={x*50} y={46} width="50" height="57" rx="8" fill={active===i?'#f3cd78':'#385572'}/><text x={x*50+25} y={83} textAnchor="middle" fill={active===i?'#314653':'#fff7e3'}>{i+1}</text></g>)}
     <IslandIndoorMarker avatar={state.avatar} lang={lang} x={point.x*50+25} z={point.z*45+23}/>
    </svg>}/>
   <IslandStick disabled={paused} label={L('飛行場の中を歩く','Walk around the airfield','ひこうじょうの なかを あるく')} onVector={(x,z)=>{stick.current={x,z};}}/>
  </div>
  <div className="island-dino-content">
   <IslandFacilityNotes><div className="island-dino-count"><b><Clock3 size={15}/>07:00–19:00</b><b><Plane size={16}/>{L('空の絵はがき','Sky postcards','そらの はがき')} {count}/4</b></div>
   <p>{L('案内係のそら：季節の飛行ルートを選んで、荷物を量ろう。今日はここから島の上を飛ぶ見本便を見送るよ。','Sora: Pick a seasonal route and weigh the bags. We’ll watch a demonstration flight from the terminal.','あんないの そら：きせつの いきさきを えらび、にもつを はかろう。みほんの ひこうきを ここから みおくるよ。')}</p>
   <ol className="island-camp-steps">{AIR_STATIONS.map((label,i)=><li key={label[1]} aria-current={active===i?'step':undefined}><span>{i+1}</span>{label[lang]}</li>)}</ol></IslandFacilityNotes>
   {!round.open?<p data-air-closed>{messages.closed}</p>:null}
   <IslandFacilityMenu status={notice&&<p data-air-result={notice} role="status">{messages[notice]}</p>} lang={lang} rows={AIR_STATIONS.map(label=>label[lang])} nearby={active} closed={!(round.open)}>{()=>
   !round.open?null:active<0?<p>{L('窓口の前へ歩くと調べられます。','Walk up to a station to use it.','まどぐちの まえまで あるこう。')}</p>:<div className="island-dino-card">
    <h3>{AIR_STATIONS[active][lang]}</h3>
    {active===0?<> {onVoyage&&<section aria-label={L('離島行きの出発便','Passenger departures','りとうゆきの しゅっぱつびん')} className="island-air-passenger-desk">
     <h4><Plane size={16}/>{L('離島行きの出発便','Passenger departures','りとうゆきの しゅっぱつびん')}</h4>
     <p>{L('離島を選んで搭乗します。下の見本便の練習は不要です。','Choose an island and board. The demo-flight practice below is optional.','りとうを えらんで のろう。したの れんしゅうは しなくても のれるよ。')}</p>
     <IslandVoyageBoard lang={lang} state={state} transport="plane" onSail={d=>{if(!paused&&atRetailStand(pos.current,0))onVoyage(d);}} disabled={paused}/>
    </section>}{voyageNotice&&<p role="status">{voyageNotice}</p>}<p>{L('今季の行き先を選ぼう。','Find the route for the current season.','いまの きせつの いきさきを えらぼう。')} <b>{FARM_SEASON_NAMES[round.season][lang]}</b></p>
     <div className="air-options">{AIR_ROUTES.map((r,i)=><button key={r[1]} data-air-route={i} aria-pressed={draft.route===i} disabled={paused} onClick={()=>edit({...fresh(round.key),route:i})}>{FARM_SEASON_NAMES[AIR_SEASONS[i]][lang]} · {r[lang]}</button>)}</div>
     <button data-air-check="route" disabled={paused||draft.route<0} onClick={()=>check(0)}>{L('ルートを確認','Check route','いきさきの かくにん')}</button></>
    :active===1?(draft.stage<1?<p>{L('先に飛行案内で行き先を選んでください。','Choose a destination at the route desk first.','さきに ひこう あんないへ。')}</p>:<>
     <p>{L('2つの荷物をぴったりこの重さに。','Choose two bags to match this weight.','ふたつの にもつを、この おもさに。')} <b>{round.target} kg</b></p>
     <div className="air-options">{AIR_CARGO.map(c=><button key={c.id} data-air-bag={c.id} aria-pressed={draft.cargo.includes(c.id)} disabled={paused} onClick={()=>edit({...draft,stage:1,cargo:draft.cargo.includes(c.id)?draft.cargo.filter(id=>id!==c.id):[...draft.cargo,c.id]})}>{c.name[lang]} · {c.weight} kg</button>)}</div>
     <p role="status" data-air-weight>{L('合計','Total','ごうけい')} {airWeight(draft.cargo)} kg</p>
     <button data-air-check="cargo" disabled={paused||draft.cargo.length!==2} onClick={()=>check(1)}>{L('荷物を確認','Check luggage','にもつの かくにん')}</button></>)
    :<><p>{collect?messages.duplicate:draft.stage===2?L('飛行機を見送って、今季の絵はがきを受け取ろう。','Send off the plane and collect this season’s postcard.','ひこうきを みおくって、はがきを うけとろう。'):L('先に行き先と荷物を確認してください。','Check both the route and luggage first.','さきに いきさきと にもつの かくにんを。')}</p>
     <button data-air-check="postcard" disabled={paused||draft.stage!==2||flightActive} onClick={()=>check(2)}>{collect?L('見本便をもう一度見る','Watch another demonstration','みほんの ひこうき は もういちど'):L('見送って絵はがきを受け取る','Send off and collect postcard','みおくって はがきを もらう')}</button>
     <ul className="island-air-routes">{AIR_SEASONS.filter(s=>state.airPassport?.postcards.includes(s)).map(s=><li key={s} data-air-stamp={s}><span>✈</span><b>{AIR_ROUTES[AIR_SEASONS.indexOf(s)][lang]}</b></li>)}</ul></>}
   </div>
   }</IslandFacilityMenu>


   <button type="button" data-air-music disabled={!round.open||!sound||paused} aria-pressed={playing} onClick={theme}><Music2 size={15}/>{playing?L('音楽を止める','Stop music','おんがくを とめる'):L('飛行場の曲を聴く','Play the airfield theme','ひこうじょうの おんがくを きく')}</button>
  </div>
 </section>;
}
