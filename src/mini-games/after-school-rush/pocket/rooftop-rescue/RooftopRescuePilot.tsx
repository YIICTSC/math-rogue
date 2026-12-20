import { nativeDestination, usePocketNativeAudio } from '../nativeAudio';
import {useEffect,useRef,useState} from 'react';
import type {PointerEvent} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {loadRooftopRescue,rooftopAsset,ROOF,ROOF_TITLE,ROOF_INTRO,ROOF_ACTIVE,ROOF_WAIT_END,ROOF_OVER,type RoofFrame,type RooftopPort} from './rooftopRescuePort';
import {rooftopKanaPath,rooftopKanaWidth,rooftopWords} from './rooftopLcdWords';
import './rooftop-rescue.css';
type Palette='original'|'pocket';
type RoofWord=keyof typeof rooftopWords;
export type RooftopRescueProps={
 onBack?:()=>void;coreBytes?:BufferSource;language?:'ja'|'en';palette?:Palette;
 embedded?:boolean;paused?:boolean;seed?:number;
 onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void;
};
const fullSave='learning-rogue:rooftop-rescue-record-v1';
const authors='https://github.com/BertVeer/Rooftop/tree/cb8e9203f62f5ce49423742aa3fb7bc6e1ca3847';
const directionBits=['up','left','down','right'] as const;
const widths=[20,21,21,29,23];
const kbd:Record<string,number>={ArrowUp:ROOF.up,ArrowDown:ROOF.down,ArrowLeft:ROOF.left,ArrowRight:ROOF.right,
 w:ROOF.up,s:ROOF.down,a:ROOF.left,d:ROOF.right,z:ROOF.a,x:ROOF.b,' ':ROOF.a,Enter:ROOF.a,Escape:ROOF.b};
const t=(lang:'ja'|'en',j:string,e:string)=>lang==='ja'?j:e;
const loadBest=()=>{
 try{const n=Math.floor(Number(localStorage.getItem(fullSave))||0);return Math.max(0,Math.min(65535,n));}catch{return 0;}
};
function storeBest(n:number){try{localStorage.setItem(fullSave,String(n));}catch{/* storage is optional */}}
function LcdLabel({lang,label}:{lang:'ja'|'en';label:RoofWord}){
 const [kana,en]=rooftopWords[label];
 if(lang==='en')return <span data-rr-word={label}>{en}</span>;
 const width=rooftopKanaWidth(kana)+2;
 return <svg className="rr-kana" viewBox={`0 0 ${width} 9`} role="img" aria-label={kana}
   shapeRendering="crispEdges" data-rr-word={label} data-rr-kana={kana}
   style={{width:`min(100%, ${(width/9).toFixed(3)}em)`}}><path d={rooftopKanaPath(kana,1,1)} fill="currentColor"/></svg>;
}
function City({f,palette}:{f:RoofFrame|null;palette:Palette}){
 const mono=palette==='original',bg=mono?'#000':'#101d38',ink=mono?'#fff':'#eff8ff';
 const lantern=mono?ink:'#f8bb76',mint=mono?ink:'#88e4d1',plum=mono?ink:'#e9a7d6',wall=mono?bg:'#2c4153',ghost=mono?bg:'#253650';
 return <svg className="rr-board" viewBox="0 0 128 64" shapeRendering="crispEdges" role="img" aria-label="128 × 64" data-rr-lcd={palette}>
  <path fill={bg} d="M0 0h128v64H0z"/>
  <path fill={ghost} d="M0 42h8v-3h5v16h9V33h9v6h5v17h9V29h11v20h13V35h10v17h8V38h7v5h6v13h8V32h18v32H0z"/>
  <path fill={ink} d="M9 7h1v1H9z M27 10h1v1h-1z M51 4h1v1h-1z M76 8h1v1h-1z M95 5h1v1h-1z M119 7h1v1h-1z"/>
  {f?.buildings.map((b,i)=>{
   const y=b.y+b.sink,x=b.x,w=widths[i],fire=b.fire>=480&&i<4;
   return <g key={i} data-rr-building={i} data-rr-waiting={b.waiting} data-rr-building-phase={b.phase}>
    <rect x={x} y={y} width={w} height={Math.max(0,65-y)} fill={wall} stroke={i===4?mint:ink} strokeWidth=".6"/>
    <path d={`M${x} ${y}h${w}`} stroke={i===4?mint:ink} strokeWidth="1.35"/>
    {y<62&&Array.from({length:Math.floor(w/6)},(_,j)=><path key={j} fill={i===4?mint:ink}
      d={`M${x+3+j*6} ${y+5-(j%2)}h2v3h-2z M${x+3+j*6} ${y+12+(j%2)}h2v3h-2z`}/>)}
    {i===4&&<path fill={mint} d={`M${x+1} ${y-4}h4v1h-4z M${x+15} ${y-4}h4v1h-4z`}/>}
    {fire&&[0,1,2].slice(0,b.fire>=900?3:b.fire>=720?2:1).map(n=><path key={n} fill={lantern}
      d={`M${x+4+n*5} ${y+5}l2-4 1 2 1-3 2 5z`}/>)}
   </g>;})}
  {f?.people.filter(d=>d.state>=2).map((d,i)=><g key={i} data-rr-person={d.roof} data-person-state={d.state}
      transform={`translate(${d.x} ${d.y})`}>
    <rect x="1" y="0" width="3" height="2" fill={ink}/>
    <path fill={lantern} d="M2 2h2v1h2v1H4v1l1 2H4l-1-2-1 2H1l1-2V4H0V3h2z"/>
   </g>)}
  {f?.sky.active&&<g transform={`translate(${f.sky.x} ${f.sky.y})`} data-rr-sky-hazard>
    <path fill={plum} d="M0 5h2V3h3V2h3v1h3v2h2v2H0z"/>
    <path fill={bg} d="M4 4h1v1H4z M7 4h1v1H7z"/>
   </g>}
  {!!f?.aircraft.active&&<g data-rr-aircraft={f.aircraft.stop}>
    {f.rope.length>0&&<path data-rr-rope d={`M${f.rope.x} ${f.rope.y}v${f.rope.length}m-1 0h3`}
       fill="none" stroke={mint} strokeWidth=".7" strokeDasharray={f.rope.moving?'2 1':undefined}/>}
    <g transform={`translate(${f.aircraft.x} ${f.aircraft.y})`}>
    {f.aircraft.disabled?<path fill={lantern} d="M0 7h5V2h3l1 3 4-3 4 4-2 3-5 2-4-3H0z"/>:
     <><path fill={mint} d="M0 4h5L8 2h7l6 2-3 5H6L3 7H0z"/>
       <path fill={ink} d="M8 4h6v2H7z M10 0h10v1H10z M2 1h5v1H2z M9 9h8v1H9z"/>
       <path fill={bg} d="M10 4h1v2h-1z M14 7h2v1h-2z"/></>}
    </g>
   </g>}
  <g aria-hidden="true"><rect x="106" y="55" width="21" height="8" fill={bg} stroke={ink} strokeWidth=".5"/>
   <text x="116.5" y="61" textAnchor="middle" fontWeight="700" fontSize="6" fill={ink}>{f?.state===ROOF_TITLE?f.best:f?.score??0}</text></g>
 </svg>;
}

export default function RooftopRescuePilot({onBack,coreBytes,language='ja',palette='original',embedded=false,paused=false,seed,
 onPlayable,onTrialEnd,onScore}:RooftopRescueProps){
 const pocketAudio=usePocketNativeAudio();
 const [f,show]=useState<RoofFrame|null>(null),[error,setError]=useState(false),[attempt,setAttempt]=useState(0);
 const [menu,setMenu]=useState(false),[selection,setSelection]=useState(0),[credits,setCredits]=useState(false),[audio,setAudio]=useState(false);
 const [won,setWon]=useState<boolean|null>(null),[pressed,setPressed]=useState(0),[randomSeed]=useState(()=>1+Math.floor(Math.random()*2147483645));
 const current=useRef({embedded,paused,menu,selection,credits,audio,seed,randomSeed,onPlayable,onTrialEnd,onScore});
 current.current={embedded,paused,menu,selection,credits,audio,seed,randomSeed,onPlayable,onTrialEnd,onScore};
 const port=useRef<RooftopPort|null>(null), frame=useRef<RoofFrame|null>(null), goal=useRef<boolean|null>(null), started=useRef(false);
 const touched=useRef(new Map<number,number>()), keys=useRef(new Map<string,number>()), pulse=useRef(0), voice=useRef<AudioContext|null>(null);
 const setFrame=(x:RoofFrame)=>{frame.current=x;show(x);};
 const clear=()=>{touched.current.clear();keys.current.clear();pulse.current=0;setPressed(0);};
 const select=(i:number)=>{current.current.selection=i;setSelection(i);};
 const drawWord=(label:RoofWord)=><LcdLabel label={label} lang={language}/>;
 const words=(j:string,e:string)=>t(language,j,e);
 const openSound=()=>{
   if(typeof AudioContext==='undefined')return;
   try{voice.current??=new AudioContext();void voice.current.resume().catch(()=>{});}catch{/* optional */}
 };
 const tone=(event:number)=>{
   const v=voice.current;if(!current.current.audio||!v||v.state!=='running'||![2,3,4,8].includes(event))return;
   try{const o=v.createOscillator(),g=v.createGain(),at=v.currentTime;
     o.type='triangle';o.frequency.setValueAtTime(event===2?530:268,at);
     o.frequency.exponentialRampToValueAtTime(event===2?810:210,at+.135);
     g.gain.setValueAtTime(.044,at);g.gain.exponentialRampToValueAtTime(.0001,at+.16);
     o.connect(g).connect(nativeDestination(pocketAudio, v));o.start(at);o.stop(at+.17);
   }catch{/* optional */}
 };
 const setOpen=(m:boolean)=>{clear();current.current.menu=m;setMenu(m);};
 const start=()=>{const p=port.current;if(!p)return;clear();started.current=false;setFrame(p.start());};
 function action(bit:number){
   const c=current.current,s=frame.current,p=port.current;if(!p||!s||c.paused||goal.current!==null)return;
   if(c.credits){if(bit===ROOF.a||bit===ROOF.b){current.current.credits=false;setCredits(false);setOpen(false);}return;}
   if(bit===ROOF.b){if(!c.embedded&&s.state!==ROOF_OVER&&s.state!==ROOF_WAIT_END){if(!c.menu)select(0);setOpen(!c.menu);}return;}
   if(c.menu){
      if(bit===ROOF.up)select((c.selection+3)%4);
      if(bit===ROOF.down)select((c.selection+1)%4);
      if(bit===ROOF.a){
        if(c.selection===0){const a=!c.audio;c.audio=a;setAudio(a);if(a)openSound();}
        if(c.selection===1){setOpen(false);if(s.state===ROOF_TITLE)start();else setFrame(p.end());}
        if(c.selection===2){storeBest(0);setOpen(false);setFrame(p.boot(c.seed??c.randomSeed,0));}
        if(c.selection===3){c.credits=true;setCredits(true);}
      }
      return;
   }
   if(s.state===ROOF_TITLE){if(bit===ROOF.a)start();return;}
   if(s.state===ROOF_ACTIVE)pulse.current|=bit;
 }
 useEffect(()=>{
   let valid=true;port.current=null;frame.current=null;show(null);setError(false);setWon(null);goal.current=null;
   started.current=false;setOpen(false);setCredits(false);
   loadRooftopRescue(coreBytes).then(p=>{
    if(!valid)return;
    port.current=p;setFrame(p.boot(seed??(embedded?3:randomSeed),embedded?0:loadBest()));
   },()=>{if(valid)setError(true);});
   return()=>{valid=false;port.current=null;touched.current.clear();keys.current.clear();pulse.current=0;};
 },[coreBytes,embedded,seed,attempt]);
 useEffect(()=>{if(paused)clear();},[paused]);
 useEffect(()=>{
   let raf=0,prev=0,budget=0;
   const run=(ts:number)=>{
    const c=current.current,p=port.current;
    if(p&&frame.current&&!c.paused&&!c.menu&&!document.hidden&&goal.current===null){
      budget+=prev?Math.max(0,Math.min(70,ts-prev)):0;
      while(budget>=1000/60&&goal.current===null){
        budget-=1000/60;
        let input=pulse.current;pulse.current=0;
        if(frame.current?.state===ROOF_ACTIVE){touched.current.forEach(bit=>{input|=bit;});keys.current.forEach(bit=>{input|=bit;});}
        const before=frame.current,next=p.tick(input);
        if(c.embedded&&!started.current&&next.state===ROOF_ACTIVE){
          started.current=true;c.onPlayable?.();
        }
        if(next.score!==(before?.score??0))c.onScore?.(next.score);
        if(!c.embedded&&next.best!==(before?.best??0))storeBest(next.best);
        if(c.embedded&&(next.score>=1||next.finished)){
          goal.current=next.score>=1;setWon(goal.current);clear();c.onTrialEnd?.(goal.current);
        }
        if(next.event)tone(next.event);
        if(next.state!==ROOF_TITLE||before?.state!==ROOF_TITLE)setFrame(next);
        else frame.current=next;
      }
    }else budget=0;
    prev=ts;raf=requestAnimationFrame(run);
   };
   raf=requestAnimationFrame(run);
   const down=(e:KeyboardEvent)=>{
     const c=current.current;if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||c.paused||!port.current||e.repeat)return;
     const k=e.key.length===1?e.key.toLowerCase():e.key,bit=kbd[k];if(!bit)return;
     if((k===' '||k==='Enter')&&e.target instanceof HTMLElement&&e.target.closest('button,a,input'))return;
     e.preventDefault();
     if(frame.current?.state===ROOF_ACTIVE&&!c.menu&&bit!==ROOF.b)keys.current.set(k,bit);
     action(bit);
   };
   const up=(e:KeyboardEvent)=>keys.current.delete(e.key.length===1?e.key.toLowerCase():e.key);
   const hide=()=>{if(document.hidden)clear();};
   window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clear);
   document.addEventListener('visibilitychange',hide);
   return()=>{cancelAnimationFrame(raf);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear);
    document.removeEventListener('visibilitychange',hide);void voice.current?.close().catch(()=>{});voice.current=null;};
 },[]);
 const syncTouch=()=>setPressed([...touched.current.values()].reduce((a,b)=>a|b,0));
 const disabled=(bit:number)=>!f||paused||error||goal.current!==null||(bit===ROOF.b&&embedded)
  ||(!menu&&f?.state!==ROOF_ACTIVE&&bit<ROOF.a);
 const hold=(bit:number,e:PointerEvent<HTMLButtonElement>)=>{
   if(e.button!==0||disabled(bit))return;
   try{e.currentTarget.setPointerCapture(e.pointerId);}catch{/* presses remain valid */}
   if(f?.state===ROOF_ACTIVE&&!menu&&bit!==ROOF.b){touched.current.set(e.pointerId,bit);syncTouch();}
   action(bit);
 };
 const release=(e:PointerEvent<HTMLButtonElement>)=>{touched.current.delete(e.pointerId);syncTouch();};
 const btn=(n:number,label:string,mark?:string)=><button type="button" key={n} className="arduboy-control" data-rr-key={n}
  aria-label={label} disabled={disabled(n)} data-held={pressed&n?true:undefined}
  onPointerDown={e=>hold(n,e)} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
  onClick={e=>{if(e.detail===0)action(n);}}>{mark}</button>;
 const phase=error?'error':!f?'loading':won===true?'won':won===false?'over':paused?'paused':credits?'credits':menu?'menu'
   :f.state===ROOF_TITLE?'ready':f.state===ROOF_INTRO?'intro':f.state===ROOF_WAIT_END||f.state===ROOF_OVER?'over':'active';
 const menuWords:readonly RoofWord[]=[audio?'soundOn':'soundOff',f?.state===ROOF_TITLE?'ready':'end','reset','credits'];
 const dirLabels={up:words('上・ロープを上げる','Up · reel in'),left:words('左','Left'),down:words('下・ロープを下ろす','Down · lower rope'),right:words('右','Right')};
 return <section lang={language} className="rr-pilot arduboy-device" aria-label={words('魔法科・屋上救助隊','Academy Rooftop Rescue')}
  data-rr-phase={phase} data-rr-embedded={embedded||undefined} data-rr-frame={f?.frame} data-rr-stop={f?.aircraft.stop}
  data-rr-moving={f?.aircraft.moving} data-rr-onboard={f?.aircraft.onboard} data-rr-grabbed={f?.rope.occupied} data-rr-rope-length={f?.rope.length}>
  {!embedded&&<header><div><small>{words('学習ローグ · 学園アーケード','LEARNING ROGUE · CAMPUS ARCADE')}</small>
    <h1>{words('魔法科・屋上救助隊','Academy Rooftop Rescue')}</h1></div>
    {onBack&&<button type="button" className="rr-option" onClick={onBack}>{words('もどる','Back')}</button>}
  </header>}
  <div className="rr-stats">
    <span>{words('救助','Rescued')} <strong data-rr-score>{f?.score??0}</strong>{embedded?' / 1':''}</span>
    <span>{words('機内','Onboard')} <strong>{f?.aircraft.onboard??0} / 3</strong></span>
    {!embedded&&<span>{words('最高','Best')} <strong data-rr-best>{f?.best??0}</strong></span>}
  </div>
  <PocketDeviceFrame native compact={embedded} state={phase==='active'?'play':phase}
   controlsLabel={words('ポケット筐体の操作','Pocket hardware controls')}
   menu={!embedded&&<button type="button" className="arduboy-case-reset" aria-label={words('メニュー','Menu')}
     disabled={disabled(ROOF.b)} onClick={()=>action(ROOF.b)}>MENU</button>}
   directions={directionBits.map(n=>btn(ROOF[n],dirLabels[n]))}
   actions={<>{btn(ROOF.a,words('A 開始・ロープ','A · start or rope'),'A')}{btn(ROOF.b,words('B メニュー','B · menu'),'B')}</>}
   lcd={<div className="rr-screen">
     <City f={f} palette={palette}/>
     {phase!=='active'&&<div className="rr-message" lang={language} data-rr-message={phase}>
       {phase==='menu'?<ul>{menuWords.map((w,i)=><li key={w} data-rr-option={selection===i||undefined}>{selection===i?'▶ ':''}{drawWord(w)}</li>)}</ul>
        :phase==='credits'?<>{drawWord('credits')}<small>Bert van’t Veer</small></>
        :drawWord(phase)}
     </div>}
   </div>}
  />
  {error&&<button type="button" className="rr-option" onClick={()=>setAttempt(i=>i+1)}>{words('読み込みなおす','Retry loading')}</button>}
  <p className="rr-help">{words('左右で屋上へ。↓でロープをおろし、↑で引き上げ、右端へ運ぼう。','Fly left/right. Lower with ↓, reel in with ↑, and deliver to the far right.')}</p>
  {!embedded&&<p className="rr-credit">{words('原作ロジック','Original logic')}: <a href={authors}>Rooftop Rescue · Bert van’t Veer</a> · <a href={rooftopAsset('licenses/bert-veer-rooftop-rescue-MIT.txt')}>MIT</a> · <a href={rooftopAsset('arcade/rooftop-rescue/SOURCE.txt')}>{words('出典','Source')}</a></p>}
 </section>;
}
