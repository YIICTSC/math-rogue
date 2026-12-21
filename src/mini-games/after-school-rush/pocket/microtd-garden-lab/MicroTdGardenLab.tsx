import { nativeDestination, usePocketNativeAudio } from '../nativeAudio';
import { focusPocketCabinet } from '../focusPocketCabinet';
import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {gameText} from '../../copy';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {MicroPhase,loadMicro,microState,type MicroCore,type MicroState,type MicroPalette} from './microCore';
import {drawMicro} from './microVisual';
import './micro.css';

const S={
 title:['MicroTD：学ロ 星の庭園','MicroTD: Learning Rogue Garden Lab','マイクロTD：がくロ ほしの にわ'],
 loading:['庭園を準備中…','Preparing the garden…','にわを じゅんびちゅう…'],
 loadFail:['ゲームを読み込めませんでした。','Could not load the game.','ゲームを よみこめませんでした。'],
 retry:['再試行','Retry','もういちど'],
 cover:['左右で庭園を選び、Aで開始。庭園を守ると次の庭園が開きます。','Choose a garden with left/right, then press A. Protect it to unlock the next garden.','ひだり・みぎで にわを えらび、Aで はじめる。まもれたら つぎの にわへ。'],
 build:['十字キーで空き地へ。Aでメニューを開き、札を置くか「はじめる」を選びます。','Move to grass, then press A to place or upgrade a sigil, or choose Release.','じゅうじキーで あきちへ。Aで メニューを ひらき、ふだを おくか「はじめる」を えらぶ。'],
 short:['空き地でAを2回押すと光の札。A→左→Aで波を開始。2回の波を防ごう！','Press A twice on grass to place a Sun. A → Left → A releases the wave. Defend for two waves!','あきちで Aを 2かい おして ひかりの ふだ。A→ひだり→Aで はじめる。2かい まもろう！'],
 market:['左右で選ぶ、Aで決定、Bで閉じる。','Left/right to choose, A to confirm, B to close.','ひだり・みぎで えらぶ。Aで きめる。Bで もどる。'],
 wave:['インクの粒を札の力で集めよう。波が終わったら札を置けます。','Gather ink motes with your sigils. You can place more sigils after this wave.','ふだで インクを あつめよう。なみが おわったら ふだを おけるよ。'],
 win:['庭園を守った！ Aで次へ、Bで表紙へ。','Garden protected! A for the next garden, B for cover.','にわを まもれた！ Aで つぎ、Bで タイトル。'],
 shortWin:['2回の波を防いだ！','You defended against both waves!','2かいの なみを まもれた！'],
 shortLost:["守り切れませんでした。","The garden was flooded.","まもれなかった。"],
 lost:['守り切れませんでした。Aで再挑戦、Bで表紙へ。','The garden was flooded. A to retry, B for cover.','まもれなかった。Aで もういちど、Bで タイトル。'],
 time:['時間切れ。','Time ran out.','じかんぎれ。'],
 finish:['6つの庭園をすべて守った！','All six gardens protected!','6つの にわを ぜんぶ まもれた！'],
 choose:['配置する札：','Sigil: ','おく ふだ：'],
 choices:[['光（基本）','Sun (basic)','サン（ひかり）'],['霧（速度低下）','Mist (slows)','ミスト（ゆっくり）'],
  ['虹（範囲）','Prism (area)','プリズム（ひろい）'],['力を強化','Upgrade power','ちからを あげる'],
  ['範囲を強化','Extend range','ひろさを あげる'],['波を開始','Release wave','なみを はじめる']],
 up:['上','Up','うえ'],down:['下','Down','した'],left:['左','Left','ひだり'],right:['右','Right','みぎ'],
 a:['A 建てる・決定','A Open or confirm','A おく・きめる'],b:['B 閉じる','B Close','B もどる'],
 credit:['原作','Based on','げんさく'],source:['出典','Source','しゅってん'],buildInfo:['ビルド情報','Build','ビルド'],
 back:['戻る','Back','もどる'],pace:['進む速さ','Wave pace','なみの はやさ'],
 record:['最高スコア','Best score','さいこう スコア'],
 normal:['ふつう','Normal','ふつう'],guided:['ゆっくり','Gentle','ゆっくり'],
 controls:['庭園の操作','Garden controls','にわの そうさ'],screen:['星の庭園のゲーム画面','Garden Lab game screen','ほしの にわの がめん'],
 unavailable:['ここでは選べません。空き地や残りの札を確認。','Unavailable here. Check the grass and your budget.','ここでは えらべない。あきちや のこりを みてね。'],
} as const;
const PATH='arcade/microtd-garden-lab/',SAVE='learning-rogue:microtd-garden-lab:v1';
const SOURCE='https://gitlab.com/drummyfish/Arduboy_TD/-/tree/0c8958fdcf57060c1380b3ca72082ca45b7a2bb5';
const key:Readonly<Record<string,number>>={ArrowLeft:1,a:1,ArrowRight:2,d:2,ArrowUp:4,w:4,ArrowDown:8,s:8,z:16,Enter:16,x:32};
const labels={1:S.left,2:S.right,4:S.up,8:S.down,16:S.a,32:S.b} as const;
const tones:Readonly<Record<number,readonly number[]>>={1:[480,620],2:[523,784],3:[349,440,523],5:[231,194],6:[494,659],7:[523,659,784],8:[260,196],9:[233]};
const path=(name:string)=>new URL(PATH+name,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
type Props={
 languageMode?:LanguageMode;palette?:MicroPalette;embedded?:boolean;paused?:boolean;coreUrl?:string;hostOwnsDeadline?:boolean;untimedTrial?:boolean;
 getSfxLevel?:()=>number;onBack?:()=>void;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void;
};
function padMask(){
 try{for(const g of navigator.getGamepads?.()??[]){if(!g?.connected)continue;
   return (g.buttons[14]?.pressed||(g.axes[0]??0)<-.3?1:0)|(g.buttons[15]?.pressed||(g.axes[0]??0)>.3?2:0)|
    (g.buttons[12]?.pressed||(g.axes[1]??0)<-.3?4:0)|(g.buttons[13]?.pressed||(g.axes[1]??0)>.3?8:0)|
    (g.buttons[0]?.pressed?16:0)|(g.buttons[1]?.pressed?32:0);
 }}catch{}
 return 0;
}
export function MicroTdGardenLab({languageMode='JAPANESE',palette='original',embedded=false,paused=false,coreUrl,hostOwnsDeadline=false,untimedTrial=false,getSfxLevel,onBack,onPlayable,onTrialEnd,onScore}:Props){
 const pocketAudio=usePocketNativeAudio();
 const trial=embedded&&!!onTrialEnd;
 const view=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null);
 const engine=useRef<MicroCore|null>(null),io=useRef<{input:(n:number)=>void;clear:()=>void;pace:(n:number)=>void}|null>(null);
 const held=useRef(new Map<string,number>()),ended=useRef(false),audio=useRef<AudioContext|null>(null);
 const recent=useRef<{bit:number;at:number}|null>(null);
 const [data,setData]=useState<MicroState>(),[failed,fail]=useState(false),[attempt,tryAgain]=useState(0),[record,setRecord]=useState(0);
 const live=useRef({languageMode,palette,paused,getSfxLevel,onPlayable,onTrialEnd,onScore});
 live.current={languageMode,palette,paused,getSfxLevel,onPlayable,onTrialEnd,onScore};
 const mask=()=>{let k=0;held.current.forEach(n=>{k|=n});return k;};
 const gain=()=>{const n=live.current.getSfxLevel?.()??.2;return Number.isFinite(n)?Math.max(0,Math.min(1,n)):0;};
 function warm(){
  if(!gain())return;
  try{audio.current??=new AudioContext();if(audio.current.state==='suspended')void audio.current.resume().catch(()=>{});}catch{}
 }
 function chime(event:number){
  const a=audio.current,g=gain(),seq=tones[event];if(!a||a.state!=='running'||!g||!seq)return;
  seq.forEach((frequency,i)=>{
   const o=a.createOscillator(),v=a.createGain(),t=a.currentTime+i*.048;
   o.type='triangle';o.frequency.setValueAtTime(frequency,t);
   v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(.027*g+.0001,t+.014);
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
  let lastPhase=-1,lastSeq=0,lastView='',progress=0,pace=0;
  const best:number[]=Array(12).fill(0);
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  ended.current=false;held.current.clear();setData(undefined);fail(false);
  try{
   const d=JSON.parse(localStorage.getItem(SAVE)??'{}');
   pace=d.pace===1?1:0;
   if(!trial){
    progress=Number.isInteger(d.progress)&&d.progress>=0&&d.progress<=6?d.progress:0;
    if(Array.isArray(d.best))for(let i=0;i<12;i++)best[i]=Number.isInteger(d.best[i])&&d.best[i]>0&&d.best[i]<=100_000?d.best[i]:0;
   }
  }catch{}
  function save(){if(!trial)try{localStorage.setItem(SAVE,JSON.stringify({progress,pace,best}));}catch{}}
  function time(c:MicroCore,n:number){
   const now=Math.floor(n);
   if(clock&&!live.current.paused&&!document.hidden&&!ended.current){
    const d=Math.min(250,now-clock);if(d>0)c.mt_clock(d);
   }
   if(now>=clock)clock=now;
  }
  function clear(){held.current.clear();localMask=gamepad=clock=0;waitingPad=true;engine.current?.mt_clear();}
  function settle(c:MicroCore){
   const r=c.mt_read,a=live.current,phase=r(0);
   if(!played&&r(15)){played=true;a.onPlayable?.();}
   if(!trial&&(r(2)!==progress||r(3)!==pace)){progress=r(2);pace=r(3);save();}
   if(r(18)!==lastSeq){lastSeq=r(18);chime(r(19));}
   if(phase!==lastPhase&&(phase===MicroPhase.Win||phase===MicroPhase.Lost||phase===MicroPhase.Time)){
    const score=r(14);
    if(!trial&&phase===MicroPhase.Win){
     const index=r(1)*2+r(3);if(score>best[index]){best[index]=score;save();}
    }
    a.onScore?.(score);
    if(trial){ended.current=true;if(phase!==MicroPhase.Time||!hostOwnsDeadline)a.onTrialEnd?.(phase===MicroPhase.Win);}
   }
   lastPhase=phase;
  }
  function frame(c:MicroCore,now:number){
   if(stop.signal.aborted)return;
   const a=live.current;
   if(document.hidden){raf=requestAnimationFrame(t=>frame(c,t));return;}
   if(a.paused&&!wasPaused)clear();
   if(!a.paused&&!ended.current){
    time(c,now);
    const g=padMask();if(!g)waitingPad=false;
    const active=waitingPad?0:g;
    if(active!==gamepad){gamepad=active;c.mt_input(localMask|gamepad);}
   }else clock=Math.floor(now);
   wasPaused=a.paused;settle(c);
   const next=Array.from({length:26},(_,i)=>c.mt_read(i)).join(':')+':'+a.palette+':'+a.languageMode+':'+(reduced?.matches?1:0)+':'+(a.paused?1:0);
   if(next!==lastView){
    lastView=next;
    const row=microState(c),context=lcd.current?.getContext('2d');
    if(context)drawMicro(context,row,c,a.palette,a.languageMode!=='ENGLISH',!!reduced?.matches,a.paused,trial&&untimedTrial);
    setData(row);
    if(!trial&&row.phase===MicroPhase.Cover)setRecord(best[row.stage*2+row.pace]);
   }
   raf=requestAnimationFrame(t=>frame(c,t));
  }
  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
  void loadMicro(coreUrl??path('core.wasm'),stop.signal).then(c=>{
   if(stop.signal.aborted)return;
   engine.current=c;c.mt_reset(progress,pace,trial?(untimedTrial?2:1):0);
   io.current={
    input(v){if(ended.current||live.current.paused||document.hidden)return;
     time(c,performance.now());localMask=v;c.mt_input(v|gamepad);settle(c);
    },clear,pace(v){c.mt_pace(v);settle(c);}
   };
   if(!view.current?.contains(document.activeElement))focusPocketCabinet(view.current);
   raf=requestAnimationFrame(t=>frame(c,t));
  }).catch(()=>{if(!stop.signal.aborted)fail(true);});
  return()=>{
   stop.abort();cancelAnimationFrame(raf);io.current=null;engine.current=null;
   window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);
   held.current.clear();const a=audio.current;audio.current=null;if(a)void a.close().catch(()=>{});
  };
 },[attempt,coreUrl,hostOwnsDeadline,trial,untimedTrial]);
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
  recent.current={bit,at:performance.now()};change('p'+e.pointerId,bit,down);
 }
 const button=(bit:keyof typeof labels,inside?:ReactNode)=><button key={bit} type="button" className="arduboy-control"
  aria-label={tr(labels[bit])} disabled={!data} aria-disabled={paused||ended.current||undefined}
  data-micro-control={bit} onPointerDown={e=>touch(e,bit,true)} onPointerUp={e=>touch(e,bit,false)}
  onPointerCancel={e=>change('p'+e.pointerId,bit,false)} onLostPointerCapture={e=>change('p'+e.pointerId,bit,false)}
  onClick={e=>{const t=recent.current;if(e.detail===0&&!(t?.bit===bit&&performance.now()-t.at<300)){
   warm();change('assist'+bit,bit,true);change('assist'+bit,bit,false);
  }}}>{inside}</button>;
 const p=data?.phase;
 const note=failed?S.loadFail:!data?S.loading:p===MicroPhase.Time?S.time:p===MicroPhase.Win?(trial?S.shortWin:S.win):
  p===MicroPhase.Lost?(trial?S.shortLost:S.lost):p===MicroPhase.Finish?S.finish:p===MicroPhase.Cover?S.cover:p===MicroPhase.Wave?S.wave:
  p===MicroPhase.Menu?S.market:trial?S.short:S.build;
 const liveNote=data&&p===MicroPhase.Menu?(data.available?tr(S.choose)+tr(S.choices[data.menu])+'. '+data.cost:
  tr(S.choices[data.menu])+'. '+tr(S.unavailable)):'';
 return <section className="microtd-garden-lab arduboy-device" lang={languageMode==='ENGLISH'?'en':'ja'} ref={view} tabIndex={0}
  aria-label={tr(S.title)} data-micro-phase={p} data-micro-stage={data?.stage} data-micro-progress={data?.unlocked}
  data-micro-pace={data?.pace} data-micro-menu={data?.menu} data-micro-available={data?.available?1:0}
  data-micro-x={data?.x} data-micro-y={data?.y} data-micro-plants={data?.plants} data-micro-funds={data?.funds}
  data-micro-lives={data?.lives} data-micro-score={data?.score} data-micro-wave={data?.wave} data-micro-waves={data?.waves}
  data-micro-tagged={data?.tagged} data-micro-spent={data?.spent} data-micro-launched={data?.launch}
  data-micro-qualified={data?.qualified?1:0} data-micro-elapsed={data?.elapsed}
  data-micro-embedded={embedded||undefined} onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)}
  onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))io.current?.clear();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{tr(S.back)}</button>}<h1>{tr(S.title)}</h1>
   {p===MicroPhase.Cover&&<label>{tr(S.pace)} <select aria-label={tr(S.pace)} value={data?.pace??0}
    onChange={e=>io.current?.pace(Number(e.target.value))}>
    {[S.normal,S.guided].map((s,i)=><option key={i} value={i}>{tr(s)}</option>)}</select></label>}
   {p===MicroPhase.Cover&&record>0&&<span className="micro-record">{tr(S.record)}：{record}</span>}
  </header>}
  <figure><PocketDeviceFrame directions={[button(4),button(1),button(8),button(2)]} actions={[button(16,'A'),button(32,'B')]}
   native compact={embedded} controlsLabel={tr(S.controls)} lcd={<canvas ref={lcd} width={128} height={64} aria-label={tr(S.screen)}/>}/>
   <figcaption>{tr(note)}{failed&&!embedded&&<button type="button" onClick={()=>tryAgain(n=>n+1)}>{tr(S.retry)}</button>}</figcaption>
   <span className="micro-sr" role="status" aria-live="polite" aria-atomic="true">{liveNote||tr(note)}</span>
  </figure>
  {!embedded&&<footer>{tr(S.credit)} MicroTD · <a href={SOURCE} target="_blank" rel="noopener noreferrer">Miloslav Číž (drummyfish)</a> · <a href={path('COPYING.txt')} target="_blank" rel="noopener noreferrer">CC0 1.0</a> · <a href={path('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{tr(S.source)}</a> · <a href={path('BUILD.txt')} target="_blank" rel="noopener noreferrer">{tr(S.buildInfo)}</a></footer>}
 </section>;
}
export default MicroTdGardenLab;
