import {IslandFacilityMenu,IslandFacilityNotes} from './IslandFacilityMenu';
import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {useEffect,useRef,useState} from 'react';
import {Clock3,Music2,Star} from 'lucide-react';
import {IslandRetailRoom3d} from './IslandRetailRoom3d';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import IslandStick from './IslandStick';
import {limitMoveVector,sweepFreeMovement} from './freeMovement';
import type {IslandPoint,IslandState} from './engine';
import {atRetailStand,retailWalkable,RETAIL_ENTRY} from './islandRetailActions';
import {FAIR_NAME,FAIR_SEASONS,FAIR_STATIONS,FAIR_TOKENS,FAIR_EVENTS,type FairToken} from './islandFairData';
import {fairRound,type FairResult} from './islandFairActions';
import './islandMuseumDinosaur.css';
import './islandFair.css';
const keys:Record<string,readonly [number,number]>={KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0],KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1]};
type Draft={key:string;pattern:readonly FairToken[];stage:0|1|2};
const fresh=(key:string):Draft=>({key,pattern:[],stage:0});
export function IslandFair({state,lang,paused,lowQuality,sound,onCheck}:{
 state:IslandState;lang:0|1|2;paused:boolean;lowQuality?:boolean;sound:boolean;
 onCheck:(p:IslandPoint,key:string,pattern:readonly FairToken[],station:0|1|2)=>FairResult;
}){

 const exitThroughDoor=useIslandIndoorDoor(RETAIL_ENTRY); const L=(a:string,b:string,c:string)=>[a,b,c][lang];
 const [point,setPoint]=useState<IslandPoint>(RETAIL_ENTRY),pos=useRef<IslandPoint>(RETAIL_ENTRY);
 const stick=useRef({x:0,z:0}),held=useRef(new Set<string>());
 const round=fairRound(state),active=[0,1,2].find(i=>atRetailStand(point,i))??-1;
 const [session,setSession]=useState(()=>fresh(round.key)),[notice,setNotice]=useState<FairResult>();
 const draft=session.key===round.key?session:fresh(round.key);
 const [ride,setRide]=useState(0),rideActive=ride>=10;
 const count=state.fairAlbum?.badges.length??0;
 const collect=state.fairAlbum?.badges.includes(round.season);
 const edit=(d:Draft)=>{setSession(d);setNotice(undefined);};
 const check=(i:0|1|2)=>{
  const result=onCheck(pos.current,round.key,draft.pattern,i);
  if(result==='ready'&&i<2)setSession({...draft,stage:i===0?1:2});
  if(result==='recorded'||result==='duplicate')setRide(10);
  setNotice(result);
 };
 const messages:Record<FairResult,string>={
  ready:L('できました。次の場所へどうぞ。','Ready. Head to the next station.','できたよ。つぎの ばしょへ。'),
  recorded:L('今季の記念バッジをアルバムに追加しました。','This season’s badge is in your album.','いまの きせつの バッジを アルバムに いれたよ。'),
  'wrong-pattern':L('左から順に、見本と同じ形を並べてみよう。','Match the lantern shapes from left to right.','ひだりから、みほんと おなじ かたちを ならべよう。'),
  'too-far':L('遊び場の前まで歩いてください。','Walk up to the station.','あそびばの まえまで あるこう。'),
  closed:L('開園は10:00〜20:00です。','The fair is open from 10:00 to 20:00.','ゆうえんちは 10じから 20じまで。'),
  stale:L('島の記録が変わりました。開き直してください。','Island records changed. Please reopen.','しまの きろくが かわったよ。ひらきなおしてね。'),
  unavailable:L('この遊び場は使えません。','This station is unavailable.','ここでは いま あそべないよ。'),
  duplicate:L('バッジは取得済みです。何度でも遊べます。','You already have this badge. Ride again anytime.','バッジは もっているよ。なんどでも あそべるよ。'),
  'save-failed':L('保存できませんでした。もう一度受け取れます。','Could not save. You can collect it again.','ほぞん できなかったよ。もういちど うけとれるよ。'),
 };
 const [playing,setPlaying]=useState(false),audio=useRef<AudioContext|null>(null);
 const stopTheme=()=>{const c=audio.current;audio.current=null;if(c)void c.close().catch(()=>{});};
 useEffect(()=>{if(paused||!sound||!round.open){stopTheme();setPlaying(false);}return stopTheme;},[paused,sound,round.open]);
 useEffect(()=>setNotice(undefined),[round.key,active]);
 useEffect(()=>{
  if(!rideActive)return;
  if(paused||matchMedia('(prefers-reduced-motion: reduce)').matches){setRide(0);return;}
  let frame=0;const start=performance.now();
  const tick=(t:number)=>{const fraction=Math.min(1,(t-start)/2400);if(fraction===1){setRide(0);return;}setRide(10+Math.round(fraction*60)/60);frame=requestAnimationFrame(tick);};
  frame=requestAnimationFrame(tick);
  return()=>cancelAnimationFrame(frame);
 },[rideActive,paused]);

 function theme(){
  if(playing){stopTheme();setPlaying(false);return;} if(!sound||paused||!round.open)return;
  try{
   const ctx=new AudioContext();audio.current=ctx;setPlaying(true);
   const notes=[72,76,79,77,74,77,76,72,67],start=ctx.currentTime+.06;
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
 const token=(id:FairToken,i:number)=><span key={i} className="fair-token" data-fair-symbol={id}><b aria-hidden="true" style={{color:FAIR_TOKENS[id].color}}>{FAIR_TOKENS[id].icon}</b>{FAIR_TOKENS[id].name[lang]}</span>;
 const festival=FAIR_EVENTS[FAIR_SEASONS.indexOf(round.season)][lang];
 return <section className="island-dino-wing island-camp island-fair" data-island-fair data-fair-pose={point.x.toFixed(3)+','+point.z.toFixed(3)} data-fair-station={active} data-fair-badges={count} data-fair-ride={rideActive?'moving':'rest'}>
  <div className="island-dino-stage"><b>{FAIR_NAME[lang]}</b>
   <IslandRetailRoom3d kind="fair" owner={state} avatar={state.avatar} wear={state.wardrobe?.wear} point={point} active={active} progress={rideActive?ride:collect?3:draft.stage} lowQuality={lowQuality}
    label={L('回転木馬とランタンがある3D遊園地','3D fairground with lanterns and a carousel','かいてんもくばと ランタンが ある ゆうえんち')}
    fallback={<svg viewBox="0 0 350 270" role="img" aria-label={L('遊園地の平面図','Fairground floor plan','ゆうえんちの ちず')}>
     <rect width="350" height="270" rx="14" fill="#fae7c6"/><path d="M10 143H340v54H10zM150 56h50v206h-50z" fill="#d68d85"/>
     {[1,3,5].map((x,i)=><g key={x}><rect x={x*50} y={46} width="50" height="57" rx="8" fill={active===i?'#f3cd78':'#87596e'}/><text x={x*50+25} y={83} textAnchor="middle" fill={active===i?'#382638':'#fff7e3'}>{['🎟','✧','★'][i]}</text></g>)}
     <IslandIndoorMarker avatar={state.avatar} lang={lang} x={point.x*50+25} z={point.z*45+23}/>
    </svg>}/>
   <IslandStick disabled={paused} label={L('遊園地の中を歩く','Walk around the fairground','ゆうえんちの なかを あるく')} onVector={(x,z)=>{stick.current={x,z};}}/>
  </div>
  <div className="island-dino-content">
   <IslandFacilityNotes><div className="island-dino-count"><b><Clock3 size={15}/>10:00–20:00</b><b><Star size={16}/>{L('記念バッジ','Souvenir badges','きねん バッジ')} {count}/4</b></div>
   <p><b>{festival}</b> · {L('係のくるみ：きっぷを受け取って、ランタンの形を並べよう。メリーゴーラウンドまで来たら記念バッジがもらえるよ。','Kurumi: Pick up a free ticket and put the lantern shapes in order. Finish at the carousel to earn a badge.','かかりの くるみ：きっぷを もらい、ランタンの かたちを ならべよう。メリーゴーラウンドで バッジを もらえるよ。')}</p>
   <ol className="island-camp-steps">{FAIR_STATIONS.map((label,i)=><li key={label[1]} aria-current={active===i?'step':undefined}><span>{i+1}</span>{label[lang]}</li>)}</ol></IslandFacilityNotes>
   {!round.open?<p data-fair-closed>{messages.closed}</p>:null}
   <IslandFacilityMenu status={notice&&<p data-fair-result={notice} role="status">{messages[notice]}</p>} lang={lang} rows={FAIR_STATIONS.map(label=>label[lang])} nearby={active} closed={!(round.open)}>{()=>
   !round.open?null:active<0?<p>{L('遊び場の前へ歩こう。','Walk up to a station.','あそびばの まえまで あるこう。')}</p>:<div className="island-dino-card">
    <h3>{FAIR_STATIONS[active][lang]}</h3>
    {active===0?<><p>{L('きっぷは無料。ランタンのお題は季節によって変わります。','Tickets are free. The lantern puzzle changes with the seasons.','きっぷは むりょう。ランタンの おだいは きせつで かわるよ。')}</p>
     <button data-fair-check="ticket" disabled={paused||draft.stage>0} onClick={()=>check(0)}>{draft.stage>0?L('きっぷ受取済み','Ticket collected','きっぷ うけとりずみ'):L('きっぷを受け取る','Collect free ticket','きっぷを もらう')}</button></>
    :active===1?(draft.stage<1?<p>{L('先にきっぷを受け取ってください。','Collect a ticket first.','さきに きっぷを もらおう。')}</p>:<>
     <p>{L('見本の左から右へ。同じ形を選ぼう。','Copy the lantern shapes from left to right.','みほんを ひだりから みて、おなじ かたちを えらぼう。')}</p>
     <div className="fair-pattern" data-fair-target>{round.pattern.map(token)}</div>
     <div className="fair-pattern fair-answer" data-fair-answer aria-live="polite">{[0,1,2].map(i=>draft.pattern[i]?token(draft.pattern[i],i):<span key={i} className="fair-token">{i+1}</span>)}</div>
     <div className="fair-options">{(Object.keys(FAIR_TOKENS) as FairToken[]).map(t=><button key={t} data-fair-token={t} disabled={paused||draft.pattern.length>=3} onClick={()=>edit({...draft,stage:1,pattern:[...draft.pattern,t]})}>{token(t,0)}</button>)}</div>
     <div className="fair-options">
      <button data-fair-erase disabled={paused||!draft.pattern.length} onClick={()=>edit({...draft,stage:1,pattern:draft.pattern.slice(0,-1)})}>{L('1つ戻す','Undo last','ひとつ もどす')}</button>
      <button data-fair-check="lantern" disabled={paused||draft.pattern.length!==3} onClick={()=>check(1)}>{L('並びを確認','Check the order','じゅんばんを かくにん')}</button>
     </div></>)
    :<><p>{draft.stage===2?L('星の回転木馬を回して遊ぼう。バッジは各季節に1つです。','Start the star carousel. Collect one badge per season.','ほしの かいてんもくばで あそぼう。バッジは きせつに ひとつ。'):L('きっぷとランタンを先にどうぞ。','Get a ticket and solve the lantern puzzle first.','さきに きっぷと ランタンへ。')}</p>
     <button data-fair-check="ride" disabled={paused||draft.stage!==2||rideActive} onClick={()=>check(2)}>{collect?L('回転木馬をもう一度回す','Start carousel again','もういちど かいてんもくばを まわす'):L('回転木馬を回してバッジを受け取る','Start carousel and collect badge','かいてんもくばを まわして バッジを もらう')}</button>
     <ul className="fair-album">{FAIR_SEASONS.filter(s=>state.fairAlbum?.badges.includes(s)).map(s=><li key={s} data-fair-badge={s}><span aria-hidden="true">★</span><b>{FAIR_EVENTS[FAIR_SEASONS.indexOf(s)][lang]}</b></li>)}</ul></>}
   </div>
   }</IslandFacilityMenu>


   <button type="button" data-fair-music disabled={!round.open||!sound||paused} aria-pressed={playing} onClick={theme}><Music2 size={15}/>{playing?L('音楽を止める','Stop music','おんがくを とめる'):L('遊園地の曲を聴く','Play the fairground theme','ゆうえんちの おんがくを きく')}</button>
  </div>
 </section>;
}
