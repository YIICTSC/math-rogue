import { focusPocketCabinet } from '../focusPocketCabinet';
import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {gameText} from '../../copy';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {loadRing,readRing,RingMode,RingPhase,type RingCore,type RingPalette,type RingScreen} from './ringPuzzleCore';
import {renderRing} from './ringPuzzleVisual';
import './ringPuzzle.css';

const T={
 title:['リングパズル（Ring Puzzle）｜学ロ 星明かりの窓','Ring Puzzle: Learning Rogue Starlit Windows','リングパズル（Ring Puzzle）｜がくロ ほしあかりの まど'],
 loading:['窓の準備中…','Preparing the windows…','まどの じゅんびちゅう…'],
 error:['窓を読み込めませんでした。','Could not load the windows.','まどが よみこめませんでした。'],
 retry:['再試行','Retry','もういちど'],
 play:['十字で列や行を選び、Aを押したまま十字で回す。Bを押している間は完成図。','Pick a row or column with the D-pad. Hold A and press a direction to turn it; hold B to see the target.','じゅうじで れつ・ぎょうを えらぶ。Aを おしたまま じゅうじで まわす。Bを おしている あいだは みほん。'],
 preview:['完成図を表示中。Bを離すと戻る。','Showing the target. Release B to return.','みほんを ひょうじちゅう。Bを はなすと もどる。'],
 rotate:['回転モード。Aを押したまま十字キーを押そう。','Turn mode. Keep holding A and press a direction.','Aを おしたまま じゅうじキーを おそう。'],
 start:['AまたはBで窓の課題を選ぶ。','Press A or B to open the window challenges.','Aか Bで まどの かだいを えらぶ。'],
 shelf:['左右で課題を選ぶ。Aで開始、Bで戻る。','Select a challenge with Left/Right. A starts, B goes back.','さゆうで かだいを えらぶ。Aで はじめる、Bで もどる。'],
 clear:['窓がそろった！ Aで次へ、Bで課題一覧。','Windows restored! A continues, B returns to challenges.','まどが そろった！ Aで つぎ、Bで かだいの いちらん。'],
 trial:['窓がそろった！','Windows restored!','まどが そろった！'],
 ending:['12の課題をすべてクリア。最後の棚から毎回違う問題にも挑戦できる。','All 12 challenges complete. Try a fresh puzzle on the final shelf.','12の かだいを クリア。さいごの たなで まいかい ちがう まどに ちょうせん。'],
 up:['上','Up','うえ'],left:['左','Left','ひだり'],down:['下','Down','した'],right:['右','Right','みぎ'],
 back:['戻る','Back','もどる'],source:['出典','Source','しゅってん'],
 controls:['ゲーム操作','Game controls','ゲームそうさ'],original:['原作','Based on','げんさく'],
 lcd:['行と列を回転させる夜の窓','Starlit windows with rotating rows and columns','ぎょうと れつを まわす よるの まど'],
} as const;
const BASE='arcade/ring-puzzle-pilot/';
const url=(name:string)=>new URL(BASE+name,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
const SOURCE='https://github.com/SSNikolaevich/ring_puzzle_game/blob/5db7f50ecc477899727ba7250e387002420db007/ring_puzzle_game/Game.cpp';
const SAVE='learning-rogue:ring-puzzle:v1';
const KEY:Readonly<Record<string,number>>={ArrowLeft:1,ArrowRight:2,ArrowUp:4,ArrowDown:8,a:1,d:2,w:4,s:8,z:16,x:32,Enter:16};
function gamepad(){
 try{for(const p of navigator.getGamepads?.()??[]){
  if(!p?.connected)continue;
  return (p.buttons[14]?.pressed||(p.axes[0]??0)<-.25?1:0)|(p.buttons[15]?.pressed||(p.axes[0]??0)>.25?2:0)|
    (p.buttons[12]?.pressed||(p.axes[1]??0)<-.25?4:0)|(p.buttons[13]?.pressed||(p.axes[1]??0)>.25?8:0)|
    (p.buttons[0]?.pressed?16:0)|(p.buttons[1]?.pressed?32:0);
 }}catch{}
 return 0;
}

type Props={
 languageMode?:LanguageMode;palette?:RingPalette;embedded?:boolean;paused?:boolean;seed?:number;coreUrl?:string;
 onBack?:()=>void;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void;
};
export function RingPuzzlePilot({languageMode='JAPANESE',palette='original',embedded=false,paused=false,seed,coreUrl,
 onBack,onPlayable,onTrialEnd,onScore}:Props){
 const trial=embedded&&!!onTrialEnd;
 const root=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null),core=useRef<RingCore|null>(null);
 const held=useRef(new Map<string,number>()),masks=useRef<number[]>([]),ended=useRef(false);
 const pointerClick=useRef<{bit:number;at:number}|undefined>(undefined);
 const [screen,setScreen]=useState<RingScreen>(),[error,setError]=useState(false),[attempt,retry]=useState(0);
 const live=useRef({languageMode,palette,paused,onPlayable,onTrialEnd,onScore});
 live.current={languageMode,palette,paused,onPlayable,onTrialEnd,onScore};
 const bits=()=>{let n=0;held.current.forEach(bit=>{n|=bit;});return n;};
 function setBit(id:string,bit:number,down:boolean){
  if(down&&(!core.current||live.current.paused||ended.current))return;
  const old=bits();
  if(down)held.current.set(id,bit);else held.current.delete(id);
  const next=bits();
  if(old!==next){
   if(masks.current.length>=48)masks.current=[old];
   masks.current.push(next);
  }
 }
 function clearInput(){held.current.clear();masks.current=[];core.current?.ring_release();}
 useEffect(()=>{
  const stop=new AbortController();let raf=0,last=0,budget=0,key='',look='',ready=false,previousPhase=-1,progress=1,waitPad=false,wasPaused=false;
  clearInput();ended.current=false;setError(false);setScreen(undefined);
  const blur=()=>{clearInput();last=budget=0;waitPad=true;};
  window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  function frame(c:RingCore,now:number){
   if(stop.signal.aborted)return;
   if(document.hidden){blur();raf=requestAnimationFrame(t=>frame(c,t));return;}
   const opts=live.current;
   if(opts.paused){if(!wasPaused)clearInput();budget=0;waitPad=true;}
   else if(last&&!ended.current)budget+=Math.min(now-last,70);
   wasPaused=opts.paused;last=now;
   while(budget>=1000/60&&!ended.current){
    const pad=gamepad();
    if(!pad)waitPad=false;
    c.ring_tick((masks.current.shift()??bits())|(waitPad?0:pad));
    budget-=1000/60;
    const phase=c.ring_read(0);
    if(!ready&&phase===RingPhase.Play){ready=true;opts.onPlayable?.();}
    if(phase===RingPhase.Clear&&previousPhase!==RingPhase.Clear){
     const result=readRing(c);
     const points=Math.max(1,(result.stage+1)*1000-result.moves*6-Math.floor(result.elapsed/60));
     if(trial){ended.current=true;opts.onScore?.(points);opts.onTrialEnd?.(true);}
     else{
      if(result.unlocked>progress){
       progress=result.unlocked;try{localStorage.setItem(SAVE,String(progress));}catch{}
      }
      opts.onScore?.(points);
     }
    }
    previousPhase=phase;
   }
   const r=c.ring_read,k=[r(0),r(1),r(2),r(3),r(4),r(5),r(6),r(7),Math.floor(r(8)/60),r(9)].join(':');
   const view=k+':'+opts.languageMode+':'+opts.palette;
   if(look!==view||key!==k){
    const s=readRing(c);
    if(key!==k){key=k;setScreen(s);}
    const ctx=canvas.current?.getContext('2d');
    if(ctx){look=view;renderRing(ctx,s,opts.palette,opts.languageMode!=='ENGLISH');}
   }
   raf=requestAnimationFrame(t=>frame(c,t));
  }
  void loadRing(coreUrl??url('core.wasm'),stop.signal).then(c=>{
   if(stop.signal.aborted)return;
   if(!trial)try{const n=Number(localStorage.getItem(SAVE));if(Number.isInteger(n)&&n>=1&&n<=13)progress=n;}catch{}
   const entropy=seed??Math.floor((Date.now()%2**32)^Math.floor(Math.random()*2**31));
   core.current=c;c.ring_reset(progress,trial?1:0,entropy>>>0);
   if(root.current?.contains(document.activeElement)!==true)focusPocketCabinet(root.current);
   raf=requestAnimationFrame(t=>frame(c,t));
  }).catch(()=>{if(!stop.signal.aborted)setError(true);});
  return ()=>{
   stop.abort();cancelAnimationFrame(raf);clearInput();core.current=null;
   window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',blur);
  };
 },[attempt,coreUrl,trial,seed]);
 const tr=(s:Parameters<typeof gameText>[1])=>gameText(languageMode,s);
 const keyboard=(e:KeyboardEvent<HTMLElement>,down:boolean)=>{
  if(e.altKey||e.ctrlKey||e.metaKey||(e.key==='Enter'&&e.target instanceof HTMLButtonElement))return;
  const bit=KEY[e.key.length===1?e.key.toLowerCase():e.key];
  if(!bit)return;
  e.preventDefault();if(!down||!e.repeat)setBit('k'+e.code,bit,down);
 };
 const onPointer=(e:PointerEvent<HTMLButtonElement>,bit:number,down:boolean)=>{
  if(down){if(e.button!==0||paused||ended.current)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);}
  pointerClick.current={bit,at:performance.now()};setBit('p'+e.pointerId,bit,down);
 };
 const button=(bit:number,label:string,content?:ReactNode)=><button key={bit} type="button" aria-label={label}
  className="arduboy-control" disabled={!screen} aria-disabled={paused||ended.current||undefined} data-ring-control={bit}
  onPointerDown={e=>onPointer(e,bit,true)} onPointerUp={e=>onPointer(e,bit,false)}
  onPointerCancel={e=>setBit('p'+e.pointerId,bit,false)} onLostPointerCapture={e=>setBit('p'+e.pointerId,bit,false)}
  onClick={e=>{const recent=pointerClick.current;if(e.detail===0&&!(recent?.bit===bit&&performance.now()-recent.at<300)){
    setBit('assist'+bit,bit,true);setBit('assist'+bit,bit,false);
  }}}>{content}</button>;
 const directions=[button(4,tr(T.up)),button(1,tr(T.left)),button(8,tr(T.down)),button(2,tr(T.right))];
 const actions=[button(16,'A','A'),button(32,'B','B')];
 const hint=error?T.error:!screen?T.loading:screen.phase===RingPhase.Title?T.start:screen.phase===RingPhase.Shelf?T.shelf:
  screen.phase===RingPhase.Clear?(trial?T.trial:T.clear):screen.phase===RingPhase.End?T.ending:
  screen.mode===RingMode.Preview?T.preview:screen.mode===RingMode.Rotate?T.rotate:T.play;
 return <section className="ring-puzzle-pilot arduboy-device" ref={root} tabIndex={0} lang={languageMode==='ENGLISH'?'en':'ja'}
  aria-label={tr(T.title)} data-ring-phase={screen?.phase} data-ring-side={screen?.side} data-ring-stage={screen?.stage} data-ring-mode={screen?.mode}
  data-ring-x={screen?.x} data-ring-y={screen?.y} data-ring-board={screen?.tiles.join(',')} data-ring-moves={screen?.moves}
  data-ring-unlocked={screen?.unlocked} data-ring-outcome={screen?.outcome} data-ring-embedded={embedded||undefined}
  onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)}
  onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clearInput();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{tr(T.back)}</button>}<h1>{tr(T.title)}</h1></header>}
  <figure>
   <PocketDeviceFrame directions={directions} actions={actions} native compact={embedded} controlsLabel={tr(T.controls)}
    lcd={<canvas width={128} height={64} ref={canvas} aria-label={tr(T.lcd)}/>}/>
   <figcaption aria-live="polite">{tr(hint)}{error&&!embedded&&<button type="button" onClick={()=>retry(i=>i+1)}>{tr(T.retry)}</button>}</figcaption>
  </figure>
  {!embedded&&<footer>{tr(T.original)} Ring Puzzle © Skuratovich Sergey · <a href={url('COPYING.txt')} target="_blank" rel="noopener noreferrer">MIT</a> · <a href={SOURCE} target="_blank" rel="noopener noreferrer">{tr(T.source)}</a></footer>}
 </section>;
}
export default RingPuzzlePilot;
