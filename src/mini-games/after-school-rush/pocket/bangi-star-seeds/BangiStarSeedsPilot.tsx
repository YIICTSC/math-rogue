import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import type {LanguageMode} from '../../../../types';
import {gameText} from '../../copy';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {usePocketNativeAudio} from '../nativeAudio';
import {loadBangi,readBangi,BangiPhase as P,type BangiCore,type BangiPalette,type BangiView} from './bangiCore';
import {drawBangi} from './bangiVisual';
import {bangiSound} from './bangiAudio';
import './seeds.css';

const T={
 title:['Bangi｜学ロ ふたご星たね工房','Bangi: Learning Rogue Twin Star Seeds','バンギ｜がくロ ふたごぼしの たねこうぼう'],
 cover:['Aで開始。ふたつの星たねを同時に届けよう。','A to begin. Deliver twin seeds together.','Aで はじめる。ふたつの ほしたねを いっしょに とどけよう。'],
 shelf:['左右で台を選び、Aで開始。','Choose a bench with Left / Right, then A.','ひだり・みぎで だいを えらび、Aで はじめる。'],
 play:['上下で段、左右で位置。Bで丸とひし形を交換。Aで両側に送り出す。形を合わせ、同時に届けよう。','Up / Down picks a row, Left / Right picks a slot. B swaps round and pointed seeds. A sends the pair. Match both shapes, with close arrivals.','うえ・したで だん、ひだり・みぎで ばしょ。Bで まると ひしがたを いれかえ、Aで とばす。かたちを あわせ、いっしょに とどけよう。'],
 pause:['Escで再開。','Esc to resume.','Escで さいかい。'],
 good:['星たねがそろった！ Aで次の台、Bで一覧。','Both seeds matched! A: next bench. B: selection.','ほしたねが そろった！ Aで つぎの だい、Bで いちらん。'],
 test:['ふたごの星たねがそろった！','The twin seeds matched!','ふたごの ほしたねが そろった！'],
 finish:['すべての台でクリア！','Every bench complete!','すべての だいを クリア！'],
 time:['時間切れ。','Time is up.','じかんぎれ。'],
 fail:['ふたごを届けられなかった。Aでもう一度、Bで一覧。','The pair did not match. A: retry. B: selection.','ふたごを とどけられなかった。Aで もういちど、Bで いちらん。'],
 miss:['ふたごを届けられなかった。','The pair did not match.','ふたごを とどけられなかった。'],
 retry:['読み直す','Retry','よみなおす'],back:['戻る','Back','もどる'],origin:['原作','Original','げんさく'],
 load:['星たね工房を読み込み中…','Loading Star Seeds…','ほしたねを よみこみちゅう…'],
 error:['星たね工房を読み込めませんでした。','Could not load Star Seeds.','ほしたねを よみこめなかった。'],
 controls:['ゲーム操作','Game controls','ゲームそうさ'],lcd:['星たねを二つの器に届ける画面','Deliver twin seeds to shaped receivers','ほしたねを ふたつの うけざらに とどける がめん'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],
 release:['送り出す','Send seeds','とばす'],flip:['入れ替え','Swap shapes','いれかえ'],
 source:['出典','Source notice','しゅってん'],build:['ビルド手順','Build instructions','ビルドの てじゅん'],
} as const;
const SAVE='learning-rogue:bangi-star-seeds:v1';
const SOURCE='https://github.com/igvina/Bangi/tree/ec0008588836d8796c5850c7e41f515b781caab6';
const FR=1000/30,DEADLINE=26_000;
const asset=(file:string)=>new URL('arcade/bangi-star-seeds/'+file,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
const KEY:Readonly<Record<string,number>>={ArrowLeft:1,ArrowRight:2,ArrowUp:4,ArrowDown:8,a:1,d:2,w:4,s:8,z:16,x:32,Enter:16,' ':16,Escape:64};
function gamepadBits(){
 try{
  const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);
  if(p)return (p.buttons[14]?.pressed||(p.axes[0]??0)<-.4?1:0)|(p.buttons[15]?.pressed||(p.axes[0]??0)>.4?2:0)|
   (p.buttons[12]?.pressed||(p.axes[1]??0)<-.4?4:0)|(p.buttons[13]?.pressed||(p.axes[1]??0)>.4?8:0)|
   (p.buttons[0]?.pressed?16:0)|(p.buttons[1]?.pressed?32:0)|(p.buttons[9]?.pressed?64:0);
 }catch{/* API may be unavailable when unfocused */}
 return 0;
}
type Props={languageMode?:LanguageMode;palette?:BangiPalette;embedded?:boolean;paused?:boolean;hostOwnsDeadline?:boolean;coreUrl?:string;
 getSfxLevel?:()=>number;onBack?:()=>void;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void};
export function BangiStarSeedsPilot({languageMode='JAPANESE',palette='original',embedded=false,paused=false,hostOwnsDeadline=false,coreUrl,getSfxLevel,onBack,onPlayable,onTrialEnd,onScore}:Props){
 const trial=embedded&&!!onTrialEnd,scope=usePocketNativeAudio();
 const root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),core=useRef<BangiCore|null>(null),ac=useRef<AudioContext|null>(null);
 const state=useRef<BangiView|null>(null),open=useRef(1),qualified=useRef(false),ended=useRef(false),recent=useRef(-1000);
 const live=useRef({paused,getSfxLevel,scope,onPlayable,onTrialEnd,onScore});live.current={paused,getSfxLevel,scope,onPlayable,onTrialEnd,onScore};
 const [view,setView]=useState<BangiView|null>(null),[error,setError]=useState(false),[retry,loadAgain]=useState(0);
 function update(v:BangiView|null){state.current=v;setView(v);}
 function wake(){
  if(!(live.current.getSfxLevel?.()??0))return;
  try{ac.current??=new AudioContext();if(ac.current.state==='suspended')void ac.current.resume().catch(()=>{});}catch{/* optional user media */}
 }
 function handle(next:BangiView){
  const before=state.current,m=live.current;if(!before)return;
  if(next.seq!==before.seq&&ac.current)bangiSound(ac.current,next.last,m.getSfxLevel?.()??0,m.scope);
  if(next.qualified&&!qualified.current){qualified.current=true;m.onPlayable?.();}
  if(next.phase===P.Clear&&before.phase!==P.Clear){
   if(!trial&&next.open>open.current){
    open.current=next.open;try{localStorage.setItem(SAVE,String(next.open));}catch{/* no persistence available */}
   }
   m.onScore?.(200+next.lanes.length*100+30*next.tries+next.stage*50);
   if(trial&&!ended.current){ended.current=true;m.onTrialEnd?.(true);}
  }
  if(trial&&next.phase===P.Out&&!ended.current){ended.current=true;m.onTrialEnd?.(false);}
  if(next.phase!==before.phase||next.shelf!==before.shelf||next.active!==before.active||next.socket!==before.socket||
   next.seq!==before.seq||next.frame!==before.frame||next.remaining!==before.remaining||next.stage!==before.stage||next.lit!==before.lit)update(next);
 }
 function command(bit:number){
  const c=core.current,before=state.current;if(!c||!before||document.hidden||live.current.paused||ended.current||embedded&&bit===64)return;
  c.bg_command(bit);handle(readBangi(c,before));
 }
 useEffect(()=>{
  const ctrl=new AbortController();let id=0,then=0,acc=0,duration=0,prev=0,waitPad=false;
  ended.current=qualified.current=false;open.current=1;setError(false);update(null);
  const blur=()=>{then=0;acc=0;waitPad=true;prev=0;};
  const poll=(now:number)=>{
   if(ctrl.signal.aborted)return;
   const p=gamepadBits();if(!p)waitPad=false;
   if(!document.hidden&&!live.current.paused&&!ended.current){
    if(!waitPad){const delta=p&~prev;for(const bit of [1,2,4,8,16,32,64])if(delta&bit){wake();command(bit);break;}}
    const c=core.current,b=state.current,dt=then?Math.min(90,now-then):0;
    if(c&&b&&b.phase===P.Play){
     if(trial&&!hostOwnsDeadline)duration+=dt;
     acc+=dt;
     while(acc>=FR&&!ended.current){
      acc-=FR;
      c.bg_step();
      const v=state.current;if(v&&(v.running||v.remaining))handle(readBangi(c,v));
     }
     if(trial&&!hostOwnsDeadline&&duration>=DEADLINE&&!ended.current){
      ended.current=true;const v=state.current;if(v)update({...v,phase:P.Time});live.current.onTrialEnd?.(false);
     }
    }else acc=0;
   }else acc=0;
   prev=p;then=now;id=requestAnimationFrame(poll);
  };
  window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  void loadBangi(coreUrl??asset('core.wasm'),ctrl.signal).then(c=>{
   if(ctrl.signal.aborted)return;
   if(!trial)try{const n=Number(localStorage.getItem(SAVE));if(Number.isInteger(n)&&n>=1&&n<=8)open.current=n;}catch{/* storage optional */}
   c.bg_reset(open.current,Number(trial));core.current=c;update(readBangi(c));focusPocketCabinet(root.current);id=requestAnimationFrame(poll);
  }).catch(()=>{if(!ctrl.signal.aborted)setError(true);});
  return ()=>{ctrl.abort();cancelAnimationFrame(id);window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',blur);
   core.current=null;state.current=null;if(ac.current){const context=ac.current;ac.current=null;void context.close().catch(()=>{});}};
 },[trial,hostOwnsDeadline,coreUrl,retry]);
 useEffect(()=>{const ctx=lcd.current?.getContext('2d');if(ctx&&view)drawBangi(ctx,view,palette,languageMode!=='ENGLISH');},[view,palette,languageMode]);
 const t=(x:Parameters<typeof gameText>[1])=>gameText(languageMode,x);
 function keyboard(e:KeyboardEvent<HTMLElement>){
  if(e.altKey||e.ctrlKey||e.metaKey||(e.key==='Enter'||e.key===' ')&&e.target instanceof HTMLButtonElement)return;
  const bit=KEY[e.key.length===1?e.key.toLowerCase():e.key];if(!bit||bit===64&&embedded)return;e.preventDefault();
  if(!e.repeat||bit<16){wake();command(bit);}
 }
 function pointer(e:PointerEvent<HTMLButtonElement>,bit:number){
  if(e.button!==0||paused||ended.current)return;e.preventDefault();recent.current=performance.now();wake();command(bit);
 }
 const button=(bit:number,label:string,content?:ReactNode)=><button type="button" key={bit} className="arduboy-control" data-bg-control={bit}
  disabled={!view} aria-disabled={paused||ended.current||undefined} aria-label={label} onPointerDown={e=>pointer(e,bit)}
  onClick={e=>{if(e.detail===0&&performance.now()-recent.current>340){wake();command(bit);}}}>{content}</button>;
 const caption=error?T.error:!view?T.load:view.phase===P.Cover?T.cover:view.phase===P.Shelf?T.shelf:view.phase===P.Pause?T.pause:
  view.phase===P.Clear?(trial?T.test:T.good):view.phase===P.Out?(trial?T.miss:T.fail):view.phase===P.Time?T.time:view.phase===P.Finish?T.finish:T.play;
 return <section ref={root} tabIndex={0} className="bangi-star-seeds arduboy-device" lang={languageMode==='ENGLISH'?'en':'ja'} aria-label={t(T.title)} onKeyDown={keyboard}
  data-bg-embedded={embedded||undefined} data-bg-phase={view?.phase} data-bg-stage={view?.stage} data-bg-selected={view?.shelf} data-bg-open={view?.open}
  data-bg-row={view?.active} data-bg-socket={view?.socket} data-bg-flip={view?.flip} data-bg-tries={view?.tries} data-bg-lit={view?.lit} data-bg-lanes={view?.lanes.map(l=>l.join(',')).join(';')}
  data-bg-shots={view?.shots} data-bg-misses={view?.misses} data-bg-left={view?.left} data-bg-right={view?.right} data-bg-remaining={view?.remaining}
  data-bg-running={view&&Number(view.running)} data-bg-frame={view?.frame} data-bg-ticks={view?.ticks} data-bg-event={view?.last}
  data-bg-qualified={view?.qualified||undefined} data-bg-trial={view&&Number(view.trial)}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t(T.back)}</button>}<h1>{t(T.title)}</h1></header>}
  <figure><PocketDeviceFrame native compact={embedded} controlsLabel={t(T.controls)}
   directions={[button(4,t(T.up)),button(1,t(T.left)),button(8,t(T.down)),button(2,t(T.right))]}
   actions={[button(16,'A '+t(T.release),'A'),button(32,'B '+t(T.flip),'B')]}
   lcd={<canvas width={128} height={64} ref={lcd} aria-label={t(T.lcd)}/>}/>
   <figcaption aria-live="polite">{t(caption)}{error&&!embedded&&<button type="button" onClick={()=>loadAgain(n=>n+1)}>{t(T.retry)}</button>}</figcaption>
  </figure>
  {!embedded&&<footer>{t(T.origin)} Bangi © Ignacio Vina ·{' '}
   <a href={asset('COPYING.txt')} target="_blank" rel="noopener noreferrer">Apache-2.0</a> ·{' '}
   <a href={asset('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{t(T.source)}</a> ·{' '}
   <a href={asset('BUILD.txt')} target="_blank" rel="noopener noreferrer">{t(T.build)}</a> ·{' '}
   <a href={SOURCE} target="_blank" rel="noopener noreferrer">C++</a>
  </footer>}
 </section>;
}
