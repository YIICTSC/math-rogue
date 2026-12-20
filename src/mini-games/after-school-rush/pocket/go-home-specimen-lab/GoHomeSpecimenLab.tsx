import { focusPocketCabinet } from '../focusPocketCabinet';
import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {gameText} from '../../copy';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {loadGo,readGo,GoPhase,type GoCore,type GoPalette,type GoScreen} from './goHomeCore';
import {renderGo} from './goHomeVisual';
import './goHome.css';

const T={
 title:['Go Home：学ロ 標本搬送ラボ','Go Home: Learning Rogue Specimen Lab','ゴーホーム：がくロ ひょうほん はんそうラボ'],
 loading:['搬送ラボの準備中…','Preparing the specimen lab…','はんそうラボの じゅんびちゅう…'],
 error:['搬送ラボを読み込めませんでした。','Could not load the specimen lab.','はんそうラボが よみこめませんでした。'],
 retry:['再試行','Retry','もういちど'],
 play:['十字キーで3台を同じ向きにすべらせ、すべての台座へ。Aで一手戻す。Bでこの面をやり直す。','Slide all three couriers with the D-pad. A undoes the last slide. B restarts this board.','じゅうじで 3だいを おなじ むきに すべらせよう。Aで ひとつ もどす。Bで このめんを やりなおす。'],
 start:['Aで最初から、Bで続きから。','A starts a new run. B continues.','Aで はじめから。Bで つづきから。'],
 clear:['3台の搬送完了！ 次の面へ進みます。','All three delivered! The next board will begin.','3だい とどいた！ つぎの めんへ。'],
 trial:['3台の搬送完了！','All three delivered!','3だい とどいた！'],
 ending:['16の課題をすべてクリア！','All 16 lab boards cleared!','16の かだいを クリア！'],
 up:['上','Up','うえ'],left:['左','Left','ひだり'],down:['下','Down','した'],right:['右','Right','みぎ'],
 back:['戻る','Back','もどる'],source:['出典','Source','しゅってん'],build:['ビルド情報','Build','ビルド'],
 controls:['ゲーム操作','Game controls','ゲームそうさ'],original:['原作','Based on','げんさく'],
 lcd:['ロボットで標本を運ぶラボ','Lab for robot specimen couriers','ロボットで ひょうほんを はこぶ ラボ'],
} as const;
const DIR='arcade/go-home-specimen-lab/';
const url=(name:string)=>new URL(DIR+name,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
const SOURCE='https://github.com/FrankVanDeVen/GoHome/blob/4fda4c85657aff0186f5bfc1d557298b78ab82ee/GoHome.ino';
const SAVE='learning-rogue:go-home-specimen-lab:v1';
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
 languageMode?:LanguageMode;palette?:GoPalette;embedded?:boolean;paused?:boolean;coreUrl?:string;
 onBack?:()=>void;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void;
};
export function GoHomeSpecimenLab({languageMode='JAPANESE',palette='original',embedded=false,paused=false,coreUrl,
 onBack,onPlayable,onTrialEnd,onScore}:Props){
 const trial=embedded&&!!onTrialEnd;
 const root=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null),core=useRef<GoCore|null>(null);
 const held=useRef(new Map<string,number>()),masks=useRef<number[]>([]),ended=useRef(false);
 const pointerClick=useRef<{bit:number;at:number}|undefined>(undefined);
 const [screen,setScreen]=useState<GoScreen>(),[error,setError]=useState(false),[attempt,retry]=useState(0);
 const live=useRef({languageMode,palette,paused,onPlayable,onTrialEnd,onScore});
 live.current={languageMode,palette,paused,onPlayable,onTrialEnd,onScore};
 const bits=()=>{let n=0;held.current.forEach(bit=>{n|=bit;});return n;};
 function setBit(id:string,bit:number,down:boolean){
  if(down&&(!core.current||live.current.paused||ended.current))return;
 
  const old=bits();
  if(down)held.current.set(id,bit);else held.current.delete(id);
  const next=bits();
  if(old!==next){
   if(masks.current.length>=32)masks.current=[old];
   masks.current.push(next);
  }
 }
 function clearInput(){held.current.clear();masks.current=[];core.current?.go_release();}
 useEffect(()=>{
  const stop=new AbortController();let raf=0,last=0,budget=0,key='',look='',ready=false,prev=-1,progress=0,waitPad=false,wasPaused=false;
  clearInput();ended.current=false;setError(false);setScreen(undefined);
  const blur=()=>{clearInput();last=budget=0;waitPad=true;};
  window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  function frame(c:GoCore,now:number){
   if(stop.signal.aborted)return;
   if(document.hidden){blur();raf=requestAnimationFrame(t=>frame(c,t));return;}
   const opts=live.current;
   if(opts.paused){if(!wasPaused)clearInput();budget=0;waitPad=true;}
   else if(last&&!ended.current)budget+=Math.min(now-last,70);
   wasPaused=opts.paused;last=now;
   while(budget>=1000/60&&!ended.current){
    const pad=gamepad();
    if(!pad)waitPad=false;
    c.go_tick((masks.current.shift()??bits())|(waitPad?0:pad));
    budget-=1000/60;
    const phase=c.go_read(0),saved=c.go_read(2);
    // A loaded short board, a no-op direction, idle undo or reset does not qualify a Rush encounter.
    if(!ready&&phase===GoPhase.Play&&(!trial||c.go_read(3)>0)){ready=true;opts.onPlayable?.();}
    if(!trial&&saved!==progress){
     progress=saved;
     try{localStorage.setItem(SAVE,String(saved));}catch{}
    }
    if(phase!==prev&&phase===GoPhase.Clear){
     const result=readGo(c);
     const points=Math.max(1,trial?700-result.moves*10:(result.stage+1)*1000-result.moves*10-Math.floor(result.ticks/60));
     opts.onScore?.(points);
     if(trial){ended.current=true;opts.onTrialEnd?.(true);}
    }
    prev=phase;
   }
   const r=c.go_read,k=[r(0),r(1),r(2),r(3),r(4),r(5),r(8)].join(':');
   const view=k+':'+opts.languageMode+':'+opts.palette;
   if(look!==view||key!==k){
    const s=readGo(c);
    if(key!==k){key=k;setScreen(s);}
    const brush=canvas.current?.getContext('2d');
    if(brush){look=view;renderGo(brush,s,opts.palette,opts.languageMode!=='ENGLISH');}
   }
   raf=requestAnimationFrame(t=>frame(c,t));
  }
  void loadGo(coreUrl??url('core.wasm'),stop.signal).then(c=>{
   if(stop.signal.aborted)return;
   if(!trial)try{const n=Number(localStorage.getItem(SAVE));if(Number.isInteger(n)&&n>=0&&n<16)progress=n;}catch{}
   core.current=c;c.go_reset(progress,trial?1:0);
   if(root.current?.contains(document.activeElement)!==true)focusPocketCabinet(root.current);
   raf=requestAnimationFrame(t=>frame(c,t));
  }).catch(()=>{if(!stop.signal.aborted)setError(true);});
  return ()=>{
   stop.abort();cancelAnimationFrame(raf);clearInput();core.current=null;
   window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',blur);
  };
 },[attempt,coreUrl,trial]);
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
  className="arduboy-control" disabled={!screen} aria-disabled={paused||ended.current||undefined} data-goh-control={bit}
  onPointerDown={e=>onPointer(e,bit,true)} onPointerUp={e=>onPointer(e,bit,false)}
  onPointerCancel={e=>setBit('p'+e.pointerId,bit,false)} onLostPointerCapture={e=>setBit('p'+e.pointerId,bit,false)}
  onClick={e=>{const recent=pointerClick.current;if(e.detail===0&&!(recent?.bit===bit&&performance.now()-recent.at<300)){
   setBit('assist'+bit,bit,true);setBit('assist'+bit,bit,false);
  }}}>{content}</button>;
 const directions=[button(4,tr(T.up)),button(1,tr(T.left)),button(8,tr(T.down)),button(2,tr(T.right))];
 const actions=[button(16,'A','A'),button(32,'B','B')];
 const hint=error?T.error:!screen?T.loading:screen.phase===GoPhase.Title?T.start:screen.phase===GoPhase.Clear?
  (trial?T.trial:screen.stage===screen.levels-1?T.ending:T.clear):T.play;
 return <section className="go-home-specimen-lab arduboy-device" ref={root} tabIndex={0} lang={languageMode==='ENGLISH'?'en':'ja'}
  aria-label={tr(T.title)} data-goh-phase={screen?.phase} data-goh-stage={screen?.stage}
  data-goh-board={screen?.tiles.join(',')} data-goh-moves={screen?.moves} data-goh-docks={screen?.docks}
  data-goh-undo={screen?.undo?1:0} data-goh-saved={screen?.saved} data-goh-embedded={embedded||undefined}
  onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)}
  onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clearInput();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{tr(T.back)}</button>}<h1>{tr(T.title)}</h1></header>}
  <figure>
   <PocketDeviceFrame directions={directions} actions={actions} native compact={embedded} controlsLabel={tr(T.controls)}
    lcd={<canvas width={128} height={64} ref={canvas} aria-label={tr(T.lcd)}/>}/>
   <figcaption aria-live="polite">{tr(hint)}{error&&!embedded&&<button type="button" onClick={()=>retry(i=>i+1)}>{tr(T.retry)}</button>}</figcaption>
  </figure>
  {!embedded&&<footer>{tr(T.original)} Go Home © <a href={SOURCE} target="_blank" rel="noopener noreferrer">Frank van de Ven</a> · <a href={url('COPYING.txt')} target="_blank" rel="noopener noreferrer">MIT</a> · <a href={url('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{tr(T.source)}</a> · <a href={url('BUILD.txt')} target="_blank" rel="noopener noreferrer">{tr(T.build)}</a></footer>}
 </section>;
}
export default GoHomeSpecimenLab;
