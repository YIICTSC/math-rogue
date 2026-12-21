import { focusPocketCabinet } from '../focusPocketCabinet';
import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {gameText} from '../../copy';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {loadPeg,readPeg,PegPhase,type PegCore,type PegPalette,type PegScreen} from './pegCore';
import {renderPeg} from './pegVisual';
import './peg.css';

const T={
 title:['Peg Solitaire：学ロ 星灯の盤','Peg Solitaire: Learning Rogue Star Lanterns','ペグソリティア：がくロ ほしのばん'],
 loading:['星灯の盤を準備中…','Preparing the star board…','ほしのばんを じゅんびちゅう…'],
 error:['星灯の盤を読み込めませんでした。','Could not load the star board.','ほしのばんが よみこめませんでした。'],
 retry:['再試行','Retry','もういちど'],
 play:['十字キーで移動。Aで星を選び、隣の星を一つ飛び越えて着地。Bで何手でも一手ずつ戻す。','Move with the D-pad. A selects a star and jumps it over one neighbor. B undoes one jump at a time.','じゅうじで いどう。Aで ほしを えらび、となりの ほしを とびこそう。Bで ひとつずつ もどす。'],
 start:['Aで遊び方、Bで遊ぶ。','A for rules. B to play.','Aで あそびかた、Bで あそぶ。'],
 rules:['中央に星を一つだけ残そう。Aで最初から、Bで続きから。','Leave one star in the center. A starts from the first board; B continues.','まんなかに ほしを ひとつだけ のこそう。Aではじめから、Bでつづきから。'],
 clear:['中央に星を一つ残しました。次の盤に進みます。','One star in the center! The next board will begin.','まんなかに ひとつ のこった！ つぎの ばんへ。'],
 trial:['中央に星を一つ残しました！','One star in the center!','まんなかに ひとつ のこった！'],
 ending:['16の盤をすべてクリア！ AかBでタイトルへ。','All 16 star boards cleared! A or B returns to the title.','16の ばんを クリア！ AかBで タイトルへ。'],
 wrong:['星が中央にありません。Bで戻れます。','The remaining star is not centered. Press B to undo.','まんなかでは ありません。Bで もどせます。'],
 stuck:['跳べる星がありません。Bで戻れます。','No legal jumps remain. Press B to undo.','とべる ほしが ありません。Bで もどせます。'],
 time:['時間切れです。','Time ran out.','じかんぎれ。'],
 up:['上','Up','うえ'],left:['左','Left','ひだり'],down:['下','Down','した'],right:['右','Right','みぎ'],
 back:['戻る','Back','もどる'],source:['出典','Source','しゅってん'],build:['ビルド情報','Build','ビルド'],
 controls:['ゲーム操作','Game controls','ゲームそうさ'],original:['原作','Based on','げんさく'],
 lcd:['中央に星を一つ残す盤','Star puzzle board with a center target','まんなかに ほしを ひとつ のこす ばん'],
} as const;
const DIR='arcade/star-peg-solitaire/';
const url=(name:string)=>new URL(DIR+name,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
const SOURCE='https://github.com/FrankVanDeVen/PegSolitaire/blob/ad2b2578a11bb7dccf21a2dd35109625fcc3fb6f/PegSolitaire.ino';
const SAVE='learning-rogue:star-peg-solitaire:v1';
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
 languageMode?:LanguageMode;palette?:PegPalette;embedded?:boolean;paused?:boolean;coreUrl?:string;hostOwnsDeadline?:boolean;untimedTrial?:boolean;
 onBack?:()=>void;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void;
};
export function StarPegSolitaire({languageMode='JAPANESE',palette='original',embedded=false,paused=false,coreUrl,hostOwnsDeadline=false,untimedTrial=false,
 onBack,onPlayable,onTrialEnd,onScore}:Props){
 const trial=embedded&&!!onTrialEnd;
 const root=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null),core=useRef<PegCore|null>(null);
 const held=useRef(new Map<string,number>()),masks=useRef<number[]>([]),ended=useRef(false);
 const pointerClick=useRef<{bit:number;at:number}|undefined>(undefined);
 const [screen,setScreen]=useState<PegScreen>(),[error,setError]=useState(false),[attempt,retry]=useState(0);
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
 function clearInput(){held.current.clear();masks.current=[];core.current?.peg_release();}
 useEffect(()=>{
  const stop=new AbortController();let raf=0,last=0,budget=0,key='',look='',ready=false,prev=-1,progress=0,waitPad=false,wasPaused=false;
  clearInput();ended.current=false;setError(false);setScreen(undefined);
  const blur=()=>{clearInput();last=budget=0;waitPad=true;};
  window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  function frame(c:PegCore,now:number){
   if(stop.signal.aborted)return;
   if(document.hidden){blur();raf=requestAnimationFrame(t=>frame(c,t));return;}
   const opts=live.current;
   if(opts.paused){if(!wasPaused)clearInput();budget=0;waitPad=true;}
   else if(last&&!ended.current)budget+=Math.min(now-last,70);
   wasPaused=opts.paused;last=now;
   while(budget>=1000/60&&!ended.current){
    const pad=gamepad();
    if(!pad)waitPad=false;
    c.peg_tick((masks.current.shift()??bits())|(waitPad?0:pad));
    budget-=1000/60;
    const phase=c.peg_read(0),saved=c.peg_read(2);
    if(!ready&&(trial?c.peg_read(3)>0:phase===PegPhase.Play)){ready=true;opts.onPlayable?.();}
    if(!trial&&saved!==progress){
     progress=saved;
     try{localStorage.setItem(SAVE,String(saved));}catch{}
    }
    // Native Rush owns the deadline verdict; the cabinet must not label a timed-out puzzle as a wrong answer.
    if(phase!==prev&&phase===PegPhase.TimeUp&&trial){ended.current=true;if(!hostOwnsDeadline)opts.onTrialEnd?.(false);}
    if(phase!==prev&&phase===PegPhase.Clear){
     const result=readPeg(c);
     const points=Math.max(1,trial?700-result.moves*10:(result.stage+1)*1000-result.moves*10-Math.floor(result.ticks/60));
     opts.onScore?.(points);
     if(trial){ended.current=true;opts.onTrialEnd?.(true);}
    }
    prev=phase;
   }
   const r=c.peg_read,k=[r(0),r(1),r(2),r(3),r(4),r(5),r(6),r(11),r(12)?Math.ceil(r(9)/60):0,r(6)>=0?Math.floor(r(8)/30)%2:0].join(':');
   const view=k+':'+opts.languageMode+':'+opts.palette;
   if(look!==view||key!==k){
    const s=readPeg(c);
    if(key!==k){key=k;setScreen(s);}
    const brush=canvas.current?.getContext('2d');
    if(brush){look=view;renderPeg(brush,s,opts.palette,opts.languageMode!=='ENGLISH',trial&&untimedTrial);}
   }
   raf=requestAnimationFrame(t=>frame(c,t));
  }
  void loadPeg(coreUrl??url('core.wasm'),stop.signal).then(c=>{
   if(stop.signal.aborted)return;
   if(!trial)try{const n=Number(localStorage.getItem(SAVE));if(Number.isInteger(n)&&n>=0&&n<16)progress=n;}catch{}
   core.current=c;c.peg_reset(progress,trial?(untimedTrial?2:1):0);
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
  className="arduboy-control" disabled={!screen} aria-disabled={paused||ended.current||undefined} data-peg-control={bit}
  onPointerDown={e=>onPointer(e,bit,true)} onPointerUp={e=>onPointer(e,bit,false)}
  onPointerCancel={e=>setBit('p'+e.pointerId,bit,false)} onLostPointerCapture={e=>setBit('p'+e.pointerId,bit,false)}
  onClick={e=>{const recent=pointerClick.current;if(e.detail===0&&!(recent?.bit===bit&&performance.now()-recent.at<300)){
   setBit('assist'+bit,bit,true);setBit('assist'+bit,bit,false);
  }}}>{content}</button>;
 const directions=[button(4,tr(T.up)),button(1,tr(T.left)),button(8,tr(T.down)),button(2,tr(T.right))];
 const actions=[button(16,'A','A'),button(32,'B','B')];
 const hint=error?T.error:!screen?T.loading:screen.phase===PegPhase.Title?T.start:screen.phase===PegPhase.Rules?T.rules:
  screen.phase===PegPhase.Finished?T.ending:screen.phase===PegPhase.TimeUp?T.time:
  screen.phase===PegPhase.Clear?(trial?T.trial:screen.stage===screen.levels-1?T.ending:T.clear):
  screen.warning===2?T.wrong:screen.warning===1?T.stuck:T.play;
 return <section className="star-peg-solitaire arduboy-device" ref={root} tabIndex={0} lang={languageMode==='ENGLISH'?'en':'ja'}
  aria-label={tr(T.title)} data-peg-phase={screen?.phase} data-peg-stage={screen?.stage}
  data-peg-board={screen?.tiles.join(',')} data-peg-moves={screen?.moves} data-peg-pegs={screen?.pegs}
  data-peg-cursor={screen?.cursor} data-peg-selected={screen?.selected} data-peg-warning={screen?.warning}
  data-peg-saved={screen?.saved} data-peg-embedded={embedded||undefined}
  onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)}
  onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clearInput();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{tr(T.back)}</button>}<h1>{tr(T.title)}</h1></header>}
  <figure>
   <PocketDeviceFrame directions={directions} actions={actions} native compact={embedded} controlsLabel={tr(T.controls)}
    lcd={<canvas width={128} height={64} ref={canvas} aria-label={tr(T.lcd)}/>}/>
   <figcaption aria-live="polite">{tr(hint)}{error&&!embedded&&<button type="button" onClick={()=>retry(i=>i+1)}>{tr(T.retry)}</button>}</figcaption>
  </figure>
  {!embedded&&<footer>{tr(T.original)} Peg Solitaire © <a href={SOURCE} target="_blank" rel="noopener noreferrer">Frank van de Ven</a> · <a href={url('COPYING.txt')} target="_blank" rel="noopener noreferrer">MIT</a> · <a href={url('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{tr(T.source)}</a> · <a href={url('BUILD.txt')} target="_blank" rel="noopener noreferrer">{tr(T.build)}</a></footer>}
 </section>;
}
export default StarPegSolitaire;
