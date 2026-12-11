import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {CivicStaffMarker,IslandCivicSeason} from './IslandCivicSeason';
import {IslandDiningTheme} from './IslandDiningTheme';
import {IslandRetailRoom3d} from './IslandRetailRoom3d';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,ChevronLeft,ChevronRight,MoonStar,Telescope} from 'lucide-react';
import {getConditions,type IslandPoint,type IslandState} from './engine';
import {limitMoveVector,movementCell,sweepFreeMovement} from './freeMovement';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import IslandStick from './IslandStick';
import {besideSkyConsole,SKY_ENTRY,skyOpen,skyWalkable,type SkyCode} from './islandObservatoryActions';
import {isSkyCardPhase,phaseModel,SKY_CARD_PHASES,SKY_HOURS,SKY_NAMES,SKY_PHASES,type SkyPhase} from './islandObservatoryData';
import './islandLibrary.css';
const keys:Record<string,readonly[number,number]>={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]};
const status:Record<SkyCode,readonly[string,string,string]>={
 recorded:['観測カードに記録しました。','Observation card saved.','かんそくカードに きろくしたよ。'],
 already:['その形は記録済みです。','That phase is already recorded.','その かたちは きろくずみだよ。'],
 'wrong-sample':['新月・上弦・満月・下弦の4つを記録できます。','Record the new, first quarter, full and last quarter phases.','しんげつ・じょうげん・まんげつ・かげんを きろくできるよ。'],
 far:['観測台の隣まで歩こう。','Walk up to the observation console.','かんそくだいの となりまで あるこう。'],
 closed:['閉館中です。観測台は開館後に使えます。','The console is available during opening hours.','いまは しまっています。あいたら つかえるよ。'],
 unavailable:['今は観測を記録できません。','This record is unavailable now.','いまは きろくできないよ。'],
 stale:['島の記録が変わりました。','The island save changed.','しまの きろくが かわったよ。'],
 'save-failed':['保存できなかったため、カードは変えていません。','Could not save. Observation cards are unchanged.','ほぞんできなかったよ。カードは そのままです。'],
};
function MoonDiagram({phase,label,caption,orbitCaption,lightCaption}:{phase:SkyPhase;label:string;caption:string;orbitCaption:string;lightCaption:string}){
 const f=phaseModel(phase),x=86+Math.cos(f.angle)*57,y=85-Math.sin(f.angle)*57;
 return <svg viewBox="0 0 327 174" role="img" aria-label={label} data-moon-diagram={phase} data-moon-lit={f.lit}>
  <rect width="327" height="174" rx="13" fill="#182b48"/>
  <path d="M172 17v141" stroke="#3b5876" strokeDasharray="4 5"/>
  <circle cx="86" cy="85" r="57" fill="none" stroke="#7195ae" strokeDasharray="3 4"/>
  <path d="M156 59h-17m17 13h-17M156 85h-17m17 13h-17m17 13h-17m5-5-5 5 5 5" stroke="#fad68c" strokeWidth="1.9" fill="none"/><text x="156" y="22" textAnchor="end" fill="#f8d792" fontSize="11">{lightCaption}</text>
  <circle cx="86" cy="85" r="16" fill="#58a6af"/><path d="M84 72q8 0 7 5l-4 4 2 4-7 10-5-5 2-7-4-4z" fill="#a6cd9c"/>
  <circle cx={x} cy={y} r="9" fill="#6b819e" stroke="#d4dae2" strokeWidth="1"/><path d={`M${x} ${y-8}a8 8 0 0 1 0 16z`} fill="#ffe1a7"/>
  <circle cx="248" cy="82" r="48" fill="#334766" stroke="#8ea5bd" strokeWidth="1.4"/>
  <g transform={`translate(248 82) scale(${f.mirror?-1:1} 1)`}>
   {f.index===4?<circle r="47.5" fill="#f7dfa9"/>:f.index!==0&&<path fill="#f7dfa9" d={`M0 -47.5 A47.5 47.5 0 0 1 0 47.5 ${f.terminatorScale===0?'L0 -47.5':`A${47.5*f.terminatorScale} 47.5 0 0 ${f.litPastHalf?1:0} 0 -47.5`}Z`}/>}
  </g>
  <text x="86" y="158" textAnchor="middle" fill="#dae8ec" fontSize="10">{orbitCaption}</text>
  <text x="248" y="152" textAnchor="middle" fill="#e5ecf2" fontSize="12">{caption}</text>
 </svg>;
}
type Props={state:IslandState;lang:0|1|2;lowQuality?:boolean;sound?:boolean;paused:boolean;onRecord:(p:IslandPoint,phase:SkyPhase)=>SkyCode;onBack:()=>void};
export function IslandObservatory({state,lang,lowQuality,sound,paused,onRecord,onBack}:Props){

 const exitThroughDoor=useIslandIndoorDoor(SKY_ENTRY); const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [pos,setPos]=useState<IslandPoint>(SKY_ENTRY),actual=useRef<IslandPoint>(SKY_ENTRY),held=useRef(new Set<string>()),stick=useRef({x:0,z:0});
 const [selected,select]=useState<SkyPhase>('new'),[using,useConsole]=useState(false),[result,setResult]=useState<SkyCode>();
 const point=movementCell(pos),near=besideSkyConsole(pos),open=skyOpen(state),recorded=state.skyLedger?.recorded??[];
 const stop=()=>{held.current.clear();stick.current={x:0,z:0};};
 const active=using&&near&&open,blocked=paused||active;
 useEffect(()=>{
  if(blocked){stop();return;}
  let ref=0,last=performance.now();
  const down=(e:KeyboardEvent)=>{if(!Object.hasOwn(keys,e.code)||e.metaKey||e.ctrlKey||e.altKey)return;e.preventDefault();held.current.add(e.code);};
  const up=(e:KeyboardEvent)=>{held.current.delete(e.code);};
  const tick=(t:number)=>{
   const elapsed=Math.max(0,Math.min(.05,(t-last)/1000));last=t;let x=0,z=0;
   for(const k of held.current){x+=keys[k][0];z+=keys[k][1];}
   const v=limitMoveVector(Math.sign(x)+stick.current.x,Math.sign(z)+stick.current.z),p=actual.current;
   if(v.x||v.z){if(exitThroughDoor(p,v.x*elapsed*3.2,v.z*elapsed*3.2))return;const n=sweepFreeMovement(p,v.x*elapsed*3.2,v.z*elapsed*3.2,skyWalkable);if(n.x!==p.x||n.z!==p.z){actual.current=n;setPos(n);}}
   ref=requestAnimationFrame(tick);
  };
  ref=requestAnimationFrame(tick);window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',stop);document.addEventListener('visibilitychange',stop);
  return()=>{cancelAnimationFrame(ref);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',stop);document.removeEventListener('visibilitychange',stop);stop();};
 },[blocked]);
 const index=SKY_PHASES.indexOf(selected),f=phaseModel(selected),name=SKY_NAMES[selected][lang];
 const change=(d:number)=>{select(SKY_PHASES[(index+d+8)%8]);setResult(undefined);};
 return <section className="island-library-room island-sky-room" data-island-sky data-sky-position={point.x+','+point.z} data-sky-pose={pos.x.toFixed(3)+','+pos.z.toFixed(3)}>
  <div className="island-library-stage island-sky-stage">
   <div className="island-library-stage-title"><Telescope size={17}/>{L('月あかり天文台','Moonlight Observatory','つきあかり てんもんだい')}</div>
   <IslandRetailRoom3d kind="sky" point={pos} active={near?0:-1} progress={index} label={L('天文台の3D表示','3D observatory','てんもんだいの 3Dひょうじ')} owner={state} avatar={state.avatar} wear={state.wardrobe?.wear} look={state.clothesWardrobe?.wear} hair={state.salonStyle?.look} staffVisible={open} lowQuality={lowQuality} fallback={<svg viewBox="0 0 280 240" role="img" aria-label={L('天文台の観測台','Observatory console','てんもんだいの かんそくだい')}>
    <rect width="280" height="240" rx="12" fill="#465b74"/>
    {Array.from({length:42},(_,i)=><rect key={i} x={i%7*40+1} y={Math.floor(i/7)*40+1} width="38" height="38" rx="4" fill={(i+Math.floor(i/7))%2?'#8197a6':'#718699'}/>)}
    <path d="M106 77h68v150h-68z" fill="#4f687a"/><rect x="122" y="204" width="36" height="33" rx="6" fill="#9b8d79"/>
    <g transform="translate(140 60)"><rect x="-28" y="-17" width="56" height="37" rx="7" fill="#304755"/>
      <circle cy="-15" r="15" fill="#f1d394"/><circle cx="7" cy="-21" r="14" fill="#4c6a85"/><path d="M-11 7h22" stroke="#f6dfb1" strokeWidth="2"/></g>
    <g fill="#405e6b"><rect x="39" y="75" width="41" height="43" rx="7"/><rect x="199" y="75" width="41" height="43" rx="7"/></g>
    <g stroke="#c3ded7" strokeWidth="1.5" fill="none"><circle cx="60" cy="91" r="9"/><circle cx="220" cy="94" r="12"/><path d="M48 91h24m135 3h26m-13-13v26"/></g>
    {open&&<CivicStaffMarker kind="sky" tile={40}/>}
    <IslandIndoorMarker avatar={state.avatar} lang={lang} x={pos.x*40+20} z={pos.z*40+20}/>
   </svg>}/>

   <IslandStick disabled={blocked} label={L('天文台を歩く','Walk in the observatory','てんもんだいを あるく')} onVector={(x,z)=>{stick.current={x,z};}}/>
  </div>
  <div className="island-library-content">
   <div className="island-library-strip"><b>{SKY_HOURS.open}:00–{SKY_HOURS.close}:00 · {open?L('開館中','Open','あいています'):L('閉館中','Closed','しまっています')}</b><b>{recorded.length}/4 {L('観測カード','observations','かんそくカード')}</b></div>
   <p>{L('観測員のソラ：月の位置を動かして、地球から見える明るい部分をくらべよう。','Observer Sora: Move the Moon and compare the sunlit part visible from Earth.','かんそくいんの ソラ：つきの ばしょを うごかして、ちきゅうから みえる あかるい ぶぶんを くらべよう。')}</p>
   <IslandDiningTheme kind="sky" lang={lang} enabled={Boolean(sound&&open&&!blocked)}/>
   {open&&!blocked&&<IslandCivicSeason kind="sky" lang={lang} season={getConditions(state).season}/>}
   {!active&&<p>{L('中央の観測台の隣まで歩いてください。','Walk beside the console in the middle.','まんなかの かんそくだいの となりまで あるこう。')}</p>}
   {near&&!active&&<button type="button" data-sky-open disabled={!open||paused} onClick={()=>{stop();useConsole(true);}}><MoonStar size={16}/>{L('月の模型を動かす','Use the Moon model','つきの もけいを うごかす')}</button>}
   {active&&<article className="island-library-panel island-sky-panel" data-sky-current={selected}>
    <h3>{name} · {L('見える明るい部分','Visible lit area','みえる あかるい ぶぶん')} {f.lit}%</h3>
    <MoonDiagram phase={selected} label={name} caption={L('地球からの見え方','View from Earth','ちきゅうからの みえかた')} orbitCaption={L('地球と月を上から','Earth and Moon from above','ちきゅうと つきを うえから')} lightCaption={L('太陽の光','Sunlight','たいようの ひかり')}/>
    <p>{L('月は太陽に向いた側が明るくなります。この模型は位置関係を単純化していて、実際の月齢や月食は予測しません。','Sunlight lights the side facing the Sun. This simplified model does not forecast the real Moon or eclipses.','つきは たいように むいた ほうが あかるいよ。この もけいは ほんとうの つきや げっしょくを よそうしません。')}</p>
    <div className="island-library-stations">
     <button type="button" data-sky-prev onClick={()=>change(-1)}><ChevronLeft size={16}/>{L('前の位置','Previous position','まえの ばしょ')}</button>
     <button type="button" data-sky-next onClick={()=>change(1)}>{L('次の位置','Next position','つぎの ばしょ')}<ChevronRight size={16}/></button>
     <button type="button" data-sky-record disabled={paused||!isSkyCardPhase(selected)||recorded.includes(selected)} onClick={()=>setResult(onRecord(actual.current,selected))}>{L('カードに記録','Record card','カードに きろく')}</button>
     <button type="button" data-sky-close onClick={()=>{useConsole(false);stop();}}>{L('模型を閉じる','Close model','もけいを とじる')}</button>
    </div>
   </article>}
   <div className="island-library-stations">{SKY_CARD_PHASES.map(k=><span key={k} data-sky-card={k} data-current={recorded.includes(k)}>{SKY_NAMES[k][lang]}{recorded.includes(k)?' ✓':''}</span>)}</div>
   <p role="status" data-sky-result={result??''}>{result?status[result][lang]:''}</p>
   <button type="button" onClick={()=>{stop();onBack();}}><ArrowLeft size={16}/>{L('天文台の外へ','Leave observatory','てんもんだいの そとへ')}</button>
  </div>
 </section>;
}
