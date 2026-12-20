import { usePocketNativeAudio } from '../nativeAudio';
import { focusPocketCabinet } from '../focusPocketCabinet';
import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {gameText} from '../../copy';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {loadBuggy,readBuggy,BuggyPhase as P,type BuggyCore,type BuggyPalette,type BuggyScreen} from './buggyCore';
import {renderBuggy} from './buggyVisual';
import {buggyCue} from './buggyAudio';
import './buggy.css';

const T={
 title:['ArduBuggy｜学ロ 月の探査リレー','ArduBuggy: Learning Rogue Lunar Relay','ArduBuggy｜がくロ つきの たんさリレー'],
 loading:['月面探査車を準備中…','Preparing the lunar rover…','つきの くるまを じゅんびちゅう…'],error:['月面探査車を読み込めませんでした。','Could not load the lunar rover.','よみこめませんでした。'],
 retry:['再試行','Retry','もういちど'],start:['Aで8つの探査コースを選びます。','A opens eight survey routes.','Aで 8つの コースを えらぶ。'],
 shelf:['左右でコース選択、Aで開始、Bで戻る。','Choose with Left/Right, A starts, B returns.','さゆうで コース。Aで はじめ、Bで もどる。'],
 play:['右で加速、左で減速、Bでジャンプ。目印でAを押して測定。四角は地上、ひし形は空中、縞の門はゆっくり！','Right accelerates, Left brakes, B hops. Scan with A: square on the ground, diamond aloft, striped gate at low speed.','みぎで はやく、ひだりで おそく、Bで ジャンプ。Aで しらべる。しかくは じめん、ひしがたは くうちゅう、しまの もんは ゆっくり！'],
 pause:['一時停止中。Escで再開。','Paused. Esc resumes.','ひとやすみ。Escで さいかい。'],
 clear:['探査完了！ Aで次のコース、Bで一覧へ。','Survey complete! A continues; B returns to the shelf.','たんさ クリア！ Aで つぎへ、Bで いちらんへ。'],
 trial:['月の探査リレー成功！','Lunar survey complete!','つきの リレーに せいこう！'],
 end:['8つの探査コースをクリアしました。','All eight surveys cleared.','8つの コースを クリア。'],
 shortLoss:["探査を終了しました。","Survey ended.","たんさを おわった。"],
 miss:['探査を終了しました。Aでもう一度。','Survey ended. A tries again.','たんさを おわった。Aで もういちど。'],
 time:['時間切れ。','Time is up.','じかんぎれ。'],
 up:['上（未使用）','Up (unused)','うえ（つかわない）'],left:['左・減速','Left: brake','ひだり・おそく'],down:['下（未使用）','Down (unused)','した（つかわない）'],right:['右・加速','Right: accelerate','みぎ・はやく'],
 back:['戻る','Back','もどる'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],controls:['ゲーム操作','Game controls','ゲームそうさ'],
 original:['原作','Based on','げんさく'],lcd:['月面で測定機器を調べる探査車','Rover surveying lunar instruments','つきで きかいを しらべる くるま'],
} as const;
const BASE='arcade/ardubuggy-lunar-relay/';
const SOURCE='https://github.com/NonoNano/ArduBuggy/blob/65ddafa84865a4130848f73b81a35b55be1d9683/controls.h#L6-L30';
const SAVE='learning-rogue:ardubuggy-lunar-relay:v1';
const KEY:Readonly<Record<string,number>>={ArrowLeft:1,ArrowRight:2,a:1,d:2,z:16,x:32,Enter:16,Escape:64};
const url=(file:string)=>new URL(BASE+file,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
function padMask(){
 try{for(const pad of navigator.getGamepads?.()??[]){if(!pad?.connected)continue;
  return (pad.buttons[14]?.pressed||(pad.axes[0]??0)<-.25?1:0)|(pad.buttons[15]?.pressed||(pad.axes[0]??0)>.25?2:0)|
    (pad.buttons[0]?.pressed?16:0)|(pad.buttons[1]?.pressed?32:0);
 }}catch{}
 return 0;
}

type Props={languageMode?:LanguageMode;palette?:BuggyPalette;embedded?:boolean;paused?:boolean;hostOwnsDeadline?:boolean;coreUrl?:string;
 getSfxLevel?:()=>number;onBack?:()=>void;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void;};
export function ArduBuggyPilot({languageMode='JAPANESE',palette='original',embedded=false,paused=false,hostOwnsDeadline=false,coreUrl,getSfxLevel,onBack,onPlayable,onTrialEnd,onScore}:Props){
 const pocketAudio=usePocketNativeAudio();
 const trial=embedded&&!!onTrialEnd;
 const root=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null),core=useRef<BuggyCore|null>(null);
 const held=useRef(new Map<string,number>()),masks=useRef<number[]>([]),ended=useRef(false);
 const sound=useRef<AudioContext|null>(null);
 const pointerClick=useRef<{bit:number;at:number}|undefined>(undefined);
 const [screen,setScreen]=useState<BuggyScreen>(),[error,setError]=useState(false),[attempt,retry]=useState(0);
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
 function clearInput(){held.current.clear();masks.current=[];core.current?.ab_release();}
 useEffect(()=>{
  const stop=new AbortController();let raf=0,last=0,budget=0,key='',look='',ready=false,oldPhase=-1,waitPad=false,wasPaused=false,progress=1,lastSamples=0,lastHops=0,lastDamage=0;
  clearInput();ended.current=false;setError(false);setScreen(undefined);
  const blur=()=>{clearInput();last=budget=0;waitPad=true;};
  window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  function frame(c:BuggyCore,now:number){
   if(stop.signal.aborted)return;
   if(document.hidden){blur();raf=requestAnimationFrame(t=>frame(c,t));return;}
   const opts=live.current;
   if(opts.paused){if(!wasPaused)clearInput();budget=0;waitPad=true;}
   else if(last&&!ended.current)budget+=Math.min(now-last,70);
   wasPaused=opts.paused;last=now;
   while(budget>=1000/60&&!ended.current){
    const pad=padMask();if(!pad)waitPad=false;
    c.ab_tick((masks.current.shift()??bits())|(waitPad?0:pad));budget-=1000/60;
    const phase=c.ab_read(0);
    if(!ready&&c.ab_read(14)){ready=true;opts.onPlayable?.();}
    const samples=c.ab_read(11),hops=c.ab_read(10),damage=c.ab_read(13),ac=sound.current;
    if(ac){
     const level=opts.getSfxLevel?.()??0;
     if(samples>lastSamples)buggyCue(ac,'measure',level,pocketAudio);
     if(hops>lastHops)buggyCue(ac,'hop',level,pocketAudio);
     if(damage>lastDamage)buggyCue(ac,'hit',level,pocketAudio);
     if(phase===P.Clear&&phase!==oldPhase)buggyCue(ac,'clear',level,pocketAudio);
    }
    lastSamples=samples;lastHops=hops;lastDamage=damage;
    if(phase===P.Clear&&phase!==oldPhase){
     const result=readBuggy(c),points=100*(result.stage+1)+result.score;
     if(trial){ended.current=true;opts.onScore?.(points);opts.onTrialEnd?.(true);}
     else {
      if(result.open>progress){progress=result.open;try{localStorage.setItem(SAVE,String(progress));}catch{}}
      opts.onScore?.(points);
     }
    }else if(trial&&((phase===P.Time&&!hostOwnsDeadline)||phase===P.Crash)&&phase!==oldPhase){ended.current=true;opts.onTrialEnd?.(false);}
    oldPhase=phase;
   }
   const r=c.ab_read;
   const k=[...Array.from({length:26},(_,n)=>n===5?0:r(n)),Math.floor(r(5)/4),...Array.from({length:r(24)*3},(_,n)=>r(n+40))].join(':');
   const visual=k+':'+opts.languageMode+':'+opts.palette;
   if(look!==visual||key!==k){
    const s=readBuggy(c);
    if(key!==k){key=k;setScreen(s);}
    const ctx=canvas.current?.getContext('2d');if(ctx){look=visual;renderBuggy(ctx,s,opts.palette,opts.languageMode!=='ENGLISH');}
   }
   raf=requestAnimationFrame(t=>frame(c,t));
  }
  void loadBuggy(coreUrl??url('core.wasm'),stop.signal).then(c=>{
   if(stop.signal.aborted)return;
   if(!trial)try{const n=Number(localStorage.getItem(SAVE));if(Number.isInteger(n)&&n>=1&&n<=8)progress=n;}catch{}
   core.current=c;c.ab_reset(progress,trial?1:0,hostOwnsDeadline?1:0);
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
  className="arduboy-control" disabled={!screen||bit===4||bit===8} aria-disabled={paused||ended.current||undefined} data-ab-control={bit}
  onPointerDown={e=>pointer(e,bit,true)} onPointerUp={e=>pointer(e,bit,false)}
  onPointerCancel={e=>setBit('p'+e.pointerId,bit,false)} onLostPointerCapture={e=>setBit('p'+e.pointerId,bit,false)}
  onClick={e=>{const recent=pointerClick.current;if(e.detail===0&&!(recent?.bit===bit&&performance.now()-recent.at<300)){
    setBit('assist'+bit,bit,true);setBit('assist'+bit,bit,false);
  }}}>{content}</button>;
 const directions=[button(4,tr(T.up)),button(1,tr(T.left)),button(8,tr(T.down)),button(2,tr(T.right))],actions=[button(16,'A','A'),button(32,'B','B')];

 const hint=error?T.error:!screen?T.loading:screen.phase===P.Title?T.start:screen.phase===P.Shelf?T.shelf:screen.phase===P.Pause?T.pause:
  screen.phase===P.Clear?(trial?T.trial:T.clear):screen.phase===P.Finish?T.end:screen.phase===P.Time?T.time:screen.phase===P.Crash?(trial?T.shortLoss:T.miss):
  T.play;
 return <section className="ardubuggy-lunar-relay arduboy-device" ref={root} tabIndex={0} lang={languageMode==='ENGLISH'?'en':'ja'}
  aria-label={tr(T.title)} data-ab-phase={screen?.phase} data-ab-stage={screen?.stage} data-ab-unlocked={screen?.open}
  data-ab-progress={screen?.progress} data-ab-speed={screen?.speed} data-ab-x={screen?.x} data-ab-lift={screen?.lift} data-ab-hull={screen?.hull}
  data-ab-hops={screen?.hops} data-ab-samples={screen?.samples} data-ab-bridged={screen?.bridged} data-ab-scans={screen?.scans}
  data-ab-damage={screen?.damage} data-ab-goal={screen?.goal} data-ab-need={screen?.need} data-ab-finish={screen?.finish} data-ab-frame={screen?.frame}
  data-ab-marks={screen?.marks.map(o=>[o.at,o.kind,o.status].join(',')).join(';')}
  data-ab-selected={screen?.selected} data-ab-qualified={screen?.qualified||undefined}
  data-ab-embedded={embedded||undefined} onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)}
  onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clearInput();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{tr(T.back)}</button>}<h1>{tr(T.title)}</h1></header>}
  <figure>
   <PocketDeviceFrame directions={directions} actions={actions} native compact={embedded} controlsLabel={tr(T.controls)}
    lcd={<canvas width={128} height={64} ref={canvas} aria-label={tr(T.lcd)}/>}/>
   <figcaption aria-live="polite">{tr(hint)}{error&&!embedded&&<button type="button" onClick={()=>retry(i=>i+1)}>{tr(T.retry)}</button>}</figcaption>
  </figure>
  {!embedded&&<footer><span>{tr(T.original)} ArduBuggy · NonoNano ·
   {' '}<a href={url('COPYING.txt')} target="_blank" rel="noopener noreferrer">Unlicense</a> ·
   {' '}<a href={url('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{tr(T.source)}</a> ·
   {' '}<a href={url('BUILD.txt')} target="_blank" rel="noopener noreferrer">{tr(T.build)}</a> ·
   {' '}<a href={SOURCE} target="_blank" rel="noopener noreferrer">C++</a></span></footer>}
 </section>;
}
export default ArduBuggyPilot;
