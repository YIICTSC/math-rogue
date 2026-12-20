import { usePocketNativeAudio } from '../nativeAudio';
import { focusPocketCabinet } from '../focusPocketCabinet';
import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {gameText} from '../../copy';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {loadArch,readArch,ArchPhase as P,type ArchCore,type ArchPalette,type ArchScreen} from './archCore';
import {renderArch} from './archVisual';
import {archCue} from './archAudio';
import './arch.css';

const T={
 title:['PixelPortal｜学ロ 潮かえし研究室','PixelPortal: Learning Rogue Tidal Arches','PixelPortal｜がくロ しおかえし けんきゅうしつ'],
 loading:['研究室の準備中…','Preparing the lab…','じゅんびちゅう…'],error:['研究室を読み込めませんでした。','Could not load the lab.','よみこめませんでした。'],
 retry:['再試行','Retry','もういちど'],
 start:['Aで8つの実験室を選びます。','Press A to choose one of eight labs.','Aで 8つの へやを えらぶ。'],
 shelf:['左右で部屋を選び、Aで開始。Bで戻ります。','Choose a room with Left or Right. A starts; B goes back.','さゆうで へやを えらび、Aで はじめる。Bで もどる。'],
 normal:['左右で移動、Aか上でジャンプ。平行線の門は上下の勢いを保ちます。光を拾って出口へ。','Move left/right; A or Up jumps. An equal-mark arch keeps vertical momentum. Take the light and reach the exit.','さゆうで いどう、Aか うえで ジャンプ。＝の もんは いきおいが そのまま。ひかりを とって でぐちへ。'],
 flip:['左右で移動、Aか上でジャンプ。山形の門は上下の勢いを反転します。光を拾って出口へ。','Move left/right; A or Up jumps. A chevron arch reverses vertical momentum. Take the light and reach the exit.','さゆうで いどう、Aか うえで ジャンプ。やまがたの もんは いきおいが はんてん。ひかりを とって でぐちへ。'],
 pause:['一時停止中。Escで再開。','Paused. Esc resumes.','おやすみ。Escで さいかい。'],
 clear:['実験成功！ Aで次の部屋、Bで一覧へ。','Experiment complete! A continues; B opens the list.','クリア。Aで つぎの へや。Bで いちらんへ。'],
 trial:['光を出口まで届けました！','The light reached the exit!','ひかりが でぐちに とどいた！'],
 end:['8つの部屋をクリアしました。','All eight labs cleared.','8つの へやを クリア。'],
 shortLoss:["底に落ちました。","You fell into the trench.","したに おちた。"],
 miss:['底に落ちました。Aでもう一度。','You fell into the trench. A tries again.','したに おちた。Aでもういちど。'],
 time:['時間切れ。','Time is up.','じかんぎれ。'],
 up:['上（ジャンプ）','Up (jump)','うえ（ジャンプ）'],left:['左','Left','ひだり'],down:['下','Down','した'],right:['右','Right','みぎ'],
 back:['戻る','Back','もどる'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],controls:['ゲーム操作','Game controls','ゲームそうさ'],
 original:['原作','Based on','げんさく'],lcd:['対になった門と研究員の表示','Paired arches and the lab surveyor','もんと けんきゅういんの がめん'],
} as const;
const BASE='arcade/pixelportal-pilot/';
const SOURCE='https://github.com/jaguile6/PixelPortal/blob/cbfbbafadf4bbff4ce4df22f0d5ce3fb5b5aef93/Player.cpp#L130-L144';
const SAVE='learning-rogue:pixelportal-tidal-arches:v1';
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

type Props={languageMode?:LanguageMode;palette?:ArchPalette;embedded?:boolean;paused?:boolean;hostOwnsDeadline?:boolean;coreUrl?:string;
 getSfxLevel?:()=>number;onBack?:()=>void;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void;};
export function PixelPortalPilot({languageMode='JAPANESE',palette='original',embedded=false,paused=false,hostOwnsDeadline=false,coreUrl,getSfxLevel,onBack,onPlayable,onTrialEnd,onScore}:Props){
 const pocketAudio=usePocketNativeAudio();
 const trial=embedded&&!!onTrialEnd;
 const root=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null),core=useRef<ArchCore|null>(null);
 const held=useRef(new Map<string,number>()),masks=useRef<number[]>([]),ended=useRef(false);
 const sound=useRef<AudioContext|null>(null);
 const pointerClick=useRef<{bit:number;at:number}|undefined>(undefined);
 const [screen,setScreen]=useState<ArchScreen>(),[error,setError]=useState(false),[attempt,retry]=useState(0);
 const live=useRef({languageMode,palette,paused,getSfxLevel,onPlayable,onTrialEnd,onScore});live.current={languageMode,palette,paused,getSfxLevel,onPlayable,onTrialEnd,onScore};
 const audioActivate=()=>{
  if(!(live.current.getSfxLevel?.()??0))return;
  try{sound.current??=new AudioContext();if(sound.current.state==='suspended')void sound.current.resume().catch(()=>{});}catch{}
 };
 const bits=()=>{let bit=0;held.current.forEach(v=>{bit|=v;});return bit;};
 function setBit(id:string,bit:number,down:boolean){
  if(down&&(!core.current||live.current.paused||ended.current))return;
  if(down)audioActivate();
  const old=bits();if(down)held.current.set(id,bit);else held.current.delete(id);
  const next=bits();if(next!==old){if(masks.current.length>=48)masks.current=[old];masks.current.push(next);}
 }
 function clearInput(){held.current.clear();masks.current=[];core.current?.pa_release();}
 useEffect(()=>{
  const stop=new AbortController();let raf=0,last=0,budget=0,key='',look='',ready=false,oldPhase=-1,waitPad=false,wasPaused=false,progress=1,previousCross=0,previousChip=0;
  clearInput();ended.current=false;setError(false);setScreen(undefined);
  const blur=()=>{clearInput();last=budget=0;waitPad=true;};
  window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  function frame(c:ArchCore,now:number){
   if(stop.signal.aborted)return;
   if(document.hidden){blur();raf=requestAnimationFrame(t=>frame(c,t));return;}
   const opts=live.current;
   if(opts.paused){if(!wasPaused)clearInput();budget=0;waitPad=true;}
   else if(last&&!ended.current)budget+=Math.min(now-last,70);
   wasPaused=opts.paused;last=now;
   while(budget>=1000/60&&!ended.current){
    const pad=padMask();if(!pad)waitPad=false;
    c.pa_tick((masks.current.shift()??bits())|(waitPad?0:pad));budget-=1000/60;
    const phase=c.pa_read(0);
    if(!ready&&c.pa_read(15)){ready=true;opts.onPlayable?.();}
    const cross=c.pa_read(12),grab=c.pa_read(13);const ac=sound.current;
    if(ac){
     const level=opts.getSfxLevel?.()??0;
     if(cross>previousCross)archCue(ac,c.pa_read(16)===2?'flip':'carry',level,pocketAudio);
     if(grab>previousChip)archCue(ac,'light',level,pocketAudio);
     if(phase===P.Clear&&phase!==oldPhase)archCue(ac,'win',level,pocketAudio);
    }
    previousCross=cross;previousChip=grab;
    if(phase===P.Clear&&phase!==oldPhase){
     const result=readArch(c),points=100*(result.stage+1)+40+Math.max(0,180-Math.floor(result.frame/2));
     if(trial){ended.current=true;opts.onScore?.(points);opts.onTrialEnd?.(true);}
     else {
      if(result.open>progress){progress=result.open;try{localStorage.setItem(SAVE,String(progress));}catch{}}
      opts.onScore?.(points);
     }
    }else if(trial&&((phase===P.Time&&!hostOwnsDeadline)||phase===P.Drop)&&phase!==oldPhase){ended.current=true;opts.onTrialEnd?.(false);}
    oldPhase=phase;
   }
   const r=c.pa_read;
   const k=[...Array.from({length:36},(_,n)=>n===9||n===10?0:r(n)),Math.floor(r(9)/4)].join(':');
   const visual=k+':'+opts.languageMode+':'+opts.palette;
   if(look!==visual||key!==k){
    const s=readArch(c);
    if(key!==k){key=k;setScreen(s);}
    const ctx=canvas.current?.getContext('2d');if(ctx){look=visual;renderArch(ctx,s,opts.palette,opts.languageMode!=='ENGLISH');}
   }
   raf=requestAnimationFrame(t=>frame(c,t));
  }
  void loadArch(coreUrl??url('core.wasm'),stop.signal).then(c=>{
   if(stop.signal.aborted)return;
   if(!trial)try{const n=Number(localStorage.getItem(SAVE));if(Number.isInteger(n)&&n>=1&&n<=8)progress=n;}catch{}
   core.current=c;c.pa_reset(progress,trial?1:0,hostOwnsDeadline?1:0);
   if(root.current?.contains(document.activeElement)!==true)focusPocketCabinet(root.current);
   raf=requestAnimationFrame(t=>frame(c,t));
  }).catch(()=>{if(!stop.signal.aborted)setError(true);});
  return ()=>{
   stop.abort();cancelAnimationFrame(raf);clearInput();core.current=null;
   if(sound.current){const ac=sound.current;sound.current=null;void ac.close().catch(()=>{});}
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
  if(!down)audioActivate();
 };
 const button=(bit:number,label:string,content?:ReactNode)=><button key={bit} type="button" aria-label={label}
  className="arduboy-control" disabled={!screen} aria-disabled={paused||ended.current||undefined} data-pa-control={bit}
  onPointerDown={e=>pointer(e,bit,true)} onPointerUp={e=>pointer(e,bit,false)}
  onPointerCancel={e=>setBit('p'+e.pointerId,bit,false)} onLostPointerCapture={e=>setBit('p'+e.pointerId,bit,false)}
  onClick={e=>{const recent=pointerClick.current;if(e.detail===0&&!(recent?.bit===bit&&performance.now()-recent.at<300)){
    setBit('assist'+bit,bit,true);setBit('assist'+bit,bit,false);
  }}}>{content}</button>;
 const directions=[button(4,tr(T.up)),button(1,tr(T.left)),button(8,tr(T.down)),button(2,tr(T.right))],actions=[button(16,'A','A'),button(32,'B','B')];

 const hint=error?T.error:!screen?T.loading:screen.phase===P.Title?T.start:screen.phase===P.Shelf?T.shelf:screen.phase===P.Pause?T.pause:
  screen.phase===P.Clear?(trial?T.trial:T.clear):screen.phase===P.Finish?T.end:screen.phase===P.Time?T.time:screen.phase===P.Drop?(trial?T.shortLoss:T.miss):
  (screen.inverted?T.flip:T.normal);
 return <section className="pixelportal-pilot arduboy-device" ref={root} tabIndex={0} lang={languageMode==='ENGLISH'?'en':'ja'}
  aria-label={tr(T.title)} data-pa-phase={screen?.phase} data-pa-stage={screen?.stage} data-pa-unlocked={screen?.open} data-pa-x={screen?.x}
  data-pa-y={screen?.y} data-pa-cool={screen?.cool} data-pa-crosses={screen?.crosses} data-pa-chip={screen?.chip||undefined}
  data-pa-kind={screen?.lastKind} data-pa-before={screen?.before} data-pa-after={screen?.after} data-pa-carried-x={screen?.carriedX}
  data-pa-jumps={screen?.jumps} data-pa-door-x={screen?.doorX} data-pa-resets={screen?.resets} data-pa-feature={screen?.feature}
  data-pa-selected={screen?.selected} data-pa-frame={screen?.frame} data-pa-qualified={screen?.qualified||undefined}
  data-pa-embedded={embedded||undefined} onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)}
  onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clearInput();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{tr(T.back)}</button>}<h1>{tr(T.title)}</h1></header>}
  <figure>
   <PocketDeviceFrame directions={directions} actions={actions} native compact={embedded} controlsLabel={tr(T.controls)}
    lcd={<canvas width={128} height={64} ref={canvas} aria-label={tr(T.lcd)}/>}/>
   <figcaption aria-live="polite">{tr(hint)}{error&&!embedded&&<button type="button" onClick={()=>retry(i=>i+1)}>{tr(T.retry)}</button>}</figcaption>
  </figure>
  {!embedded&&<footer><span>{tr(T.original)} PixelPortal © jaguile6 ·
   {' '}<a href={url('COPYING.txt')} target="_blank" rel="noopener noreferrer">MIT</a> ·
   {' '}<a href={url('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{tr(T.source)}</a> ·
   {' '}<a href={url('BUILD.txt')} target="_blank" rel="noopener noreferrer">{tr(T.build)}</a> ·
   {' '}<a href={SOURCE} target="_blank" rel="noopener noreferrer">C++</a></span></footer>}
 </section>;
}
export default PixelPortalPilot;
