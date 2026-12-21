import { nativeDestination, usePocketNativeAudio } from '../nativeAudio';
import { focusPocketCabinet } from '../focusPocketCabinet';
import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {gameText} from '../../copy';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {buckScreen,loadBuck,BuckPhase,type BuckCore,type BuckScreen,type BuckPalette} from './buckCore';
import {drawBuck} from './buckVisual';
import './buck.css';
const S={
 title:['Buck Off：学ロ からくりロデオ','Buck Off: Learning Rogue Clockwork Rodeo','バックオフ：がくロ からくりロデオ'],
 loading:['からくりを準備中…','Preparing the clockwork…','からくりを じゅんびちゅう…'],
 loadFail:['ゲームを読み込めませんでした。','Could not load the game.','ゲームを よみこめませんでした。'],
 retry:['再試行','Retry','もういちど'],
 guide:['合図が出たら、同じ印のボタンを1回。長押しでは反応しません。','Press the matching button once when a symbol appears. Holding it does not count.','あいずが でたら、おなじ しるしを 1かい。おしっぱなしは だめ。'],
 prompt:['合図：','Signal: ','あいず：'],
 short:['8回成功でクリア。間違いか時間切れが3回になると終了。','Get 8 signals right to clear. Three misses or late presses end the ride.','8かい せいこうで クリア。ミス・じかんぎれが 3かいで おしまい。'],
 quiet:['合図を待ってね。','Wait for the symbol.','あいずを まってね。'],
 hit:['成功！','That’s it!','せいこう！'],
 miss:['違うボタンでした。次の合図を待とう。','Different button. Wait for the next signal.','ちがう ボタン。つぎの あいずを まとう。'],
 late:['間に合いませんでした。次の合図を待とう。','Too late. Wait for the next signal.','まにあわなかったよ。つぎの あいずを まとう。'],
 lost:['3回ミス。Aでやり直し、Bで表紙へ。','Three misses. A to retry, B for the cover.','3かい ミス。Aで もういちど、Bで タイトル。'],
 shortLost:['3回ミス。','Three misses.','3かい ミス。'],
 time:['時間切れ。','Time ran out.','じかんぎれ。'],
 win:['クリア！ Aで次へ、Bで表紙へ。','Clear! A for the next shift, B for the cover.','クリア！ Aで つぎへ、Bで タイトル。'],
 shortWin:['8回成功、クリア！','Eight correct signals, clear!','8かい せいこう、クリア！'],
 end:['8ラウンドをすべてクリア！','All eight shifts cleared!','8ラウンド ぜんぶクリア！'],
 shortcut:['左右でラウンド、上下で猶予、Aで開始。','Left or right chooses a shift, up or down changes pace, A starts.','ひだり・みぎで ラウンド、うえ・したで はやさ、Aで はじめる。'],
 up:['上','Up','うえ'],down:['下','Down','した'],left:['左','Left','ひだり'],right:['右','Right','みぎ'],
 control:['合図に合わせる操作','Signal controls','あいずに あわせる そうさ'],
 screen:['からくりロデオのゲーム画面','Clockwork Rodeo game screen','からくりロデオの ゲーム がめん'],
 back:['戻る','Back','もどる'],credit:['原作','Based on','げんさく'],source:['出典','Source','しゅってん'],build:['ビルド情報','Build','ビルド'],
 speed:['反応時間','Response time','おす じかん'],
 original:['ふつう（原作の猶予）','Original pace','ふつう（げんさく）'],
 steady:['ゆっくり','Steady','ゆっくり'],relaxed:['さらにゆっくり','Relaxed','さらに ゆっくり'],
} as const;
const PATH='arcade/buck-clockwork/', SAVE='learning-rogue:buck-clockwork:v1';
const SOURCE='https://github.com/jaychugstein/Buck-Off/tree/44f5d8cf1cf514dd64abd3887a82fe90293c022c';
const key:Readonly<Record<string,number>>={ArrowLeft:1,a:1,ArrowRight:2,d:2,ArrowUp:4,w:4,ArrowDown:8,s:8,z:16,Enter:16,x:32};
const labels={1:S.left,2:S.right,4:S.up,8:S.down,16:['A','A','A'],32:['B','B','B']} as const;
const tones:Readonly<Record<number,readonly number[]>>={1:[455,570],2:[305],3:[275],4:[355,440,555],5:[395,495,593]};
const path=(name:string)=>new URL(PATH+name,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
type Props={languageMode?:LanguageMode;palette?:BuckPalette;embedded?:boolean;paused?:boolean;coreUrl?:string;hostOwnsDeadline?:boolean;untimedTrial?:boolean;getSfxLevel?:()=>number;onBack?:()=>void;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void;};
const padMask=()=>{
 try{for(const g of navigator.getGamepads?.()??[]){
  if(!g?.connected)continue;
  return (g.buttons[14]?.pressed||(g.axes[0]??0)<-.3?1:0)|(g.buttons[15]?.pressed||(g.axes[0]??0)>.3?2:0)|
   (g.buttons[12]?.pressed||(g.axes[1]??0)<-.3?4:0)|(g.buttons[13]?.pressed||(g.axes[1]??0)>.3?8:0)|
   (g.buttons[0]?.pressed?16:0)|(g.buttons[1]?.pressed?32:0);
 }}catch{}
 return 0;
};
export function BuckClockwork({languageMode='JAPANESE',palette='original',embedded=false,paused=false,coreUrl,hostOwnsDeadline=false,untimedTrial=false,getSfxLevel,onBack,onPlayable,onTrialEnd,onScore}:Props){
 const pocketAudio=usePocketNativeAudio();
 const trial=embedded&&!!onTrialEnd;
 const view=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null);
 const engine=useRef<BuckCore|null>(null),io=useRef<{input:(n:number)=>void;clear:()=>void;rate:(n:number)=>void}|null>(null);
 const held=useRef(new Map<string,number>()),ended=useRef(false),audio=useRef<AudioContext|null>(null);
 const lastPointer=useRef<{bit:number;at:number}|null>(null);
 const [data,setData]=useState<BuckScreen>(),[failed,fail]=useState(false),[attempt,tryAgain]=useState(0);
 const live=useRef({languageMode,palette,paused,getSfxLevel,onPlayable,onTrialEnd,onScore});
 live.current={languageMode,palette,paused,getSfxLevel,onPlayable,onTrialEnd,onScore};
 const mask=()=>{let k=0;held.current.forEach(n=>{k|=n});return k};
 const gain=()=>{const n=live.current.getSfxLevel?.()??.2;return Number.isFinite(n)?Math.max(0,Math.min(1,n)):0;};
 function warm(){
  if(!gain())return;
  try{audio.current??=new AudioContext();if(audio.current.state==='suspended')void audio.current.resume().catch(()=>{});}catch{}
 }
 function chime(event:number){
  const a=audio.current,g=gain(),seq=tones[event];if(!a||a.state!=='running'||!g||!seq)return;
  seq.forEach((frequency,i)=>{
   const o=a.createOscillator(),v=a.createGain(),t=a.currentTime+i*.055;
   o.type='sine';o.frequency.setValueAtTime(frequency,t);
   v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(.045*g+.0001,t+.018);
   v.gain.exponentialRampToValueAtTime(.0001,t+.17);
   o.connect(v);v.connect(nativeDestination(pocketAudio, a));o.start(t);o.stop(t+.185);
  });
 }
 const change=(id:string,bit:number,down:boolean)=>{
  if(down&&(!io.current||ended.current||live.current.paused))return;
  if(down)held.current.set(id,bit);else held.current.delete(id);
  io.current?.input(mask());
 };
 useEffect(()=>{
  const stop=new AbortController();
  let raf=0,clock=0,localMask=0,gamepad=0,waitingPad=false,wasPaused=false,played=false;
  let lastPhase=-1,lastSeq=0,lastView='',progress=0,rate=0;
  const best:number[]=Array(24).fill(0);
  const motion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  ended.current=false;held.current.clear();setData(undefined);fail(false);
  try{
   const d=JSON.parse(localStorage.getItem(SAVE)??'{}');
   rate=Number.isInteger(d.rate)&&d.rate>=0&&d.rate<=2?d.rate:0;
   if(!trial){
    progress=Number.isInteger(d.progress)&&d.progress>=0&&d.progress<=8?d.progress:0;
    if(Array.isArray(d.best))for(let i=0;i<24;i++)best[i]=Number.isInteger(d.best[i])&&d.best[i]>0&&d.best[i]<=100_000?d.best[i]:0;
   }
  }catch{}
  function save(){if(!trial)try{localStorage.setItem(SAVE,JSON.stringify({progress,rate,best}));}catch{}}
  function time(c:BuckCore,n:number){
   const now=Math.floor(n);
   if(clock&&!live.current.paused&&!document.hidden&&!ended.current){
    const d=Math.min(250,now-clock);
    if(d>0)c.buck_clock(d);
   }
   if(now>=clock)clock=now;
  }
  function clear(){
   held.current.clear();localMask=gamepad=clock=0;waitingPad=true;
   engine.current?.buck_reveal_again();
  }
  function settle(c:BuckCore){
   const r=c.buck_read,a=live.current,phase=r(0);
   if(!played&&r(12)){played=true;a.onPlayable?.();}
   if(!trial&&(r(2)!==progress||r(3)!==rate)){progress=r(2);rate=r(3);save();}
   if(r(15)!==lastSeq){lastSeq=r(15);chime(r(14));}
   if(phase!==lastPhase&&(phase===BuckPhase.Win||phase===BuckPhase.Lose||phase===BuckPhase.Time)){
    const score=r(11);
    if(!trial&&phase===BuckPhase.Win){
     const index=r(1)*3+r(3);if(score>best[index]){best[index]=score;save();}
    }
    a.onScore?.(score);
    if(trial){ended.current=true;if(phase!==BuckPhase.Time||!hostOwnsDeadline)a.onTrialEnd?.(phase===BuckPhase.Win);}
   }
   lastPhase=phase;
  }
  function frame(c:BuckCore,now:number){
   if(stop.signal.aborted)return;
   const a=live.current;
   if(document.hidden){raf=requestAnimationFrame(t=>frame(c,t));return;}
   if(a.paused&&!wasPaused)clear();
   if(!a.paused&&!ended.current){
    time(c,now);
    const g=padMask();if(!g)waitingPad=false;
    const active=waitingPad?0:g;
    if(active!==gamepad){gamepad=active;c.buck_input(localMask|gamepad);}
   }else clock=Math.floor(now);
   wasPaused=a.paused;
   settle(c);
   const r=c.buck_read;
   const next=Array.from({length:22},(_,i)=>r(i)).join(':')+':'+a.palette+':'+a.languageMode+':'+(motion?.matches?1:0)+':'+(a.paused?1:0);
   if(next!==lastView){
    lastView=next;
    let row=buckScreen(c);
    const context=lcd.current?.getContext('2d');
    if(context){
     drawBuck(context,row,a.palette,a.languageMode!=='ENGLISH',!!motion?.matches,trial&&untimedTrial);
     // A waiting prompt does not arm until its symbol has actually been painted.
     if(row.phase===BuckPhase.Play&&!row.visible&&!a.paused&&!ended.current){c.buck_shown();row=buckScreen(c);}
    }
    setData(row);
   }
   raf=requestAnimationFrame(t=>frame(c,t));
  }
  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
  void loadBuck(coreUrl??path('core.wasm'),stop.signal).then(c=>{
   if(stop.signal.aborted)return;
   engine.current=c;c.buck_reset(progress,rate,trial?(untimedTrial?2:1):0);
   io.current={
    input(v){if(ended.current||live.current.paused||document.hidden)return;
     time(c,performance.now());localMask=v;c.buck_input(v|gamepad);settle(c);
    },clear,rate(v){c.buck_set_rate(v);settle(c);}
   };
   if(!view.current?.contains(document.activeElement))focusPocketCabinet(view.current);
   raf=requestAnimationFrame(t=>frame(c,t));
  }).catch(()=>{if(!stop.signal.aborted)fail(true);});
  return()=>{
   stop.abort();cancelAnimationFrame(raf);io.current=null;engine.current=null;
   window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);
   held.current.clear();const a=audio.current;audio.current=null;if(a)void a.close().catch(()=>{});
  };
 },[attempt,coreUrl,hostOwnsDeadline,untimedTrial,trial]);
 const tr=(v:Parameters<typeof gameText>[1])=>gameText(languageMode,v);
 const keyboard=(e:KeyboardEvent<HTMLElement>,down:boolean)=>{
  if(e.target instanceof HTMLSelectElement||e.altKey||e.ctrlKey||e.metaKey||
      (e.key==='Enter'&&e.target instanceof HTMLButtonElement))return;
  const bit=key[e.key.length===1?e.key.toLowerCase():e.key];if(!bit)return;
  e.preventDefault();if(down&&!e.repeat)warm();
  if(!down||!e.repeat)change('k'+e.code,bit,down);
 };
 function touch(e:PointerEvent<HTMLButtonElement>,bit:number,down:boolean){
  if(down){if(e.button!==0||ended.current||paused)return;warm();e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);}
  lastPointer.current={bit,at:performance.now()};change('p'+e.pointerId,bit,down);
 }
 const button=(bit:keyof typeof labels,inside?:ReactNode)=><button key={bit} type="button" className="arduboy-control"
  aria-label={tr(labels[bit])} disabled={!data} aria-disabled={paused||ended.current||undefined}
  data-buck-control={bit} onPointerDown={e=>touch(e,bit,true)} onPointerUp={e=>touch(e,bit,false)}
  onPointerCancel={e=>change('p'+e.pointerId,bit,false)} onLostPointerCapture={e=>change('p'+e.pointerId,bit,false)}
  onClick={e=>{const t=lastPointer.current;if(e.detail===0&&!(t?.bit===bit&&performance.now()-t.at<300)){
   warm();change('assist'+bit,bit,true);change('assist'+bit,bit,false);
  }}}>{inside}</button>;
 const p=data?.phase,prompt=data?.visible&&(data.prompt in labels)?labels[data.prompt as keyof typeof labels]:null;
 const note=failed?S.loadFail:!data?S.loading:p===BuckPhase.Time?S.time:p===BuckPhase.Win?(trial?S.shortWin:S.win):
  p===BuckPhase.Lose?(trial?S.shortLost:S.lost):p===BuckPhase.Finish?S.end:p===BuckPhase.Title?S.shortcut:trial?S.short:S.guide;
 const liveNote=prompt?tr(S.prompt)+tr(prompt):p===BuckPhase.Wait?tr(data?.result===1?S.hit:data?.result===2?S.miss:data?.result===3?S.late:S.quiet):'';
 return <section className="buck-clockwork arduboy-device" lang={languageMode==='ENGLISH'?'en':'ja'} ref={view} tabIndex={0}
  aria-label={tr(S.title)} data-buck-phase={p} data-buck-stage={data?.stage} data-buck-progress={data?.progress}
  data-buck-rate={data?.rate} data-buck-window={data?.window} data-buck-prompt={data?.visible?data.prompt:undefined}
  data-buck-age={data?.age} data-buck-hits={data?.hits} data-buck-strikes={data?.strikes}
  data-buck-reaction={data?.reaction} data-buck-score={data?.score} data-buck-qualified={data?.qualified?1:0}
  data-buck-goal={data?.goal} data-buck-elapsed={data?.elapsed} data-buck-sequence={data?.sequence}
  data-buck-embedded={embedded||undefined} onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)}
  onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))io.current?.clear();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{tr(S.back)}</button>}<h1>{tr(S.title)}</h1>
   {p===BuckPhase.Title&&<label>{tr(S.speed)} <select aria-label={tr(S.speed)} value={data?.rate??0}
    onChange={e=>io.current?.rate(Number(e.target.value))}>
    {[S.original,S.steady,S.relaxed].map((s,i)=><option key={i} value={i}>{tr(s)}</option>)}</select></label>}
  </header>}
  <figure><PocketDeviceFrame directions={[button(4),button(1),button(8),button(2)]} actions={[button(16,'A'),button(32,'B')]}
   native compact={embedded} controlsLabel={tr(S.control)} lcd={<canvas ref={lcd} width={128} height={64} aria-label={tr(S.screen)}/>}/>
   <figcaption>{tr(note)}{failed&&!embedded&&<button type="button" onClick={()=>tryAgain(n=>n+1)}>{tr(S.retry)}</button>}</figcaption>
   <span className="buck-sr" role="status" aria-live="polite" aria-atomic="true">{liveNote||tr(note)}</span>
  </figure>
  {!embedded&&<footer>{tr(S.credit)} Buck Off © <a href={SOURCE} target="_blank" rel="noopener noreferrer">jaychugstein</a> · <a href={path('COPYING.txt')} target="_blank" rel="noopener noreferrer">MIT</a> · <a href={path('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{tr(S.source)}</a> · <a href={path('BUILD.txt')} target="_blank" rel="noopener noreferrer">{tr(S.build)}</a></footer>}
 </section>;
}
export default BuckClockwork;
