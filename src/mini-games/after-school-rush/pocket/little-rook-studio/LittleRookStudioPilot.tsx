import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import type {LanguageMode} from '../../../../types';
import {gameText} from '../../copy';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {usePocketNativeAudio} from '../nativeAudio';
import {loadRook,readRook,RookPhase as P,type RookCore,type RookPalette,type RookView} from './rookCore';
import {drawRook} from './rookVisual';
import {rookSfx} from './rookAudio';
import './rook-studio.css';

const T={
 title:['Little Rook Chess｜学ロ ひと手の工房','Little Rook Chess: Learning Rogue One-Move Studio','リトルルーク・チェス｜がくロ ひとての こうぼう'],
 cover:['Aで開始。盤面を読み、目標を満たす一手を見つけよう。','A to start. Read the board and find one move that solves the objective.','Aで はじめる。ばんめんを みて、もくひょうを かなえる ひとてを さがそう。'],
 shelf:['左右で盤面を選び、Aで開始。','Choose a card with Left / Right, then A.','ひだり・みぎで ばんめんを えらび、Aで はじめる。'],
 take:['印のある相手の駒を取ろう。Aで駒と行き先を選択、Bで選択解除。','Capture the marked piece. A selects a piece and a destination; B cancels.','しるしのある あいての こまを とろう。Aで こまと いきさき、Bで とりけし。'],
 coverKing:['王は動かさず王手を防ごう。Aで駒と行き先を選択、Bで選択解除。','Stop check without moving your king. A selects a piece and destination; B cancels.','おうを うごかさず おうてを ふせごう。Aで こまと いきさき、Bで とりけし。'],
 ring:['ルークを動かして王手をかけよう。Aで選ぶ、Bで選択解除。','Move a rook to give check. A selects; B cancels.','ルークを うごかして おうてを かけよう。Aで えらぶ、Bで とりけし。'],
 mate:['一手でチェックメイト。Aで駒と行き先を選択、Bで選択解除。','Find checkmate in one move. A selects a piece and destination; B cancels.','ひとてで チェックメイト。Aで こまと いきさき、Bで とりけし。'],
 pause:['Escで再開。','Esc to resume.','Escで さいかい。'],
 good:['正しい一手！ Aで次の盤面、Bで一覧。','Solved! A: next position. B: selection.','ただしい ひとて！ Aで つぎの ばんめん、Bで いちらん。'],
 test:['2つの盤面を解いた！','Both positions solved!','ふたつの ばんめんを といた！'],
 finish:['すべての盤面をクリア！','Every position complete!','すべての ばんめんを クリア！'],
 time:['時間切れ。','Time is up.','じかんぎれ。'],
 fail:['試せる回数が終わった。Aでもう一度、Bで一覧。','No attempts left. A: retry. B: selection.','ためせる かずが おわった。Aで もういちど、Bで いちらん。'],
 miss:['試せる回数が終わった。','No attempts left.','ためせる かずが おわった。'],
 retry:['読み直す','Retry','よみなおす'],back:['戻る','Back','もどる'],origin:['原作','Original','げんさく'],
 load:['盤面を読み込み中…','Loading the board…','ばんめんを よみこみちゅう…'],
 error:['盤面を読み込めませんでした。','Could not load the board.','ばんめんを よみこめなかった。'],
 controls:['ゲーム操作','Game controls','ゲームそうさ'],lcd:['学ロのチェス小問の盤面','Learning Rogue one-move chess board','がくロの チェスの ばんめん'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],
 choose:['選ぶ・置く','Select or move','えらぶ・うごかす'],cancel:['選択解除','Cancel selection','とりけし'],
 source:['出典','Source notice','しゅってん'],build:['ビルド手順','Build instructions','ビルドの てじゅん'],
} as const;
const SAVE='learning-rogue:little-rook-studio:v1',SOURCE='https://github.com/olikraus/u8g2/blob/c117f28951534ba233b54054f142e250f46a8711/sys/arduino/u8g2_page_buffer/LittleRookChess/LittleRookChess.ino';
const FR=1000/30,DEADLINE=30_000;
const asset=(file:string)=>new URL('arcade/little-rook-studio/'+file,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
const KEY:Readonly<Record<string,number>>={ArrowLeft:1,ArrowRight:2,ArrowUp:4,ArrowDown:8,a:1,d:2,w:4,s:8,z:16,x:32,Enter:16,' ':16,Escape:64};
function pad(){
 try{
  const g=Array.from(navigator.getGamepads?.()??[]).find(p=>p?.connected);
  if(g)return (g.buttons[14]?.pressed||(g.axes[0]??0)<-.4?1:0)|(g.buttons[15]?.pressed||(g.axes[0]??0)>.4?2:0)|
   (g.buttons[12]?.pressed||(g.axes[1]??0)<-.4?4:0)|(g.buttons[13]?.pressed||(g.axes[1]??0)>.4?8:0)|
   (g.buttons[0]?.pressed?16:0)|(g.buttons[1]?.pressed?32:0)|(g.buttons[9]?.pressed?64:0);
 }catch{/* Media policy or unfocused browser */}
 return 0;
}
type Props={languageMode?:LanguageMode;palette?:RookPalette;embedded?:boolean;paused?:boolean;hostOwnsDeadline?:boolean;coreUrl?:string;
 getSfxLevel?:()=>number;onBack?:()=>void;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void};
export function LittleRookStudioPilot({languageMode='JAPANESE',palette='original',embedded=false,paused=false,hostOwnsDeadline=false,coreUrl,getSfxLevel,onBack,onPlayable,onTrialEnd,onScore}:Props){
 const trial=embedded&&!!onTrialEnd,scope=usePocketNativeAudio();
 const root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),core=useRef<RookCore|null>(null),ac=useRef<AudioContext|null>(null);
 const state=useRef<RookView|null>(null),open=useRef(1),qualified=useRef(false),ended=useRef(false),recent=useRef(-1000);
 const live=useRef({paused,getSfxLevel,scope,onPlayable,onTrialEnd,onScore});live.current={paused,getSfxLevel,scope,onPlayable,onTrialEnd,onScore};
 const [view,setView]=useState<RookView|null>(null),[error,setError]=useState(false),[retry,loadAgain]=useState(0);
 function update(v:RookView|null){state.current=v;setView(v);}
 function wake(){
  if(!(live.current.getSfxLevel?.()??0))return;
  try{ac.current??=new AudioContext();if(ac.current.state==='suspended')void ac.current.resume().catch(()=>{});}catch{/* optional audio */}
 }
 function refresh(next:RookView){
  const before=state.current,m=live.current;if(!before)return;
  if(next.seq!==before.seq&&ac.current)rookSfx(ac.current,next.event,m.getSfxLevel?.()??0,m.scope);
  if(next.qualified&&!qualified.current){qualified.current=true;m.onPlayable?.();}
  if(next.phase===P.Clear&&before.phase!==P.Clear){
   if(!trial&&next.open>open.current){
    open.current=next.open;try{localStorage.setItem(SAVE,String(next.open));}catch{/* unavailable */}
   }
   m.onScore?.(200+40*next.tries+55*next.stage);
   if(trial&&!ended.current){ended.current=true;m.onTrialEnd?.(true);}
  }
  if(trial&&next.phase===P.Out&&!ended.current){ended.current=true;m.onTrialEnd?.(false);}
  if(next.phase!==before.phase||next.choice!==before.choice||next.cursor!==before.cursor||next.selected!==before.selected||next.seq!==before.seq||
  next.gap!==before.gap||next.stage!==before.stage||next.cells!==before.cells)update(next);
 }
 function command(bit:number){
  if(!core.current||!state.current||document.hidden||live.current.paused||ended.current||embedded&&bit===64)return;
  core.current.lr_cmd(bit);refresh(readRook(core.current));
 }
 useEffect(()=>{
  const ctrl=new AbortController();let id=0,then=0,acc=0,elapsed=0,prev=0,waitPad=false;
  ended.current=qualified.current=false;open.current=1;setError(false);update(null);
  const blur=()=>{then=0;acc=0;waitPad=true;prev=0;};
  function poll(now:number){
   if(ctrl.signal.aborted)return;
   const keys=pad();if(!keys)waitPad=false;
   if(!document.hidden&&!live.current.paused&&!ended.current){
    if(!waitPad){const changed=keys&~prev;for(const bit of [1,2,4,8,16,32,64])if(changed&bit){wake();command(bit);break;}}
    const c=core.current,b=state.current,dt=then?Math.min(90,now-then):0;
    if(c&&b?.phase===P.Play){
     if(trial&&!hostOwnsDeadline)elapsed+=dt;
     acc+=dt;
     while(acc>=FR&&!ended.current){
      acc-=FR;c.lr_step();
      if(state.current?.gap)refresh(readRook(c));
     }
     if(trial&&!hostOwnsDeadline&&elapsed>=DEADLINE&&!ended.current){
      ended.current=true;const v=state.current;if(v)update({...v,phase:P.Time});live.current.onTrialEnd?.(false);
     }
    }else acc=0;
   }else acc=0;
   prev=keys;then=now;id=requestAnimationFrame(poll);
  }
  window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  void loadRook(coreUrl??asset('core.wasm'),ctrl.signal).then(c=>{
   if(ctrl.signal.aborted)return;
   if(!trial)try{const n=Number(localStorage.getItem(SAVE));if(Number.isInteger(n)&&n>=1&&n<=10)open.current=n;}catch{/* storage optional */}
   c.lr_reset(open.current,Number(trial));core.current=c;update(readRook(c));focusPocketCabinet(root.current);id=requestAnimationFrame(poll);
  }).catch(()=>{if(!ctrl.signal.aborted)setError(true);});
  return ()=>{ctrl.abort();cancelAnimationFrame(id);window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',blur);
   core.current=null;state.current=null;if(ac.current){const context=ac.current;ac.current=null;void context.close().catch(()=>{});}};
 },[trial,hostOwnsDeadline,coreUrl,retry]);
 useEffect(()=>{const ctx=lcd.current?.getContext('2d');if(ctx&&view)drawRook(ctx,view,palette,languageMode!=='ENGLISH');},[view,palette,languageMode]);
 const t=(x:Parameters<typeof gameText>[1])=>gameText(languageMode,x);
 function keyboard(e:KeyboardEvent<HTMLElement>){
  if(e.altKey||e.ctrlKey||e.metaKey||(e.key==='Enter'||e.key===' ')&&e.target instanceof HTMLButtonElement)return;
  const bit=KEY[e.key.length===1?e.key.toLowerCase():e.key];if(!bit||bit===64&&embedded)return;e.preventDefault();
  if(!e.repeat||bit<16){wake();command(bit);}
 }
 function pointer(e:PointerEvent<HTMLButtonElement>,bit:number){
  if(e.button!==0||paused||ended.current)return;e.preventDefault();recent.current=performance.now();wake();command(bit);
 }
 const button=(bit:number,label:string,content?:ReactNode)=><button type="button" key={bit} className="arduboy-control" data-lr-control={bit}
  disabled={!view} aria-disabled={paused||ended.current||undefined} aria-label={label} onPointerDown={e=>pointer(e,bit)}
  onClick={e=>{if(e.detail===0&&performance.now()-recent.current>340){wake();command(bit);}}}>{content}</button>;
 const ins=[T.take,T.coverKing,T.ring,T.mate] as const;
 const cap=error?T.error:!view?T.load:view.phase===P.Cover?T.cover:view.phase===P.Shelf?T.shelf:view.phase===P.Pause?T.pause:
  view.phase===P.Clear?(trial?T.test:T.good):view.phase===P.Out?(trial?T.miss:T.fail):view.phase===P.Time?T.time:view.phase===P.Finish?T.finish:ins[view.goal]??T.take;
 const target=view?.target??-1;
 return <section ref={root} tabIndex={0} className="little-rook-studio arduboy-device" lang={languageMode==='ENGLISH'?'en':'ja'} aria-label={t(T.title)} onKeyDown={keyboard}
  data-lr-embedded={embedded||undefined} data-lr-phase={view?.phase} data-lr-stage={view?.stage} data-lr-choice={view?.choice} data-lr-open={view?.open}
  data-lr-cursor={view?.cursor} data-lr-selected={view?.selected} data-lr-tries={view?.tries} data-lr-goal={view?.goal} data-lr-target={view?.target}
  data-lr-done={view?.done} data-lr-qualified={view?.qualified||undefined} data-lr-gap={view?.gap} data-lr-cells={view?.cells} data-lr-legal={view?.legal.join(',')}
  data-lr-wrong={view?.wrong} data-lr-reject={view?.reject} data-lr-moves={view?.moves} data-lr-event={view?.event} data-lr-checked={view&&Number(view.checked)}
  data-lr-foe-checked={view&&Number(view.foeChecked)} data-lr-trial={view&&Number(view.trial)} data-lr-total={view?.total}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t(T.back)}</button>}<h1>{t(T.title)}</h1></header>}
  <figure><PocketDeviceFrame native compact={embedded} controlsLabel={t(T.controls)}
   directions={[button(4,t(T.up)),button(1,t(T.left)),button(8,t(T.down)),button(2,t(T.right))]}
   actions={[button(16,'A '+t(T.choose),'A'),button(32,'B '+t(T.cancel),'B')]}
   lcd={<canvas width={128} height={64} ref={lcd} aria-label={t(T.lcd)}/>}/>
   <figcaption aria-live="polite">{t(cap)}{view?.phase===P.Play&&target>=0&&<span>{' ['+'abcdefgh'[target%8]+String(8-Math.floor(target/8))+']'}</span>}
    {error&&!embedded&&<button type="button" onClick={()=>loadAgain(n=>n+1)}>{t(T.retry)}</button>}</figcaption>
  </figure>
  {!embedded&&<footer>{t(T.origin)} Little Rook Chess © Oliver Kraus ·{' '}
   <a href={asset('COPYING.txt')} target="_blank" rel="noopener noreferrer">BSD-2-Clause</a> ·{' '}
   <a href={asset('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{t(T.source)}</a> ·{' '}
   <a href={asset('BUILD.txt')} target="_blank" rel="noopener noreferrer">{t(T.build)}</a> ·{' '}
   <a href={SOURCE} target="_blank" rel="noopener noreferrer">C++</a>
  </footer>}
 </section>;
}
