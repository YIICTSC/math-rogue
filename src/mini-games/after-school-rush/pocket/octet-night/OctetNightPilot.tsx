import { focusPocketCabinet } from '../focusPocketCabinet';
import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {gameText} from '../../copy';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {loadOctet,readOctet,OctetPhase as P,type OctetCore,type OctetPalette,type OctetScreen} from './octetCore';
import {renderOctet} from './octetVisual';
import './octet.css';

const T={
 title:['オクテットナイト（Octet Night）｜学ロ 宵風菜園','Octet Night: Learning Rogue Evening Wind Gardens','オクテットナイト（Octet Night）｜がくロ よいかぜ さいえん'],
 loading:['菜園の準備中…','Preparing the garden…','さいえんの じゅんびちゅう…'],error:['菜園を読み込めませんでした。','Could not load the garden.','さいえんが よみこめませんでした。'],
 retry:['再試行','Retry','もういちど'],
 start:['Aで8つの菜園を選びます。昼と夜、それぞれの野菜を育てよう。','A opens the garden list. Grow crops by daylight and moonlight.','Aで さいえんを えらぶ。ひると よるの やさいを そだてよう。'],
 shelf:['左右で菜園を選び、Aで始めます。Bで戻ります。','Pick a garden with Left/Right; A starts, B goes back.','さゆうで さいえんを えらぶ。Aで はじめる、Bで もどる。'],
 play:['十字キーで移動、土の上でBで種まきと収穫。昼と夜に育つ野菜を、箱まで届けよう。Aで一時停止。','Move with the D-pad. Press B on a bed to plant or harvest; deliver both sun and moon crops to the crate. A pauses.','じゅうじで いどう、つちの うえで B。ひると よるの やさいを そだて、はこで Bを おす。Aで いちじていし。'],
 pause:['一時停止中。Aで菜園に戻ります。','Paused. A returns to the garden.','いちじていしちゅう。Aで さいえんに もどる。'],
 clear:['届きました！ Aで次の菜園、Bで菜園一覧に戻ります。','Delivery complete! A continues; B returns to the list.','とどいた！ Aで つぎの さいえん、Bで いちらんに もどる。'],
 trial:['両方の野菜が届きました！','Both crops delivered!','ふたつの やさいが とどいた！'],
 end:['8つの菜園をクリア。AかBで菜園一覧へ。','All 8 gardens cleared. A or B returns to the list.','8つの さいえんを クリア。Aか Bで いちらんへ。'],
 time:['時間切れ。','Time is up.','じかんぎれ。'],
 up:['上','Up','うえ'],left:['左','Left','ひだり'],down:['下','Down','した'],right:['右','Right','みぎ'],
 back:['戻る','Back','もどる'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],controls:['ゲーム操作','Game controls','ゲームそうさ'],
 original:['原作','Based on','げんさく'],lcd:['昼夜の切り替わる菜園','Garden with a changing day/night cycle','ひると よるが かわる さいえん'],
} as const;
const BASE='arcade/octet-night-pilot/';
const SOURCE='https://github.com/franalvarez21/OctetNight/blob/695be4d739d4765a25bb9e416ab123957b8a6e0d/OctetNight/src/utils/Cycle.h';
const SAVE='learning-rogue:octet-night-evening-wind:v1';
const KEY:Readonly<Record<string,number>>={ArrowLeft:1,ArrowRight:2,ArrowUp:4,ArrowDown:8,a:1,d:2,w:4,s:8,z:16,x:32,Enter:16};
const url=(file:string)=>new URL(BASE+file,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
function padMask(){
 try{for(const pad of navigator.getGamepads?.()??[]){if(!pad?.connected)continue;
  return (pad.buttons[14]?.pressed||(pad.axes[0]??0)<-.25?1:0)|(pad.buttons[15]?.pressed||(pad.axes[0]??0)>.25?2:0)|
    (pad.buttons[12]?.pressed||(pad.axes[1]??0)<-.25?4:0)|(pad.buttons[13]?.pressed||(pad.axes[1]??0)>.25?8:0)|
    (pad.buttons[0]?.pressed?16:0)|(pad.buttons[1]?.pressed?32:0);
 }}catch{}
 return 0;
}

type Props={languageMode?:LanguageMode;palette?:OctetPalette;embedded?:boolean;paused?:boolean;hostOwnsDeadline?:boolean;coreUrl?:string;
 onBack?:()=>void;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void;};
export function OctetNightPilot({languageMode='JAPANESE',palette='original',embedded=false,paused=false,hostOwnsDeadline=false,coreUrl,onBack,onPlayable,onTrialEnd,onScore}:Props){
 const trial=embedded&&!!onTrialEnd;
 const root=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null),core=useRef<OctetCore|null>(null);
 const held=useRef(new Map<string,number>()),masks=useRef<number[]>([]),ended=useRef(false);
 const pointerClick=useRef<{bit:number;at:number}|undefined>(undefined);
 const [screen,setScreen]=useState<OctetScreen>(),[error,setError]=useState(false),[attempt,retry]=useState(0);
 const live=useRef({languageMode,palette,paused,onPlayable,onTrialEnd,onScore});live.current={languageMode,palette,paused,onPlayable,onTrialEnd,onScore};
 const bits=()=>{let bit=0;held.current.forEach(v=>{bit|=v;});return bit;};
 function setBit(id:string,bit:number,down:boolean){
  if(down&&(!core.current||live.current.paused||ended.current))return;
  const old=bits();if(down)held.current.set(id,bit);else held.current.delete(id);
  const next=bits();if(next!==old){if(masks.current.length>=48)masks.current=[old];masks.current.push(next);}
 }
 function clearInput(){held.current.clear();masks.current=[];core.current?.oct_release();}
 useEffect(()=>{
  const stop=new AbortController();let raf=0,last=0,budget=0,key='',look='',ready=false,oldPhase=-1,waitPad=false,wasPaused=false,progress=1;
  clearInput();ended.current=false;setError(false);setScreen(undefined);
  const blur=()=>{clearInput();last=budget=0;waitPad=true;};
  window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  function frame(c:OctetCore,now:number){
   if(stop.signal.aborted)return;
   if(document.hidden){blur();raf=requestAnimationFrame(t=>frame(c,t));return;}
   const opts=live.current;
   if(opts.paused){if(!wasPaused)clearInput();budget=0;waitPad=true;}
   else if(last&&!ended.current)budget+=Math.min(now-last,70);
   wasPaused=opts.paused;last=now;
   while(budget>=1000/60&&!ended.current){
    const pad=padMask();if(!pad)waitPad=false;
    c.oct_tick((masks.current.shift()??bits())|(waitPad?0:pad));budget-=1000/60;
    const phase=c.oct_read(0);
    if(!ready&&c.oct_read(16)){ready=true;opts.onPlayable?.();}
    if(phase===P.Clear&&phase!==oldPhase){
     const result=readOctet(c),points=100*(result.stage+1)+20*result.delivered+2*result.seeds;
     if(trial){ended.current=true;opts.onScore?.(points);opts.onTrialEnd?.(true);}
     else {
      if(result.open>progress){progress=result.open;try{localStorage.setItem(SAVE,String(progress));}catch{}}
      opts.onScore?.(points);
     }
    }else if(trial&&phase===P.Time&&phase!==oldPhase){ended.current=true;opts.onTrialEnd?.(false);}
    oldPhase=phase;
   }
   const r=c.oct_read;
   const beds=Array.from({length:40},(_,i)=>r(i+80)).join('');
   const k=[r(0),r(1),r(2),r(3),r(4),r(5),r(6),r(7),r(8),r(9),r(12),r(16),r(18),beds,Math.floor(r(14)/60)].join(':');
   const visual=k+':'+opts.languageMode+':'+opts.palette+':'+r(11)+':'+r(20);
   if(look!==visual||key!==k){
    const s=readOctet(c);
    if(key!==k){key=k;setScreen(s);}
    const ctx=canvas.current?.getContext('2d');if(ctx){look=visual;renderOctet(ctx,s,opts.palette,opts.languageMode!=='ENGLISH');}
   }
   raf=requestAnimationFrame(t=>frame(c,t));
  }
  void loadOctet(coreUrl??url('core.wasm'),stop.signal).then(c=>{
   if(stop.signal.aborted)return;
   if(!trial)try{const n=Number(localStorage.getItem(SAVE));if(Number.isInteger(n)&&n>=1&&n<=8)progress=n;}catch{}
   core.current=c;c.oct_reset(progress,trial?1:0,hostOwnsDeadline?1:0);
   if(root.current?.contains(document.activeElement)!==true)focusPocketCabinet(root.current);
   raf=requestAnimationFrame(t=>frame(c,t));
  }).catch(()=>{if(!stop.signal.aborted)setError(true);});
  return ()=>{
   stop.abort();cancelAnimationFrame(raf);clearInput();core.current=null;
   window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',blur);
  };
 },[attempt,coreUrl,trial,hostOwnsDeadline]);
 const tr=(s:Parameters<typeof gameText>[1])=>gameText(languageMode,s);
 const keyboard=(e:KeyboardEvent<HTMLElement>,down:boolean)=>{
  if(e.altKey||e.ctrlKey||e.metaKey||(e.key==='Enter'&&e.target instanceof HTMLButtonElement))return;
  const bit=KEY[e.key.length===1?e.key.toLowerCase():e.key];if(!bit)return;
  e.preventDefault();if(!down||!e.repeat)setBit('k'+e.code,bit,down);
 };
 const pointer=(e:PointerEvent<HTMLButtonElement>,bit:number,down:boolean)=>{
  if(down){if(e.button!==0||paused||ended.current)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);}
  pointerClick.current={bit,at:performance.now()};setBit('p'+e.pointerId,bit,down);
 };
 const button=(bit:number,label:string,content?:ReactNode)=><button key={bit} type="button" aria-label={label}
  className="arduboy-control" disabled={!screen} aria-disabled={paused||ended.current||undefined} data-oc-control={bit}
  onPointerDown={e=>pointer(e,bit,true)} onPointerUp={e=>pointer(e,bit,false)}
  onPointerCancel={e=>setBit('p'+e.pointerId,bit,false)} onLostPointerCapture={e=>setBit('p'+e.pointerId,bit,false)}
  onClick={e=>{const recent=pointerClick.current;if(e.detail===0&&!(recent?.bit===bit&&performance.now()-recent.at<300)){
    setBit('assist'+bit,bit,true);setBit('assist'+bit,bit,false);
  }}}>{content}</button>;
 const directions=[button(4,tr(T.up)),button(1,tr(T.left)),button(8,tr(T.down)),button(2,tr(T.right))],actions=[button(16,'A','A'),button(32,'B','B')];

 const hint=error?T.error:!screen?T.loading:screen.phase===P.Title?T.start:screen.phase===P.Shelf?T.shelf:screen.phase===P.Pause?T.pause:
  screen.phase===P.Clear?(trial?T.trial:T.clear):screen.phase===P.End?T.end:screen.phase===P.Time?T.time:T.play;
 return <section className="octet-night-pilot arduboy-device" ref={root} tabIndex={0} lang={languageMode==='ENGLISH'?'en':'ja'}
  aria-label={tr(T.title)} data-oc-phase={screen?.phase} data-oc-stage={screen?.stage} data-oc-unlocked={screen?.open} data-oc-x={screen?.x}
  data-oc-y={screen?.y} data-oc-seeds={screen?.seeds} data-oc-sun={screen?.sun} data-oc-moon={screen?.moon} data-oc-delivered={screen?.delivered}
  data-oc-species={screen?.species} data-oc-goal={screen?.goal} data-oc-segment={screen?.segment} data-oc-tiles={screen?.tiles.join('')}
  data-oc-beds={screen?.beds.join('')} data-oc-selected={screen?.selected} data-oc-qualified={screen?.qualified||undefined}
  data-oc-embedded={embedded||undefined} onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)}
  onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clearInput();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{tr(T.back)}</button>}<h1>{tr(T.title)}</h1></header>}
  <figure>
   <PocketDeviceFrame directions={directions} actions={actions} native compact={embedded} controlsLabel={tr(T.controls)}
    lcd={<canvas width={128} height={64} ref={canvas} aria-label={tr(T.lcd)}/>}/>
   <figcaption aria-live="polite">{tr(hint)}{error&&!embedded&&<button type="button" onClick={()=>retry(i=>i+1)}>{tr(T.retry)}</button>}</figcaption>
  </figure>
  {!embedded&&<footer><span>{tr(T.original)} Octet Night © Fran J. Alvarez ·
   {' '}<a href={url('COPYING.txt')} target="_blank" rel="noopener noreferrer">BSD-3-Clause</a> ·
   {' '}<a href={url('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{tr(T.source)}</a> ·
   {' '}<a href={url('BUILD.txt')} target="_blank" rel="noopener noreferrer">{tr(T.build)}</a> ·
   {' '}<a href={SOURCE} target="_blank" rel="noopener noreferrer">C++</a></span></footer>}
 </section>;
}
export default OctetNightPilot;
