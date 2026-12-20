import { usePocketNativeAudio } from '../nativeAudio';
import { focusPocketCabinet } from '../focusPocketCabinet';
import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {gameText} from '../../copy';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {loadCourier,readCourier,CourierPhase as P,type CourierCore,type CourierPalette,type CourierScreen} from './courierCore';
import {renderCourier} from './courierVisual';
import {courierCue} from './courierAudio';
import './courier.css';

const T={
 title:['Trolly Fish｜学ロ 灯りの風便','Trolly Fish: Learning Rogue Lantern Current','Trolly Fish｜がくロ あかりの かぜびん'],
 loading:['風の便を準備中…','Preparing to fly…','かぜの びんを じゅんびちゅう…'],error:['風の便を読み込めませんでした。','Could not load the courier.','よみこめませんでした。'],
 retry:['再試行','Retry','もういちど'],
 start:['Aで8つの風の便を選びます。','A opens eight courier routes.','Aで 8つの コースを えらぶ。'],
 shelf:['左右でコースを選び、Aで開始。Bで戻ります。','Left/Right chooses a route. A starts, B returns.','さゆうで コースを えらび、Aで はじめる。Bで もどる。'],
 play:['上下で飛び、障害をよけて光の箱を続けて集めよう。Aで能力切替、Bで使用。','Fly up and down. Dodge the ridges and catch parcels without a miss. A changes ability, B uses it.','うえ・したへ うごき、あかりの はこを れんぞくで とろう。Aできりかえ、Bで つかう。'],
 pause:['一時停止中。Escで再開。','Paused. Esc resumes.','おやすみ。Escで さいかい。'],
 clear:['配達成功！ Aで次の便、Bで一覧へ。','Delivery complete! A continues; B returns to the list.','とどいた！ Aで つぎの びん、Bで いちらんへ。'],
 trial:['光の箱を続けて集めました！','The light parcels made it!','あかりの はこが とどいた！'],
 end:['8つのコースをクリアしました。','All eight routes cleared.','8つの コースを クリア。'],
 shortLoss:["配達が終わりました。","The flight is over.","びんが おわった。"],
 miss:['配達が終わりました。Aでもう一度。','The flight is over. A tries again.','びんが おわった。Aで もういちど。'],
 time:['時間切れ。','Time is up.','じかんぎれ。'],
 up:['上','Up','うえ'],left:['左','Left','ひだり'],down:['下','Down','した'],right:['右','Right','みぎ'],
 back:['戻る','Back','もどる'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],controls:['ゲーム操作','Game controls','ゲームそうさ'],
 original:['原作','Based on','げんさく'],lcd:['光の箱を連続で拾う風の便','Wind courier collecting a chain of light parcels','あかりの はこを あつめる かぜの びん'],
} as const;
const BASE='arcade/trolly-fish-pilot/';
const SOURCE='https://github.com/T-arg/ID-36-Trolly-Fish/blob/c0ab6628e65795fb8db2938a9158a38b326e1d75/FISH_AB/powerups.h#L429-L457';
const SAVE='learning-rogue:trolly-fish-lantern-current:v1';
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

type Props={languageMode?:LanguageMode;palette?:CourierPalette;embedded?:boolean;paused?:boolean;hostOwnsDeadline?:boolean;coreUrl?:string;
 getSfxLevel?:()=>number;onBack?:()=>void;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void;};
export function TrollyFishPilot({languageMode='JAPANESE',palette='original',embedded=false,paused=false,hostOwnsDeadline=false,coreUrl,getSfxLevel,onBack,onPlayable,onTrialEnd,onScore}:Props){
 const pocketAudio=usePocketNativeAudio();
 const trial=embedded&&!!onTrialEnd;
 const root=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null),core=useRef<CourierCore|null>(null);
 const held=useRef(new Map<string,number>()),masks=useRef<number[]>([]),ended=useRef(false);
 const sound=useRef<AudioContext|null>(null);
 const pointerClick=useRef<{bit:number;at:number}|undefined>(undefined);
 const [screen,setScreen]=useState<CourierScreen>(),[error,setError]=useState(false),[attempt,retry]=useState(0);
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
 function clearInput(){held.current.clear();masks.current=[];core.current?.tc_release();}
 useEffect(()=>{
  const stop=new AbortController();let raf=0,last=0,budget=0,key='',look='',ready=false,oldPhase=-1,waitPad=false,wasPaused=false,progress=1,lastHits=0,lastBonus=0,lastPowers=0;
  clearInput();ended.current=false;setError(false);setScreen(undefined);
  const blur=()=>{clearInput();last=budget=0;waitPad=true;};
  window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  function frame(c:CourierCore,now:number){
   if(stop.signal.aborted)return;
   if(document.hidden){blur();raf=requestAnimationFrame(t=>frame(c,t));return;}
   const opts=live.current;
   if(opts.paused){if(!wasPaused)clearInput();budget=0;waitPad=true;}
   else if(last&&!ended.current)budget+=Math.min(now-last,70);
   wasPaused=opts.paused;last=now;
   while(budget>=1000/60&&!ended.current){
    const pad=padMask();if(!pad)waitPad=false;
    c.tc_tick((masks.current.shift()??bits())|(waitPad?0:pad));budget-=1000/60;
    const phase=c.tc_read(0);
    if(!ready&&c.tc_read(20)){ready=true;opts.onPlayable?.();}
    const hits=c.tc_read(13),bonus=c.tc_read(16),powers=c.tc_read(19),ac=sound.current;
    if(ac){
     const level=opts.getSfxLevel?.()??0;
     if(hits>lastHits)courierCue(ac,'parcel',level,pocketAudio);
     if(bonus>lastBonus)courierCue(ac,'bonus',level,pocketAudio);
     if(powers>lastPowers)courierCue(ac,'ability',level,pocketAudio);
     if(phase===P.Clear&&phase!==oldPhase)courierCue(ac,'clear',level,pocketAudio);
    }
    lastHits=hits;lastBonus=bonus;lastPowers=powers;
    if(phase===P.Clear&&phase!==oldPhase){
     const result=readCourier(c),points=100*(result.stage+1)+result.points*10+result.hull*4;
     if(trial){ended.current=true;opts.onScore?.(points);opts.onTrialEnd?.(true);}
     else {
      if(result.open>progress){progress=result.open;try{localStorage.setItem(SAVE,String(progress));}catch{}}
      opts.onScore?.(points);
     }
    }else if(trial&&((phase===P.Time&&!hostOwnsDeadline)||phase===P.Crash)&&phase!==oldPhase){ended.current=true;opts.onTrialEnd?.(false);}
    oldPhase=phase;
   }
   const r=c.tc_read;
   const k=[...Array.from({length:31},(_,n)=>n===5?0:r(n)),Math.floor(r(5)/4),...Array.from({length:50},(_,n)=>r(n+40))].join(':');
   const visual=k+':'+opts.languageMode+':'+opts.palette;
   if(look!==visual||key!==k){
    const s=readCourier(c);
    if(key!==k){key=k;setScreen(s);}
    const ctx=canvas.current?.getContext('2d');if(ctx){look=visual;renderCourier(ctx,s,opts.palette,opts.languageMode!=='ENGLISH');}
   }
   raf=requestAnimationFrame(t=>frame(c,t));
  }
  void loadCourier(coreUrl??url('core.wasm'),stop.signal).then(c=>{
   if(stop.signal.aborted)return;
   if(!trial)try{const n=Number(localStorage.getItem(SAVE));if(Number.isInteger(n)&&n>=1&&n<=8)progress=n;}catch{}
   core.current=c;c.tc_reset(progress,trial?1:0,hostOwnsDeadline?1:0);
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
  className="arduboy-control" disabled={!screen} aria-disabled={paused||ended.current||undefined} data-tf-control={bit}
  onPointerDown={e=>pointer(e,bit,true)} onPointerUp={e=>pointer(e,bit,false)}
  onPointerCancel={e=>setBit('p'+e.pointerId,bit,false)} onLostPointerCapture={e=>setBit('p'+e.pointerId,bit,false)}
  onClick={e=>{const recent=pointerClick.current;if(e.detail===0&&!(recent?.bit===bit&&performance.now()-recent.at<300)){
    setBit('assist'+bit,bit,true);setBit('assist'+bit,bit,false);
  }}}>{content}</button>;
 const directions=[button(4,tr(T.up)),button(1,tr(T.left)),button(8,tr(T.down)),button(2,tr(T.right))],actions=[button(16,'A','A'),button(32,'B','B')];

 const hint=error?T.error:!screen?T.loading:screen.phase===P.Title?T.start:screen.phase===P.Shelf?T.shelf:screen.phase===P.Pause?T.pause:
  screen.phase===P.Clear?(trial?T.trial:T.clear):screen.phase===P.Finish?T.end:screen.phase===P.Time?T.time:screen.phase===P.Crash?(trial?T.shortLoss:T.miss):
  T.play;
 return <section className="trolly-fish-pilot arduboy-device" ref={root} tabIndex={0} lang={languageMode==='ENGLISH'?'en':'ja'}
  aria-label={tr(T.title)} data-tf-phase={screen?.phase} data-tf-stage={screen?.stage} data-tf-unlocked={screen?.open} data-tf-y={screen?.y}
  data-tf-mode={screen?.mode} data-tf-energy={screen?.energy} data-tf-hull={screen?.hull} data-tf-hits={screen?.hits} data-tf-chain={screen?.chain}
  data-tf-chain-best={screen?.best} data-tf-bonus={screen?.bonus} data-tf-misses={screen?.misses} data-tf-powers={screen?.powers}
  data-tf-goal={screen?.goal} data-tf-chain-goal={screen?.chainGoal} data-tf-expired={screen?.expired} data-tf-frame={screen?.frame}
  data-tf-timers={screen?.skills.join(',')} data-tf-objects={screen?.objects.filter(x=>x.active).map(o=>[o.x,o.y,o.kind,o.seq].join(',')).join(';')}
  data-tf-selected={screen?.selected} data-tf-qualified={screen?.qualified||undefined}
  data-tf-embedded={embedded||undefined} onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)}
  onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clearInput();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{tr(T.back)}</button>}<h1>{tr(T.title)}</h1></header>}
  <figure>
   <PocketDeviceFrame directions={directions} actions={actions} native compact={embedded} controlsLabel={tr(T.controls)}
    lcd={<canvas width={128} height={64} ref={canvas} aria-label={tr(T.lcd)}/>}/>
   <figcaption aria-live="polite">{tr(hint)}{error&&!embedded&&<button type="button" onClick={()=>retry(i=>i+1)}>{tr(T.retry)}</button>}</figcaption>
  </figure>
  {!embedded&&<footer><span>{tr(T.original)} Trolly Fish © TEAM a.r.g. ·
   {' '}<a href={url('COPYING.txt')} target="_blank" rel="noopener noreferrer">MIT</a> ·
   {' '}<a href={url('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{tr(T.source)}</a> ·
   {' '}<a href={url('BUILD.txt')} target="_blank" rel="noopener noreferrer">{tr(T.build)}</a> ·
   {' '}<a href={SOURCE} target="_blank" rel="noopener noreferrer">C++</a></span></footer>}
 </section>;
}
export default TrollyFishPilot;
