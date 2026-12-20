import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import type {LanguageMode} from '../../../../types';
import {gameText} from '../../copy';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {usePocketNativeAudio} from '../nativeAudio';
import {dumpKlon,loadKlon,readKlon,restoreKlon,KlonPhase as P,type KlonCore,type KlonPalette,type KlonView} from './klonCore';
import {drawKlon,rankChar} from './klonVisual';
import {paperTone} from './klonAudio';
import './klondike-workshop.css';
const T={
 title:['Solitaire｜学ロ 放課後カード工房','Solitaire: Learning Rogue Card Workshop','ソリティア｜がくロ ほうかごカードこうぼう'],
 intro:['Aで始めます。札を台札にすべて集めましょう。','Press A, then file all cards into the four foundations.','Aで はじめる。ふだを だいふだに ぜんぶ あつめよう。'],
 deal:['左右で配札を選び、Aで始めます。','Left / Right chooses one of 16 deals. A starts it.','ひだり・みぎで ふだの くみを えらび、Aで はじめる。'],
 guide:['色と形の違うQをKに重ねよう。Aでつかむ／置く、Bで台札に送ります。','Stack each queen on the opposite-color king. A picks/places; B files to a foundation.','ちがう いろの Qを Kに かさねよう。Aで つかむ・おく。Bで だいふだへ。'],
 play:['Aで引く・つかむ・置く。下で札をまとめ、Bで台札へ。','A draws, picks or places. Down selects a run; B files a card to its foundation.','Aで ひく・つかむ・おく。したで ふだを まとめ、Bで だいふだへ。'],
 paused:['Aで同じ配札をやり直す／Bで続ける。','A retries this deal. B continues without changes.','Aで おなじ ふだを やりなおす。Bで つづける。'],
 win:['52枚すべてを集めました！ Aで次の配札、Bで配札一覧。','All 52 cards filed! A starts the next deal; B opens the deal list.','52まい ぜんぶ あつめた！ Aで つぎ、Bで ふだの いちらん。'],
 shortWin:['台札がそろいました！','All foundations complete!','だいふだが そろった！'],
 time:['時間切れ。','Time is up.','じかんぎれ。'],
 select:['札を選択中。印のある列へAで置けます。Bで取り消し。','A places onto a marked pile. B cancels the pickup.','しるしの ある ばしょへ Aで おく。Bで とりけし。'],
 bad:['そこには置けません。色・形と数字を確認しましょう。','That card does not fit. Check its suit, color and rank.','そこには おけないよ。マークと すうじを みよう。'],
 load:['札を並べています…','Laying out the cards…','ふだを ならべています…'],
 error:['配札を読み込めませんでした。','Could not load the deal.','ふだを よみこめなかった。'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],
 act:['引く・選ぶ・置く','Draw, pick or place','ひく・えらぶ・おく'],auto:['台札へ送る／取消','File to foundation or cancel','だいふだへ おくる・とりけし'],
 controls:['ゲーム操作','Game controls','ゲームそうさ'],lcd:['学ロのソリティア盤','Learning Rogue solitaire board','がくロの ソリティア ばん'],
 stack:['山札','Stock','やまふだ'],discard:['めくった札','Waste','めくった ふだ'],home:['台札','Foundation','だいふだ'],table:['場札','Tableau','ばふだ'],
 empty:['空','Empty','から'],sep:['番',' column','ばん'],retry:['読み直す','Reload','よみなおす'],menu:['やり直し','Restart menu','やりなおし'],
 back:['戻る','Back','もどる'],source:['出典','Source notice','しゅってん'],build:['ビルド手順','Build instructions','ビルドの てじゅん'],
 base:['原作','Original','げんさく'],port:['Arduboy移植','Arduboy adaptation','Arduboy いしょく'],new:['学習ローグ版','Learning Rogue edition','がくしゅう ローグばん'],
} as const;
const SUIT=['♠','♥','♣','♦'];
const KEY:Readonly<Record<string,number>>={ArrowLeft:1,ArrowRight:2,ArrowUp:4,ArrowDown:8,a:1,d:2,w:4,s:8,z:16,x:32,Enter:16,' ':16,Escape:64};
const SAVE='learning-rogue:pocket-klondike-workshop:v1',DEADLINE=30_000;
const asset=(file:string)=>new URL('arcade/pocket-klondike-workshop/'+file,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
function scanPad(){
 try{
  const g=Array.from(navigator.getGamepads?.()??[]).find(p=>p?.connected);
  if(g)return (g.buttons[14]?.pressed||(g.axes[0]??0)<-.4?1:0)|(g.buttons[15]?.pressed||(g.axes[0]??0)>.4?2:0)|
   (g.buttons[12]?.pressed||(g.axes[1]??0)<-.4?4:0)|(g.buttons[13]?.pressed||(g.axes[1]??0)>.4?8:0)|
   (g.buttons[0]?.pressed?16:0)|(g.buttons[1]?.pressed?32:0)|(g.buttons[9]?.pressed?64:0);
 }catch{/* optional device */}
 return 0;
}
type Props={languageMode?:LanguageMode;palette?:KlonPalette;embedded?:boolean;paused?:boolean;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;trialVariant?:number;coreUrl?:string;
 getSfxLevel?:()=>number;onBack?:()=>void;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(n:number)=>void;};
export function KlondikeWorkshopPilot({languageMode='JAPANESE',palette='original',embedded=false,paused=false,hostOwnsDeadline=false,hostTimedOut=false,trialVariant=0,coreUrl,getSfxLevel,onBack,onPlayable,onTrialEnd,onScore}:Props){
 const trial=embedded&&!!onTrialEnd,scope=usePocketNativeAudio();
 const root=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null),core=useRef<KlonCore|null>(null),audio=useRef<AudioContext|null>(null);
 const state=useRef<KlonView|null>(null),qualified=useRef(false),ended=useRef(false),recent=useRef(-1000);
 const live=useRef({paused,scope,getSfxLevel,onPlayable,onTrialEnd,onScore});
 live.current={paused,scope,getSfxLevel,onPlayable,onTrialEnd,onScore};
 const [view,setView]=useState<KlonView|null>(null),[bad,setBad]=useState(false),[retry,loadAgain]=useState(0);
 const [reduce,setReduce]=useState(false);
 function update(v:KlonView|null){state.current=v;setView(v);}
 function wake(){
  if(!(live.current.getSfxLevel?.()??0))return;
  try{audio.current??=new AudioContext();if(audio.current.state==='suspended')void audio.current.resume().catch(()=>{});}catch{/* optional sound */}
 }
 function persist(c:KlonCore){
  if(trial)return;
  const saved=dumpKlon(c);if(saved)try{localStorage.setItem(SAVE,saved);}catch{/* optional local data */}
 }
 function refresh(v:KlonView,c:KlonCore){
  const prev=state.current,m=live.current;if(!prev)return;
  const evt=v.seq!==prev.seq;if(evt&&audio.current)paperTone(audio.current,v.event,m.getSfxLevel?.()??0,m.scope);
  if(!trial&&(v.turns!==prev.turns||v.deal!==prev.deal||prev.phase===P.Deal&&v.phase===P.Play||v.event===8&&evt))persist(c);
  if(v.qualified&&!qualified.current){qualified.current=true;m.onPlayable?.();}
  if(v.phase===P.Won&&prev.phase!==P.Won){
   m.onScore?.(trial?300:Math.max(300,1100-v.turns*2));
   if(trial&&!ended.current){ended.current=true;m.onTrialEnd?.(true);}
  }
  if(evt||v.phase!==prev.phase||v.x!==prev.x||v.lane!==prev.lane||v.depth!==prev.depth||v.src!==prev.src||v.deal!==prev.deal)update(v);
 }
 function cmd(bit:number){
  if(!core.current||!state.current||document.hidden||live.current.paused||ended.current||embedded&&bit===64)return;
  core.current.kc_cmd(bit);refresh(readKlon(core.current),core.current);
 }
 useEffect(()=>{
  const ar=new AbortController();let frame=0,prev=0,last=0,elapsed=0,wait=false;
  const unset=()=>{last=0;prev=0;wait=true;};
  ended.current=qualified.current=false;setBad(false);update(null);
  const reduceMedia=matchMedia('(prefers-reduced-motion: reduce)');
  const preference=()=>setReduce(reduceMedia.matches);preference();reduceMedia.addEventListener('change',preference);
  window.addEventListener('blur',unset);document.addEventListener('visibilitychange',unset);
  function loop(now:number){
   if(ar.signal.aborted)return;
   const pad=scanPad();if(!pad)wait=false;
   const on=!document.hidden&&!live.current.paused&&!ended.current;
   if(on){
    if(!wait){const pressed=pad&~prev;for(const bit of [1,2,4,8,16,32,64])if(pressed&bit){wake();cmd(bit);break;}}
    if(trial&&!hostOwnsDeadline&&state.current?.phase===P.Play&&last){
     elapsed+=Math.min(120,now-last);
     if(elapsed>=DEADLINE){ended.current=true;update({...state.current,phase:P.Time});live.current.onTrialEnd?.(false);}
    }
   }
   prev=pad;last=now;frame=requestAnimationFrame(loop);
  }
  void loadKlon(coreUrl??asset('core.wasm'),ar.signal).then(c=>{
   if(ar.signal.aborted)return;
   c.kc_reset(0,Number(trial),trialVariant);
   if(trial&&hostOwnsDeadline)c.kc_cmd(16);
   if(!trial)try{restoreKlon(c,localStorage.getItem(SAVE));}catch{/* optional local data */}
   core.current=c;update(readKlon(c));focusPocketCabinet(root.current);frame=requestAnimationFrame(loop);
  }).catch(()=>{if(!ar.signal.aborted)setBad(true);});
  return ()=>{ar.abort();cancelAnimationFrame(frame);core.current=null;state.current=null;
   reduceMedia.removeEventListener('change',preference);window.removeEventListener('blur',unset);document.removeEventListener('visibilitychange',unset);
   if(audio.current){const a=audio.current;audio.current=null;void a.close().catch(()=>{});}
  };
 },[trial,trialVariant,hostOwnsDeadline,coreUrl,retry]);
 const observablePhase=trial&&hostTimedOut?P.Time:view?.phase;
 useEffect(()=>{const ctx=canvas.current?.getContext('2d');if(ctx&&view)drawKlon(ctx,observablePhase===P.Time?{...view,phase:P.Time}:view,palette,languageMode!=='ENGLISH',reduce);},[view,observablePhase,palette,languageMode,reduce]);
 const t=(q:Parameters<typeof gameText>[1])=>gameText(languageMode,q);
 function key(e:KeyboardEvent<HTMLElement>){
  if(e.ctrlKey||e.altKey||e.metaKey||(e.key==='Enter'||e.key===' ')&&e.target instanceof HTMLButtonElement)return;
  const b=KEY[e.key.length===1?e.key.toLowerCase():e.key];if(!b||b===64&&embedded)return;e.preventDefault();
  if(!e.repeat||b<16){wake();cmd(b);}
 }
 function ptr(e:PointerEvent<HTMLButtonElement>,bit:number){
  if(e.button!==0||paused||ended.current)return;e.preventDefault();recent.current=performance.now();wake();cmd(bit);
 }
 const button=(bit:number,title:string,content?:ReactNode)=><button type="button" key={bit} className="arduboy-control" aria-label={title} data-kc-control={bit}
   onPointerDown={e=>ptr(e,bit)} onClick={e=>{if(e.detail===0&&performance.now()-recent.current>340){wake();cmd(bit);}}}>{content}</button>;
 const cap=bad?T.error:!view?T.load:view.phase===P.Cover?T.intro:view.phase===P.Deal?T.deal:view.phase===P.Pause?T.paused:
  view.phase===P.Won?(trial?T.shortWin:T.win):observablePhase===P.Time?T.time:view.event===6?T.bad:view.src>=0?T.select:trial&&view.moves<3?T.guide:T.play;
 const loc=(v:KlonView)=>{
  const p=v.cursor;if(p===0)return t(T.stack)+' '+v.piles[p].length;
  const c=v.piles[p].at(p>=6?-1-v.depth:-1);
  return t(p===1?T.discard:p<=5?T.home:T.table)+(p>=2?' '+(p<=5?p-1:p-5)+t(T.sep):'')+' '+(c===undefined?t(T.empty):rankChar(c)+' '+SUIT[c/13|0]);
 };
 return <section className="klondike-workshop arduboy-device" ref={root} tabIndex={0} aria-label={t(T.title)} lang={languageMode==='ENGLISH'?'en':'ja'} onKeyDown={key}
   data-kc-embedded={embedded||undefined} data-kc-phase={observablePhase} data-kc-trial={view&&Number(view.trial)} data-kc-variant={view?.variant} data-kc-deal={view?.deal} data-kc-lane={view?.lane} data-kc-x={view?.x}
   data-kc-cursor={view?.cursor} data-kc-depth={view?.depth} data-kc-picked={view?.src} data-kc-targets={view?.targets.join(',')} data-kc-event={view?.event}
   data-kc-turns={view?.turns} data-kc-moves={view?.moves} data-kc-revealed={view?.seen} data-kc-home={view?.home}
   data-kc-qualification={view?.qualified||undefined} data-kc-hidden={view?.hidden.join(',')}>
  {!embedded&&<header>{onBack&&<button onClick={onBack} type="button">{t(T.back)}</button>}<h1>{t(T.title)}</h1></header>}
  <figure>
   <PocketDeviceFrame native compact={embedded} controlsLabel={t(T.controls)}
    directions={[button(4,t(T.up)),button(1,t(T.left)),button(8,t(T.down)),button(2,t(T.right))]}
    actions={[button(16,'A '+t(T.act),'A'),button(32,'B '+t(T.auto),'B')]}
    lcd={<canvas width={128} height={64} aria-label={t(T.lcd)} ref={canvas}/>}/>
   <figcaption><span aria-live="polite">{t(cap)}</span>
    {view&&observablePhase===P.Play&&<span className="klondike-focus-info">{loc(view)}</span>}
    {bad&&!embedded&&<button type="button" onClick={()=>loadAgain(n=>n+1)}>{t(T.retry)}</button>}
   </figcaption>
  </figure>
  {!embedded&&<footer>
   {view?.phase===P.Play&&<button type="button" onClick={()=>cmd(64)}>{t(T.menu)}</button>}
   {t(T.base)} Andy O’Neill · {t(T.port)} akkera102 · {t(T.new)} ·{' '}
   <a href={asset('COPYING.txt')} target="_blank" rel="noopener noreferrer">MIT</a> ·{' '}
   <a href={asset('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{t(T.source)}</a> ·{' '}
   <a href={asset('BUILD.txt')} target="_blank" rel="noopener noreferrer">{t(T.build)}</a>
  </footer>}
 </section>;
}
