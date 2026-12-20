import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {gameText} from '../../copy';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {loadArchive,readArchive,ArchivePhase as P,type ArchiveCore,type ArchivePalette,type ArchiveScreen} from './archiveCore';
import {renderArchive} from './archiveVisual';
import {archiveCue} from './archiveAudio';
import {usePocketNativeAudio} from '../nativeAudio';
import {focusPocketCabinet} from '../focusPocketCabinet';
import './archive.css';

const T={
 title:['Escaper Droid｜学ロ 鏡の書庫','Escaper Droid: Learning Rogue Mirror Archive','Escaper Droid｜がくロ かがみの しょこ'],
 loading:['鏡の書庫を準備中…','Preparing the mirror archive…','かがみの しょこを じゅんびちゅう…'],error:['書庫を読み込めませんでした。','Could not open the archive.','しょこを よみこめませんでした。'],
 retry:['再試行','Retry','もういちど'],start:['Aで8つの書庫の部屋を選びます。','A opens eight archive rooms.','Aで 8つの へやを えらぶ。'],
 shelf:['左右で部屋を選び、Aで開始、Bで戻る。','Choose with Left/Right, A starts, B returns.','さゆうで へやを えらぶ。Aで はじめ、Bで もどる。'],
 play:['丸い鍵はふつうの扉、ひし形の鍵は出口の扉。Aでヒント、Bで部屋をやり直し。','Round keys open ordinary doors; diamond keys open exit doors. A shows the clue, B resets the room.','まるい かぎは ふつうの とびら。ひしがたの かぎは でぐちの とびら。Aで ヒント、Bで やりなおす。'],
 pause:['一時停止中。Escで再開。','Paused. Esc resumes.','ひとやすみ。Escで さいかい。'],
 clear:['脱出成功！ Aで次の部屋、Bで一覧へ。','Escape complete! A continues, B returns to the shelf.','だっしゅつ！ Aで つぎの へや、Bで いちらんへ。'],
 trial:['2つの鍵を使って脱出しました！','You escaped with both keys!','ふたつの かぎで だっしゅつ！'],
 end:['8つの書庫の部屋を制覇！','All eight rooms explored!','8つの へやを クリア！'],
 time:['時間切れ。','Time is up.','じかんぎれ。'],
 up:['上','Up','うえ'],left:['左','Left','ひだり'],down:['下','Down','した'],right:['右','Right','みぎ'],
 back:['戻る','Back','もどる'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],controls:['ゲーム操作','Game controls','ゲームそうさ'],
 original:['原作','Based on','げんさく'],lcd:['2種類の鍵を集め、鏡の書庫を進む','Explore the archive and use both keys','ふたつの かぎで かがみの しょこを すすむ'],
} as const;
const BASE='arcade/escaper-droid-mirror-archive/';
const SOURCE='https://github.com/T-arg/ID-20-Escaper-Droid/blob/babb96942e33f384edcd2b66a17ee1f5b6b62e66/ESCD_AB/collision.h#L37-L57';
const SAVE='learning-rogue:escaper-droid-mirror-archive:v1';
const KEY:Readonly<Record<string,number>>={ArrowLeft:1,ArrowRight:2,ArrowUp:4,ArrowDown:8,a:1,d:2,w:4,s:8,z:16,x:32,Enter:16,Escape:64};
const url=(file:string)=>new URL(BASE+file,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
function padMask(){
 try{for(const pad of navigator.getGamepads?.()??[]){if(!pad?.connected)continue;
  return (pad.buttons[14]?.pressed||(pad.axes[0]??0)<-.25?1:0)|(pad.buttons[15]?.pressed||(pad.axes[0]??0)>.25?2:0)|
    (pad.buttons[12]?.pressed||(pad.axes[1]??0)<-.25?4:0)|(pad.buttons[13]?.pressed||(pad.axes[1]??0)>.25?8:0)|
    (pad.buttons[0]?.pressed?16:0)|(pad.buttons[1]?.pressed?32:0);
 }}catch{}
 return 0;
}

type Props={languageMode?:LanguageMode;palette?:ArchivePalette;embedded?:boolean;paused?:boolean;hostOwnsDeadline?:boolean;coreUrl?:string;
 getSfxLevel?:()=>number;onBack?:()=>void;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void;};
export function EscaperDroidPilot({languageMode='JAPANESE',palette='original',embedded=false,paused=false,hostOwnsDeadline=false,coreUrl,getSfxLevel,onBack,onPlayable,onTrialEnd,onScore}:Props){
 const trial=embedded&&!!onTrialEnd;
 const root=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null),core=useRef<ArchiveCore|null>(null);
 const held=useRef(new Map<string,number>()),masks=useRef<number[]>([]),ended=useRef(false);
 const sound=useRef<AudioContext|null>(null),audioScope=usePocketNativeAudio();
 const pointerClick=useRef<{bit:number;at:number}|undefined>(undefined);
 const [screen,setScreen]=useState<ArchiveScreen>(),[error,setError]=useState(false),[attempt,retry]=useState(0);
 const live=useRef({languageMode,palette,paused,getSfxLevel,audioScope,onPlayable,onTrialEnd,onScore});live.current={languageMode,palette,paused,getSfxLevel,audioScope,onPlayable,onTrialEnd,onScore};
 const audioActivate=()=>{
  if(!(live.current.getSfxLevel?.()??0))return;
  try{sound.current??=new AudioContext();if(sound.current.state==='suspended')void sound.current.resume().catch(()=>{});}catch{}
 };
 const bits=()=>{let bit=0;held.current.forEach(v=>{bit|=v;});return bit;};
 function setBit(id:string,bit:number,down:boolean){
  if(down&&(!core.current||live.current.paused||ended.current))return;
  if(down)audioActivate();
  const old=bits();if(down)held.current.set(id,bit);else held.current.delete(id);
  const next=bits();if(next!==old){if(masks.current.length>=48)masks.current=[old];masks.current.push(next);}
 }
 function clearInput(){held.current.clear();masks.current=[];core.current?.ed_release();}
 useEffect(()=>{
  const stop=new AbortController();let raf=0,last=0,budget=0,key='',look='',ready=false,oldPhase=-1,waitPad=false,wasPaused=false,progress=1,lastKeys=0,lastDoors=0,lastNotes=0,lastBlocked=0;
  clearInput();ended.current=false;setError(false);setScreen(undefined);
  const blur=()=>{clearInput();last=budget=0;waitPad=true;};
  window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  function frame(c:ArchiveCore,now:number){
   if(stop.signal.aborted)return;
   if(document.hidden){blur();raf=requestAnimationFrame(t=>frame(c,t));return;}
   const opts=live.current;
   if(opts.paused){if(!wasPaused)clearInput();budget=0;waitPad=true;}
   else if(last&&!ended.current)budget+=Math.min(now-last,70);
   wasPaused=opts.paused;last=now;
   while(budget>=1000/60&&!ended.current){
    const pad=padMask();if(!pad)waitPad=false;
    c.ed_tick((masks.current.shift()??bits())|(waitPad?0:pad));budget-=1000/60;
    const phase=c.ed_read(0);
    if(!ready&&c.ed_read(11)){ready=true;opts.onPlayable?.();}
    const keys=c.ed_read(6)+c.ed_read(7),doors=c.ed_read(8)+c.ed_read(9),notes=c.ed_read(10),blocked=c.ed_read(14),ac=sound.current;
    if(ac){
     const level=opts.getSfxLevel?.()??0;
     if(keys>lastKeys)archiveCue(ac,'key',level,opts.audioScope);
     if(doors>lastDoors)archiveCue(ac,'door',level,opts.audioScope);
     if(notes>lastNotes)archiveCue(ac,'note',level,opts.audioScope);
     if(blocked>lastBlocked)archiveCue(ac,'blocked',level,opts.audioScope);
     if(phase===P.Clear&&phase!==oldPhase)archiveCue(ac,'finish',level,opts.audioScope);
    }
    lastKeys=keys;lastDoors=doors;lastNotes=notes;lastBlocked=blocked;
    if(phase===P.Clear&&phase!==oldPhase){
     const result=readArchive(c),points=100*(result.stage+1)+30*result.notes+20*(result.ordinaryOpened+result.exitOpened);
     if(trial){ended.current=true;opts.onScore?.(points);opts.onTrialEnd?.(true);}
     else {
      if(result.open>progress){progress=result.open;try{localStorage.setItem(SAVE,String(progress));}catch{}}
      opts.onScore?.(points);
     }
    }else if(trial&&phase===P.Time&&!hostOwnsDeadline&&phase!==oldPhase){ended.current=true;opts.onTrialEnd?.(false);}
    oldPhase=phase;
   }
   const r=c.ed_read;
   const k=[...Array.from({length:21},(_,n)=>n===12?0:r(n)),Math.floor(r(12)/4),...Array.from({length:91},(_,n)=>r(n+40))].join(':');
   const visual=k+':'+opts.languageMode+':'+opts.palette;
   if(look!==visual||key!==k){
    const s=readArchive(c);
    if(key!==k){key=k;setScreen(s);}
    const ctx=canvas.current?.getContext('2d');if(ctx){look=visual;renderArchive(ctx,s,opts.palette,opts.languageMode!=='ENGLISH');}
   }
   raf=requestAnimationFrame(t=>frame(c,t));
  }
  void loadArchive(coreUrl??url('core.wasm'),stop.signal).then(c=>{
   if(stop.signal.aborted)return;
   if(!trial)try{const n=Number(localStorage.getItem(SAVE));if(Number.isInteger(n)&&n>=1&&n<=8)progress=n;}catch{}
   core.current=c;c.ed_reset(progress,trial?1:0,hostOwnsDeadline?1:0);
   if(root.current?.contains(document.activeElement)!==true)focusPocketCabinet(root.current);
   raf=requestAnimationFrame(t=>frame(c,t));
  }).catch(()=>{if(!stop.signal.aborted)setError(true);});
  return ()=>{
   stop.abort();cancelAnimationFrame(raf);clearInput();core.current=null;
   if(sound.current){const ac=sound.current;sound.current=null;void ac.close().catch(()=>{});}
   window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',blur);
  };
 },[attempt,coreUrl,trial,hostOwnsDeadline]);
 const tr=(s:Parameters<typeof gameText>[1])=>gameText(languageMode,s);
 const keyboard=(e:KeyboardEvent<HTMLElement>,down:boolean)=>{
  if(e.altKey||e.ctrlKey||e.metaKey||(e.key==='Enter'&&e.target instanceof HTMLButtonElement))return;
  const bit=KEY[e.key.length===1?e.key.toLowerCase():e.key];if(!bit)return;
  e.preventDefault();if(!down||!e.repeat)setBit('k'+e.code,bit,down);
 };
 const pointer=(e:PointerEvent<HTMLButtonElement>,bit:number,down:boolean)=>{
  if(down){if(e.button!==0||paused||ended.current)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);}
  pointerClick.current={bit,at:performance.now()};setBit('p'+e.pointerId,bit,down);
  if(!down)audioActivate();
 };
 const button=(bit:number,label:string,content?:ReactNode)=><button key={bit} type="button" aria-label={label}
  className="arduboy-control" disabled={!screen} aria-disabled={paused||ended.current||undefined} data-ed-control={bit}
  onPointerDown={e=>pointer(e,bit,true)} onPointerUp={e=>pointer(e,bit,false)}
  onPointerCancel={e=>setBit('p'+e.pointerId,bit,false)} onLostPointerCapture={e=>setBit('p'+e.pointerId,bit,false)}
  onClick={e=>{const recent=pointerClick.current;if(e.detail===0&&!(recent?.bit===bit&&performance.now()-recent.at<300)){
    setBit('assist'+bit,bit,true);setBit('assist'+bit,bit,false);
  }}}>{content}</button>;
 const directions=[button(4,tr(T.up)),button(1,tr(T.left)),button(8,tr(T.down)),button(2,tr(T.right))],actions=[button(16,'A','A'),button(32,'B','B')];

 const hint=error?T.error:!screen?T.loading:screen.phase===P.Title?T.start:screen.phase===P.Shelf?T.shelf:screen.phase===P.Pause?T.pause:
  screen.phase===P.Clear?(trial?T.trial:T.clear):screen.phase===P.Finish?T.end:screen.phase===P.Time?T.time:
  T.play;
 return <section className="escaper-droid-mirror-archive arduboy-device" ref={root} tabIndex={0} lang={languageMode==='ENGLISH'?'en':'ja'}
  aria-label={tr(T.title)} data-ed-phase={screen?.phase} data-ed-stage={screen?.stage} data-ed-selected={screen?.selected} data-ed-unlocked={screen?.open}
  data-ed-x={screen?.x} data-ed-y={screen?.y} data-ed-width={screen?.width} data-ed-height={screen?.height} data-ed-frame={screen?.frame}
  data-ed-ordinary={screen?.ordinary} data-ed-exit-key={screen?.exitKey} data-ed-ordinary-opened={screen?.ordinaryOpened} data-ed-exit-opened={screen?.exitOpened}
  data-ed-moves={screen?.moves} data-ed-blocked={screen?.blocked} data-ed-inspection={screen?.inspection} data-ed-restarts={screen?.restarts}
  data-ed-feedback={screen?.feedback} data-ed-notes={screen?.notes} data-ed-grid={screen?.grid.join('/')}
  data-ed-qualified={screen?.qualified||undefined}
  data-ed-embedded={embedded||undefined} onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)}
  onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clearInput();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{tr(T.back)}</button>}<h1>{tr(T.title)}</h1></header>}
  <figure>
   <PocketDeviceFrame directions={directions} actions={actions} native compact={embedded} controlsLabel={tr(T.controls)}
    lcd={<canvas width={128} height={64} ref={canvas} aria-label={tr(T.lcd)}/>}/>
   <figcaption aria-live="polite">{tr(hint)}{error&&!embedded&&<button type="button" onClick={()=>retry(i=>i+1)}>{tr(T.retry)}</button>}</figcaption>
  </figure>
  {!embedded&&<footer><span>{tr(T.original)} Escaper Droid © TEAM a.r.g. ·
   {' '}<a href={url('COPYING.txt')} target="_blank" rel="noopener noreferrer">MIT</a> ·
   {' '}<a href={url('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{tr(T.source)}</a> ·
   {' '}<a href={url('BUILD.txt')} target="_blank" rel="noopener noreferrer">{tr(T.build)}</a> ·
   {' '}<a href={SOURCE} target="_blank" rel="noopener noreferrer">C++</a></span></footer>}
 </section>;
}
export default EscaperDroidPilot;
