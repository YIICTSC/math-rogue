import { usePocketNativeAudio } from '../nativeAudio';
import { focusPocketCabinet } from '../focusPocketCabinet';
import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {gameText} from '../../copy';
import {starFrame,starRules,STAR_ROOMS,STAR_SEED,type StarInk,type StarRules} from './starCore';
import {drawStar,type StarScene} from './starVisual';
import {StarSound,playCabinetEffect} from './starSound';
import { usePocketEffects } from '../pocketSound';
import { ARDUDEMON_STARVAULT_KEY } from '../licensedEntries';
import './starvault.css';

const T={
 title:['アーデュデーモン','ArduDemon','アーデュデーモン'],
 edition:['学ロ・星環迷宮','Learning Rogue: Starvault Watch','がくロ・ほしの めいきゅう'],
 cover:['魔法科の星図が迷宮でばらばらに。Aで、星のかけらを取り戻しに行こう。','The Academy star chart has shattered in the vault. Press A to bring its pieces home.','まほうかの ほしずが ばらばらに。Aで ほしを とりもどそう。'],
 select:['左右で迷宮を選び、Aで出発。Bでタイトルに戻れます。','Select a vault with left/right. A enters and B returns.','ひだり・みぎで えらぶ。Aで はいる。Bで もどる。'],
 trial:['十字キーで移動。Aで見張りを倒し、星を拾って出口へ。Bでダッシュ。','Move with the D-pad. Defeat the keeper with A, collect the star and find the exit. B dashes.','じゅうじキーで いどう。Aで みはりを たおして、ほしを ひろい でぐちへ。Bで ダッシュ。'],
 walk:['十字キーで移動、Aで攻撃、Bでダッシュ。必要な星を全部集めて出口へ。','D-pad to move, A to strike and B to dash. Bring every required star to the exit.','じゅうじキーで いどう、Aで こうげき、Bで ダッシュ。ほしを あつめて でぐちへ。'],
 escape:['出口が開いた！ 光る門を目指そう。','The exit is open! Find the illuminated gate.','でぐちが あいた！ ひかる もんを めざそう。'],
 clear:['星図のかけらを取り戻した！ Aで次、Bで迷宮を選ぶ。','Star chart recovered! A continues and B returns to the vault list.','ほしずを とりもどした！ Aで つぎ、Bで えらぶ。'],
 shortClear:['星のかけらを持ち帰った！','You brought the star home!','ほしを もちかえった！'],
 fallen:['見張りに捕まった。Aで迷宮を選ぶ、Bで再挑戦。','The keepers caught you. A selects a vault, B retries.','みはりに つかまった。Aで えらぶ、Bで さいちょうせん。'],
 shortLost:['見張りに捕まった。','The keeper caught you.','みはりに つかまった。'],
 end:['星図が完成。AかBで迷宮を選べます。','The star chart is complete. A or B returns to the vault list.','ほしずが かんせい。Aか Bで えらべるよ。'],
 paused:['一時停止中。メニューまたはEscで再開。','Paused. Menu or Esc resumes.','やすみちゅう。メニューか Escで さいかい。'],
 load:['迷宮を読み込み中…','Loading vault…','めいきゅうを よみこみちゅう…'],
 error:['迷宮を読み込めませんでした。','Could not load the vault.','めいきゅうを よみこめなかった。'],
 retry:['読み直す','Retry','よみなおす'],display:['星、見張り、迷宮の地図','Stars, keepers and the vault map','ほし、みはり、めいきゅうの ちず'],
 up:['上','Up','うえ'],down:['下','Down','した'],left:['左','Left','ひだり'],right:['右','Right','みぎ'],
 menu:['メニュー','Menu','メニュー'],back:['戻る','Back','もどる'],
 music:['音楽','Music','おんがく'],source:['出典','Source notice','しゅってん'],build:['ビルド手順','Build instructions','ビルドの てじゅん'],
 rules:['原作コード','Original rules','げんさく コード'],
} as const;
const halls=[
 ['青緑の入口','Blue Entrance','あおみどりの いりぐち'],['映り星の殿','Reflected Star Hall','うつりぼしの でん'],
 ['眠る天球棚','Sleeping Orrery','ねむる てんきゅうだな'],['月鏡の小径','Moon-Mirror Walk','つきかがみの こみち'],
 ['金砂の書庫','Amber Archive','きんさの しょこ'],['こだまの星門','Echo Star Gate','こだまの ほしもん'],
 ['環の書廊','Ring Gallery','わの しょろう'],['幻灯の空庭','Lantern Garden','げんとうの そらにわ'],
 ['あけぼのの星図','Dawn Star Chart','あけぼのの ほしず'],
] as const;
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
const KEY:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,Escape:MENU,p:MENU};
const SAVE='learning-rogue:ardudemon-starvault:v1';
const asset=(name:string)=>new URL('arcade/ardudemon-starvault/'+name,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
const original='https://github.com/sub1inear/ArduDemon/blob/18f34655d8038e0dafc6ceaaf671db4aa545adbd/src/dungeon.cpp#L65-L95';
export type StarSlots={lcd:ReactNode;directions:readonly [ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;compact:boolean;native:true;};
type Props={languageMode?:LanguageMode;palette?:StarInk;coreUrl?:string;embedded?:boolean;paused?:boolean;renderDevice?:(s:StarSlots)=>ReactNode;
 onPlayable?:()=>void;onTrialEnd?:(wins:boolean)=>void;onScore?:(score:number)=>void;onBack?:()=>void;};
type View={scene:StarScene;stage:number;phase:number;endDoor:boolean;pause:boolean;};
const INIT:View={scene:'cover',stage:0,phase:0,endDoor:false,pause:false};
function wMask(){
 try{
  const g=Array.from(navigator.getGamepads?.()??[]).find(g=>g?.connected);if(!g)return 0;
  return (g.buttons[14]?.pressed||(g.axes[0]??0)<-.4?L:0)|(g.buttons[15]?.pressed||(g.axes[0]??0)>.4?R:0)|
   (g.buttons[12]?.pressed||(g.axes[1]??0)<-.4?U:0)|(g.buttons[13]?.pressed||(g.axes[1]??0)>.4?D:0)|
   (g.buttons[0]?.pressed?A:0)|(g.buttons[1]?.pressed?B:0)|(g.buttons[9]?.pressed?MENU:0);
 } catch{return 0;}
}
export function ArduDemonStarvault({languageMode='JAPANESE',palette='original',coreUrl,embedded=false,paused=false,renderDevice,onBack,onPlayable,onTrialEnd,onScore}:Props){
 const pocketAudio=usePocketNativeAudio();
 const trial=embedded&&!!onTrialEnd,root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null);
 const mode=useRef({languageMode,palette,paused,onPlayable,onTrialEnd,onScore});mode.current={languageMode,palette,paused,onPlayable,onTrialEnd,onScore};
 const devices=useRef({keys:new Map<string,number>(),pointers:new Map<number,number>(),pulse:0,last:0});
 const audio=useRef<StarSound|null>(null),live=useRef(false),lastTouch=useRef(-500);
 const [view,setView]=useState<View>(INIT),[load,setLoad]=useState(true),[error,setError]=useState(false),[retry,setRetry]=useState(0),[music,setMusic]=useState(false);
 const effects=usePocketEffects(ARDUDEMON_STARVAULT_KEY,paused||view.pause);
 const flush=()=>{devices.current.keys.clear();devices.current.pointers.clear();devices.current.pulse=0;};
 useEffect(()=>()=>{audio.current?.dispose();audio.current=null;},[]);
 useEffect(()=>{if(embedded||paused||view.pause||!music)audio.current?.pause();else void audio.current?.resume();},[embedded,paused,view.pause,music]);
 useEffect(()=>{
  let raf=0,ms0=0,bank=0,releasePad=true,prev=0,gamePause=false,scene:StarScene=trial?'arena':'cover',stage=0,unlocked=1,best=0;
  let result=false,reported=false,ended=false,event=0,viewSig='',scratchSig='',cam={x:0,y:0};
  const abort=new AbortController();
  live.current=false;flush();setLoad(true);setError(false);setView(INIT);
  function clear(){flush();ms0=bank=prev=0;releasePad=true;}
  function visible(){clear();if(document.hidden)audio.current?.pause();else if(!gamePause&&!mode.current.paused)void audio.current?.resume();}
  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',visible);
  const start=(w:StarRules)=>{scene='arena';gamePause=result=false;event=0;cam={x:0,y:0};w.ac_begin(stage,Number(trial),STAR_SEED);flush();};
  function loop(w:StarRules,ms:number){
   if(abort.signal.aborted)return;
   const m=mode.current,clock=Math.floor(ms/100),d=devices.current;
   if(document.hidden||m.paused){clear();}else if(!ended){
    if(ms0)bank+=Math.min(132,ms-ms0);
    ms0=ms;
    while(bank>=1000/30){
     bank-=1000/30;
     const gp=wMask();if(!gp)releasePad=false;
     const now=[...d.keys.values(),...d.pointers.values(),d.pulse,releasePad?0:gp].reduce((v,p)=>v|p,0);
     const fresh=(now&~prev)|d.pulse;prev=now;d.pulse=0;
     if(scene==='cover'){if(fresh&(A|B))scene='select';}
     else if(scene==='select'){
      if(fresh&(L|U))stage=Math.max(0,stage-1);else if(fresh&(R|D))stage=Math.min(unlocked-1,stage+1);
      else if(fresh&A)start(w);else if(fresh&B)scene='cover';
     }else if(scene==='epilogue'){if(fresh&(A|B))scene='select';}
     else if(!result){
      if((fresh&MENU)&&!trial)gamePause=!gamePause;
      else if(!gamePause)w.ac_tick(now&63);
      if(event!==w.ac_get(13)){event=w.ac_get(13);playCabinetEffect(w.ac_get(14),effects.notes);}
      if(w.ac_get(12)&&!reported){reported=true;m.onPlayable?.();}
      const state=w.ac_get(0);
      if(state){
       const win=state===1;result=true;
       if(trial){ended=true;const score=w.ac_get(8);if(win)m.onScore?.(score);m.onTrialEnd?.(win);}
       else if(win){best=Math.max(best,w.ac_get(8));unlocked=Math.min(STAR_ROOMS,Math.max(unlocked,stage+2));
        try{localStorage.setItem(SAVE,JSON.stringify({best,unlocked}));}catch{/* session only */}
        m.onScore?.(w.ac_get(8));
       }
      }
     }else if(w.ac_get(0)===1){
      if(fresh&A){if(stage===STAR_ROOMS-1)scene='epilogue';else{++stage;start(w);}}
      else if(fresh&B)scene='select';
     }else if(fresh&A)scene='select';else if(fresh&B)start(w);
    }
   }
   const phase=scene==='arena'?w.ac_get(0):0,endDoor=scene==='arena'&&w.ac_get(6)===w.ac_get(7);
   const ui=[scene,stage,phase,+gamePause,+endDoor].join('/');
   if(ui!==viewSig){viewSig=ui;setView({scene,stage,phase,endDoor,pause:gamePause});}
   const signature=[ui,m.languageMode,m.palette,scene==='arena'&&!m.paused?Math.floor(ms/16):phase,scene!=='arena'?clock:0].join('/');
   if(signature!==scratchSig){
    scratchSig=signature;const ctx=lcd.current?.getContext('2d');const st=scene==='arena'?starFrame(w):undefined;
    if(ctx)drawStar(ctx,scene,st,stage,unlocked,gamePause,m.palette,m.languageMode!=='ENGLISH',clock,cam);
    const names=['phase','tick','x','y','face','hp','runes','need','score','steps','slashes','hits','played','event','note','gate-x','gate-y','level','trial','attack','dash','inv','defeated','rooms','joins-h','joins-v','joins-l'];
    const attributes:Record<string,string|number|undefined>={scene,stage,unlocked,pause:+gamePause,tiles:st?.map.join(''),enemies:st?.enemies.map(f=>f.join(':')).join(';')};
    names.forEach((n,i)=>{attributes[n]=st?.a[i];});
    for(const [name,v] of Object.entries(attributes)){const attr='data-starvault-'+name;
     if(v===undefined)root.current?.removeAttribute(attr);else if(root.current?.getAttribute(attr)!==String(v))root.current?.setAttribute(attr,String(v));
    }
   }
   raf=requestAnimationFrame(t=>loop(w,t));
  }
  void starRules(coreUrl??asset('core.wasm'),abort.signal).then(w=>{
   if(abort.signal.aborted)return;
   if(trial)start(w);else try{
    const save=JSON.parse(localStorage.getItem(SAVE)??'{}');
    if(Number.isInteger(save.unlocked)&&save.unlocked>=1&&save.unlocked<=STAR_ROOMS)unlocked=save.unlocked;
    if(Number.isSafeInteger(save.best)&&save.best>=0)best=save.best;
   }catch{/* first play */}
   live.current=true;setLoad(false);if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);
   raf=requestAnimationFrame(t=>loop(w,t));
  }).catch(()=>{if(!abort.signal.aborted){setLoad(false);setError(true);}});
  return()=>{abort.abort();cancelAnimationFrame(raf);live.current=false;clear();window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',visible);};
 },[coreUrl,retry,trial]);

 const t=(v:Parameters<typeof gameText>[1])=>gameText(languageMode,v);
 const press=(e:KeyboardEvent<HTMLElement>,down:boolean)=>{
  const k=e.key.length===1?e.key.toLowerCase():e.key,n=KEY[k];
  if(!n||e.metaKey||e.ctrlKey||e.altKey||(e.key==='Enter'&&e.target instanceof HTMLButtonElement)||embedded&&n===MENU)return;
  e.preventDefault();if(!down){devices.current.keys.delete(e.code);return;}
  if(!live.current||paused||e.repeat)return;
  devices.current.keys.set(e.code,n);devices.current.pulse|=n;
 };
 const down=(e:PointerEvent<HTMLButtonElement>,n:number)=>{
  if(!live.current||paused||e.button!==0)return;
  e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);lastTouch.current=performance.now();
  devices.current.pointers.set(e.pointerId,n);devices.current.pulse|=n;
 };
 const up=(e:PointerEvent<HTMLButtonElement>)=>devices.current.pointers.delete(e.pointerId);
 const button=(n:number,label:string)=><button key={n} type="button" className={n===MENU?'arduboy-case-reset':'arduboy-control'} aria-label={label}
  data-starvault-control={n} disabled={load||error||paused} onPointerDown={e=>down(e,n)} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up}
  onClick={e=>{if(!e.detail&&!paused&&live.current&&performance.now()-lastTouch.current>375)devices.current.pulse|=n;}}>{n>=A?label:null}</button>;
 const caption=error?T.error:load?T.load:view.scene==='cover'?T.cover:view.scene==='select'?T.select:view.scene==='epilogue'?T.end:
  view.pause?T.paused:view.phase===1?(trial?T.shortClear:T.clear):view.phase===2?(trial?T.shortLost:T.fallen):view.endDoor?T.escape:trial?T.trial:T.walk;
 const slots:StarSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t(T.display)}/>,
  directions:[button(U,t(T.up)),button(L,t(T.left)),button(D,t(T.down)),button(R,t(T.right))],actions:[button(A,'A'),button(B,'B')],
  menu:!embedded&&view.scene==='arena'&&!view.phase?button(MENU,t(T.menu)):undefined,native:true,compact:embedded};
 return <section className="ardudemon-starvault arduboy-device" tabIndex={0} ref={root} lang={languageMode==='ENGLISH'?'en':'ja'}
  aria-label={t(T.title)} onKeyDown={e=>press(e,true)} onKeyUp={e=>press(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))flush();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t(T.back)}</button>}
   <h1>{t(T.title)}<small>{t(T.edition)}</small></h1>
   <button type="button" aria-pressed={music} onClick={()=>{audio.current??=new StarSound(pocketAudio);void audio.current.set(!music).then(setMusic);}}>{t(T.music)}</button>
  </header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}
   <figcaption>{view.scene==='select'&&!load&&!error&&<strong>{t(halls[view.stage])} · </strong>}{t(caption)}</figcaption></figure>
  {error&&<button type="button" onClick={()=>setRetry(v=>v+1)}>{t(T.retry)}</button>}
  {!embedded&&<footer>ArduDemon © Sublinear · <a href={asset('COPYING.txt')} target="_blank" rel="noopener noreferrer">BSD-3-Clause</a>{' · '}
   <a href={asset('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{t(T.source)}</a>{' · '}
   <a href={original} target="_blank" rel="noopener noreferrer">{t(T.rules)}</a>{' · '}
   <a href={asset('BUILD.txt')} target="_blank" rel="noopener noreferrer">{t(T.build)}</a></footer>}
 </section>;
}
export default ArduDemonStarvault;
