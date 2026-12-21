import { focusPocketCabinet } from '../focusPocketCabinet';
import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {gameText} from '../../copy';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {loadDazzle,readDazzle,DazPhase,type DazCore,type DazPalette,type DazScreen} from './dazzleCore';
import {renderDazzle} from './dazzleVisual';
import './dazzle.css';

const T={
 title:['Dazzle Dash：学ロ 風渡り回廊','Dazzle Dash: Learning Rogue Glasswind','ダズルダッシュ：がくロ かぜわたり かいろう'],
 loading:['風渡り回廊の準備中…','Preparing the Glasswind Circuit…','かぜわたり かいろうの じゅんびちゅう…'],
 error:['風渡り回廊を読み込めませんでした。','Could not load the Glasswind Circuit.','かぜわたり かいろうが よみこめませんでした。'],
 retry:['再試行','Retry','もういちど'],
 play:['左右で走る。Aを長く押すと遠くへ跳べます。鍵を集めて着地したまま出口へ。Bで一時停止。','Run left or right. Hold A to jump farther. Collect the keys and reach the exit on the ground. B pauses.','ひだりと みぎで はしる。Aを ながく おすと とおくへ とぶ。かぎを あつめて、じめんから でぐちへ。Bで とまる。'],
 start:['上下で選び、Aで決定。','Use Up or Down to choose, A to confirm.','うえ・したで えらび、Aで けってい。'],
 choose:['上下でコースを選びます。Aで練習を始め、Bで戻ります。','Use Up or Down to pick a course. A opens practice, B goes back.','うえ・したで コースを えらぶ。Aで れんしゅう。Bで もどる。'],
 hold:['一時停止。Bで再開。','Paused. B resumes.','いちじていし。Bで さいかい。'],
 clear:['ゴール！ 次のコースへ進みます。','Goal! The next course will begin.','ゴール！ つぎの コースへ。'],
 trial:['ゴール！','Goal!','ゴール！'],
 ending:['9コースをすべてクリア！ AかBでタイトルへ。','All 9 courses cleared! A or B returns to the title.','9コースを クリア！ AかBで タイトルへ。'],
 restart:['Aでやり直す。Bでタイトルに戻る。','A retries. B returns to the title.','Aで やりなおす。Bで タイトルへ。'],
 miss:['コースから外れました。','You fell off the course.','コースから おちた。'],
 time:['時間切れです。','Time ran out.','じかんぎれ。'],
 up:['上','Up','うえ'],left:['左','Left','ひだり'],down:['下','Down','した'],right:['右','Right','みぎ'],
 back:['戻る','Back','もどる'],source:['出典','Source','しゅってん'],build:['ビルド情報','Build','ビルド'],
 controls:['ゲーム操作','Game controls','ゲームそうさ'],original:['原作','Based on','げんさく'],
 lcd:['鍵を集め、風とばねを使って走る回廊','Wind and spring course with a key-gated exit','かぎを あつめ、かぜと ばねを つかう コース'],
} as const;
const DIR='arcade/dazzle-glasswind/';
const url=(name:string)=>new URL(DIR+name,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
const SOURCE='https://github.com/tiberiusbrown/abc/blob/ec76bf6d6fc3a97381594bdb72ecc6b09c224dcc/examples/platformer/main.abc';
const SAVE='learning-rogue:dazzle-glasswind:v1';
const RECORD='learning-rogue:dazzle-glasswind-records:v1';
const KEY:Readonly<Record<string,number>>={ArrowLeft:1,ArrowRight:2,ArrowUp:4,ArrowDown:8,a:1,d:2,w:4,s:8,z:16,x:32,Enter:16};
function gamepad(){
 try{for(const p of navigator.getGamepads?.()??[]){
  if(!p?.connected)continue;
  return (p.buttons[14]?.pressed||(p.axes[0]??0)<-.25?1:0)|(p.buttons[15]?.pressed||(p.axes[0]??0)>.25?2:0)|
    (p.buttons[12]?.pressed||(p.axes[1]??0)<-.25?4:0)|(p.buttons[13]?.pressed||(p.axes[1]??0)>.25?8:0)|
    (p.buttons[0]?.pressed?16:0)|(p.buttons[1]?.pressed?32:0);
 }}catch{}
 return 0;
}

type Props={
 languageMode?:LanguageMode;palette?:DazPalette;embedded?:boolean;paused?:boolean;coreUrl?:string;hostOwnsDeadline?:boolean;untimedTrial?:boolean;
 onBack?:()=>void;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void;
};
export function DazzleGlasswind({languageMode='JAPANESE',palette='original',embedded=false,paused=false,coreUrl,hostOwnsDeadline=false,untimedTrial=false,
 onBack,onPlayable,onTrialEnd,onScore}:Props){
 const trial=embedded&&!!onTrialEnd;
 const root=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null),core=useRef<DazCore|null>(null);
 const held=useRef(new Map<string,number>()),masks=useRef<number[]>([]),ended=useRef(false);
 const pointerClick=useRef<{bit:number;at:number}|undefined>(undefined);
 const [screen,setScreen]=useState<DazScreen>(),[error,setError]=useState(false),[attempt,retry]=useState(0);
 const live=useRef({languageMode,palette,paused,onPlayable,onTrialEnd,onScore});
 live.current={languageMode,palette,paused,onPlayable,onTrialEnd,onScore};
 const bits=()=>{let n=0;held.current.forEach(bit=>{n|=bit;});return n;};
 function setBit(id:string,bit:number,down:boolean){
  if(down&&(!core.current||live.current.paused||ended.current))return;
 
  const old=bits();
  if(down)held.current.set(id,bit);else held.current.delete(id);
  const next=bits();
  if(old!==next){
   if(masks.current.length>=32)masks.current=[old];
   masks.current.push(next);
  }
 }
 function clearInput(){held.current.clear();masks.current=[];core.current?.daz_clear_input();}
 useEffect(()=>{
  const stop=new AbortController();let raf=0,last=0,budget=0,key='',look='',ready=false,prev=-1,progress=0,waitPad=false,wasPaused=false;
  const records:Record<number,number>={};
  clearInput();ended.current=false;setError(false);setScreen(undefined);
  const blur=()=>{clearInput();last=budget=0;waitPad=true;};
  window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  function frame(c:DazCore,now:number){
   if(stop.signal.aborted)return;
   if(document.hidden){blur();raf=requestAnimationFrame(t=>frame(c,t));return;}
   const opts=live.current;
   if(opts.paused){if(!wasPaused)clearInput();budget=0;waitPad=true;}
   else if(last&&!ended.current)budget+=Math.min(now-last,70);
   wasPaused=opts.paused;last=now;
   while(budget>=20&&!ended.current){
    const pad=gamepad();
    if(!pad)waitPad=false;
    c.daz_tick((masks.current.shift()??bits())|(waitPad?0:pad));
    budget-=20;
    const phase=c.daz_read(0),saved=c.daz_read(2);
    if(!ready&&c.daz_read(19)){ready=true;opts.onPlayable?.();}
    if(!trial&&saved!==progress){
     progress=saved;
     try{localStorage.setItem(SAVE,String(saved));}catch{}
    }
    if(phase!==prev&&phase===DazPhase.Clear){
     const result=readDazzle(c,records[c.daz_read(1)]??0);
     if(!trial&&(!records[result.stage]||result.finished<records[result.stage])){
      records[result.stage]=result.finished;
      try{localStorage.setItem(RECORD,JSON.stringify(records));}catch{}
     }
     const score=Math.max(1,(result.stage+1)*900+result.coins*100-result.finished);
     opts.onScore?.(score);
     if(trial){ended.current=true;opts.onTrialEnd?.(true);}
    }
    if(phase!==prev&&trial&&(phase===DazPhase.Retry||phase===DazPhase.TimeUp)){
     ended.current=true;
     if(phase===DazPhase.Retry||!hostOwnsDeadline)opts.onTrialEnd?.(false);
    }
    prev=phase;
   }
   const r=c.daz_read,k=[r(0),r(1),r(2),r(3),r(4),r(5),r(6),r(9),r(10),r(11),r(15),r(16),r(17),r(20)].join(':');
   const view=k+':'+opts.languageMode+':'+opts.palette;
   if(look!==view||key!==k){
    const s=readDazzle(c,records[c.daz_read(1)]??0);
    if(key!==k){key=k;setScreen(s);}
    const brush=canvas.current?.getContext('2d');
    if(brush){look=view;renderDazzle(brush,c,s,opts.palette,opts.languageMode!=='ENGLISH',trial&&untimedTrial);}
   }
   raf=requestAnimationFrame(t=>frame(c,t));
  }
  void loadDazzle(coreUrl??url('core.wasm'),stop.signal).then(c=>{
   if(stop.signal.aborted)return;
   if(!trial)try{
    const n=Number(localStorage.getItem(SAVE));if(Number.isInteger(n)&&n>=0&&n<9)progress=n;
    const times:Record<string,unknown>=JSON.parse(localStorage.getItem(RECORD)??'{}');
    for(let i=0;i<9;i++){const v=times?.[String(i)];if(typeof v==='number'&&Number.isInteger(v)&&v>0&&v<9000)records[i]=v;}
   }catch{}
   core.current=c;c.daz_reset(progress,trial?(untimedTrial?2:1):0);
   if(root.current?.contains(document.activeElement)!==true)focusPocketCabinet(root.current);
   raf=requestAnimationFrame(t=>frame(c,t));
  }).catch(()=>{if(!stop.signal.aborted)setError(true);});
  return ()=>{
   stop.abort();cancelAnimationFrame(raf);clearInput();core.current=null;
   window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',blur);
  };
 },[attempt,coreUrl,hostOwnsDeadline,trial,untimedTrial]);
 const tr=(s:Parameters<typeof gameText>[1])=>gameText(languageMode,s);
 const keyboard=(e:KeyboardEvent<HTMLElement>,down:boolean)=>{
  if(e.altKey||e.ctrlKey||e.metaKey||(e.key==='Enter'&&e.target instanceof HTMLButtonElement))return;
  const bit=KEY[e.key.length===1?e.key.toLowerCase():e.key];
  if(!bit)return;
  e.preventDefault();if(!down||!e.repeat)setBit('k'+e.code,bit,down);
 };
 const onPointer=(e:PointerEvent<HTMLButtonElement>,bit:number,down:boolean)=>{
  if(down){if(e.button!==0||paused||ended.current)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);}
  pointerClick.current={bit,at:performance.now()};setBit('p'+e.pointerId,bit,down);
 };
 const button=(bit:number,label:string,content?:ReactNode)=><button key={bit} type="button" aria-label={label}
  className="arduboy-control" disabled={!screen} aria-disabled={paused||ended.current||undefined} data-daz-control={bit}
  onPointerDown={e=>onPointer(e,bit,true)} onPointerUp={e=>onPointer(e,bit,false)}
  onPointerCancel={e=>setBit('p'+e.pointerId,bit,false)} onLostPointerCapture={e=>setBit('p'+e.pointerId,bit,false)}
  onClick={e=>{const recent=pointerClick.current;if(e.detail===0&&!(recent?.bit===bit&&performance.now()-recent.at<300)){
   setBit('assist'+bit,bit,true);setBit('assist'+bit,bit,false);
  }}}>{content}</button>;
 const directions=[button(4,tr(T.up)),button(1,tr(T.left)),button(8,tr(T.down)),button(2,tr(T.right))];
 const actions=[button(16,'A','A'),button(32,'B','B')];
 const hint=error?T.error:!screen?T.loading:screen.phase===DazPhase.Title?T.start:screen.phase===DazPhase.Select?T.choose:
  screen.phase===DazPhase.Pause?T.hold:screen.phase===DazPhase.Finished?T.ending:screen.phase===DazPhase.TimeUp?T.time:
  screen.phase===DazPhase.Retry?(trial?T.miss:T.restart):screen.phase===DazPhase.Clear?(trial?T.trial:T.clear):T.play;
 return <section className="dazzle-glasswind arduboy-device" ref={root} tabIndex={0} lang={languageMode==='ENGLISH'?'en':'ja'}
  aria-label={tr(T.title)} data-daz-phase={screen?.phase} data-daz-stage={screen?.stage}
  data-daz-x={screen?.x} data-daz-y={screen?.y} data-daz-vx={screen?.vx} data-daz-vy={screen?.vy}
  data-daz-ticks={screen?.ticks} data-daz-remaining={screen?.remaining} data-daz-ground={screen?.ground?1:0}
  data-daz-keys={screen?.keys} data-daz-required={screen?.required} data-daz-boosts={screen?.boosts}
  data-daz-saved={screen?.saved} data-daz-finish={screen?.finished} data-daz-best={screen?.best}
  data-daz-menu={screen?.menu} data-daz-choice={screen?.choice} data-daz-embedded={embedded||undefined}
  onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)}
  onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clearInput();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{tr(T.back)}</button>}<h1>{tr(T.title)}</h1></header>}
  <figure>
   <PocketDeviceFrame directions={directions} actions={actions} native compact={embedded} controlsLabel={tr(T.controls)}
    lcd={<canvas width={128} height={64} ref={canvas} aria-label={tr(T.lcd)}/>}/>
   <figcaption aria-live="polite">{tr(hint)}{error&&!embedded&&<button type="button" onClick={()=>retry(i=>i+1)}>{tr(T.retry)}</button>}</figcaption>
  </figure>
  {!embedded&&<footer>{tr(T.original)} Dazzle Dash © <a href={SOURCE} target="_blank" rel="noopener noreferrer">Peter Brown</a> · <a href={url('COPYING.txt')} target="_blank" rel="noopener noreferrer">MIT</a> · <a href={url('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{tr(T.source)}</a> · <a href={url('BUILD.txt')} target="_blank" rel="noopener noreferrer">{tr(T.build)}</a></footer>}
 </section>;
}
export default DazzleGlasswind;
