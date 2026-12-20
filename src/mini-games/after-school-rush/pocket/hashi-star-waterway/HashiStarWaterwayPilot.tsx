import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import type {LanguageMode} from '../../../../types';
import {gameText} from '../../copy';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {usePocketNativeAudio} from '../nativeAudio';
import {loadWaterway,readWaterway,WaterwayPhase as P,type WaterwayCore,type WaterwayPalette,type WaterwayScreen} from './waterwayCore';
import {drawWaterway} from './waterwayVisual';
import {waterwaySound} from './waterwayAudio';
import './waterway.css';

const T={
 title:['Hashi｜学ロ 星結び水路','Hashi: Learning Rogue Star Waterway','ハシ｜がくロ ほしむすび すいろ'],
 cover:['Aで水路へ。数字の本数に合わせ、島をすべてつなごう。','A opens the waterway. Match the bridge count on each island and join them all.','Aで すいろへ。すうじの ほんすうに あわせ、しまを すべて つなごう。'],
 shelf:['左右で水路を選択、Aで開始。','Pick a waterway with the directions, then press A.','ひだり・みぎで すいろを えらび、Aで はじめる。'],
 work:['左右で橋を選択、上下で3つ移動。Aで1本追加、Bで1本外す。島の数字は残り本数。','Left/Right selects a span, Up/Down jumps three. A adds one bridge, B removes one. Numbers show remaining spans.','ひだり・みぎで はしを えらぶ。うえ・したで 3つ いどう。Aで たす、Bで へらす。すうじは のこり。'],
 pause:['Escでもう一度再開。','Press Esc again to resume.','Escで もういちど さいかい。'],
 clear:['島をすべてつないだ！ Aで次へ、Bで水路の一覧。','All islands connected! A continues; B returns to the shelf.','ぜんぶの しまが つながった！ Aで つぎ、Bで いちらん。'],
 cleared:['すべての水路をクリア！','Every waterway is complete!','すべての すいろを クリア！'],
 trial:['すべての島につながった！','All islands connected!','ぜんぶの しまが つながった！'],
 time:['時間切れ。','Time is up.','じかんぎれ。'],
 retry:['読み直す','Retry','よみなおす'],back:['戻る','Back','もどる'],origin:['原作','Original','げんさく'],
 load:['水路を読み込み中…','Loading the waterway…','すいろを よみこみちゅう…'],
 error:['水路を読み込めませんでした。','Could not load the waterway.','すいろを よみこめなかった。'],
 controls:['ゲーム操作','Game controls','ゲームそうさ'],lcd:['灯りの島と橋をつなぐゲーム画面','Numbered islands and bridges','しまを はしで つなぐ がめん'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['3つ戻る','Back three','3つ もどる'],down:['3つ進む','Ahead three','3つ すすむ'],
 add:['橋を足す','Add a bridge','はしを たす'],remove:['橋を外す','Remove a bridge','はしを はずす'],
 source:['出典','Source notice','しゅってん'],build:['ビルド手順','Build instructions','ビルドの てじゅん'],
} as const;
const SAVE='learning-rogue:hashi-star-waterway:v1',SOURCE='https://gitlab.com/nowozin/hashiarduboy/-/tree/7b871d3c943987da7b250dbf6fbcff255d4bfc6e';
const asset=(r:string)=>new URL('arcade/hashi-star-waterway/'+r,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
const KEY:Readonly<Record<string,number>>={ArrowLeft:1,ArrowRight:2,ArrowUp:4,ArrowDown:8,a:1,d:2,w:4,s:8,z:16,x:32,Enter:16,' ':16,Escape:64};
function pad() {
 try{
  const p=Array.from(navigator.getGamepads?.()??[]).find(q=>q?.connected);
  if(p)return (p.buttons[14]?.pressed||(p.axes[0]??0)<-.4?1:0)|(p.buttons[15]?.pressed||(p.axes[0]??0)>.4?2:0)|
   (p.buttons[12]?.pressed||(p.axes[1]??0)<-.4?4:0)|(p.buttons[13]?.pressed||(p.axes[1]??0)>.4?8:0)|
   (p.buttons[0]?.pressed?16:0)|(p.buttons[1]?.pressed?32:0)|(p.buttons[9]?.pressed?64:0);
 }catch{/* not exposed */}
 return 0;
}
type Props={languageMode?:LanguageMode;palette?:WaterwayPalette;embedded?:boolean;paused?:boolean;hostOwnsDeadline?:boolean;coreUrl?:string;
 getSfxLevel?:()=>number;onBack?:()=>void;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void};
export function HashiStarWaterwayPilot({languageMode='JAPANESE',palette='original',embedded=false,paused=false,hostOwnsDeadline=false,coreUrl,getSfxLevel,onBack,onPlayable,onTrialEnd,onScore}:Props){
 const trial=embedded&&!!onTrialEnd,scope=usePocketNativeAudio();
 const root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),core=useRef<WaterwayCore|null>(null),ac=useRef<AudioContext|null>(null);
 const state=useRef<WaterwayScreen|null>(null),open=useRef(1),qualified=useRef(false),ended=useRef(false),recent=useRef(-1000);
 const live=useRef({paused,getSfxLevel,scope,onPlayable,onTrialEnd,onScore});live.current={paused,getSfxLevel,scope,onPlayable,onTrialEnd,onScore};
 const [view,setView]=useState<WaterwayScreen|null>(null),[error,setError]=useState(false),[retry,loadAgain]=useState(0);
 function update(next:WaterwayScreen|null){state.current=next;setView(next);}
 function wakeSound(){
  if(!live.current.getSfxLevel?.())return;
  try{ac.current??=new AudioContext();if(ac.current.state==='suspended')void ac.current.resume().catch(()=>{});}catch{/* optional audio */}
 }
 function action(bit:number){
  const coreNow=core.current,before=state.current,m=live.current;
  if(!before||!coreNow||m.paused||ended.current||document.hidden||embedded&&bit===64)return;
  coreNow.hs_cmd(bit);
  const after=readWaterway(coreNow);
  if(before.phase===after.phase&&before.cursor===after.cursor&&before.moves===after.moves&&before.refused===after.refused&&before.selected===after.selected&&before.last===after.last)return;
  update(after);
  if(!qualified.current&&after.qualified){qualified.current=true;m.onPlayable?.();}
  const vol=m.getSfxLevel?.()??0;
  if(ac.current){
   if(after.phase===P.Clear&&before.phase!==P.Clear)waterwaySound(ac.current,'clear',vol,m.scope);
   else if(after.refused>before.refused)waterwaySound(ac.current,'reject',vol,m.scope);
   else if(after.moves>before.moves)waterwaySound(ac.current,after.last===2?'undo':after.filled>before.filled?'bell':'bridge',vol,m.scope);
  }
  if(after.phase===P.Clear&&before.phase!==P.Clear){
   if(after.open>open.current&&!trial){open.current=after.open;try{localStorage.setItem(SAVE,String(after.open));}catch{/* optional storage */}}
   m.onScore?.(250+after.stage*50+after.filled*20-Math.min(after.moves,100));
   if(trial){ended.current=true;m.onTrialEnd?.(true);}
  }
 }
 useEffect(()=>{
  const ctrl=new AbortController();let frame=0,then=0,elapsed=0,prevPad=0,resetPad=false;
  qualified.current=ended.current=false;open.current=1;setError(false);update(null);
  const onBlur=()=>{prevPad=0;resetPad=true;then=0;};
  document.addEventListener('visibilitychange',onBlur);window.addEventListener('blur',onBlur);
  function poll(now:number){
   if(ctrl.signal.aborted)return;
   const active=!document.hidden&&!live.current.paused&&state.current&&!ended.current;
   const current=pad();if(!current)resetPad=false;
   if(active&&!resetPad){
    const delta=current&~prevPad;
    for(const bit of [1,2,4,8,16,32,64])if(delta&bit){wakeSound();action(bit);break;}
   }
   if(active&&trial&&!hostOwnsDeadline&&state.current?.phase===P.Play&&then){
    elapsed+=Math.min(now-then,68);
    if(elapsed>=26_000&&state.current){ended.current=true;update({...state.current,phase:P.Time});live.current.onTrialEnd?.(false);}
   }
   prevPad=current;then=now;frame=requestAnimationFrame(poll);
  }
  void loadWaterway(coreUrl??asset('core.wasm'),ctrl.signal).then(c=>{
   if(ctrl.signal.aborted)return;
   if(!trial)try{const n=Number(localStorage.getItem(SAVE));if(Number.isInteger(n)&&n>=1&&n<=12)open.current=n;}catch{/* optional */}
   core.current=c;c.hs_reset(open.current,Number(trial));update(readWaterway(c));
   focusPocketCabinet(root.current);frame=requestAnimationFrame(poll);
  }).catch(()=>{if(!ctrl.signal.aborted)setError(true);});
  return ()=>{
   ctrl.abort();cancelAnimationFrame(frame);core.current=null;state.current=null;
   document.removeEventListener('visibilitychange',onBlur);window.removeEventListener('blur',onBlur);
   if(ac.current){const sound=ac.current;ac.current=null;void sound.close().catch(()=>{});}
  };
 },[retry,trial,hostOwnsDeadline,coreUrl]);
 useEffect(()=>{const canvas=lcd.current?.getContext('2d');if(canvas&&view)drawWaterway(canvas,view,palette,languageMode!=='ENGLISH');},[view,palette,languageMode]);
 const t=(pair:Parameters<typeof gameText>[1])=>gameText(languageMode,pair);
 const keyboard=(e:KeyboardEvent<HTMLElement>)=>{
  if(e.altKey||e.ctrlKey||e.metaKey||(e.key==='Enter'&&e.target instanceof HTMLButtonElement))return;
  const bit=KEY[e.key.length===1?e.key.toLowerCase():e.key];if(!bit||bit===64&&embedded)return;
  e.preventDefault();if(!e.repeat||bit<16){wakeSound();action(bit);}
 };
 const press=(e:PointerEvent<HTMLButtonElement>,bit:number)=>{
  if(e.button!==0||paused||ended.current)return;e.preventDefault();recent.current=performance.now();wakeSound();action(bit);
 };
 const button=(bit:number,label:string,c?:ReactNode)=><button type="button" key={bit} aria-label={label} data-hs-control={bit}
  className="arduboy-control" disabled={!view} aria-disabled={paused||ended.current||undefined}
  onPointerDown={e=>press(e,bit)} onClick={e=>{if(e.detail===0&&performance.now()-recent.current>340){wakeSound();action(bit);}}}>{c}</button>;
 const hint=error?T.error:!view?T.load:view.phase===P.Cover?T.cover:view.phase===P.Shelf?T.shelf:view.phase===P.Pause?T.pause:
  view.phase===P.Clear?(trial?T.trial:T.clear):view.phase===P.Finish?T.cleared:view.phase===P.Time?T.time:T.work;
 return <section tabIndex={0} ref={root} className="hashi-star-waterway arduboy-device" onKeyDown={keyboard} lang={languageMode==='ENGLISH'?'en':'ja'}
  aria-label={t(T.title)} data-hs-phase={view?.phase} data-hs-stage={view?.stage} data-hs-selected={view?.selected} data-hs-open={view?.open}
  data-hs-cursor={view?.cursor} data-hs-islands={view?.islands.map(i=>i.join(',')).join(';')} data-hs-bridges={view?.bridges.map(i=>i.join(',')).join(';')}
  data-hs-moves={view?.moves} data-hs-filled={view?.filled} data-hs-marks={view?.marks} data-hs-qualified={view?.qualified||undefined}
  data-hs-refused={view?.refused} data-hs-event={view?.last} data-hs-connected={view&&Number(view.connected)} data-hs-degree-ok={view&&Number(view.degreeOK)}
  data-hs-trial={view&&Number(view.trial)} data-hs-embedded={embedded||undefined}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t(T.back)}</button>}<h1>{t(T.title)}</h1></header>}
  <figure><PocketDeviceFrame native compact={embedded} controlsLabel={t(T.controls)}
   directions={[button(4,t(T.up)),button(1,t(T.left)),button(8,t(T.down)),button(2,t(T.right))]}
   actions={[button(16,'A '+t(T.add),'A'),button(32,'B '+t(T.remove),'B')]}
   lcd={<canvas width={128} height={64} ref={lcd} aria-label={t(T.lcd)}/>}/>
   <figcaption aria-live="polite">{t(hint)}{error&&!embedded&&<button type="button" onClick={()=>loadAgain(n=>n+1)}>{t(T.retry)}</button>}</figcaption>
  </figure>
  {!embedded&&<footer>{t(T.origin)} Hashi © Sebastian Nowozin ·{' '}
   <a href={asset('COPYING.txt')} target="_blank" rel="noopener noreferrer">MIT</a> ·{' '}
   <a href={asset('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{t(T.source)}</a> ·{' '}
   <a href={asset('BUILD.txt')} target="_blank" rel="noopener noreferrer">{t(T.build)}</a> ·{' '}
   <a href={SOURCE} target="_blank" rel="noopener noreferrer">C++</a>
  </footer>}
 </section>;
}
