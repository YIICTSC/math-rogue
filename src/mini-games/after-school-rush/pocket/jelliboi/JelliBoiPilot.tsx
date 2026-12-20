import { focusPocketCabinet } from '../focusPocketCabinet';
import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {gameText} from '../../copy';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {loadJelli,readJelli,JelliPhase as P,type JelliCore,type JelliPalette,type JelliScreen} from './jelliCore';
import {renderJelli} from './jelliVisual';
import './jelli.css';

const T={
 title:['JelliBoi｜学ロ 光クラゲの潮路','JelliBoi: Learning Rogue Lantern Tide','JelliBoi｜がくロ ひかりクラゲの しおじ'],
 loading:['潮路の準備中…','Preparing the tide…','しおじの じゅんびちゅう…'],
 error:['潮路を読み込めませんでした。','Could not load the tide.','しおじが よみこめませんでした。'],
 retry:['再試行','Retry','もういちど'],
 start:['Aで8つの潮路を選べます。小さな幼生から、光るクラゲへ。','A opens the tide list. Follow a larva as it becomes a lantern jelly.','Aで しおじを えらぶ。ちいさな ようせいから、ひかる クラゲへ。'],
 shelf:['左右で潮路を選び、Aで開始。Bで戻ります。','Left/Right select a current. A starts, B goes back.','さゆうで しおじを えらび、Aで はじめる。Bで もどる。'],
 grow:['幼生は左右で進み、ゆっくり沈んで育ちます。','Steer the larva left or right as it sinks and grows.','ようせいは さゆうで すすみ、ゆっくり しずんで そだつ。'],
 polyp:['ポリプが育つまで、潮の流れを眺めましょう。','Watch the current while the polyp grows.','ポリプが そだつまで、しおの ながれを みよう。'],
 strob:['十字キーで向き、Bでひと泳ぎ。育つとクラゲになります。','Use the D-pad to face a direction and B to pulse. Keep growing into a jelly.','じゅうじで むきを きめて、Bで およぐ。そだつと クラゲに なる。'],
 play:['左右を向いてBで上へ泳ぎ、A長押しで潜る。触手で真珠を集めて右の光へ。','Face left or right and tap B to rise. Hold A to dive. Touch pearls with tentacles, then reach the right gate.','さゆうを むいて Bで うえへ。Aを おして もぐる。しょくしゅで しんじゅを あつめ、みぎへ。'],
 pause:['一時停止中。','Paused.','おやすみ。'],
 clear:['潮路クリア。Aで次の潮路、Bで一覧へ。','Current clear. A continues; B opens the list.','クリア。Aで つぎの しおじ。Bで いちらんへ。'],
 trial:['光の門へ到着！','Reached the lantern gate!','ひかりの もんへ ついた！'],
 end:['8つの潮路をクリアしました。','All eight currents cleared.','8つの しおじを クリア。'],
 shortLoss:["体に魚がぶつかりました。","A fish bumped your bell.","からだに さかなが あたった。"],
 miss:['体に魚がぶつかりました。Aでもう一度。','A fish bumped your bell. A tries again.','からだに さかなが あたった。Aで もういちど。'],
 time:['時間切れ。','Time is up.','じかんぎれ。'],
 up:['上','Up','うえ'],left:['左','Left','ひだり'],down:['下','Down','した'],right:['右','Right','みぎ'],
 back:['戻る','Back','もどる'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],controls:['ゲーム操作','Game controls','ゲームそうさ'],
 original:['原作','Based on','げんさく'],lcd:['クラゲが育つ海の画面','Ocean LCD with the growing jelly','クラゲが そだつ うみの がめん'],
} as const;
const BASE='arcade/jelliboi-pilot/';
const SOURCE='https://github.com/FreezingSnail/JelliBoi/tree/a13223c8b15746a0c0ec15e2da25de5dea3687c6';
const SAVE='learning-rogue:jelliboi-lantern-tide:v1';
const KEY:Readonly<Record<string,number>>={ArrowLeft:1,ArrowRight:2,ArrowUp:4,ArrowDown:8,a:1,d:2,w:4,s:8,z:16,x:32,Enter:16,Escape:64};
const url=(file:string)=>new URL(BASE+file,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
function padMask(){
 try{for(const pad of navigator.getGamepads?.()??[]){if(!pad?.connected)continue;
  return (pad.buttons[14]?.pressed||(pad.axes[0]??0)<-.25?1:0)|(pad.buttons[15]?.pressed||(pad.axes[0]??0)>.25?2:0)|
    (pad.buttons[12]?.pressed||(pad.axes[1]??0)<-.25?4:0)|(pad.buttons[13]?.pressed||(pad.axes[1]??0)>.25?8:0)|
    (pad.buttons[0]?.pressed?16:0)|(pad.buttons[1]?.pressed?32:0);
 }}catch{}
 return 0;
}

type Props={languageMode?:LanguageMode;palette?:JelliPalette;embedded?:boolean;paused?:boolean;hostOwnsDeadline?:boolean;coreUrl?:string;
 onBack?:()=>void;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void;};
export function JelliBoiPilot({languageMode='JAPANESE',palette='original',embedded=false,paused=false,hostOwnsDeadline=false,coreUrl,onBack,onPlayable,onTrialEnd,onScore}:Props){
 const trial=embedded&&!!onTrialEnd;
 const root=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null),core=useRef<JelliCore|null>(null);
 const held=useRef(new Map<string,number>()),masks=useRef<number[]>([]),ended=useRef(false);
 const pointerClick=useRef<{bit:number;at:number}|undefined>(undefined);
 const [screen,setScreen]=useState<JelliScreen>(),[error,setError]=useState(false),[attempt,retry]=useState(0);
 const live=useRef({languageMode,palette,paused,onPlayable,onTrialEnd,onScore});live.current={languageMode,palette,paused,onPlayable,onTrialEnd,onScore};
 const bits=()=>{let bit=0;held.current.forEach(v=>{bit|=v;});return bit;};
 function setBit(id:string,bit:number,down:boolean){
  if(down&&(!core.current||live.current.paused||ended.current))return;
  const old=bits();if(down)held.current.set(id,bit);else held.current.delete(id);
  const next=bits();if(next!==old){if(masks.current.length>=48)masks.current=[old];masks.current.push(next);}
 }
 function clearInput(){held.current.clear();masks.current=[];core.current?.jb_release();}
 useEffect(()=>{
  const stop=new AbortController();let raf=0,last=0,budget=0,key='',look='',ready=false,oldPhase=-1,waitPad=false,wasPaused=false,progress=1;
  clearInput();ended.current=false;setError(false);setScreen(undefined);
  const blur=()=>{clearInput();last=budget=0;waitPad=true;};
  window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  function frame(c:JelliCore,now:number){
   if(stop.signal.aborted)return;
   if(document.hidden){blur();raf=requestAnimationFrame(t=>frame(c,t));return;}
   const opts=live.current;
   if(opts.paused){if(!wasPaused)clearInput();budget=0;waitPad=true;}
   else if(last&&!ended.current)budget+=Math.min(now-last,70);
   wasPaused=opts.paused;last=now;
   while(budget>=1000/60&&!ended.current){
    const pad=padMask();if(!pad)waitPad=false;
    c.jb_tick((masks.current.shift()??bits())|(waitPad?0:pad));budget-=1000/60;
    const phase=c.jb_read(0);
    if(!ready&&c.jb_read(14)){ready=true;opts.onPlayable?.();}
    if(phase===P.Clear&&phase!==oldPhase){
     const result=readJelli(c),points=100*(result.course+1)+20*result.pearls+3*result.score;
     if(trial){ended.current=true;opts.onScore?.(points);opts.onTrialEnd?.(true);}
     else {
      if(result.open>progress){progress=result.open;try{localStorage.setItem(SAVE,String(progress));}catch{}}
      opts.onScore?.(points);
     }
    }else if(trial&&((phase===P.Time&&!hostOwnsDeadline)||phase===P.Miss)&&phase!==oldPhase){ended.current=true;opts.onTrialEnd?.(false);}
    oldPhase=phase;
   }
   const r=c.jb_read;
   const k=[...Array.from({length:21},(_,n)=>n===9||n===10?0:r(n)),Math.floor(r(9)/6),...Array.from({length:21},(_,n)=>r(n+24))].join(':');
   const visual=k+':'+opts.languageMode+':'+opts.palette;
   if(look!==visual||key!==k){
    const s=readJelli(c);
    if(key!==k){key=k;setScreen(s);}
    const ctx=canvas.current?.getContext('2d');if(ctx){look=visual;renderJelli(ctx,s,opts.palette,opts.languageMode!=='ENGLISH');}
   }
   raf=requestAnimationFrame(t=>frame(c,t));
  }
  void loadJelli(coreUrl??url('core.wasm'),stop.signal).then(c=>{
   if(stop.signal.aborted)return;
   if(!trial)try{const n=Number(localStorage.getItem(SAVE));if(Number.isInteger(n)&&n>=1&&n<=8)progress=n;}catch{}
   core.current=c;c.jb_reset(progress,trial?1:0,hostOwnsDeadline?1:0);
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
  className="arduboy-control" disabled={!screen} aria-disabled={paused||ended.current||undefined} data-jl-control={bit}
  onPointerDown={e=>pointer(e,bit,true)} onPointerUp={e=>pointer(e,bit,false)}
  onPointerCancel={e=>setBit('p'+e.pointerId,bit,false)} onLostPointerCapture={e=>setBit('p'+e.pointerId,bit,false)}
  onClick={e=>{const recent=pointerClick.current;if(e.detail===0&&!(recent?.bit===bit&&performance.now()-recent.at<300)){
    setBit('assist'+bit,bit,true);setBit('assist'+bit,bit,false);
  }}}>{content}</button>;
 const directions=[button(4,tr(T.up)),button(1,tr(T.left)),button(8,tr(T.down)),button(2,tr(T.right))],actions=[button(16,'A','A'),button(32,'B','B')];

 const hint=error?T.error:!screen?T.loading:screen.phase===P.Title?T.start:screen.phase===P.Shelf?T.shelf:screen.phase===P.Pause?T.pause:
  screen.phase===P.Clear?(trial?T.trial:T.clear):screen.phase===P.Finish?T.end:screen.phase===P.Time?T.time:screen.phase===P.Miss?(trial?T.shortLoss:T.miss):
  [T.grow,T.polyp,T.strob,T.play][screen.form];
 return <section className="jelliboi-pilot arduboy-device" ref={root} tabIndex={0} lang={languageMode==='ENGLISH'?'en':'ja'}
  aria-label={tr(T.title)} data-jl-phase={screen?.phase} data-jl-course={screen?.course} data-jl-unlocked={screen?.open} data-jl-x={screen?.x}
  data-jl-y={screen?.y} data-jl-form={screen?.form} data-jl-pearls={screen?.pearls} data-jl-target={screen?.need}
  data-jl-goal={screen?.goal} data-jl-age={screen?.age} data-jl-burst={screen?.burst} data-jl-score={screen?.score}
  data-jl-contacts={screen?.contacts} data-jl-pulses={screen?.pulses} data-jl-lights={screen?.lights.map(m=>[m.x,m.y,+m.active].join(',')).join(';')}
  data-jl-fish={screen?.fish.map(m=>[m.x,m.y,+m.active].join(',')).join(';')}
  data-jl-selected={screen?.selected} data-jl-qualified={screen?.qualified||undefined}
  data-jl-embedded={embedded||undefined} onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)}
  onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clearInput();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{tr(T.back)}</button>}<h1>{tr(T.title)}</h1></header>}
  <figure>
   <PocketDeviceFrame directions={directions} actions={actions} native compact={embedded} controlsLabel={tr(T.controls)}
    lcd={<canvas width={128} height={64} ref={canvas} aria-label={tr(T.lcd)}/>}/>
   <figcaption aria-live="polite">{tr(hint)}{error&&!embedded&&<button type="button" onClick={()=>retry(i=>i+1)}>{tr(T.retry)}</button>}</figcaption>
  </figure>
  {!embedded&&<footer><span>{tr(T.original)} JelliBoi © FreezingSnail ·
   {' '}<a href={url('COPYING.txt')} target="_blank" rel="noopener noreferrer">MIT</a> ·
   {' '}<a href={url('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{tr(T.source)}</a> ·
   {' '}<a href={url('BUILD.txt')} target="_blank" rel="noopener noreferrer">{tr(T.build)}</a> ·
   {' '}<a href={SOURCE} target="_blank" rel="noopener noreferrer">C++</a></span></footer>}
 </section>;
}
export default JelliBoiPilot;
