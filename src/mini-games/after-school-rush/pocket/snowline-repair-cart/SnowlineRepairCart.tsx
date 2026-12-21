import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {gameText} from '../../copy';
import {loadSnow,getSnow,ROUTES,type SnowInk,type SnowCore} from './cartCore';
import {drawSnow,type SnowScene} from './cartVisual';
import {SnowSound} from './cartSound';
import {usePocketNativeAudio} from '../nativeAudio';
import {focusPocketCabinet} from '../focusPocketCabinet';
import './cart.css';

const T={
 title:['ゆきの修理便','Snowline Repair Cart','ゆきの しゅうりびん'],
 cover:['雪道を走って工房を直そう。Aではじめる。','Take the cart across the snow and repair the workshops. A starts.','ゆきみちを はしって こうぼうを なおそう。Aで はじめる。'],
 select:['十字で地区を選び、Aで出発、Bで戻る。','Choose a district. A starts; B returns.','じゅうじで ちくを えらぶ。Aで すすむ、Bで もどる。'],
 run:['十字で部品を拾う。氷ではBを押しながら走る。修理台でA。','Drive to collect parts. Hold B on ice to brake. Press A at a bench.','じゅうじで ぶひんを ひろう。こおりでは Bを おしながら はしる。しゅうりだいで A。'],
 bench:['必要な形の部品を十字で選び、Aで取り付け、Bで閉じる。','Choose the matching part; A installs, B closes the bench.','ひつような かたちの ぶひんを えらぶ。Aで とりつけ、Bで とじる。'],
 clear:['修理できました。Aで次へ、Bで選び直す。','Restored! A continues, B chooses.','しゅうり できた。Aで つぎへ、Bで えらぶ。'],
 loss:['手袋を使い切りました。Aで選択、Bでもう一度。','No mittens left. A selects, B retries.','てぶくろが なくなった。Aで えらぶ、Bで もういちど。'],
 trialClear:['工房を2か所直しました！','Both workshops restored!','こうぼうを 2かしょ なおしたよ！'],
 trialSlip:['氷ですべって、手袋がなくなりました。','No mittens left after slipping.','こおりで すべって、てぶくろが なくなった。'],
 trialTime:['時間切れです。','Time is up.','じかんぎれ。'],
 end:['8地区すべての工房を直しました。','All eight districts restored.','8つの ちくの こうぼうを なおした。'],
 pause:['一時停止。メニューで再開。','Paused. Menu resumes.','おやすみちゅう。メニューで さいかい。'],
 wait:['雪道を読み込み中…','Loading the snow routes…','ゆきみちを よみこみちゅう…'],
 error:['雪道を読み込めませんでした。','The snow routes could not load.','ゆきみちを よみこめなかった。'],
 retry:['読み直す','Retry','よみなおす'],
 screen:['雪の作業場、修理した数と残り時間','Snow workshop, repair tally and time','ゆきの さぎょうば、しゅうりの かずと のこり じかん'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],
 menu:['メニュー','Menu','メニュー'],back:['戻る','Back','もどる'],music:['音楽','Music','おんがく'],
 source:['出典','Source','しゅってん'],build:['ビルド手順','Build','ビルドの てじゅん'],notice:['作者表記','Notice','さくしゃの おしらせ'],
} as const;
const routes=[
 ['朝の資材広場','Dawn Stockyard','あさの しざいひろば'],['雪の木工街','Snowmill Lane','ゆきの もっこうがい'],
 ['したたりの坂','Thawing Ridge','したたりの さか'],['風車の工房','Windwheel District','ふうしゃの こうぼう'],
 ['氷の駅裏','Frozen Depot','こおりの えきうら'],['街灯の横町','Lamplit Alley','がいとうの よこちょう'],
 ['検温塔','Thermometer Tower','けんおんとう'],['春待ちの広場','Thawbreak Plaza','はるまちの ひろば'],
] as const;
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
const KEY:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':B,Escape:MENU,p:MENU};
const SAVE='learning-rogue:snowline-repair-cart:v1';
const asset=(name:string)=>new URL('arcade/snowline-repair-cart/'+name,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
export type SnowSlots={lcd:ReactNode;directions:readonly [ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;compact:boolean;native:true;};
type Props={languageMode?:LanguageMode;palette?:SnowInk;coreUrl?:string;embedded?:boolean;paused?:boolean;renderDevice?:(s:SnowSlots)=>ReactNode;
 hostOwnsDeadline?:boolean;untimedTrial?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(wins:boolean)=>void;onScore?:(score:number)=>void;onBack?:()=>void;};
type View={scene:SnowScene;stage:number;phase:number;pause:boolean;bench:boolean;};
const INIT:View={scene:'cover',stage:0,phase:0,pause:false,bench:false};
function gamepad(){
 try{
  const g=Array.from(navigator.getGamepads?.()??[]).find(g=>g?.connected);if(!g)return 0;
  return (g.buttons[14]?.pressed||(g.axes[0]??0)<-.4?L:0)|(g.buttons[15]?.pressed||(g.axes[0]??0)>.4?R:0)|
   (g.buttons[12]?.pressed||(g.axes[1]??0)<-.4?U:0)|(g.buttons[13]?.pressed||(g.axes[1]??0)>.4?D:0)|
   (g.buttons[0]?.pressed?A:0)|(g.buttons[1]?.pressed?B:0)|(g.buttons[9]?.pressed?MENU:0);
 }catch{return 0;}
}
export function SnowlineRepairCart({languageMode='JAPANESE',palette='original',coreUrl,embedded=false,paused=false,renderDevice,hostOwnsDeadline=false,untimedTrial=false,getSfxLevel,onBack,onPlayable,onTrialEnd,onScore}:Props){
 const trial=embedded&&!!onTrialEnd,root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null);
 const mode=useRef({languageMode,palette,paused,hostOwnsDeadline,getSfxLevel,onPlayable,onTrialEnd,onScore});mode.current={languageMode,palette,paused,hostOwnsDeadline,getSfxLevel,onPlayable,onTrialEnd,onScore};
 const input=useRef({keys:new Map<string,number>(),pointers:new Map<number,number>(),pulse:0,cancel:false});
 const audio=useRef<SnowSound|null>(null),audioScope=usePocketNativeAudio(),live=useRef(false),lastTouch=useRef(-500);
 const wakeEffects=()=>{if(!audioScope||(mode.current.getSfxLevel?.()??0)>0){audio.current??=new SnowSound(audioScope);audio.current.activateEffects();}};
 const [view,setView]=useState<View>(INIT),[loading,setLoading]=useState(true),[error,setError]=useState(false),[retry,setRetry]=useState(0),[music,setMusic]=useState(false);
 const flush=(cancel=true)=>{input.current.keys.clear();input.current.pointers.clear();input.current.pulse=0;input.current.cancel=cancel;};
 useEffect(()=>()=>{audio.current?.dispose();audio.current=null;},[]);
 useEffect(()=>{if(embedded||paused||view.pause||!music)audio.current?.pause();else void audio.current?.resume();},[embedded,paused,view.pause,music]);
 useEffect(()=>{
  let raf=0,last=0,bank=0,releasePad=true,prev=0,pause=false,scene:SnowScene=trial?'yard':'cover',stage=0,unlocked=1,best=0;
  let qualified=false,ended=false,event=0,viewSig='',drawSig='',core:SnowCore|undefined;
  const abort=new AbortController();
  live.current=false;flush(false);setLoading(true);setError(false);setView(INIT);
  function resetInput(){flush(false);core?.rc_cancel();last=bank=prev=0;releasePad=true;}
  function visibility(){resetInput();if(document.hidden)audio.current?.pause();else if(!pause&&!mode.current.paused)void audio.current?.resume();}
  window.addEventListener('blur',resetInput);document.addEventListener('visibilitychange',visibility);
  const start=(w:SnowCore)=>{scene='yard';pause=false;event=0;w.rc_start(stage,trial?(untimedTrial?2:1):0);flush(false);};
  function frame(w:SnowCore,ms:number){
   if(abort.signal.aborted)return;
   const m=mode.current,clock=Math.floor(ms/90),inp=input.current;
   if(document.hidden||m.paused)resetInput();else if(!ended){
    if(inp.cancel){w.rc_cancel();inp.cancel=false;prev=0;}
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
     else if(w.rc_get(0)===0){
      if((fresh&MENU)&&!trial){pause=!pause;w.rc_cancel();flush(false);releasePad=true;continue;}
      if(!pause)w.rc_tick(now&63);
      if(event!==w.rc_get(28)){event=w.rc_get(28);if(!audioScope||(m.getSfxLevel?.()??0)>0)audio.current?.effect(w.rc_get(29));}
      if(w.rc_get(17)>0&&!qualified){qualified=true;m.onPlayable?.();}
      const phase=w.rc_get(0);
      if(phase){
       const win=phase===1,score=w.rc_get(30);
       if(trial){ended=true;if(win)m.onScore?.(score);if(win||phase===2||!m.hostOwnsDeadline)m.onTrialEnd?.(win);}
       else if(win){
        best=Math.max(best,score);unlocked=Math.min(ROUTES,Math.max(unlocked,stage+2));
        try{localStorage.setItem(SAVE,JSON.stringify({best,unlocked}));}catch{/* this session still works */}
        m.onScore?.(score);
       }
      }
     }else if(w.rc_get(0)===1){
      if(fresh&A){if(stage===ROUTES-1)scene='end';else{++stage;start(w);}}
      else if(fresh&B)scene='select';
     }else if(fresh&A)scene='select';else if(fresh&B)start(w);
    }
   }
   const phase=scene==='yard'?w.rc_get(0):0,bench=scene==='yard'&&w.rc_get(10)>0;
   const signature=[scene,stage,phase,+pause,+bench].join('/');
   if(signature!==viewSig){viewSig=signature;setView({scene,stage,phase,pause,bench});}
   const stamp=[signature,m.languageMode,m.palette,scene==='yard'?w.rc_get(1):clock,w.rc_get(28),unlocked].join('/');
   if(stamp!==drawSig){
    drawSig=stamp;const ctx=lcd.current?.getContext('2d'),s=scene==='yard'?getSnow(w):undefined;
    if(ctx)drawSnow(ctx,scene,s,stage,unlocked,pause,m.palette,m.languageMode!=='ENGLISH',clock,untimedTrial);
    const names=['phase','tick','yard','x','y','dir','cool','drift','gloves','heat','bench','choice','need','tools','picked','warm-mask','fixed','repairs','goal','moves','refused','contacts','protected','slips','pickups','heaters','workshop-ticks','panels','note','event','score','trial','limit','level','frost','braked','safe-x','safe-y'];
    const attrs:Record<string,string|number|undefined>={scene,stage,pause:+pause,unlocked,tiles:s?.tiles};
    names.forEach((n,i)=>attrs[n]=s?.a[i]);
    for(const [n,v] of Object.entries(attrs)){const key='data-snow-'+n;
     if(v===undefined)root.current?.removeAttribute(key);else if(root.current?.getAttribute(key)!==String(v))root.current?.setAttribute(key,String(v));
    }
   }
   raf=requestAnimationFrame(t=>frame(w,t));
  }
  void loadSnow(coreUrl??asset('core.wasm'),abort.signal).then(w=>{
   if(abort.signal.aborted)return;core=w;
   if(trial)start(w);else try{
    const loaded=JSON.parse(localStorage.getItem(SAVE)??'{}');
    if(Number.isInteger(loaded.unlocked)&&loaded.unlocked>=1&&loaded.unlocked<=ROUTES)unlocked=loaded.unlocked;
    if(Number.isSafeInteger(loaded.best)&&loaded.best>=0)best=loaded.best;
   }catch{/* first visit */}
   live.current=true;setLoading(false);if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);
   raf=requestAnimationFrame(t=>frame(w,t));
  }).catch(()=>{if(!abort.signal.aborted){setLoading(false);setError(true);}});
  return()=>{abort.abort();cancelAnimationFrame(raf);live.current=false;resetInput();window.removeEventListener('blur',resetInput);document.removeEventListener('visibilitychange',visibility);};
 },[untimedTrial,audioScope,coreUrl,retry,trial]);
 const t=(v:Parameters<typeof gameText>[1])=>gameText(languageMode,v);
 const press=(e:KeyboardEvent<HTMLElement>,down:boolean)=>{
  const key=e.key.length===1?e.key.toLowerCase():e.key,n=KEY[key];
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
  data-snow-control={n} disabled={loading||error||paused} onPointerDown={e=>down(e,n)} onPointerUp={e=>up(e)}
  onPointerCancel={e=>up(e,true)} onLostPointerCapture={e=>up(e,true)}
  onClick={e=>{if(!e.detail&&!paused&&live.current&&performance.now()-lastTouch.current>375)input.current.pulse|=n;}}>{n>=A?label:null}</button>;
 const caption=error?T.error:loading?T.wait:view.scene==='cover'?T.cover:view.scene==='select'?T.select:view.scene==='end'?T.end:
  view.pause?T.pause:view.phase===1?(embedded?T.trialClear:T.clear):view.phase>=2?(embedded?(view.phase===2?T.trialSlip:T.trialTime):T.loss):view.bench?T.bench:T.run;
 const slots:SnowSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t(T.screen)}/>,
  directions:[button(U,t(T.up)),button(L,t(T.left)),button(D,t(T.down)),button(R,t(T.right))],actions:[button(A,'A'),button(B,'B')],
  menu:!embedded&&view.scene==='yard'&&!view.phase?button(MENU,t(T.menu)):undefined,native:true,compact:embedded};
 return <section className="snowline-repair-cart arduboy-device" tabIndex={0} ref={root} lang={languageMode==='ENGLISH'?'en':'ja'}
  aria-label={t(T.title)} onKeyDown={e=>press(e,true)} onKeyUp={e=>press(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))flush();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t(T.back)}</button>}
   <h1>{t(T.title)}</h1>
   <button type="button" aria-pressed={music} onClick={()=>{audio.current??=new SnowSound(audioScope);void audio.current.set(!music).then(setMusic);}}>{t(T.music)}</button>
  </header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}
   <figcaption>{view.scene==='select'&&!loading&&!error&&<strong>{t(routes[view.stage])} · </strong>}{t(caption)}</figcaption></figure>
  {error&&<button type="button" onClick={()=>setRetry(v=>v+1)}>{t(T.retry)}</button>}
  {!embedded&&<footer>Thomas Hartmann ©2019 · <a href={asset('COPYING.txt')} target="_blank" rel="noopener noreferrer">Apache-2.0</a>{' · '}
   <a href={asset('NOTICE.txt')} target="_blank" rel="noopener noreferrer">{t(T.notice)}</a>{' · '}
   <a href={asset('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{t(T.source)}</a>{' · '}
   <a href={asset('BUILD.txt')} target="_blank" rel="noopener noreferrer">{t(T.build)}</a></footer>}
 </section>;
}
export default SnowlineRepairCart;
