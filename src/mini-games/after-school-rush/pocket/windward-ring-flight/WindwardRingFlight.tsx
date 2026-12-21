import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {gameText} from '../../copy';
import {usePocketNativeAudio} from '../nativeAudio';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {FlightSound} from './flightSound';
import {drawFlight,type FlightScene} from './flightVisual';
import {loadFlight,readFlight,ROUTES,type FlightCore,type FlightPalette} from './flightCore';
import './windward-ring-flight.css';

const copy={
 title:['かざみの輪くぐり','Windward Ring Flight','かざみの わくぐり'],
 cover:['風の輪を、機首の向きを合わせて通ろう。Aで出発。','Match the ring arrow with the glider’s nose. A opens the routes.','わの やじるしに きしゅを あわせよう。Aで しゅっぱつ。'],
 select:['左右で航路を選び、Aで飛ぶ。','Choose a route with Left or Right; A flies.','さゆうで こうろを えらび、Aで とぶ。'],
 fly:['左右で機首、上下で高度。Aは左に90度、B長押しで加速。','Left/Right aim the nose; Up/Down trim height. A queues a quarter-turn, hold B to boost.','さゆうで きしゅ、じょうげで たかさ。Aで ひだりに 90ど、B ながおしで かそく。'],
 clear:['着きました。Aで次へ、Bで航路を選ぶ。','Landed! A continues, B picks a route.','ついたよ。Aで つぎへ、Bで こうろを えらぶ。'],
 fullLoss:['通過できない輪が続いたため帰還。Aで航路を選ぶ、Bで再挑戦。','Returned after missed rings. A picks a route; B retries.','わを とおれず きかん。Aで こうろを えらぶ、Bで もういちど。'],
 shortClear:['2つの輪を通過しました！','Both rings passed!','わを 2つ とおったよ！'],
 shortLoss:['向きや高さが合わず、帰還しました。','Returned after missing the ring alignment.','むきや たかさが あわず、きかんしたよ。'],
 shortTime:['時間切れです。','Time is up.','じかんぎれ。'],
 finish:['すべての航路を飛びました。Aで航路を選ぶ。','All routes cleared. A opens route selection.','ぜんぶの こうろを とんだ。Aで こうろを えらぶ。'],
 pause:['一時停止中。メニューで再開。','Paused. Menu resumes.','いちじていし。メニューで さいかい。'],
 waiting:['風を観測中…','Reading the winds…','かぜを みているよ…'],
 loadError:['航路を読み込めませんでした。','The flight route could not load.','こうろを よめなかったよ。'],
 retry:['読み直す','Retry loading','よみなおす'],back:['戻る','Back','もどる'],source:['出典','Source','しゅってん'],build:['ビルド手順','Build','ビルドてじゅん'],
 left:['機首を左へ','Nose left','きしゅを ひだりへ'],right:['機首を右へ','Nose right','きしゅを みぎへ'],
 up:['高度を上げる','Trim up','たかさを あげる'],down:['高度を下げる','Trim down','たかさを さげる'],
 menu:['メニュー','Menu','メニュー'],lcd:['風の航路と通過する輪','Wind route and direction rings','かぜの こうろと とおる わ'],
} as const;
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':B,Escape:MENU,p:MENU};
const SAVE='learning-rogue:windward-ring-flight:v1';
const asset=(name:string)=>new URL('arcade/windward-ring-flight/'+name,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
export type FlightSlots={lcd:ReactNode;directions:readonly [ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;compact:boolean;native:true;};
type Props={languageMode?:LanguageMode;palette?:FlightPalette;embedded?:boolean;paused?:boolean;coreUrl?:string;hostOwnsDeadline?:boolean;untimedTrial?:boolean;
 getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(win:boolean)=>void;onScore?:(score:number)=>void;onBack?:()=>void;renderDevice?:(slots:FlightSlots)=>ReactNode;};
type View={scene:FlightScene;phase:number;paused:boolean;};
const INITIAL:View={scene:'cover',phase:0,paused:false};
export function WindwardRingFlight({languageMode='JAPANESE',palette='original',embedded=false,paused=false,coreUrl,hostOwnsDeadline=false,untimedTrial=false,getSfxLevel,onPlayable,onTrialEnd,onScore,onBack,renderDevice}:Props){
 const trial=embedded&&!!onTrialEnd,root=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null);
 const options=useRef({languageMode,palette,paused,hostOwnsDeadline,getSfxLevel,onPlayable,onTrialEnd,onScore});
 options.current={languageMode,palette,paused,hostOwnsDeadline,getSfxLevel,onPlayable,onTrialEnd,onScore};
 const input=useRef({keys:new Map<string,number>(),pointers:new Map<number,number>(),pulse:0,released:false});
 const scope=usePocketNativeAudio(),audio=useRef<FlightSound|null>(null),loaded=useRef(false),touched=useRef(-1e5);
 const [view,setView]=useState(INITIAL),[waiting,setWaiting]=useState(true),[error,setError]=useState(false),[retry,setRetry]=useState(0);
 const clear=()=>{input.current.keys.clear();input.current.pointers.clear();input.current.pulse=0;input.current.released=true;};
 const wake=()=>{if(scope&&(options.current.getSfxLevel?.()??1)<=0)return;audio.current??=new FlightSound(scope);audio.current.wake();};
 useEffect(()=>()=>{audio.current?.close();audio.current=null;},[scope]);
 useEffect(()=>{
  const abort=new AbortController(),clock=1000/30;
  let core:FlightCore|undefined,raf=0,scene:FlightScene=trial?'air':'cover',stage=0,unlocked=1,best=0,prev=0,last=-1,bank=0,localPaused=false,ended=false,qualified=false,waitForActionRelease=false,serial=0,stView='',stDraw='';
  loaded.current=false;clear();setWaiting(true);setError(false);setView(INITIAL);
  const reset=()=>{clear();core?.gl_release();prev=0;last=-1;bank=0;};
  function start(w:FlightCore,fromMenu=false){scene='air';localPaused=false;ended=false;serial=0;waitForActionRelease=fromMenu;w.gl_start(stage,trial?(untimedTrial?2:1):0);}
  function frame(w:FlightCore,ms:number){
   if(abort.signal.aborted)return;
   const m=options.current;
   if(document.hidden||m.paused)reset();else if(!ended){
    const inp=input.current;if(inp.released){w.gl_release();inp.released=false;prev=0;}
    if(last>=0)bank+=Math.min(120,ms-last);last=ms;
    while(bank>=clock){
     bank-=clock;const held=Array.from(inp.keys.values()).concat(Array.from(inp.pointers.values()),inp.pulse).reduce((a,b)=>a|b,0);
     const fresh=(held&~prev)|inp.pulse;inp.pulse=0;prev=held;
     if(scene==='cover'){if(fresh&(A|B))scene='select';}
     else if(scene==='select'){
      if(fresh&(L|U))stage=Math.max(0,stage-1);else if(fresh&(R|D))stage=Math.min(unlocked-1,stage+1);
      else if(fresh&A)start(w,true);else if(fresh&B)scene='cover';
     }else if(scene==='finish'){if(fresh&(A|B))scene='select';}
     else{
      const before=w.gl_get(0);
      if(!before){
       if((fresh&MENU)&&!trial){localPaused=!localPaused;w.gl_release();continue;}
       if(localPaused)continue;
       // The A that chooses a route is not a quarter-turn on the runway.
       if(waitForActionRelease&&!(held&(A|B)))waitForActionRelease=false;
       w.gl_tick(held&(waitForActionRelease?15:63));
       const seq=w.gl_get(17);
       if(seq!==serial){serial=seq;audio.current?.cue(w.gl_get(16),m.getSfxLevel?.()??1);}
       if(trial&&!qualified&&w.gl_get(6)>0){qualified=true;m.onPlayable?.();}
       const phase=w.gl_get(0);
       if(phase){
        const score=w.gl_get(13),win=phase===1;
        if(trial){ended=true;if(win)m.onScore?.(score);if(phase!==3||!m.hostOwnsDeadline)m.onTrialEnd?.(win);break;}
        if(win){best=Math.max(best,score);unlocked=Math.min(ROUTES,Math.max(unlocked,stage+2));
         try{localStorage.setItem(SAVE,JSON.stringify({unlocked,best}));}catch{/* session only */}
         m.onScore?.(score);
        }
       }
      }else if(before===1){
       if(fresh&A){if(stage+1===ROUTES)scene='finish';else{++stage;start(w,true);}}
       else if(fresh&B)scene='select';
      }else{if(fresh&A)scene='select';else if(fresh&B)start(w,true);}
     }
    }
   }
   const data=scene==='air'?readFlight(w):undefined,phase=data?.phase??0;
   const viewTag=scene+'/'+phase+'/'+localPaused;
   if(stView!==viewTag){stView=viewTag;setView({scene,phase,paused:localPaused});}
   const drawTag=[viewTag,m.languageMode,m.palette,stage,unlocked,best,data?.tick].join('/');
   if(stDraw!==drawTag){
    stDraw=drawTag;const c=canvas.current?.getContext('2d');
    if(c)drawFlight(c,scene,data,stage,unlocked,best,localPaused,m.palette,m.languageMode!=='ENGLISH',untimedTrial);
    const values:Record<string,number|string>={scene,stage,unlocked,...data};
    for(const [k,value] of Object.entries(values))root.current?.setAttribute('data-wind-'+k,String(value));
   }
   raf=requestAnimationFrame(t=>frame(w,t));
  }
  window.addEventListener('blur',reset);document.addEventListener('visibilitychange',reset);
  void loadFlight(coreUrl??asset('core.wasm'),abort.signal).then(w=>{
   if(abort.signal.aborted)return;
   core=w;if(trial)start(w);else try{
    const data=JSON.parse(localStorage.getItem(SAVE)||'{}');
    if(Number.isSafeInteger(data.unlocked)&&data.unlocked>=1&&data.unlocked<=ROUTES)unlocked=data.unlocked;
    if(Number.isSafeInteger(data.best)&&data.best>=0)best=data.best;
   }catch{/* fresh play */}
   loaded.current=true;setWaiting(false);
   if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);
   raf=requestAnimationFrame(t=>frame(w,t));
  }).catch(()=>{if(!abort.signal.aborted){setWaiting(false);setError(true);}});
  return()=>{abort.abort();cancelAnimationFrame(raf);loaded.current=false;reset();window.removeEventListener('blur',reset);document.removeEventListener('visibilitychange',reset);};
 },[untimedTrial,trial,coreUrl,retry,scope]);
 const t=(x:Parameters<typeof gameText>[1])=>gameText(languageMode,x);
 const key=(e:KeyboardEvent<HTMLElement>,pressed:boolean)=>{
  const bit=keys[e.key]??keys[e.key.toLowerCase()];
  if(!bit||e.metaKey||e.ctrlKey||e.altKey||embedded&&bit===MENU||((e.key==='Enter'||e.key===' ')&&e.target instanceof HTMLButtonElement))return;
  e.preventDefault();
  if(!pressed){input.current.keys.delete(e.code);return;}
  if(loaded.current&&!paused&&!e.repeat){wake();input.current.keys.set(e.code,bit);input.current.pulse|=bit;}
 };
 const down=(e:PointerEvent<HTMLButtonElement>,bit:number)=>{
  if(!loaded.current||paused||(e.pointerType==='mouse'&&e.button!==0))return;
  e.preventDefault();touched.current=performance.now();wake();focusPocketCabinet(root.current);
  input.current.pointers.set(e.pointerId,bit);input.current.pulse|=bit;e.currentTarget.setPointerCapture(e.pointerId);
 };
 const up=(e:PointerEvent<HTMLButtonElement>,cancel=false)=>{
  touched.current=performance.now();
  const inp=input.current,bit=inp.pointers.get(e.pointerId);inp.pointers.delete(e.pointerId);
  if(cancel&&bit&&!Array.from(inp.keys.values()).concat(Array.from(inp.pointers.values())).includes(bit))inp.pulse&=~bit;
 };
 const button=(bit:number,name:string)=><button key={bit} type="button" className={bit===MENU?'arduboy-case-reset':'arduboy-control'} data-wind-control={bit} aria-label={name} disabled={waiting||error||paused}
  onPointerDown={e=>down(e,bit)} onPointerUp={e=>up(e)} onPointerCancel={e=>up(e,true)} onLostPointerCapture={e=>up(e,true)}
  onClick={e=>{if(!e.detail&&!(e.nativeEvent instanceof PointerEvent&&e.nativeEvent.pointerType)&&!paused&&loaded.current&&performance.now()-touched.current>350){wake();input.current.pulse|=bit;}}}>{bit>=A?name:null}</button>;
 const caption=error?copy.loadError:waiting?copy.waiting:view.scene==='cover'?copy.cover:view.scene==='select'?copy.select:view.scene==='finish'?copy.finish:
  view.paused?copy.pause:view.phase===1?(trial?copy.shortClear:copy.clear):view.phase===2?(trial?copy.shortLoss:copy.fullLoss):
  view.phase===3?copy.shortTime:copy.fly;
 const slots:FlightSlots={lcd:<canvas ref={canvas} width={128} height={64} aria-label={t(copy.lcd)}/>,
  directions:[button(U,t(copy.up)),button(L,t(copy.left)),button(D,t(copy.down)),button(R,t(copy.right))],
  actions:[button(A,'A'),button(B,'B')],menu:!embedded&&view.scene==='air'&&!view.phase?button(MENU,t(copy.menu)):undefined,
  compact:embedded,native:true};
 return <section className="windward-ring-flight arduboy-device" ref={root} tabIndex={0} aria-label={t(copy.title)} lang={languageMode==='ENGLISH'?'en':'ja'}
  onKeyDown={e=>key(e,true)} onKeyUp={e=>key(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clear();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t(copy.back)}</button>}<h1>{t(copy.title)}</h1></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(caption)}</figcaption></figure>
  {error&&<button type="button" onClick={()=>setRetry(n=>n+1)}>{t(copy.retry)}</button>}
  {!embedded&&<footer>jaychugstein ©2026 · <a href={asset('COPYING.txt')} target="_blank" rel="noreferrer">MIT</a>{' · '}
   <a href={asset('SOURCE.txt')} target="_blank" rel="noreferrer">{t(copy.source)}</a>{' · '}<a href={asset('BUILD.txt')} target="_blank" rel="noreferrer">{t(copy.build)}</a></footer>}
 </section>;
}
export default WindwardRingFlight;
