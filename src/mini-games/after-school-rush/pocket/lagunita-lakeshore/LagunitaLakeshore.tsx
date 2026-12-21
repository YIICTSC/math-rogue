import { nativeDestination, usePocketNativeAudio } from '../nativeAudio';
import { focusPocketCabinet } from '../focusPocketCabinet';
import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {gameText} from '../../copy';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {loadLake,lakeScreen,LakePhase,type LakeCore,type LakePalette,type LakeScreen} from './lakeCore';
import {renderLake} from './lakeVisual';
import './lake.css';

const S={
 title:['Lagunita：学ロ 湖畔のまち','Lagunita: Learning Rogue Lakeshore','ラグニタ：がくロ みずうみの まち'],
 loading:['湖畔のまちを準備中…','Preparing the lakeshore…','みずうみの まちを じゅんびちゅう…'],
 bad:['湖畔のまちを読み込めませんでした。','Could not load the lakeshore.','みずうみの まちを よみこめませんでした。'],
 again:['再試行','Retry','もういちど'],
 intro:['上下で選び、Aで決定。完成した地区から順に記録します。','Up/Down to choose; A to confirm. Districts are saved on completion.','うえ・したで えらぶ。Aで けってい。クリアした ちくを きろく。'],
 sandbox:['上下で地区を選んで練習できます。練習では本編の進み方は変わりません。','Use Up/Down to practice a district. Practice does not change the campaign.','うえ・したで れんしゅうの ちくを えらぶ。ほんぺんの きろくは かわらない。'],
 play:['左右で移動、上下で建物を選ぶ。Aで建てて、Bで町のようすを確認。','Left/Right to travel, Up/Down to select, A to build, B for town status.','ひだり・みぎで うごく。うえ・したで たてもの。Aで たてる。Bで まちを みる。'],
 short:['家と畑で住人を増やし、6人と図書室をそろえよう。Bでお知らせを閉じる。','Grow a town of six and finish a reading hall. B dismisses notices.','いえと はたけで ひとを ふやし、6にんと としょしつを そろえよう。Bで おしらせを とじる。'],
 notice:['お知らせ。Bで閉じる。','Town notice. Press B to dismiss.','おしらせ。Bで とじる。'],
 stats:['Bで別の情報に切り替え、もう一度Bで戻ります。','B cycles the town report, then closes it.','Bで きりかえ、もういちどBで もどる。'],
 clear:['目標達成！ 次の地区へ進みます。','Goal met! On to the next district.','めあて たっせい！ つぎの ちくへ。'],
 trained:['練習の目標を達成しました。','Practice goal reached.','れんしゅうの めあてを たっせい。'],
 shortClear:['まちが育ちました！','Your town is flourishing!','まちが そだった！'],
 time:['時間切れ。','Time ran out.','じかんぎれ。'],
 ending:['8地区をすべて完成！ AかBで表紙へ。','All eight districts completed! A or B returns to the cover.','8つの ちくを クリア！ Aか Bで タイトルへ。'],
 back:['戻る','Back','もどる'],up:['上','Up','うえ'],left:['左','Left','ひだり'],right:['右','Right','みぎ'],down:['下','Down','した'],
 controls:['町づくりの操作','Town controls','まちづくりの そうさ'],
 lcd:['湖沿いの町・建物と人口の目標','Lakeshore town and its building and population goals','みずうみの まちと、たてものと ひとの めあて'],
 credit:['原作','Based on','げんさく'],source:['出典','Source','しゅってん'],build:['ビルド情報','Build','ビルド'],
} as const;
const FOLD='arcade/lagunita-lakeshore/';
const SAVE='learning-rogue:lagunita-lakeshore:v1';
const RECORDS='learning-rogue:lagunita-lakeshore-records:v1';
const SOURCE='https://github.com/renato-grottesi/arduboy/tree/7bf33ef64a18b0ae783819e2a4e498b5ab442bdd/lagunita';
const address=(name:string)=>new URL(FOLD+name,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
const KEY:Readonly<Record<string,number>>={ArrowLeft:1,a:1,ArrowRight:2,d:2,ArrowUp:4,w:4,ArrowDown:8,s:8,z:16,Enter:16,x:32};
const TICK=1000/32;

function gamepad(){
 try{
  for(const pad of navigator.getGamepads?.()??[]){
   if(!pad?.connected)continue;
   return (pad.buttons[14]?.pressed||(pad.axes[0]??0)<-.27?1:0)|(pad.buttons[15]?.pressed||(pad.axes[0]??0)>.27?2:0)|
     (pad.buttons[12]?.pressed||(pad.axes[1]??0)<-.27?4:0)|(pad.buttons[13]?.pressed||(pad.axes[1]??0)>.27?8:0)|
     (pad.buttons[0]?.pressed?16:0)|(pad.buttons[1]?.pressed?32:0);
  }
 }catch{}
 return 0;
}

type Props={
 languageMode?:LanguageMode;palette?:LakePalette;embedded?:boolean;paused?:boolean;
 coreUrl?:string;hostOwnsDeadline?:boolean;untimedTrial?:boolean;getSfxLevel?:()=>number;
 onBack?:()=>void;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void;
};
const motif:Readonly<Record<number,readonly number[]>>={
 1:[523,659],2:[349,523],3:[392,523,659],4:[523,587,698],5:[392,523,659,784],6:[294],7:[294,196]
};
export function LagunitaLakeshore({languageMode='JAPANESE',palette='original',embedded=false,paused=false,coreUrl,hostOwnsDeadline=false,untimedTrial=false,getSfxLevel,
 onBack,onPlayable,onTrialEnd,onScore}:Props){
 const pocketAudio=usePocketNativeAudio();
 const trial=embedded&&!!onTrialEnd;
 const section=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null),core=useRef<LakeCore|null>(null);
 const held=useRef(new Map<string,number>()),queue=useRef<number[]>([]),dead=useRef(false);
 const pointer=useRef<{value:number;last:number}|undefined>(undefined);
 const sound=useRef<AudioContext|null>(null);
 const [status,update]=useState<LakeScreen>();
 const [error,setError]=useState(false),[attempt,setAttempt]=useState(0);
 const live=useRef({languageMode,palette,paused,getSfxLevel,onPlayable,onTrialEnd,onScore});
 live.current={languageMode,palette,paused,getSfxLevel,onPlayable,onTrialEnd,onScore};

 const mask=()=>{let k=0;held.current.forEach(n=>{k|=n;});return k;};
 const change=(id:string,bit:number,down:boolean)=>{
  if(down&&(!core.current||live.current.paused||dead.current))return;
  const a=mask();if(down)held.current.set(id,bit);else held.current.delete(id);
  const b=mask();
  if(a!==b){if(queue.current.length>=32)queue.current=[a];queue.current.push(b);}
 };
 const clear=()=>{held.current.clear();queue.current=[];core.current?.lag_clear_input();};
 const getGain=()=>{
  const n=live.current.getSfxLevel?.()??.23;return Number.isFinite(n)?Math.max(0,Math.min(1,n)):0;
 };
 function warm(){
  if(getGain()<=0)return;
  try{
   sound.current??=new AudioContext();
   if(sound.current.state==='suspended')void sound.current.resume().catch(()=>{});
  }catch{}
 }
 function cue(event:number){
  const a=sound.current,gain=getGain();if(!a||a.state!=='running'||gain<=0)return;
  const notes=motif[event];if(!notes)return;
  notes.forEach((frequency,i)=>{
   const o=a.createOscillator(),v=a.createGain(),delay=a.currentTime+i*.062;
   o.type=event===6?'triangle':'sine';o.frequency.setValueAtTime(frequency,delay);
   v.gain.setValueAtTime(.0001,delay);v.gain.exponentialRampToValueAtTime(.075*gain+.0001,delay+.012);
   v.gain.exponentialRampToValueAtTime(.0001,delay+.15);
   o.connect(v);v.connect(nativeDestination(pocketAudio, a));o.start(delay);o.stop(delay+.16);
  });
 }
 useEffect(()=>{
  const stop=new AbortController();
  let raf=0,last=0,budget=0,key='',looks='',prev=-1,pulse=0,progress=0,touched=false,waitPad=false,wasPaused=false;
  const best:Record<number,number>={};
  clear();dead.current=false;setError(false);update(undefined);
  const blur=()=>{last=budget=0;waitPad=true;clear();};
  window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  function frame(c:LakeCore,now:number){
   if(stop.signal.aborted)return;
   const a=live.current;
   if(document.hidden){blur();raf=requestAnimationFrame(t=>frame(c,t));return;}
   if(a.paused){if(!wasPaused)clear();budget=0;waitPad=true;}
   else if(last&&!dead.current)budget+=Math.min(now-last,3*TICK);
   last=now;wasPaused=a.paused;
   while(budget>=TICK&&!dead.current){
    const pad=gamepad();
    if(!pad)waitPad=false;
    c.lag_tick((queue.current.shift()??mask())|(waitPad?0:pad));budget-=TICK;
    const r=c.lag_read,phase=r(0);
    if(!touched&&r(15)){touched=true;a.onPlayable?.();}
    if(!trial&&r(2)!==progress){
     progress=r(2);
     try{localStorage.setItem(SAVE,String(progress));}catch{}
    }
    if(phase!==prev&&phase===LakePhase.Clear){
     const row=lakeScreen(c,0);
     if(!trial&&(!best[row.stage]||row.elapsed<best[row.stage])){
      best[row.stage]=row.elapsed;
      try{localStorage.setItem(RECORDS,JSON.stringify(best));}catch{}
     }
     a.onScore?.(row.score);
     if(trial){dead.current=true;a.onTrialEnd?.(true);}
    }else if(trial&&phase===LakePhase.Time){
     dead.current=true;if(!hostOwnsDeadline)a.onTrialEnd?.(false);
    }
    prev=phase;
    if(pulse!==r(19)){pulse=r(19);cue(r(18));}
   }
   const r=c.lag_read;
   const next=Array.from({length:29},(_,j)=>r(j)).join(':');
   const view=next+':'+a.languageMode+':'+a.palette;
   if(looks!==view||key!==next){
    const row=lakeScreen(c,best[r(1)]?Math.ceil(best[r(1)]/32):0);
    if(key!==next){key=next;update(row);}
    const paint=canvas.current?.getContext('2d');
    if(paint){looks=view;renderLake(paint,c,row,a.palette,a.languageMode!=='ENGLISH',trial&&untimedTrial);}
   }
   raf=requestAnimationFrame(t=>frame(c,t));
  }
  void loadLake(coreUrl??address('core.wasm'),stop.signal).then(c=>{
   if(stop.signal.aborted)return;
   if(!trial)try{
    const p=Number(localStorage.getItem(SAVE));if(Number.isInteger(p)&&p>=0&&p<=8)progress=p;
    const old:Record<string,unknown>=JSON.parse(localStorage.getItem(RECORDS)??'{}');
    for(let i=0;i<8;i++){const v=old?.[String(i)];if(typeof v==='number'&&Number.isInteger(v)&&v>0&&v<20_000_000)best[i]=v;}
   }catch{}
   core.current=c;c.lag_reset(progress,trial?(untimedTrial?2:1):0);
   if(!section.current?.contains(document.activeElement))focusPocketCabinet(section.current);
   raf=requestAnimationFrame(t=>frame(c,t));
  }).catch(()=>{if(!stop.signal.aborted)setError(true);});
  return ()=>{
   stop.abort();cancelAnimationFrame(raf);clear();core.current=null;
   window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',blur);
   const a=sound.current;sound.current=null;if(a)void a.close().catch(()=>{});
  };
 // Each route owns one clock and module. Live callbacks and style are in the ref.
 },[attempt,coreUrl,hostOwnsDeadline,trial,untimedTrial]);

 const tr=(label:Parameters<typeof gameText>[1])=>gameText(languageMode,label);
 const keyboard=(e:KeyboardEvent<HTMLElement>,down:boolean)=>{
  if(e.altKey||e.ctrlKey||e.metaKey||(e.key==='Enter'&&e.target instanceof HTMLButtonElement))return;
  const bit=KEY[e.key.length===1?e.key.toLowerCase():e.key];
  if(!bit)return;
  e.preventDefault();
  if(down&&!e.repeat)warm();
  if(!down||!e.repeat)change('k'+e.code,bit,down);
 };
 const pointerInput=(e:PointerEvent<HTMLButtonElement>,bit:number,down:boolean)=>{
  if(down){
   if(e.button!==0||paused||dead.current)return;
   warm();e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
  }
  pointer.current={value:bit,last:performance.now()};change('p'+e.pointerId,bit,down);
 };
 const button=(bit:number,label:string,inside?:ReactNode)=><button type="button" key={bit} aria-label={label}
  className="arduboy-control" disabled={!status} aria-disabled={paused||dead.current||undefined} data-lake-control={bit}
  onPointerDown={e=>pointerInput(e,bit,true)} onPointerUp={e=>pointerInput(e,bit,false)}
  onPointerCancel={e=>change('p'+e.pointerId,bit,false)} onLostPointerCapture={e=>change('p'+e.pointerId,bit,false)}
  onClick={e=>{const q=pointer.current;if(e.detail===0&&!(q?.value===bit&&performance.now()-q.last<300)){
   warm();change('assist'+bit,bit,true);change('assist'+bit,bit,false);
  }}}>{inside}</button>;
 const dirs=[button(4,tr(S.up)),button(1,tr(S.left)),button(8,tr(S.down)),button(2,tr(S.right))];
 const actions=[button(16,'A','A'),button(32,'B','B')];
 const hints=error?S.bad:!status?S.loading:status.phase===LakePhase.Title?S.intro:status.phase===LakePhase.Select?S.sandbox:
  status.phase===LakePhase.Time?S.time:status.phase===LakePhase.Finish?S.ending:status.phase===LakePhase.Clear?
  (trial?S.shortClear:status.practice?S.trained:S.clear):status.panel===1?S.notice:status.panel?S.stats:trial?S.short:S.play;
 return <section className="lagunita-lakeshore arduboy-device" tabIndex={0} ref={section}
  lang={languageMode==='ENGLISH'?'en':'ja'} aria-label={tr(S.title)}
  data-lake-phase={status?.phase} data-lake-stage={status?.stage} data-lake-x={status?.x} data-lake-chosen={status?.chosen}
  data-lake-pop={status?.people} data-lake-coins={status?.coins} data-lake-panel={status?.panel} data-lake-notice={status?.notice}
  data-lake-ticks={status?.tick} data-lake-seconds={status?.seconds} data-lake-unlocked={status?.known} data-lake-ready={status?.played?1:0}
  data-lake-allowed={status?.reason} data-lake-progress={status?.cleared} data-lake-goal={status?.target}
  data-lake-score={status?.score} data-lake-best={status?.best} data-lake-embedded={embedded||undefined}
  onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)}
  onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clear();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{tr(S.back)}</button>}<h1>{tr(S.title)}</h1></header>}
  <figure>
   <PocketDeviceFrame directions={dirs} actions={actions} native compact={embedded} controlsLabel={tr(S.controls)}
    lcd={<canvas width={128} height={64} ref={canvas} aria-label={tr(S.lcd)}/>}/>
   <figcaption aria-live="polite">{tr(hints)}{error&&!embedded&&<button type="button" onClick={()=>setAttempt(x=>x+1)}>{tr(S.again)}</button>}</figcaption>
  </figure>
  {!embedded&&<footer>{tr(S.credit)} Lagunita © <a href={SOURCE} target="_blank" rel="noopener noreferrer">Renato Grottesi / Guus Sliepen</a> · <a href={address('COPYING.txt')} target="_blank" rel="noopener noreferrer">MIT</a> · <a href={address('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{tr(S.source)}</a> · <a href={address('BUILD.txt')} target="_blank" rel="noopener noreferrer">{tr(S.build)}</a></footer>}
 </section>;
}
export default LagunitaLakeshore;
