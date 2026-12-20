import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {gameText} from '../../copy';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {loadCircuit,readCircuit,CircuitPhase as P,type CircuitCore,type CircuitPalette,type CircuitScreen} from './circuitCore';
import {renderCircuit} from './circuitVisual';
import {circuitCue} from './circuitAudio';
import {usePocketNativeAudio} from '../nativeAudio';
import {focusPocketCabinet} from '../focusPocketCabinet';
import './circuit.css';

const T={
 title:['Fast｜学ロ オーロラリング','Fast: Learning Rogue Aurora Circuit','Fast｜がくロ オーロラリング'],
 loading:['オーロラコースを準備中…','Preparing the aurora circuit…','コースを じゅんびちゅう…'],error:['コースを読み込めませんでした。','Could not load the circuit.','コースを よみこめませんでした。'],
 retry:['再試行','Retry','もういちど'],start:['Aで8つのオーロラコースを選びます。','A opens eight aurora circuits.','Aで 8つの コースを えらぶ。'],
 shelf:['左右でコース選択、Aで開始、Bで戻る。','Choose with Left/Right, A starts, B returns.','さゆうで コース。Aで はじめ、Bで もどる。'],
 play:['左右でリングに沿って回転。太いしまを避け、二重線でチャージ。Aで減速、Bで加速！','Rotate with Left/Right. Avoid the thick stripes and charge at double rails. Hold A to brake; B boosts.','さゆうに まわり、ふとい しまを よけよう。にじゅうせんで チャージ。Aで おそく、Bで はやく！'],
 pause:['一時停止中。Escで再開。','Paused. Esc resumes.','ひとやすみ。Escで さいかい。'],
 clear:['完走！ Aで次のコース、Bで一覧へ。','Circuit complete! A continues; B returns to the shelf.','ゴール！ Aで つぎへ、Bで いちらんへ。'],
 trial:['オーロラのゲートを通過しました！','Through the aurora gates!','オーロラの ゲートを とおれた！'],
 end:['8つのコースをクリアしました。','All eight circuits cleared.','8つの コースを クリア。'],
 shortLoss:["コースを完走できませんでした。","Circuit ended.","ゴールに つかなかった。"],
 miss:['コースを完走できませんでした。Aでもう一度。','Circuit ended. A tries again.','ゴールに つかなかった。Aで もういちど。'],
 time:['時間切れ。','Time is up.','じかんぎれ。'],
 up:['上（未使用）','Up (unused)','うえ（つかわない）'],left:['左へ回転','Rotate left','ひだりまわり'],down:['下（未使用）','Down (unused)','した（つかわない）'],right:['右へ回転','Rotate right','みぎまわり'],
 back:['戻る','Back','もどる'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],controls:['ゲーム操作','Game controls','ゲームそうさ'],
 original:['原作','Based on','げんさく'],lcd:['オーロラの輪を回って進む小さな宇宙船','A tiny ship banking along aurora rings','オーロラの わを まわって すすむ ふね'],
} as const;
const BASE='arcade/fast-aurora-circuit/';
const SOURCE='https://github.com/byronholldorf/Fast/blob/cf43d131005e367aebff92d60526fb412cd2ce0f/src/main.cpp#L373-L405';
const SAVE='learning-rogue:fast-aurora-circuit:v1';
const KEY:Readonly<Record<string,number>>={ArrowLeft:1,ArrowRight:2,a:1,d:2,z:16,x:32,Enter:16,Escape:64};
const url=(file:string)=>new URL(BASE+file,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
function padMask(){
 try{for(const pad of navigator.getGamepads?.()??[]){if(!pad?.connected)continue;
  return (pad.buttons[14]?.pressed||(pad.axes[0]??0)<-.25?1:0)|(pad.buttons[15]?.pressed||(pad.axes[0]??0)>.25?2:0)|
    (pad.buttons[0]?.pressed?16:0)|(pad.buttons[1]?.pressed?32:0);
 }}catch{}
 return 0;
}

type Props={languageMode?:LanguageMode;palette?:CircuitPalette;embedded?:boolean;paused?:boolean;hostOwnsDeadline?:boolean;coreUrl?:string;
 getSfxLevel?:()=>number;onBack?:()=>void;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void;};
export function FastAuroraCircuitPilot({languageMode='JAPANESE',palette='original',embedded=false,paused=false,hostOwnsDeadline=false,coreUrl,getSfxLevel,onBack,onPlayable,onTrialEnd,onScore}:Props){
 const trial=embedded&&!!onTrialEnd;
 const root=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null),core=useRef<CircuitCore|null>(null);
 const held=useRef(new Map<string,number>()),masks=useRef<number[]>([]),ended=useRef(false);
 const sound=useRef<AudioContext|null>(null),audioScope=usePocketNativeAudio();
 const pointerClick=useRef<{bit:number;at:number}|undefined>(undefined);
 const [screen,setScreen]=useState<CircuitScreen>(),[error,setError]=useState(false),[attempt,retry]=useState(0);
 const live=useRef({languageMode,palette,paused,getSfxLevel,audioScope,onPlayable,onTrialEnd,onScore});live.current={languageMode,palette,paused,getSfxLevel,audioScope,onPlayable,onTrialEnd,onScore};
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
 function clearInput(){held.current.clear();masks.current=[];core.current?.fc_release();}
 useEffect(()=>{
  const stop=new AbortController();let raf=0,last=0,budget=0,key='',look='',ready=false,oldPhase=-1,waitPad=false,wasPaused=false,progress=1,lastPassed=0,lastCharged=0,lastPowers=0,lastHits=0;
  clearInput();ended.current=false;setError(false);setScreen(undefined);
  const blur=()=>{clearInput();last=budget=0;waitPad=true;};
  window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  function frame(c:CircuitCore,now:number){
   if(stop.signal.aborted)return;
   if(document.hidden){blur();raf=requestAnimationFrame(t=>frame(c,t));return;}
   const opts=live.current;
   if(opts.paused){if(!wasPaused)clearInput();budget=0;waitPad=true;}
   else if(last&&!ended.current)budget+=Math.min(now-last,70);
   wasPaused=opts.paused;last=now;
   while(budget>=1000/60&&!ended.current){
    const pad=padMask();if(!pad)waitPad=false;
    c.fc_tick((masks.current.shift()??bits())|(waitPad?0:pad));budget-=1000/60;
    const phase=c.fc_read(0);
    if(!ready&&c.fc_read(17)){ready=true;opts.onPlayable?.();}
    const passed=c.fc_read(9),charged=c.fc_read(10),powers=c.fc_read(15),hits=c.fc_read(13),ac=sound.current;
    if(ac){
     const level=opts.getSfxLevel?.()??0;
     if(passed>lastPassed)circuitCue(ac,'gate',level,opts.audioScope);
     if(charged>lastCharged)circuitCue(ac,'charge',level,opts.audioScope);
     if(powers>lastPowers)circuitCue(ac,'boost',level,opts.audioScope);
     if(hits>lastHits)circuitCue(ac,'hit',level,opts.audioScope);
     if(phase===P.Clear&&phase!==oldPhase)circuitCue(ac,'win',level,opts.audioScope);
    }
    lastPassed=passed;lastCharged=charged;lastPowers=powers;lastHits=hits;
    if(phase===P.Clear&&phase!==oldPhase){
     const result=readCircuit(c),points=100*(result.stage+1)+result.points;
     if(trial){ended.current=true;opts.onScore?.(points);opts.onTrialEnd?.(true);}
     else {
      if(result.open>progress){progress=result.open;try{localStorage.setItem(SAVE,String(progress));}catch{}}
      opts.onScore?.(points);
     }
    }else if(trial&&((phase===P.Time&&!hostOwnsDeadline)||phase===P.Crash)&&phase!==oldPhase){ended.current=true;opts.onTrialEnd?.(false);}
    oldPhase=phase;
   }
   const r=c.fc_read;
   const k=[...Array.from({length:25},(_,n)=>n===4?0:r(n)),Math.floor(r(4)/4),...Array.from({length:r(24)*4},(_,n)=>r(n+40))].join(':');
   const visual=k+':'+opts.languageMode+':'+opts.palette;
   if(look!==visual||key!==k){
    const s=readCircuit(c);
    if(key!==k){key=k;setScreen(s);}
    const ctx=canvas.current?.getContext('2d');if(ctx){look=visual;renderCircuit(ctx,s,opts.palette,opts.languageMode!=='ENGLISH');}
   }
   raf=requestAnimationFrame(t=>frame(c,t));
  }
  void loadCircuit(coreUrl??url('core.wasm'),stop.signal).then(c=>{
   if(stop.signal.aborted)return;
   if(!trial)try{const n=Number(localStorage.getItem(SAVE));if(Number.isInteger(n)&&n>=1&&n<=8)progress=n;}catch{}
   core.current=c;c.fc_reset(progress,trial?1:0,hostOwnsDeadline?1:0);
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
  className="arduboy-control" disabled={!screen||bit===4||bit===8} aria-disabled={paused||ended.current||undefined} data-fc-control={bit}
  onPointerDown={e=>pointer(e,bit,true)} onPointerUp={e=>pointer(e,bit,false)}
  onPointerCancel={e=>setBit('p'+e.pointerId,bit,false)} onLostPointerCapture={e=>setBit('p'+e.pointerId,bit,false)}
  onClick={e=>{const recent=pointerClick.current;if(e.detail===0&&!(recent?.bit===bit&&performance.now()-recent.at<300)){
    setBit('assist'+bit,bit,true);setBit('assist'+bit,bit,false);
  }}}>{content}</button>;
 const directions=[button(4,tr(T.up)),button(1,tr(T.left)),button(8,tr(T.down)),button(2,tr(T.right))],actions=[button(16,'A','A'),button(32,'B','B')];

 const hint=error?T.error:!screen?T.loading:screen.phase===P.Title?T.start:screen.phase===P.Shelf?T.shelf:screen.phase===P.Pause?T.pause:
  screen.phase===P.Clear?(trial?T.trial:T.clear):screen.phase===P.Finish?T.end:screen.phase===P.Time?T.time:screen.phase===P.Crash?(trial?T.shortLoss:T.miss):
  T.play;
 return <section className="fast-aurora-circuit arduboy-device" ref={root} tabIndex={0} lang={languageMode==='ENGLISH'?'en':'ja'}
  aria-label={tr(T.title)} data-fc-phase={screen?.phase} data-fc-stage={screen?.stage} data-fc-selected={screen?.selected} data-fc-unlocked={screen?.open}
  data-fc-distance={screen?.distance} data-fc-speed={screen?.speed} data-fc-heading={screen?.heading} data-fc-hull={screen?.hull}
  data-fc-frame={screen?.frame} data-fc-finish={screen?.finish} data-fc-goal={screen?.goal} data-fc-need-charge={screen?.needCharge}
  data-fc-passed={screen?.passed} data-fc-charged={screen?.charged} data-fc-charge={screen?.charge} data-fc-boost={screen?.boost}
  data-fc-powers={screen?.powers} data-fc-hits={screen?.hits} data-fc-turns={screen?.turns} data-fc-last={screen?.last}
  data-fc-rings={screen?.rings.map(r=>[r.at,r.kind,r.center,r.status].join(',')).join(';')}
  data-fc-qualified={screen?.qualified||undefined}
  data-fc-embedded={embedded||undefined} onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)}
  onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clearInput();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{tr(T.back)}</button>}<h1>{tr(T.title)}</h1></header>}
  <figure>
   <PocketDeviceFrame directions={directions} actions={actions} native compact={embedded} controlsLabel={tr(T.controls)}
    lcd={<canvas width={128} height={64} ref={canvas} aria-label={tr(T.lcd)}/>}/>
   <figcaption aria-live="polite">{tr(hint)}{error&&!embedded&&<button type="button" onClick={()=>retry(i=>i+1)}>{tr(T.retry)}</button>}</figcaption>
  </figure>
  {!embedded&&<footer><span>{tr(T.original)} Fast © Byron Holldorf ·
   {' '}<a href={url('COPYING.txt')} target="_blank" rel="noopener noreferrer">BSD-3-Clause</a> ·
   {' '}<a href={url('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{tr(T.source)}</a> ·
   {' '}<a href={url('BUILD.txt')} target="_blank" rel="noopener noreferrer">{tr(T.build)}</a> ·
   {' '}<a href={SOURCE} target="_blank" rel="noopener noreferrer">C++</a></span></footer>}
 </section>;
}
export default FastAuroraCircuitPilot;
