import { nativeDestination, usePocketNativeAudio } from '../nativeAudio';
import { focusPocketCabinet } from '../focusPocketCabinet';
import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {gameText} from '../../copy';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {loadTackle,readTackle,TacklePhase as P,type TackleCore,type TacklePalette,type TackleScreen} from './tackleCore';
import {renderTackle} from './tackleVisual';
import './tackle.css';

const T={
 title:['タックルボックス（Tackle Box）｜学ロ 月灯りの桟橋','Tackle Box: Learning Rogue Moonwake Pier','タックルボックス（Tackle Box）｜がくロ つきあかりの さんばし'],
 loading:['桟橋の準備中…','Preparing the pier…','さんばしの じゅんびちゅう…'],
 error:['桟橋を読み込めませんでした。','Could not load the pier.','さんばしが よみこめませんでした。'],
 retry:['再試行','Retry','もういちど'],
 start:['Aで桟橋へ。釣った魚は15種の図鑑に残ります。','A opens the pier. Record 15 fish species in your catch log.','Aで さんばしへ。つれた さかなを 15しゅるい ずかんに のこそう。'],
 dock:['Aを押したまま十字キーで狙い、離して投げます。左右で桟橋、Bで図鑑。','Hold A to aim with the D-pad, then release to cast. Left/Right picks a pier; B opens the log.','Aを おしたまま じゅうじで ねらい、はなして なげる。さゆうで さんばし、Bで ずかん。'],
 trialDock:['Aを押してから離して投げよう。魚がかかったらAを何度も押す！','Press and release A to cast. Once a fish bites, tap A repeatedly!','Aを おして はなして なげよう。さかなが かかったら Aを なんども おす！'],
 aim:['十字キーで狙いを変えられます。Aを離すと投げます。','Aim with the D-pad. Release A to cast.','じゅうじで ねらいを かえる。Aを はなすと なげる。'],
 cast:['浮きが沈むまで待とう。Bで引き上げます。','Wait for the float to dip. B reels in the line.','うきが しずむまで まとう。Bで ひきあげる。'],
 reel:['Aをくり返し押して、ゲージを満タンにしよう。長押しでは増えません。','Tap A repeatedly to fill the reel gauge. Holding A does not repeat.','Aを なんども おして、ゲージを いっぱいに しよう。おしたままでは ふえないよ。'],
 shortCaught:["魚が釣れました！","Fish caught!","さかなが つれた！"],
 caught:['魚が釣れました！ Aで続ける、Bで図鑑へ。','Fish caught! A continues; B opens the catch log.','さかなが つれた！ Aで つづける、Bで ずかん。'],
 shortEscaped:["魚が逃げました。","The fish escaped.","さかなが にげた。"],
 escaped:['魚が逃げました。Aで釣り場へ戻ります。','The fish escaped. A returns to the pier.','さかなが にげた。Aで さんばしに もどる。'],
 journal:['左右で魚を選び、AかBで桟橋に戻ります。','Browse fish with Left/Right; A or B returns to the pier.','さゆうで さかなを えらぶ。Aか Bで さんばしに もどる。'],
 timeout:['時間切れです。','Time is up.','じかんぎれです。'],
 up:['上','Up','うえ'],left:['左','Left','ひだり'],down:['下','Down','した'],right:['右','Right','みぎ'],
 back:['戻る','Back','もどる'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],
 controls:['ゲーム操作','Game controls','ゲームそうさ'],original:['原作','Based on','げんさく'],
 lcd:['桟橋と釣りのリールゲージ','Pier and fishing reel gauge','さんばしと つりの リールゲージ'],
 sound:['魚の効果音','Fish sound effects','さかなの こうかおん'],
} as const;
const BASE='arcade/tackle-box-pilot/';
const SOURCE='https://github.com/Rhodney/tacklebox/blob/902eaa278ae0209ecea1ec19ceb66e44aac1b195/src/player.cpp#L595-L628';
const SAVE='learning-rogue:tackle-box-moonwake:v1';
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
type Save={unlocked:number;mask:number;records:number[]};
const int=(x:unknown,lo:number,hi:number,fallback:number)=>Number.isInteger(x)&&Number(x)>=lo&&Number(x)<=hi?Number(x):fallback;
function readSave():Save{
 const blank={unlocked:1,mask:0,records:Array<number>(15).fill(0)};
 try{
  const value=JSON.parse(localStorage.getItem(SAVE)??'null');
  if(!value||typeof value!=='object')return blank;
  return {unlocked:int(value.unlocked,1,5,1),mask:int(value.mask,0,32767,0),
    records:Array.from({length:15},(_,i)=>int(value.records?.[i],0,120,0))};
 }catch{return blank;}
}
type Props={
 languageMode?:LanguageMode;palette?:TacklePalette;embedded?:boolean;paused?:boolean;seed?:number;coreUrl?:string;sfxVolume?:number;hostOwnsDeadline?:boolean;
 onBack?:()=>void;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void;
};
export function TackleBoxPilot({languageMode='JAPANESE',palette='original',embedded=false,paused=false,seed,coreUrl,sfxVolume,hostOwnsDeadline=false,
 onBack,onPlayable,onTrialEnd,onScore}:Props){
 const pocketAudio=usePocketNativeAudio();
 const trial=embedded&&!!onTrialEnd;
 const root=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null),core=useRef<TackleCore|null>(null);
 const held=useRef(new Map<string,number>()),masks=useRef<number[]>([]),ended=useRef(false);
 const pointerClick=useRef<{bit:number;at:number}|undefined>(undefined);
 const audio=useRef<AudioContext|null>(null),volume=useRef(0);
 const [screen,setScreen]=useState<TackleScreen>(),[error,setError]=useState(false),[attempt,retry]=useState(0),[sound,setSound]=useState(false);
 const live=useRef({languageMode,palette,paused,onPlayable,onTrialEnd,onScore});
 live.current={languageMode,palette,paused,onPlayable,onTrialEnd,onScore};
 const bits=()=>{let n=0;held.current.forEach(bit=>{n|=bit;});return n;};
 function turnOnSound(on:boolean){
  setSound(on);
  if(!on){volume.current=0;return;}
  try{audio.current??=new AudioContext();void audio.current.resume().catch(()=>{});volume.current=Math.max(0,Math.min(1,sfxVolume??.65));}
  catch{volume.current=0;}
 }
 function ping(phase:P){
  const a=audio.current,gain=volume.current;if(!a||gain<=0||a.state!=='running')return;
  const chords=phase===P.Caught?[523,659,784]:phase===P.Reel?[698,932]:phase===P.Escaped?[349,262]:[392];
  chords.forEach((freq,i)=>{const osc=a.createOscillator(),g=a.createGain(),now=a.currentTime+i*.065;
   osc.type='triangle';osc.frequency.value=freq;g.gain.setValueAtTime(.055*gain,now);g.gain.exponentialRampToValueAtTime(.001,now+.16);
   osc.connect(g);g.connect(nativeDestination(pocketAudio, a));osc.start(now);osc.stop(now+.17);});
 }
 function setBit(id:string,bit:number,down:boolean){
  if(down&&(!core.current||live.current.paused||ended.current))return;
  const old=bits();
  if(down)held.current.set(id,bit);else held.current.delete(id);
  const next=bits();
  if(old!==next){if(masks.current.length>=48)masks.current=[old];masks.current.push(next);}
 }
 function clearInput(){held.current.clear();masks.current=[];core.current?.tackle_release();}
 useEffect(()=>()=>{void audio.current?.close().catch(()=>{});audio.current=null;},[]);
 useEffect(()=>{
  const stop=new AbortController();
  let raf=0,last=0,budget=0,key='',look='',ready=false,previousPhase=-1,waitPad=false,wasPaused=false,frameCount=0;
  let save=trial?{unlocked:1,mask:0,records:Array<number>(15).fill(0)}:readSave();
  clearInput();ended.current=false;setError(false);setScreen(undefined);
  const blur=()=>{clearInput();last=budget=0;waitPad=true;};
  window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  function frame(c:TackleCore,now:number){
   if(stop.signal.aborted)return;
   if(document.hidden){blur();raf=requestAnimationFrame(t=>frame(c,t));return;}
   const opts=live.current;
   if(opts.paused){if(!wasPaused)clearInput();budget=0;waitPad=true;}
   else if(last&&!ended.current)budget+=Math.min(now-last,70);
   wasPaused=opts.paused;last=now;
   while(budget>=1000/60&&!ended.current){
    const pad=padMask();if(!pad)waitPad=false;
    c.tackle_tick((masks.current.shift()??bits())|(waitPad?0:pad));
    budget-=1000/60;frameCount++;
    const phase=c.tackle_read(0);
    if(!ready&&c.tackle_read(15)){ready=true;opts.onPlayable?.();}
    if(previousPhase!==phase){
     if(phase===P.Cast||phase===P.Reel||phase===P.Caught||phase===P.Escaped)ping(phase);
     if(phase===P.Caught){
      const result=readTackle(c),points=result.length*10+100+100*result.water;
      if(trial){ended.current=true;opts.onScore?.(points);opts.onTrialEnd?.(true);}
      else{
       save.unlocked=result.unlocked;save.mask=result.mask;
       save.records[result.fish]=Math.max(save.records[result.fish],result.length);
       try{localStorage.setItem(SAVE,JSON.stringify(save));}catch{}
       opts.onScore?.(points);
      }
     }else if(trial&&(phase===P.Escaped||phase===P.Timeout)){
      ended.current=true;
      if(phase===P.Escaped||!hostOwnsDeadline)opts.onTrialEnd?.(false);
     }
    }
    previousPhase=phase;
   }
   const r=c.tackle_read,k=[r(0),r(1),r(2),r(3),r(4),r(5),r(6),r(8),r(9),r(13),r(14),r(15),Math.floor(r(12)/60)].join(':');
   const visual=k+':'+opts.languageMode+':'+opts.palette+':'+Math.floor(frameCount/10);
   if(look!==visual||key!==k){
    const s=readTackle(c);
    if(key!==k){key=k;setScreen(s);}
    const ctx=canvas.current?.getContext('2d');
    if(ctx){look=visual;renderTackle(ctx,s,opts.palette,opts.languageMode!=='ENGLISH',Math.floor(frameCount/10));}
   }
   raf=requestAnimationFrame(t=>frame(c,t));
  }
  void loadTackle(coreUrl??url('core.wasm'),stop.signal).then(c=>{
   if(stop.signal.aborted)return;
   const entropy=seed??Math.floor((Date.now()%2**32)^Math.floor(Math.random()*2**31));
   core.current=c;c.tackle_reset(save.unlocked,save.mask,trial?1:0,entropy>>>0);
   if(root.current?.contains(document.activeElement)!==true)focusPocketCabinet(root.current);
   raf=requestAnimationFrame(t=>frame(c,t));
  }).catch(()=>{if(!stop.signal.aborted)setError(true);});
  return ()=>{
   stop.abort();cancelAnimationFrame(raf);clearInput();core.current=null;
   window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',blur);
  };
 },[attempt,coreUrl,trial,seed,hostOwnsDeadline]);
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
  className="arduboy-control" disabled={!screen} aria-disabled={paused||ended.current||undefined} data-tk-control={bit}
  onPointerDown={e=>pointer(e,bit,true)} onPointerUp={e=>pointer(e,bit,false)}
  onPointerCancel={e=>setBit('p'+e.pointerId,bit,false)} onLostPointerCapture={e=>setBit('p'+e.pointerId,bit,false)}
  onClick={e=>{const recent=pointerClick.current;if(e.detail===0&&!(recent?.bit===bit&&performance.now()-recent.at<300)){
    setBit('assist'+bit,bit,true);setBit('assist'+bit,bit,false);
  }}}>{content}</button>;
 const directions=[button(4,tr(T.up)),button(1,tr(T.left)),button(8,tr(T.down)),button(2,tr(T.right))],actions=[button(16,'A','A'),button(32,'B','B')];
 const hint=error?T.error:!screen?T.loading:screen.phase===P.Title?T.start:screen.phase===P.Dock?(trial?T.trialDock:T.dock):
  screen.phase===P.Aim?T.aim:screen.phase===P.Cast?T.cast:screen.phase===P.Reel?T.reel:screen.phase===P.Caught?(trial?T.shortCaught:T.caught):
  screen.phase===P.Escaped?(trial?T.shortEscaped:T.escaped):screen.phase===P.Journal?T.journal:T.timeout;
 return <section className="tackle-box-pilot arduboy-device" ref={root} tabIndex={0} lang={languageMode==='ENGLISH'?'en':'ja'}
  aria-label={tr(T.title)} data-tk-phase={screen?.phase} data-tk-water={screen?.water} data-tk-unlocked={screen?.unlocked}
  data-tk-meter={screen?.meter} data-tk-depth={screen?.depth} data-tk-lane={screen?.lane} data-tk-fish={screen?.fish}
  data-tk-mask={screen?.mask} data-tk-qualified={screen?.qualified||undefined} data-tk-embedded={embedded||undefined}
  data-tk-sound={sound||undefined} onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)}
  onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clearInput();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{tr(T.back)}</button>}<h1>{tr(T.title)}</h1></header>}
  <figure>
   <PocketDeviceFrame directions={directions} actions={actions} native compact={embedded} controlsLabel={tr(T.controls)}
    lcd={<canvas width={128} height={64} ref={canvas} aria-label={tr(T.lcd)}/>}/>
   <figcaption aria-live="polite">{tr(hint)}{error&&!embedded&&<button type="button" onClick={()=>retry(i=>i+1)}>{tr(T.retry)}</button>}</figcaption>
  </figure>
  {!embedded&&<footer>
   <span>{tr(T.original)} Tackle Box © Matt Greer · <a href={url('COPYING.txt')} target="_blank" rel="noopener noreferrer">MIT</a> ·
    {' '}<a href={url('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{tr(T.source)}</a> ·
    {' '}<a href={url('BUILD.txt')} target="_blank" rel="noopener noreferrer">{tr(T.build)}</a> ·
    {' '}<a href={SOURCE} target="_blank" rel="noopener noreferrer">C++</a></span>
   {' '}<button type="button" onClick={()=>turnOnSound(!sound)} aria-pressed={sound}>{tr(T.sound)}</button>
  </footer>}
 </section>;
}
export default TackleBoxPilot;