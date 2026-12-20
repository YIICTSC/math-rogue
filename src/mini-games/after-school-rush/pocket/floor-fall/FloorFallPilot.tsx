import { usePocketNativeAudio } from '../nativeAudio';
import { focusPocketCabinet } from '../focusPocketCabinet';
import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {gameText} from '../../copy';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {floorAudio,loadFloor,readFloor,FloorPhase,type FloorCore,type FloorPalette,type FloorScreen} from './floorFallCore';
import {renderFloor} from './floorFallVisual';
import './floorFall.css';

const T={
 title:['フロアフォール（Floor Fall）｜学ロ 灯りの地下水路','Floor Fall: Learning Rogue Lamplit Cistern','フロアフォール（Floor Fall）｜がくロ あかりの ちかすいろ'],
 loading:['地下水路の準備中…','Preparing the cistern…','ちかすいろの じゅんびちゅう…'],
 error:['地下水路を読み込めませんでした。','Could not load the cistern.','ちかすいろが よみこめませんでした。'],
 retry:['再試行','Retry','もういちど'],
 play:['十字で一歩。灯りは踏むたびに反転し、ひびの床は離れると崩れます。全部の灯りをつけよう。','Tap a direction for one step. Lamps toggle on arrival; cracked tiles wear out on departure. Light them all.','じゅうじで いっぽ。あかりは ふむたびに きりかわり、ひびの ゆかは はなれると くずれるよ。ぜんぶの あかりを つけよう。'],
 start:['Aで地下水路の課題を選ぶ。','A opens the cistern challenges.','Aで ちかすいろの かだいを えらぶ。'],
 shelf:['左右で課題を選ぶ。Aで開始、Bで戻る。','Left/Right selects a floor. A starts; B goes back.','さゆうで かだいを えらぶ。Aで はじめる、Bで もどる。'],
 clear:['全部ついた！ Aで次の課題、Bで課題一覧。','All lamps lit! A continues; B returns to the list.','ぜんぶ ついた！ Aで つぎへ、Bで かだいの いちらん。'],
 trial:['全部ついた！','All lamps lit!','ぜんぶ ついた！'],
 fell:['足場から落ちました。Aでやり直す、Bで課題一覧。','You fell. A retries; B returns to the list.','あしばから おちた。Aで やりなおす、Bで かだいの いちらん。'],
 trialFell:['足場から落ちました。','You fell.','あしばから おちた。'],
 ending:['地下水路の12の課題をすべてクリア！ Aで課題一覧。','All 12 cistern challenges complete! A returns to the list.','ちかすいろの 12の かだいを クリア！ Aで いちらん。'],
 up:['上','Up','うえ'],left:['左','Left','ひだり'],down:['下','Down','した'],right:['右','Right','みぎ'],
 back:['戻る','Back','もどる'],source:['出典','Source','しゅってん'],build:['ビルド情報','Build','ビルド'],
 controls:['ゲーム操作','Game controls','ゲームそうさ'],original:['原作','Based on','げんさく'],
 lcd:['灯りを切り替えて進む地下水路','Cistern with toggle lamps and crumbling floor','あかりを きりかえて すすむ ちかすいろ'],
} as const;
const DIR='arcade/floor-fall-pilot/';
const url=(name:string)=>new URL(DIR+name,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
const SOURCE='https://github.com/Pharap/FloorFall/blob/939195e13fc2f8a32b5a459aa6b392a295632ca8/FloorFall/src/States/GameplayState.cpp';
const SAVE='learning-rogue:floor-fall:v1';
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
 languageMode?:LanguageMode;palette?:FloorPalette;embedded?:boolean;paused?:boolean;muted?:boolean;getSfxLevel?:()=>number;coreUrl?:string;
 onBack?:()=>void;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void;
};
export function FloorFallPilot({languageMode='JAPANESE',palette='original',embedded=false,paused=false,muted=false,getSfxLevel,coreUrl,
 onBack,onPlayable,onTrialEnd,onScore}:Props){
 const pocketAudio=usePocketNativeAudio();
 const trial=embedded&&!!onTrialEnd;
 const root=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null),core=useRef<FloorCore|null>(null);
 const audio=useRef<ReturnType<typeof floorAudio>|undefined>(undefined);
 const held=useRef(new Map<string,number>()),masks=useRef<number[]>([]),ended=useRef(false);
 const pointerClick=useRef<{bit:number;at:number}|undefined>(undefined);
 const [screen,setScreen]=useState<FloorScreen>(),[error,setError]=useState(false),[attempt,retry]=useState(0);
 const live=useRef({languageMode,palette,paused,muted,getSfxLevel,onPlayable,onTrialEnd,onScore});
 live.current={languageMode,palette,paused,muted,getSfxLevel,onPlayable,onTrialEnd,onScore};
 const bits=()=>{let n=0;held.current.forEach(bit=>{n|=bit;});return n;};
 function setBit(id:string,bit:number,down:boolean){
  if(down&&(!core.current||live.current.paused||ended.current))return;
  if(down&&!live.current.muted&&(live.current.getSfxLevel?.()??1)>0)audio.current?.open();
  const old=bits();
  if(down)held.current.set(id,bit);else held.current.delete(id);
  const next=bits();
  if(old!==next){
   if(masks.current.length>=32)masks.current=[old];
   masks.current.push(next);
  }
 }
 function clearInput(){held.current.clear();masks.current=[];core.current?.floor_release();}
 useEffect(()=>{
  const stop=new AbortController();let raf=0,last=0,budget=0,key='',look='',ready=false,prev=-1,cueId=-1,progress=1,waitPad=false,wasPaused=false;
  clearInput();ended.current=false;audio.current=floorAudio(pocketAudio);setError(false);setScreen(undefined);
  const blur=()=>{clearInput();last=budget=0;waitPad=true;};
  window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  function frame(c:FloorCore,now:number){
   if(stop.signal.aborted)return;
   if(document.hidden){blur();raf=requestAnimationFrame(t=>frame(c,t));return;}
   const opts=live.current;
   if(opts.paused){if(!wasPaused)clearInput();budget=0;waitPad=true;}
   else if(last&&!ended.current)budget+=Math.min(now-last,70);
   wasPaused=opts.paused;last=now;
   while(budget>=1000/60&&!ended.current){
    const pad=gamepad();
    if(!pad)waitPad=false;
    c.floor_tick((masks.current.shift()??bits())|(waitPad?0:pad));
    budget-=1000/60;
    const phase=c.floor_read(0),beat=c.floor_read(11);
    if(beat!==cueId){cueId=beat;if(!opts.muted)audio.current?.play(c.floor_read(10),opts.getSfxLevel?.()??1);}
    if(!ready&&phase===FloorPhase.Playing){ready=true;opts.onPlayable?.();}
    if(phase!==prev&&(phase===FloorPhase.Won||phase===FloorPhase.Fell)){
     const result=readFloor(c),won=phase===FloorPhase.Won;
     if(trial){ended.current=true;if(won)opts.onScore?.(Math.max(1,600-result.moves*8));opts.onTrialEnd?.(won);}
     else if(won){
      if(result.unlocked>progress){
       progress=result.unlocked;try{localStorage.setItem(SAVE,String(progress));}catch{}
      }
      opts.onScore?.(Math.max(1,(result.stage+1)*1000-result.moves*8-Math.floor(result.time/60)));
     }
    }
    prev=phase;
   }
   const r=c.floor_read,k=[r(0),r(1),r(2),r(3),r(4),r(5),r(7),r(11)].join(':');
   const view=k+':'+opts.languageMode+':'+opts.palette;
   if(look!==view||key!==k){
    const s=readFloor(c);
    if(key!==k){key=k;setScreen(s);}
    const brush=canvas.current?.getContext('2d');
    if(brush){look=view;renderFloor(brush,s,opts.palette,opts.languageMode!=='ENGLISH');}
   }
   raf=requestAnimationFrame(t=>frame(c,t));
  }
  void loadFloor(coreUrl??url('core.wasm'),stop.signal).then(c=>{
   if(stop.signal.aborted)return;
   if(!trial)try{const n=Number(localStorage.getItem(SAVE));if(Number.isInteger(n)&&n>=1&&n<=12)progress=n;}catch{}
   core.current=c;c.floor_reset(progress,trial?1:0);
   if(root.current?.contains(document.activeElement)!==true)focusPocketCabinet(root.current);
   raf=requestAnimationFrame(t=>frame(c,t));
  }).catch(()=>{if(!stop.signal.aborted)setError(true);});
  return ()=>{
   stop.abort();cancelAnimationFrame(raf);clearInput();core.current=null;audio.current?.close();audio.current=undefined;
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
  className="arduboy-control" disabled={!screen} aria-disabled={paused||ended.current||undefined} data-floor-control={bit}
  onPointerDown={e=>onPointer(e,bit,true)} onPointerUp={e=>onPointer(e,bit,false)}
  onPointerCancel={e=>setBit('p'+e.pointerId,bit,false)} onLostPointerCapture={e=>setBit('p'+e.pointerId,bit,false)}
  onClick={e=>{const recent=pointerClick.current;if(e.detail===0&&!(recent?.bit===bit&&performance.now()-recent.at<300)){
   setBit('assist'+bit,bit,true);setBit('assist'+bit,bit,false);
  }}}>{content}</button>;
 const directions=[button(4,tr(T.up)),button(1,tr(T.left)),button(8,tr(T.down)),button(2,tr(T.right))];
 const actions=[button(16,'A','A'),button(32,'B','B')];
 const hint=error?T.error:!screen?T.loading:screen.phase===FloorPhase.Title?T.start:screen.phase===FloorPhase.Shelf?T.shelf:
  screen.phase===FloorPhase.Won?(trial?T.trial:T.clear):screen.phase===FloorPhase.Fell?(trial?T.trialFell:T.fell):
  screen.phase===FloorPhase.Ending?T.ending:T.play;
 return <section className="floor-fall-pilot arduboy-device" ref={root} tabIndex={0} lang={languageMode==='ENGLISH'?'en':'ja'}
  aria-label={tr(T.title)} data-floor-phase={screen?.phase} data-floor-stage={screen?.stage}
  data-floor-x={screen?.x} data-floor-y={screen?.y} data-floor-board={screen?.tiles.join(',')} data-floor-moves={screen?.moves}
  data-floor-lit={screen?.lit} data-floor-total={screen?.total} data-floor-cue={screen?.cue}
  data-floor-unlocked={screen?.unlocked} data-floor-embedded={embedded||undefined}
  onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)}
  onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clearInput();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{tr(T.back)}</button>}<h1>{tr(T.title)}</h1></header>}
  <figure>
   <PocketDeviceFrame directions={directions} actions={actions} native compact={embedded} controlsLabel={tr(T.controls)}
    lcd={<canvas width={128} height={64} ref={canvas} aria-label={tr(T.lcd)}/>}/>
   <figcaption aria-live="polite">{tr(hint)}{error&&!embedded&&<button type="button" onClick={()=>retry(i=>i+1)}>{tr(T.retry)}</button>}</figcaption>
  </figure>
  {!embedded&&<footer>{tr(T.original)} Floor Fall © <a href={SOURCE} target="_blank" rel="noopener noreferrer">Pharap</a> · <a href={url('LICENSE.txt')} target="_blank" rel="noopener noreferrer">Apache-2.0</a> · <a href={url('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{tr(T.source)}</a> · <a href={url('BUILD.txt')} target="_blank" rel="noopener noreferrer">{tr(T.build)}</a></footer>}
 </section>;
}
export default FloorFallPilot;
