import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {gameText} from '../../copy';
import {snapshot,loadArchive,ARCHIVE_LEVELS,type ArchiveInk,type ArchiveCore} from './archiveCore';
import {drawArchive,type ArchiveScene} from './archiveVisual';
import {ArchiveSound} from './archiveSound';
import {usePocketNativeAudio} from '../nativeAudio';
import {focusPocketCabinet} from '../focusPocketCabinet';
import './archive.css';

const T={
 title:['カタコンベ','Catacombs of the Damned','カタコンベ'],
 edition:['学ロ・化石書庫','Learning Rogue: Archive Trace','がくロ・ほねの しょこ'],
 cover:['閉じた標本室を探索して、なくした化石を持ち帰ろう。Aで開始。','Search a quiet archive for missing fossils. Press A.','なくした かせきを さがそう。Aで はじめる。'],
 select:['十字キーで書庫を選び、Aで入る。Bでタイトルへ。','Choose a gallery with the D-pad. A enters, B goes back.','じゅうじキーで しょこを えらぶ。Aで はいる。Bで もどる。'],
 dive:['十字キーで探索。行き止まりの化石の上でAを押して発掘。Bで歩いた地図を確認。すべて発掘したら出口へ。','Explore with the D-pad. Stand on a fossil in an alcove and dig with A. B opens your survey map. Find every fossil then reach the exit.','じゅうじキーで たんさく。かせきの うえで Aを おして ほる。Bで ちず。ぜんぶ みつけたら でぐちへ。'],
 shortClear:["標本をすべて回収しました。","All specimens cataloged.","かせきを ぜんぶ みつけた。"],
 clear:['標本をすべて回収しました。Aで次の書庫、Bで選択。','All specimens cataloged. A continues, B selects.','かせきを ぜんぶ みつけた。Aで つぎへ。Bで えらぶ。'],
 shortLoss:["時間切れ。","Time is up.","じかん おわり。"],
 lose:['時間切れ。Aで選択、Bでもう一度。','Time is up. A selects; B retries.','じかん おわり。Aで えらぶ。Bで もういちど。'],
 end:['8か所の化石書庫をすべて探索しました！','All eight galleries cataloged!','8つの しょこを クリアした！'],
 wait:['書庫を読み込み中…','Loading the archive…','しょこを よみこみちゅう…'],
 error:['書庫を読み込めませんでした。','Could not load the archive.','しょこを よみこめなかった。'],
 pause:['一時停止中。メニューで再開。','Paused. Menu resumes.','おやすみちゅう。メニューで さいかい。'],
 display:['化石書庫の見取り図、採集数、残り時間','Archive overhead view, fossil count, time remaining','しょこの ちずと かせきの かず、のこり じかん'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],menu:['メニュー','Menu','メニュー'],back:['戻る','Back','もどる'],
 music:['音楽','Music','おんがく'],source:['出典','Source notice','しゅってん'],build:['ビルド手順','Build instructions','ビルドの てじゅん'],
 rules:['原作コード','Original rules','げんさく コード'],retry:['読み直す','Retry','よみなおす'],
} as const;
const dives=[
 ['階段下の整理棚','Understairs Catalog','かいだんしたの たな'],['翡翠の化石室','Jade Collection','ひすいの かせきしつ'],
 ['古地図の廊下','Old Map Gallery','こちずの ろうか'],['夜明けの収蔵庫','Dawn Repository','よあけの しゅうぞうこ'],
 ['波紋の標本室','Ripple Cabinet','はもんの ひょうほんしつ'],['雨音の書架','Rainlit Bookshelves','あまおとの しょか'],
 ['白亜の収集室','Chalk Collection','はくあの しゅうしゅうしつ'],['背表紙の大広間','Hall of Spines','せびょうしの ひろま'],
] as const;
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
const KEY:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':B,Escape:MENU,p:MENU};
const SAVE='learning-rogue:catacomb-archive:v1';
const asset=(name:string)=>new URL('arcade/catacomb-archive/'+name,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
const original='https://github.com/jhhoward/Arduboy3D/blob/929db9f3429cc20a318934099d992f1219a081bd/Source/Arduboy3D/MapGenerator.cpp#L592-L604';
export type ArchiveSlots={lcd:ReactNode;directions:readonly [ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;compact:boolean;native:true;};
type Props={languageMode?:LanguageMode;palette?:ArchiveInk;coreUrl?:string;embedded?:boolean;paused?:boolean;renderDevice?:(s:ArchiveSlots)=>ReactNode;
 hostOwnsDeadline?:boolean;untimedTrial?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(wins:boolean)=>void;onScore?:(score:number)=>void;onBack?:()=>void;};
type View={scene:ArchiveScene;stage:number;phase:number;pause:boolean;};
const INIT:View={scene:'cover',stage:0,phase:0,pause:false};
function gamepad(){
 try{
  const g=Array.from(navigator.getGamepads?.()??[]).find(g=>g?.connected);if(!g)return 0;
  return (g.buttons[14]?.pressed||(g.axes[0]??0)<-.4?L:0)|(g.buttons[15]?.pressed||(g.axes[0]??0)>.4?R:0)|
   (g.buttons[12]?.pressed||(g.axes[1]??0)<-.4?U:0)|(g.buttons[13]?.pressed||(g.axes[1]??0)>.4?D:0)|
   (g.buttons[0]?.pressed?A:0)|(g.buttons[1]?.pressed?B:0)|(g.buttons[9]?.pressed?MENU:0);
 } catch{return 0;}
}
export function CatacombArchive({languageMode='JAPANESE',palette='original',coreUrl,embedded=false,paused=false,renderDevice,hostOwnsDeadline=false,untimedTrial=false,getSfxLevel,onBack,onPlayable,onTrialEnd,onScore}:Props){
 const trial=embedded&&!!onTrialEnd,root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null);
 const mode=useRef({languageMode,palette,paused,hostOwnsDeadline,getSfxLevel,onPlayable,onTrialEnd,onScore});mode.current={languageMode,palette,paused,hostOwnsDeadline,getSfxLevel,onPlayable,onTrialEnd,onScore};
 const input=useRef({keys:new Map<string,number>(),pointers:new Map<number,number>(),pulse:0,cancel:false});
 const audio=useRef<ArchiveSound|null>(null),audioScope=usePocketNativeAudio(),live=useRef(false),lastTouch=useRef(-500);
 const wakeEffects=()=>{if(audioScope&&(mode.current.getSfxLevel?.()??0)>0){audio.current??=new ArchiveSound(audioScope);audio.current.activateEffects();}};
 const [view,setView]=useState<View>(INIT),[loading,setLoading]=useState(true),[error,setError]=useState(false),[retry,setRetry]=useState(0),[music,setMusic]=useState(false);
 const flush=(cancel=true)=>{input.current.keys.clear();input.current.pointers.clear();input.current.pulse=0;input.current.cancel=cancel;};
 useEffect(()=>()=>{audio.current?.dispose();audio.current=null;},[]);
 useEffect(()=>{if(embedded||paused||view.pause||!music)audio.current?.pause();else void audio.current?.resume();},[embedded,paused,view.pause,music]);
 useEffect(()=>{
  let raf=0,ms0=0,bank=0,releasePad=true,prev=0,pause=false,scene:ArchiveScene=trial?'gallery':'cover',stage=0,unlocked=1,best=0;
  let reported=false,ended=false,event=0,viewSig='',drawSig='',core:ArchiveCore|undefined;
  const abort=new AbortController();
  live.current=false;flush(false);setLoading(true);setError(false);setView(INIT);
  function clear(){flush(false);core?.ca_cancel();ms0=bank=prev=0;releasePad=true;}
  function visible(){clear();if(document.hidden)audio.current?.pause();else if(!pause&&!mode.current.paused)void audio.current?.resume();}
  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',visible);
  const start=(w:ArchiveCore)=>{scene='gallery';pause=false;event=0;w.ca_begin(stage,trial&&untimedTrial?2:Number(trial));flush(false);};
  function loop(w:ArchiveCore,ms:number){
   if(abort.signal.aborted)return;
   const m=mode.current,clock=Math.floor(ms/90),d=input.current;
   if(document.hidden||m.paused){clear();}else if(!ended){
    if(d.cancel){w.ca_cancel();d.cancel=false;prev=0;}
    if(ms0)bank+=Math.min(132,ms-ms0);ms0=ms;
    while(bank>=1000/30){
     bank-=1000/30;
     const gp=gamepad();if(!gp)releasePad=false;
     const now=[...d.keys.values(),...d.pointers.values(),d.pulse,releasePad?0:gp].reduce((v,p)=>v|p,0);
     const fresh=(now&~prev)|d.pulse;prev=now;d.pulse=0;
     if(scene==='cover'){if(fresh&(A|B))scene='select';}
     else if(scene==='select'){
      if(fresh&(L|U))stage=Math.max(0,stage-1);else if(fresh&(R|D))stage=Math.min(unlocked-1,stage+1);
      else if(fresh&A)start(w);else if(fresh&B)scene='cover';
     }else if(scene==='end'){if(fresh&(A|B))scene='select';}
     else if(w.ca_get(0)===0){
      if((fresh&MENU)&&!trial){pause=!pause;w.ca_cancel();flush(false);releasePad=true;continue;}
      if(!pause)w.ca_tick(now&63);
      if(event!==w.ca_get(9)){event=w.ca_get(9);if(!audioScope||(m.getSfxLevel?.()??0)>0)audio.current?.effect(w.ca_get(11));}
      if(w.ca_get(6)>0&&!reported){reported=true;m.onPlayable?.();}
      const state=w.ca_get(0);
      if(state){
       const win=state===1,score=w.ca_get(12);
       if(trial){
        ended=true;
        if(win)m.onScore?.(score);
        // A future host can own timeout so the summary reads consistently.
        if(!m.hostOwnsDeadline||win)m.onTrialEnd?.(win);
       }
       else if(win){best=Math.max(best,score);unlocked=Math.min(ARCHIVE_LEVELS,Math.max(unlocked,stage+2));
        try{localStorage.setItem(SAVE,JSON.stringify({best,unlocked}));}catch{/* session only */}
        m.onScore?.(score);
       }
      }
     }else if(w.ca_get(0)===1){
      if(fresh&A){if(stage===ARCHIVE_LEVELS-1)scene='end';else{++stage;start(w);}}
      else if(fresh&B)scene='select';
     }else if(fresh&A)scene='select';else if(fresh&B)start(w);
    }
   }
   const phase=scene==='gallery'?w.ca_get(0):0;
   const signature=[scene,stage,phase,+pause].join('/');
   if(signature!==viewSig){viewSig=signature;setView({scene,stage,phase,pause});}
   const stamp=[signature,m.languageMode,m.palette,scene==='gallery'?w.ca_get(1):clock,w.ca_get(9),unlocked].join('/');
   if(stamp!==drawSig){
    drawSig=stamp;const ctx=lcd.current?.getContext('2d');const s=scene==='gallery'?snapshot(w):undefined;
    if(ctx)drawArchive(ctx,scene,s,stage,unlocked,pause,m.palette,m.languageMode!=='ENGLISH',clock);
    const names=['phase','tick','x','y','steps','bumps','taken','misses','clue','event','flash','note','score','wanted','count','level','trial','map','attempts','blocked','seen','facing','limit'];
    const attributes:Record<string,string|number|undefined>={scene,stage,pause:+pause,unlocked,grid:s?.grid.join('/'),finds:s?.finds.map(g=>g.join(':')).join(';')};
    names.forEach((n,i)=>{attributes[n]=s?.a[i];});
    for(const [name,v] of Object.entries(attributes)){const key='data-archive-'+name;
     if(v===undefined)root.current?.removeAttribute(key);else if(root.current?.getAttribute(key)!==String(v))root.current?.setAttribute(key,String(v));
    }
   }
   raf=requestAnimationFrame(t=>loop(w,t));
  }
  void loadArchive(coreUrl??asset('core.wasm'),abort.signal).then(w=>{
   if(abort.signal.aborted)return;core=w;
   if(trial)start(w);else try{
    const save=JSON.parse(localStorage.getItem(SAVE)??'{}');
    if(Number.isInteger(save.unlocked)&&save.unlocked>=1&&save.unlocked<=ARCHIVE_LEVELS)unlocked=save.unlocked;
    if(Number.isSafeInteger(save.best)&&save.best>=0)best=save.best;
   }catch{/* first play */}
   live.current=true;setLoading(false);if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);
   raf=requestAnimationFrame(t=>loop(w,t));
  }).catch(()=>{if(!abort.signal.aborted){setLoading(false);setError(true);}});
  return()=>{abort.abort();cancelAnimationFrame(raf);live.current=false;clear();window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',visible);};
 },[audioScope,coreUrl,retry,trial,untimedTrial]);

 const t=(v:Parameters<typeof gameText>[1])=>gameText(languageMode,v);
 const press=(e:KeyboardEvent<HTMLElement>,down:boolean)=>{
  const key=e.key.length===1?e.key.toLowerCase():e.key,n=KEY[key];
  if(!n||e.metaKey||e.ctrlKey||e.altKey||((e.key==='Enter'||e.key===' ')&&e.target instanceof HTMLButtonElement)||embedded&&n===MENU)return;
  e.preventDefault();if(!down){input.current.keys.delete(e.code);return;}
  if(!live.current||paused||e.repeat)return;
  wakeEffects();input.current.keys.set(e.code,n);input.current.pulse|=n;
 };
 const down=(e:PointerEvent<HTMLButtonElement>,n:number)=>{
  if(!live.current||paused||e.button!==0)return;
  e.preventDefault();wakeEffects();e.currentTarget.setPointerCapture(e.pointerId);lastTouch.current=performance.now();
  input.current.pointers.set(e.pointerId,n);input.current.pulse|=n;
 };
 const up=(e:PointerEvent<HTMLButtonElement>,cancel=false)=>{
  if(cancel&&input.current.pointers.get(e.pointerId)===B){
   input.current.cancel=true;input.current.pulse&=~B;
  }
  input.current.pointers.delete(e.pointerId);
 };
 const button=(n:number,label:string)=><button key={n} type="button" className={n===MENU?'arduboy-case-reset':'arduboy-control'} aria-label={label}
  data-archive-control={n} disabled={loading||error||paused} onPointerDown={e=>down(e,n)} onPointerUp={e=>up(e)}
  onPointerCancel={e=>up(e,true)} onLostPointerCapture={e=>up(e,true)}
  onClick={e=>{if(!e.detail&&!paused&&live.current&&performance.now()-lastTouch.current>375)input.current.pulse|=n;}}>{n>=A?label:null}</button>;
 const caption=error?T.error:loading?T.wait:view.scene==='cover'?T.cover:view.scene==='select'?T.select:view.scene==='end'?T.end:
  view.pause?T.pause:view.phase===1?(trial?T.shortClear:T.clear):view.phase===2?(trial?T.shortLoss:T.lose):T.dive;
 const slots:ArchiveSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t(T.display)}/>,
  directions:[button(U,t(T.up)),button(L,t(T.left)),button(D,t(T.down)),button(R,t(T.right))],actions:[button(A,'A'),button(B,'B')],
  menu:!embedded&&view.scene==='gallery'&&!view.phase?button(MENU,t(T.menu)):undefined,native:true,compact:embedded};
 return <section className="catacomb-archive arduboy-device" tabIndex={0} ref={root} lang={languageMode==='ENGLISH'?'en':'ja'}
  aria-label={t(T.title)} onKeyDown={e=>press(e,true)} onKeyUp={e=>press(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))flush();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t(T.back)}</button>}
   <h1>{t(T.title)}<small>{t(T.edition)}</small></h1>
   <button type="button" aria-pressed={music} onClick={()=>{audio.current??=new ArchiveSound(audioScope);void audio.current.set(!music).then(setMusic);}}>{t(T.music)}</button>
  </header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}
   <figcaption>{view.scene==='select'&&!loading&&!error&&<strong>{t(dives[view.stage])} · </strong>}{t(caption)}</figcaption></figure>
  {error&&<button type="button" onClick={()=>setRetry(v=>v+1)}>{t(T.retry)}</button>}
  {!embedded&&<footer>Catacombs of the Damned © James Howard (2019) · <a href={asset('COPYING.txt')} target="_blank" rel="noopener noreferrer">MIT</a>{' · '}
   <a href={asset('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{t(T.source)}</a>{' · '}
   <a href={original} target="_blank" rel="noopener noreferrer">{t(T.rules)}</a>{' · '}
   <a href={asset('BUILD.txt')} target="_blank" rel="noopener noreferrer">{t(T.build)}</a></footer>}
 </section>;
}
export default CatacombArchive;
