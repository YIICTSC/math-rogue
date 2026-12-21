import { nativeDestination, usePocketNativeAudio } from '../nativeAudio';
import { focusPocketCabinet } from '../focusPocketCabinet';
import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {gameText} from '../../copy';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {downScreen,loadDown,DownPhase,type DownCore,type DownScreen,type DownPalette} from './downCore';
import {drawDown} from './downVisual';
import './down.css';

const S={
 title:['DownDraft：学ロ たて穴レスキュー','DownDraft: Learning Rogue Lantern Shaft','ダウンドラフト：がくロ たてあなレスキュー'],
 loading:['たて穴を準備中…','Preparing the shaft…','たてあなを じゅんびちゅう…'],
 loadFail:['ゲームを読み込めませんでした。','Could not load the game.','ゲームを よみこめませんでした。'],
 retry:['再試行','Retry','もういちど'],
 guide:['左右で移動、Aでジャンプ、Bを押したまま急降下。点線の足場を割り、矢印のゴールへ。','Steer left/right, tap A to hop, hold B to dive. Break dotted platforms, then land at the marked exit.','ひだり・みぎで いどう。Aで ジャンプ、Bを おしたまま おちる。てんせんを こわし、やじるしへ。'],
 short:['B長押しで点線の足場を2つ割り、矢印のゴールへ。光るゲージが力。','Hold B to break two dotted platforms, then land at the marked exit. Keep an eye on your energy.','Bを おしたまま てんせんを 2つ こわし、やじるしへ。ひかる ゲージが ちから。'],
 lost:['残り0。Aでやり直し、Bで表紙へ。','No lives left. A to retry, B for the cover.','のこり0。Aで もういちど、Bで タイトル。'],
 shortLost:['落下して終了。','The trial has ended.','おちて おしまい。'],
 time:['時間切れ。','Time ran out.','じかんぎれ。'],
 win:['ゴール！ Aで次へ、Bで表紙へ。','Exit reached! A for the next shaft, B for the cover.','ゴール！ Aで つぎへ、Bで タイトル。'],
 shortWin:['足場を2つ割って、ゴールに到着！','Both platforms smashed, exit reached!','あしばを 2つ こわして、ゴール！'],
 end:['8つのたて穴をすべてクリア！','All eight shafts cleared!','8つの たてあなを ぜんぶクリア！'],
 shortcut:['左右でエリアを選び、Aで開始。上下で速さの切り替え。','Choose a shaft with left/right and start with A. Up/down changes pace.','ひだり・みぎで エリアを えらび、Aで はじめる。うえ・したで はやさを かえる。'],
 up:['上','Up','うえ'],down:['下','Down','した'],left:['左','Left','ひだり'],right:['右','Right','みぎ'],
 a:['A ジャンプ','A Hop','A ジャンプ'],b:['B 長押しで急降下','B Hold to dive','B おしたまま おちる'],
 controls:['たて穴の操作','Shaft controls','たてあなの そうさ'],
 screen:['たて穴レスキューのゲーム画面','Lantern Shaft game screen','たてあなレスキューの がめん'],
 credit:['原作','Based on','げんさく'],source:['出典','Source','しゅってん'],build:['ビルド情報','Build','ビルド'],
 back:['戻る','Back','もどる'],pace:['スクロール速度','Scroll speed','がめんの はやさ'],
 record:['最高スコア','Best score','さいこう スコア'],
 normal:['ふつう','Normal','ふつう'],guided:['ゆっくり','Guided','ゆっくり'],
 break:['足場を割った！','Platform smashed!','あしばを こわした！'],
 replenish:['力が回復した！','Energy restored!','ちからが もどった！'],
 respawn:['残りの回数：','Lives left: ','のこり：'],
} as const;
const PATH='arcade/downdraft-shaft/',SAVE='learning-rogue:downdraft-shaft:v1';
const SOURCE='https://github.com/tonym128/downdraft/tree/28350d90882ca39010a282af6f230135458250d9';
const key:Readonly<Record<string,number>>={ArrowLeft:1,a:1,ArrowRight:2,d:2,ArrowUp:4,w:4,ArrowDown:8,s:8,z:16,Enter:16,x:32};
const labels={1:S.left,2:S.right,4:S.up,8:S.down,16:S.a,32:S.b} as const;
const tones:Readonly<Record<number,readonly number[]>>={1:[410,590],2:[245,175],3:[235,340,448],5:[210,175],6:[495,583,700],7:[400,553]};
const path=(name:string)=>new URL(PATH+name,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
type Props={
 languageMode?:LanguageMode;palette?:DownPalette;embedded?:boolean;paused?:boolean;coreUrl?:string;hostOwnsDeadline?:boolean;untimedTrial?:boolean;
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
export function DownDraftShaft({languageMode='JAPANESE',palette='original',embedded=false,paused=false,coreUrl,hostOwnsDeadline=false,untimedTrial=false,getSfxLevel,onBack,onPlayable,onTrialEnd,onScore}:Props){
 const pocketAudio=usePocketNativeAudio();
 const trial=embedded&&!!onTrialEnd;
 const view=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null);
 const engine=useRef<DownCore|null>(null),io=useRef<{input:(n:number)=>void;clear:()=>void;pace:(n:number)=>void}|null>(null);
 const held=useRef(new Map<string,number>()),ended=useRef(false),audio=useRef<AudioContext|null>(null);
 const recent=useRef<{bit:number;at:number}|null>(null);
 const [data,setData]=useState<DownScreen>(),[failed,fail]=useState(false),[attempt,tryAgain]=useState(0),[record,setRecord]=useState(0);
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
  const best:number[]=Array(16).fill(0);
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  ended.current=false;held.current.clear();setData(undefined);fail(false);
  try{
   const d=JSON.parse(localStorage.getItem(SAVE)??'{}');
   pace=d.pace===1?1:0;
   if(!trial){
    progress=Number.isInteger(d.progress)&&d.progress>=0&&d.progress<=8?d.progress:0;
    if(Array.isArray(d.best))for(let i=0;i<16;i++)best[i]=Number.isInteger(d.best[i])&&d.best[i]>0&&d.best[i]<=100_000?d.best[i]:0;
   }
  }catch{}
  function save(){if(!trial)try{localStorage.setItem(SAVE,JSON.stringify({progress,pace,best}));}catch{}}
  function time(c:DownCore,n:number){
   const now=Math.floor(n);
   if(clock&&!live.current.paused&&!document.hidden&&!ended.current){
    const d=Math.min(250,now-clock);if(d>0)c.dd_clock(d);
   }
   if(now>=clock)clock=now;
  }
  function clear(){held.current.clear();localMask=gamepad=clock=0;waitingPad=true;engine.current?.dd_clear();}
  function settle(c:DownCore){
   const r=c.dd_read,a=live.current,phase=r(0);
   if(!played&&r(15)){played=true;a.onPlayable?.();}
   if(!trial&&(r(2)!==progress||r(3)!==pace)){progress=r(2);pace=r(3);save();}
   if(r(17)!==lastSeq){lastSeq=r(17);chime(r(18));}
   if(phase!==lastPhase&&(phase===DownPhase.Win||phase===DownPhase.Lose||phase===DownPhase.Time)){
    const score=r(14);
    if(!trial&&phase===DownPhase.Win){
     const index=r(1)*2+r(3);if(score>best[index]){best[index]=score;save();}
    }
    a.onScore?.(score);
    if(trial){ended.current=true;if(phase!==DownPhase.Time||!hostOwnsDeadline)a.onTrialEnd?.(phase===DownPhase.Win);}
   }
   lastPhase=phase;
  }
  function frame(c:DownCore,now:number){
   if(stop.signal.aborted)return;
   const a=live.current;
   if(document.hidden){raf=requestAnimationFrame(t=>frame(c,t));return;}
   if(a.paused&&!wasPaused)clear();
   if(!a.paused&&!ended.current){
    time(c,now);
    const g=padMask();if(!g)waitingPad=false;
    const active=waitingPad?0:g;
    if(active!==gamepad){gamepad=active;c.dd_input(localMask|gamepad);}
   }else clock=Math.floor(now);
   wasPaused=a.paused;settle(c);
   const next=Array.from({length:26},(_,i)=>c.dd_read(i)).join(':')+':'+a.palette+':'+a.languageMode+':'+(reduced?.matches?1:0)+':'+(a.paused?1:0);
   if(next!==lastView){
    lastView=next;
    const row=downScreen(c),context=lcd.current?.getContext('2d');
    if(context)drawDown(context,row,c,a.palette,a.languageMode!=='ENGLISH',!!reduced?.matches,a.paused,trial&&untimedTrial);
    setData(row);
    if(!trial&&row.phase===DownPhase.Title)setRecord(best[row.stage*2+row.pace]);
   }
   raf=requestAnimationFrame(t=>frame(c,t));
  }
  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
  void loadDown(coreUrl??path('core.wasm'),stop.signal).then(c=>{
   if(stop.signal.aborted)return;
   engine.current=c;c.dd_reset(progress,pace,trial?(untimedTrial?2:1):0);
   io.current={
    input(v){if(ended.current||live.current.paused||document.hidden)return;
     time(c,performance.now());localMask=v;c.dd_input(v|gamepad);settle(c);
    },clear,pace(v){c.dd_set_pace(v);settle(c);}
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
  data-down-control={bit} onPointerDown={e=>touch(e,bit,true)} onPointerUp={e=>touch(e,bit,false)}
  onPointerCancel={e=>change('p'+e.pointerId,bit,false)} onLostPointerCapture={e=>change('p'+e.pointerId,bit,false)}
  onClick={e=>{const t=recent.current;if(e.detail===0&&!(t?.bit===bit&&performance.now()-t.at<300)){
   warm();change('assist'+bit,bit,true);change('assist'+bit,bit,false);
  }}}>{inside}</button>;
 const p=data?.phase;
 const note=failed?S.loadFail:!data?S.loading:p===DownPhase.Time?S.time:p===DownPhase.Win?(trial?S.shortWin:S.win):
  p===DownPhase.Lose?(trial?S.shortLost:S.lost):p===DownPhase.Finish?S.end:p===DownPhase.Title?S.shortcut:trial?S.short:S.guide;
 const liveNote=p===DownPhase.Play?data?.event===3?tr(S.break):data?.event===7?tr(S.replenish):
  data?.event===5?tr(S.respawn)+data.lives:'':'';
 return <section className="downdraft-shaft arduboy-device" lang={languageMode==='ENGLISH'?'en':'ja'} ref={view} tabIndex={0}
  aria-label={tr(S.title)} data-down-phase={p} data-down-stage={data?.stage} data-down-progress={data?.unlocked}
  data-down-pace={data?.pace} data-down-depth={data?.depth} data-down-x={data?.x} data-down-y={data?.y}
  data-down-velocity={data?.vy} data-down-energy={data?.energy} data-down-dive={data?.dive?1:0}
  data-down-breaks={data?.breaks} data-down-goal={data?.goal} data-down-lives={data?.lives} data-down-score={data?.score}
  data-down-qualified={data?.qualified?1:0} data-down-landed={data?.landed} data-down-elapsed={data?.elapsed} data-down-buoy={data?.buoy?1:0}
  data-down-embedded={embedded||undefined} onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)}
  onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))io.current?.clear();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{tr(S.back)}</button>}<h1>{tr(S.title)}</h1>
   {p===DownPhase.Title&&<label>{tr(S.pace)} <select aria-label={tr(S.pace)} value={data?.pace??0}
    onChange={e=>io.current?.pace(Number(e.target.value))}>
    {[S.normal,S.guided].map((s,i)=><option key={i} value={i}>{tr(s)}</option>)}</select></label>}
   {p===DownPhase.Title&&record>0&&<span className="down-record">{tr(S.record)}：{record}</span>}
  </header>}
  <figure><PocketDeviceFrame directions={[button(4),button(1),button(8),button(2)]} actions={[button(16,'A'),button(32,'B')]}
   native compact={embedded} controlsLabel={tr(S.controls)} lcd={<canvas ref={lcd} width={128} height={64} aria-label={tr(S.screen)}/>}/>
   <figcaption>{tr(note)}{failed&&!embedded&&<button type="button" onClick={()=>tryAgain(n=>n+1)}>{tr(S.retry)}</button>}</figcaption>
   <span className="down-sr" role="status" aria-live="polite" aria-atomic="true">{liveNote||tr(note)}</span>
  </figure>
  {!embedded&&<footer>{tr(S.credit)} DownDraft © <a href={SOURCE} target="_blank" rel="noopener noreferrer">Tony Mamacos</a> · <a href={path('COPYING.txt')} target="_blank" rel="noopener noreferrer">MIT</a> · <a href={path('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{tr(S.source)}</a> · <a href={path('BUILD.txt')} target="_blank" rel="noopener noreferrer">{tr(S.build)}</a></footer>}
 </section>;
}
export default DownDraftShaft;
