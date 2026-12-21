import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {gameText} from '../../copy';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {usePocketNativeAudio} from '../nativeAudio';
import {getLibrary,loadLibrary,ROOMS,type LibraryInk,type LibraryCore} from './libraryCore';
import {drawLibrary,type LibraryScene} from './libraryVisual';
import {LibraryChime} from './libraryChime';
import './library.css';

const T={
 title:['図書室の返却便','After-School Library Relay','としょしつの へんきゃくびん'],
 cover:['放課後の図書係。形の合う返却先へ本を届けよう。Aではじめる。','The after-school library shift. Bring each book to its matching desk. A starts.','ほうかごの としょがかり。かたちの あう ばしょへ ほんを とどけよう。Aで はじめる。'],
 select:['十字で部屋を選ぶ。Aで出発、Bで戻る。','Choose a room. A starts, B returns.','じゅうじで へやを えらぶ。Aで すすむ、Bで もどる。'],
 run:['十字で移動。Aで本を取り、同じ形の返却台でA。元の棚ではBで本を戻せます。','D-pad moves. A takes or delivers a book at the same-shaped desk. B returns a held book at its own shelf.','じゅうじで いどう。Aで ほんを とり、おなじ かたちの だいで A。もとの たなでは Bで もどせるよ。'],
 clear:['配達完了。Aで次の部屋、Bで部屋を選ぶ。','Delivery complete. A continues; B selects a room.','はいそう かんりょう。Aで つぎの へや、Bで へやを えらぶ。'],
 loss:['歩数を使い切りました。Aで部屋を選ぶ、Bで再挑戦。','No steps left. A selects a room; B retries.','もう あるけないよ。Aで へやを えらぶ、Bで もういちど。'],
 trialClear:['2冊とも返却しました！','Both books returned!','2さつとも かえしたよ！'],
 trialSteps:['歩数を使い切りました。','No steps left.','もう あるけないよ。'],
 trialTime:['時間切れです。','Time is up.','じかんぎれ。'],
 end:['8部屋すべての返却を完了しました。','All eight rooms delivered.','8つの へやに ほんを とどけたよ。'],
 pause:['一時停止。メニューで再開。','Paused. Menu resumes.','おやすみちゅう。メニューで さいかい。'],
 wait:['図書室を読み込み中…','Opening the library…','としょしつを よみこみちゅう…'],
 error:['図書室を開けませんでした。','The library could not open.','としょしつを ひらけなかった。'],
 retry:['再読み込み','Retry','よみなおす'],
 screen:['図書室、運んだ本と残り歩数','Library aisles, books and remaining steps','としょしつ、はこんだ ほんと のこりの あしあと'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],
 menu:['メニュー','Menu','メニュー'],back:['戻る','Back','もどる'],source:['出典','Source','しゅってん'],build:['ビルド手順','Build','ビルドの てじゅん'],
} as const;
const titles=[
 ['吹き抜けの玄関','Atrium','ふきぬけの げんかん'],['読書のすみか','Reading Corners','どくしょの すみか'],
 ['理科の資料室','Science Wing','りかの しりょうしつ'],['渡り廊下の棚','Bridge Shelf','わたりろうかの たな'],
 ['夕暮れの本棚','Evening Stacks','ゆうぐれの ほんだな'],['三つの書庫','Three Vaults','みっつの しょこ'],
 ['小さな返却台','Capacity Desk','ちいさな へんきゃくだい'],['最後のチャイム','Last Bell','さいごの チャイム'],
] as const;
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
const KEY:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':B,Escape:MENU,p:MENU};
export const LIBRARY_SAVE='learning-rogue:library-book-relay:v1';
const asset=(name:string)=>new URL('arcade/library-book-relay/'+name,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
export type LibrarySlots={lcd:ReactNode;directions:readonly [ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;compact:boolean;native:true;};
type Props={languageMode?:LanguageMode;palette?:LibraryInk;coreUrl?:string;embedded?:boolean;paused?:boolean;renderDevice?:(s:LibrarySlots)=>ReactNode;
 hostOwnsDeadline?:boolean;untimedTrial?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(wins:boolean)=>void;onScore?:(score:number)=>void;onBack?:()=>void;};
type View={scene:LibraryScene;stage:number;phase:number;pause:boolean};
const INIT:View={scene:'cover',stage:0,phase:0,pause:false};
function gamepad(){
 try{
  const g=Array.from(navigator.getGamepads?.()??[]).find(p=>p?.connected);if(!g)return 0;
  return (g.buttons[14]?.pressed||(g.axes[0]??0)<-.4?L:0)|(g.buttons[15]?.pressed||(g.axes[0]??0)>.4?R:0)|
   (g.buttons[12]?.pressed||(g.axes[1]??0)<-.4?U:0)|(g.buttons[13]?.pressed||(g.axes[1]??0)>.4?D:0)|
   (g.buttons[0]?.pressed?A:0)|(g.buttons[1]?.pressed?B:0)|(g.buttons[9]?.pressed?MENU:0);
 }catch{return 0;}
}
export function LibraryBookRelay({languageMode='JAPANESE',palette='original',coreUrl,embedded=false,paused=false,renderDevice,hostOwnsDeadline=false,untimedTrial=false,getSfxLevel,onBack,onPlayable,onTrialEnd,onScore}:Props){
 const trial=embedded&&!!onTrialEnd,root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null);
 const mode=useRef({languageMode,palette,paused,hostOwnsDeadline,getSfxLevel,onPlayable,onTrialEnd,onScore});
 mode.current={languageMode,palette,paused,hostOwnsDeadline,getSfxLevel,onPlayable,onTrialEnd,onScore};
 const input=useRef({keys:new Map<string,number>(),pointers:new Map<number,number>(),pulse:0,cancel:false});
 const audio=useRef<LibraryChime|null>(null),scope=usePocketNativeAudio(),live=useRef(false),lastTouch=useRef(-500);
 const wakeEffects=()=>{audio.current??=new LibraryChime(scope);audio.current.activate();};
 const [view,setView]=useState<View>(INIT),[loading,setLoading]=useState(true),[error,setError]=useState(false),[retry,setRetry]=useState(0);
 const flush=(cancel=true)=>{input.current.keys.clear();input.current.pointers.clear();input.current.pulse=0;input.current.cancel=cancel;};
 useEffect(()=>()=>{audio.current?.dispose();audio.current=null;},[scope]);
 useEffect(()=>{
  let raf=0,last=0,bank=0,releasePad=true,prev=0,pause=false,scene:LibraryScene=trial?'aisles':'cover',stage=0,unlocked=1,best=0;
  let qualified=false,ended=false,event=0,viewSig='',drawSig='',core:LibraryCore|undefined;
  const abort=new AbortController();
  live.current=false;flush(false);setLoading(true);setError(false);setView(INIT);
  function reset(){flush(false);core?.ll_cancel();last=bank=prev=0;releasePad=true;}
  window.addEventListener('blur',reset);document.addEventListener('visibilitychange',reset);
  const start=(w:LibraryCore)=>{scene='aisles';pause=false;event=0;w.ll_start(stage,trial?(untimedTrial?2:1):0);flush(false);};
  function frame(w:LibraryCore,ms:number){
   if(abort.signal.aborted)return;
   const m=mode.current,clock=Math.floor(ms/110),inp=input.current;
   if(document.hidden||m.paused)reset();else if(!ended){
    if(inp.cancel){w.ll_cancel();inp.cancel=false;prev=0;}
    if(last)bank+=Math.min(132,ms-last);last=ms;
    while(bank>=1000/30){
     bank-=1000/30;
     const pad=gamepad();if(!pad)releasePad=false;
     const now=[...inp.keys.values(),...inp.pointers.values(),inp.pulse,releasePad?0:pad].reduce((v,i)=>v|i,0);
     const fresh=(now&~prev)|inp.pulse;prev=now;inp.pulse=0;
     if(scene==='cover'){if(fresh&(A|B))scene='select';}
     else if(scene==='select'){
      if(fresh&(L|U))stage=Math.max(0,stage-1);else if(fresh&(R|D))stage=Math.min(unlocked-1,stage+1);
      else if(fresh&A)start(w);else if(fresh&B)scene='cover';
     }else if(scene==='end'){if(fresh&(A|B))scene='select';}
     else if(w.ll_get(0)===0){
      if((fresh&MENU)&&!trial){pause=!pause;w.ll_cancel();flush(false);releasePad=true;continue;}
      if(!pause)w.ll_tick((now&15)|(fresh&48));
      if(event!==w.ll_get(14)){event=w.ll_get(14);audio.current?.effect(w.ll_get(15));}
      if(trial&&w.ll_get(5)>0&&!qualified){qualified=true;m.onPlayable?.();}
      const phase=w.ll_get(0);
      if(phase){
       const win=phase===1,score=w.ll_get(13);
       if(trial){ended=true;if(win)m.onScore?.(score);if(win||phase===2||!m.hostOwnsDeadline)m.onTrialEnd?.(win);break;}
       if(win){
        best=Math.max(best,score);unlocked=Math.min(ROOMS,Math.max(unlocked,stage+2));
        try{localStorage.setItem(LIBRARY_SAVE,JSON.stringify({best,unlocked}));}catch{/* current session remains playable */}
        m.onScore?.(score);
       }
      }
     }else if(w.ll_get(0)===1){
      if(fresh&A){if(stage===ROOMS-1)scene='end';else{++stage;start(w);}}
      else if(fresh&B)scene='select';
     }else if(fresh&A)scene='select';else if(fresh&B)start(w);
    }
   }
   const phase=scene==='aisles'?w.ll_get(0):0;
   const sig=[scene,stage,phase,+pause].join('/');
   if(sig!==viewSig){viewSig=sig;setView({scene,stage,phase,pause});}
   const stamp=[sig,m.languageMode,m.palette,scene==='aisles'?w.ll_get(1):clock,w.ll_get(14),unlocked].join('/');
   if(stamp!==drawSig){
    drawSig=stamp;const ctx=lcd.current?.getContext('2d'),s=scene==='aisles'?getLibrary(w):undefined;
    if(ctx)drawLibrary(ctx,scene,s,stage,unlocked,pause,m.palette,m.languageMode!=='ENGLISH',clock);
    const names=['phase','tick','x','y','cargo','done','goal','steps','capacity','moves','pickups','denied','walls','score','event','note','trial','limit','returned','tile'];
    const attrs:Record<string,string|number|undefined>={scene,stage,pause:+pause,unlocked,tiles:s?.tiles};
    names.forEach((name,i)=>attrs[name]=s?.a[i]);
    for(const [n,v] of Object.entries(attrs)){
     const key='data-ll-'+n;
     if(v===undefined)root.current?.removeAttribute(key);else if(root.current?.getAttribute(key)!==String(v))root.current?.setAttribute(key,String(v));
    }
   }
   raf=requestAnimationFrame(t=>frame(w,t));
  }
  void loadLibrary(coreUrl??asset('core.wasm'),abort.signal).then(w=>{
   if(abort.signal.aborted)return;core=w;
   if(trial)start(w);else try{
    const saved=JSON.parse(localStorage.getItem(LIBRARY_SAVE)??'{}');
    if(Number.isInteger(saved.unlocked)&&saved.unlocked>=1&&saved.unlocked<=ROOMS)unlocked=saved.unlocked;
    if(Number.isSafeInteger(saved.best)&&saved.best>=0)best=saved.best;
   }catch{/* first visit */}
   live.current=true;setLoading(false);if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);
   raf=requestAnimationFrame(t=>frame(w,t));
  }).catch(()=>{if(!abort.signal.aborted){setLoading(false);setError(true);}});
  return()=>{abort.abort();cancelAnimationFrame(raf);live.current=false;reset();window.removeEventListener('blur',reset);document.removeEventListener('visibilitychange',reset);};
 },[untimedTrial,scope,coreUrl,retry,trial]);
 const t=(v:Parameters<typeof gameText>[1])=>gameText(languageMode,v);
 const press=(e:KeyboardEvent<HTMLElement>,down:boolean)=>{
  const n=KEY[e.key.length===1?e.key.toLowerCase():e.key];
  if(!n||e.metaKey||e.ctrlKey||e.altKey||((e.key==='Enter'||e.key===' ')&&e.target instanceof HTMLButtonElement)||embedded&&n===MENU)return;
  e.preventDefault();if(!down){input.current.keys.delete(e.code);return;}if(!live.current||paused||e.repeat)return;
  wakeEffects();input.current.keys.set(e.code,n);input.current.pulse|=n;
 };
 const down=(e:PointerEvent<HTMLButtonElement>,n:number)=>{
  if(!live.current||paused||e.button!==0)return;
  e.preventDefault();wakeEffects();e.currentTarget.setPointerCapture(e.pointerId);lastTouch.current=performance.now();
  input.current.pointers.set(e.pointerId,n);input.current.pulse|=n;
 };
 const up=(e:PointerEvent<HTMLButtonElement>,cancel=false)=>{
  const held=input.current.pointers.get(e.pointerId);
  input.current.pointers.delete(e.pointerId);
  if(cancel&&held!==undefined&&![...input.current.keys.values(),...input.current.pointers.values()].includes(held))input.current.pulse&=~held;
 };
 const button=(n:number,label:string)=><button key={n} type="button" className={n===MENU?'arduboy-case-reset':'arduboy-control'} aria-label={label}
  data-ll-control={n} disabled={loading||error||paused} onPointerDown={e=>down(e,n)} onPointerUp={e=>up(e)}
  onPointerCancel={e=>up(e,true)} onLostPointerCapture={e=>up(e,true)}
  onClick={e=>{if(!e.detail&&!paused&&live.current&&performance.now()-lastTouch.current>375){wakeEffects();input.current.pulse|=n;}}}>{n>=A?label:null}</button>;
 const caption=error?T.error:loading?T.wait:view.scene==='cover'?T.cover:view.scene==='select'?T.select:view.scene==='end'?T.end:
  view.pause?T.pause:view.phase===1?(embedded?T.trialClear:T.clear):view.phase>=2?(embedded?(view.phase===2?T.trialSteps:T.trialTime):T.loss):T.run;
 const slots:LibrarySlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t(T.screen)}/>,
  directions:[button(U,t(T.up)),button(L,t(T.left)),button(D,t(T.down)),button(R,t(T.right))],actions:[button(A,'A'),button(B,'B')],
  menu:!embedded&&view.scene==='aisles'&&!view.phase?button(MENU,t(T.menu)):undefined,native:true,compact:embedded};
 return <section className="library-book-relay arduboy-device" tabIndex={0} ref={root} lang={languageMode==='ENGLISH'?'en':'ja'}
  aria-label={t(T.title)} onKeyDown={e=>press(e,true)} onKeyUp={e=>press(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))flush();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t(T.back)}</button>}<h1>{t(T.title)}</h1></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}
   <figcaption>{view.scene==='select'&&!loading&&!error&&<strong>{t(titles[view.stage])} · </strong>}{t(caption)}</figcaption></figure>
  {error&&<button type="button" onClick={()=>setRetry(v=>v+1)}>{t(T.retry)}</button>}
  {!embedded&&<footer>Forest Trader · Brian Smith ©2021 · <a href={asset('COPYING.txt')} target="_blank" rel="noopener noreferrer">MIT</a>{' · '}
   <a href={asset('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{t(T.source)}</a>{' · '}
   <a href={asset('BUILD.txt')} target="_blank" rel="noopener noreferrer">{t(T.build)}</a></footer>}
 </section>;
}
export default LibraryBookRelay;
