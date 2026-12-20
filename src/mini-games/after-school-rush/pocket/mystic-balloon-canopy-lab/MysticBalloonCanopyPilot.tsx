import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {gameText} from '../../copy';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {usePocketNativeAudio} from '../nativeAudio';
import {CanopyPhase as P,loadCanopy,readCanopy,type CanopyCore,type CanopyPalette,type CanopyScreen} from './canopyCore';
import {renderCanopy} from './canopyVisual';
import {canopyCue} from './canopyAudio';
import './canopy.css';

const T={
 title:['ミスティックバルーン｜学ロ 風船の庭園','Mystic Balloon: Learning Rogue Canopy Lab','ミスティックバルーン｜がくロ ふうせんの ていえん'],
 start:['AかBで庭を選ぶ。空のしるしを風船で通り、出口へ。','A or B selects a terrace. Glide through each seed marker and reach the exit.','Aか Bで にわを えらぶ。ふうせんで しるしを とおり、でぐちへ。'],
 shelf:['左右で庭を選び、Aで開始、Bでタイトル。','Left/Right picks a terrace, A starts, B returns.','ひだり・みぎで にわを えらぶ。Aで はじめる。Bで もどる。'],
 play:['端の目印からAでジャンプ。落ち始めたらBを長押しして空のしるしを通ろう。空気は着地で戻る。','Jump from the edge with A. Hold B while falling to glide through the seed markers. Landing refills air.','はしの めじるしで Aジャンプ。おちはじめたら Bを ながおしして しるしを とおる。じめんで くうきが もどる。'],
 pause:['休憩中。もう一度Escで再開。','Paused. Press Esc to resume.','やすみちゅう。Escで さいかい。'],
 clear:['庭を抜けた！ Aで次の庭、Bで一覧。','Canopy complete! A continues; B opens the list.','クリア！ Aで つぎ、Bで にわを えらぶ。'],
 trial:['風のしるしを集めて出口へ着いた！','The seed marker is collected and the exit is reached!','しるしを あつめて でぐちに ついた！'],
 shortLoss:["飛行を終えました。","The flight has ended.","ひこうが おわった。"],
 miss:['しるしを集め直そう。Aで再挑戦。','Try the flight again with A.','しるしを あつめなおそう。Aで やりなおす。'],
 time:['時間切れ。Aで再挑戦。','Time is up. A retries.','じかんぎれ。Aで もういちど。'],
 end:['すべての庭をクリア。','You cleared every terrace.','ぜんぶの にわを クリア。'],
 load:['庭を読み込み中…','Loading the canopy…','にわを よみこみちゅう…'],
 loadError:['庭を読み込めませんでした。','Could not load the canopy.','にわを よみこめなかった。'],
 retry:['読み直す','Retry','よみなおす'],back:['戻る','Back','もどる'],origin:['原作','Original','げんさく'],
 controls:['ゲーム操作','Game controls','ゲームそうさ'],lcd:['風船で舞う棚と飛び石のゲーム画面','Floating terraces, seed markers and gust meter','ふうせんで とぶ にわの がめん'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],
 a:['ジャンプ','Jump','ジャンプ'],b:['ふくらませる','Glide','ふくらませる'],
 source:['出典','Source notice','しゅってん'],build:['ビルド手順','Build instructions','ビルドの てじゅん'],
} as const;

const BASE='arcade/mystic-balloon-canopy-lab/',SAVE='learning-rogue:mystic-balloon-canopy-lab:v1';
const SOURCE='https://github.com/T-arg/ID-34-Mystic-Balloon/blob/2de8a577f2ecc1ebcd375a466fcdbc9a7d005c96/MYBL_AB/player.h#L145-L161';
const KEY:Readonly<Record<string,number>>={ArrowLeft:1,ArrowRight:2,a:1,d:2,z:16,x:32,Enter:16,Escape:64,' ':16};
const assetUrl=(name:string)=>new URL(BASE+name,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
function gamepad(){
 try{const pad=Array.from(navigator.getGamepads?.()??[]).find(g=>g?.connected);
 if(pad)return (pad.buttons[14]?.pressed||(pad.axes[0]??0)<-.28?1:0)|(pad.buttons[15]?.pressed||(pad.axes[0]??0)>.28?2:0)|
  (pad.buttons[0]?.pressed?16:0)|(pad.buttons[1]?.pressed?32:0)|(pad.buttons[9]?.pressed?64:0);}
 catch{/* optional gamepad */}
 return 0;
}
type Props={languageMode?:LanguageMode;palette?:CanopyPalette;embedded?:boolean;paused?:boolean;hostOwnsDeadline?:boolean;coreUrl?:string;
 getSfxLevel?:()=>number;onBack?:()=>void;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void;};
export function MysticBalloonCanopyPilot({languageMode='JAPANESE',palette='original',embedded=false,paused=false,hostOwnsDeadline=false,coreUrl,getSfxLevel,onBack,onPlayable,onTrialEnd,onScore}:Props){
 const trial=embedded&&!!onTrialEnd,scope=usePocketNativeAudio();
 const root=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null),core=useRef<CanopyCore|null>(null);
 const held=useRef(new Map<string,number>()),masks=useRef<number[]>([]),ended=useRef(false),audio=useRef<AudioContext|null>(null);
 const recent=useRef({bit:0,at:-1000});
 const [screen,setScreen]=useState<CanopyScreen>(),[error,setError]=useState(false),[attempt,retry]=useState(0);
 const live=useRef({languageMode,palette,paused,getSfxLevel,onPlayable,onTrialEnd,onScore,scope});
 live.current={languageMode,palette,paused,getSfxLevel,onPlayable,onTrialEnd,onScore,scope};
 const activate=()=>{
  if(!(live.current.getSfxLevel?.()??0))return;
  try{audio.current??=new AudioContext();if(audio.current.state==='suspended')void audio.current.resume().catch(()=>{});}catch{/* sound optional */}
 };
 const bits=()=>{let bit=0;held.current.forEach(n=>{bit|=n;});return bit;};
 function setBit(id:string,bit:number,down:boolean){
  if(down&&(!core.current||live.current.paused||ended.current))return;
  if(down)activate();
  const old=bits();if(down)held.current.set(id,bit);else held.current.delete(id);
  const next=bits();if(old!==next){if(masks.current.length>=48)masks.current=[old];masks.current.push(next);}
 }
 function clearInput(){held.current.clear();masks.current=[];core.current?.mb_release();}
 useEffect(()=>{
  const ctrl=new AbortController();let raf=0,last=0,budget=0,key='',view='',progress=1,once=false,prevPhase=-1,prevCaught=0,prevGround=true,prevBalloon=false,resetPad=false,wasPaused=false;
  clearInput();ended.current=false;setError(false);setScreen(undefined);
  const loseFocus=()=>{clearInput();budget=last=0;resetPad=true;};
  window.addEventListener('blur',loseFocus);document.addEventListener('visibilitychange',loseFocus);
  function paint(c:CanopyCore,now:number){
   if(ctrl.signal.aborted)return;
   if(document.hidden){loseFocus();raf=requestAnimationFrame(t=>paint(c,t));return;}
   const m=live.current;
   if(m.paused){if(!wasPaused)clearInput();budget=0;resetPad=true;}
   else if(last&&!ended.current)budget+=Math.min(now-last,70);
   last=now;wasPaused=m.paused;
   const r=c.mb_read;
   while(budget>=1000/60&&!ended.current){
    const pad=gamepad();if(!pad)resetPad=false;
    c.mb_tick((masks.current.shift()??bits())|(resetPad?0:pad));budget-=1000/60;
    const phase=r(0),caught=r(11),ground=!!r(8),balloon=!!r(9),ac=audio.current;
    if(!once&&r(15)){once=true;m.onPlayable?.();}
    if(ac){
     const level=m.getSfxLevel?.()??0;
     if(balloon&&!prevBalloon)canopyCue(ac,'air',level,m.scope);
     if(ground&&!prevGround&&phase===P.Play)canopyCue(ac,'land',level,m.scope);
     if(caught>prevCaught)canopyCue(ac,'seed',level,m.scope);
     if(phase===P.Clear&&phase!==prevPhase)canopyCue(ac,'win',level,m.scope);
     if(phase===P.Drop&&phase!==prevPhase)canopyCue(ac,'miss',level,m.scope);
    }
    prevGround=ground;prevBalloon=balloon;prevCaught=caught;
    if(phase===P.Clear&&phase!==prevPhase){
     const score=100*(r(1)+1)+r(14);
     if(trial){ended.current=true;m.onScore?.(score);m.onTrialEnd?.(true);}
     else{
      if(r(3)>progress){progress=r(3);try{localStorage.setItem(SAVE,String(progress));}catch{/* RAM only */}}
      m.onScore?.(score);
     }
    }else if(trial&&phase!==prevPhase&&(phase===P.Drop||phase===P.Time&&!hostOwnsDeadline)){ended.current=true;m.onTrialEnd?.(false);}
    prevPhase=phase;
   }
   const k=[...Array.from({length:25},(_,i)=>i===4?Math.floor(r(i)/4):r(i)),
    ...Array.from({length:r(22)*3},(_,i)=>r(40+i)),...Array.from({length:r(23)*3},(_,i)=>r(70+i))].join(':');
   const visual=k+':'+m.languageMode+':'+m.palette;
   if(visual!==view||k!==key){
    const s=readCanopy(c);
    if(k!==key){key=k;setScreen(s);}
    const ctx=canvas.current?.getContext('2d');
    if(ctx){view=visual;renderCanopy(ctx,s,m.palette,m.languageMode!=='ENGLISH',trial);}
   }
   raf=requestAnimationFrame(t=>paint(c,t));
  }
  void loadCanopy(coreUrl??assetUrl('core.wasm'),ctrl.signal).then(c=>{
   if(ctrl.signal.aborted)return;
   if(!trial)try{const n=Number(localStorage.getItem(SAVE));if(Number.isInteger(n)&&n>=1&&n<=8)progress=n;}catch{/* optional storage */}
   core.current=c;c.mb_reset(progress,trial?1:0,hostOwnsDeadline?1:0);if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);
   raf=requestAnimationFrame(t=>paint(c,t));
  }).catch(()=>{if(!ctrl.signal.aborted)setError(true);});
  return ()=>{
   ctrl.abort();cancelAnimationFrame(raf);clearInput();core.current=null;
   if(audio.current){const ac=audio.current;audio.current=null;void ac.close().catch(()=>{});}
   window.removeEventListener('blur',loseFocus);document.removeEventListener('visibilitychange',loseFocus);
  };
 },[attempt,coreUrl,trial,hostOwnsDeadline]);
 const t=(s:Parameters<typeof gameText>[1])=>gameText(languageMode,s);
 const keyboard=(e:KeyboardEvent<HTMLElement>,down:boolean)=>{
  if(e.altKey||e.ctrlKey||e.metaKey||(e.key==='Enter'&&e.target instanceof HTMLButtonElement))return;
  const bit=KEY[e.key.length===1?e.key.toLowerCase():e.key];if(!bit||embedded&&bit===64)return;
  e.preventDefault();if(!down||!e.repeat)setBit('k'+e.code,bit,down);
 };
 const pointer=(e:PointerEvent<HTMLButtonElement>,bit:number,down:boolean)=>{
  if(down){if(e.button!==0||paused||ended.current)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);}
  recent.current={bit,at:performance.now()};setBit('p'+e.pointerId,bit,down);if(!down)activate();
 };
 const button=(bit:number,label:string,content?:ReactNode)=><button key={bit} type="button" aria-label={label}
  className="arduboy-control" disabled={!screen||bit===4||bit===8} aria-disabled={paused||ended.current||undefined} data-mb-control={bit}
  onPointerDown={e=>pointer(e,bit,true)} onPointerUp={e=>pointer(e,bit,false)}
  onPointerCancel={e=>setBit('p'+e.pointerId,bit,false)} onLostPointerCapture={e=>setBit('p'+e.pointerId,bit,false)}
  onClick={e=>{if(e.detail===0&&!(recent.current.bit===bit&&performance.now()-recent.current.at<300)){setBit('v'+bit,bit,true);setBit('v'+bit,bit,false);}}}>{content}</button>;
 const hint=error?T.loadError:!screen?T.load:screen.phase===P.Title?T.start:screen.phase===P.Shelf?T.shelf:screen.phase===P.Pause?T.pause:
  screen.phase===P.Clear?(trial?T.trial:T.clear):screen.phase===P.Finish?T.end:screen.phase===P.Time?T.time:screen.phase===P.Drop?(trial?T.shortLoss:T.miss):T.play;
 return <section className="mystic-balloon-canopy-lab arduboy-device" ref={root} tabIndex={0} lang={languageMode==='ENGLISH'?'en':'ja'}
  aria-label={t(T.title)} data-mb-phase={screen?.phase} data-mb-stage={screen?.stage} data-mb-selected={screen?.selected} data-mb-unlocked={screen?.open}
  data-mb-frame={screen?.frame} data-mb-x={screen?.x} data-mb-y={screen?.y} data-mb-vy={screen?.vy}
  data-mb-ground={screen&&Number(screen.ground)} data-mb-balloon={screen&&Number(screen.balloon)} data-mb-air={screen?.air}
  data-mb-caught={screen?.caught} data-mb-falls={screen?.falls} data-mb-qualified={screen?.qualified||undefined}
  data-mb-glided={screen&&Number(screen.glided)} data-mb-feathers={screen?.feathers} data-mb-jumps={screen?.jumps}
  data-mb-exit={screen?.exit} data-mb-bits={screen?.bits} data-mb-peak={screen?.peak}
  data-mb-soil={screen?.soil.map(g=>g.join(',')).join(';')} data-mb-beads={screen?.beads.map(g=>g.join(',')).join(';')}
  data-mb-embedded={embedded||undefined} onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)}
  onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clearInput();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t(T.back)}</button>}<h1>{t(T.title)}</h1></header>}
  <figure>
   <PocketDeviceFrame directions={[button(4,t(T.up)),button(1,t(T.left)),button(8,t(T.down)),button(2,t(T.right))]}
    actions={[button(16,'A '+t(T.a),'A'),button(32,'B '+t(T.b),'B')]} native compact={embedded} controlsLabel={t(T.controls)}
    lcd={<canvas width={128} height={64} ref={canvas} aria-label={t(T.lcd)}/>}/>
   <figcaption aria-live="polite">{t(hint)}{error&&!embedded&&<button type="button" onClick={()=>retry(i=>i+1)}>{t(T.retry)}</button>}</figcaption>
  </figure>
  {!embedded&&<footer>{t(T.origin)} Mystic Balloon © TEAM a.r.g. ·
   {' '}<a href={assetUrl('COPYING.txt')} target="_blank" rel="noopener noreferrer">MIT</a> ·
   {' '}<a href={assetUrl('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{t(T.source)}</a> ·
   {' '}<a href={assetUrl('BUILD.txt')} target="_blank" rel="noopener noreferrer">{t(T.build)}</a> ·
   {' '}<a href={SOURCE} target="_blank" rel="noopener noreferrer">C++</a>
  </footer>}
 </section>;
}
