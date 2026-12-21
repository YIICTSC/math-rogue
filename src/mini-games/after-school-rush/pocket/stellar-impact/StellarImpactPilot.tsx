import { usePocketNativeAudio } from '../nativeAudio';
import { focusPocketCabinet } from '../focusPocketCabinet';
import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {gameText} from '../../copy';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {loadStellar,readStellar,STELLAR_SECTORS,StellarPhase,type StellarCore,type StellarInk} from './stellarCore';
import {drawStellar} from './stellarVisual';
import {StarSignalAudio,playCabinetEffect} from './stellarSound';
import { usePocketEffects } from '../pocketSound';
import { STELLAR_KEY } from '../licensedEntries';
import './stellar.css';

const C={
 title:['ステラーインパクト','Stellar Impact','ステラーインパクト'],
 edition:['学ロ・星時計の救命航路','Learning Rogue: Starlight Rescue','がくロ・ほしどけいの きゅうめい こうろ'],
 cover:['壊れた星時計を直すため、天文部は星の記憶を探しに出る。AかBで出発。','The Astronomy Club sets out to recover the star clock’s lost memories. A or B to depart.','こわれた ほしどけいの きおくを さがそう。Aか Bで しゅっぱつ。'],
 dock:['左右で航路を選び、Aで出発。Bでタイトルへ。','Left/Right selects a route. A begins; B returns.','ひだり・みぎで こうろを えらぶ。Aで しゅっぱつ、Bで もどる。'],
 help:['十字キーで移動。Bで救命パルス、Aで時間停止。光る星を回収しながら進もう。','Move with the D-pad, B pulses, A stops time. Recover the glowing relay stars.','じゅうじキーで いどう。Bで パルス、Aで じかんを とめる。ひかる ほしを たすけよう。'],
 trial:['Bで星を2つ救出。Aの時間停止も使おう！','Recover two stars with B and use A to stop time at least once!','Bで ほしを2つ たすけよう。Aで じかんも とめよう！'],
 freeze:['時間停止中！ 自機とBのパルスは動ける。','Time Stop! You and your pulses can still move.','じかんが とまった！ ひこうきと Bの パルスは うごけるよ。'],
 paused:['メニュー、Esc、または十字キー4方向同時押しで再開。','Menu, Esc, or all four directions resumes.','メニュー、Esc、または じゅうじキー4つで さいかい。'],
 won:['航路復旧！ Aで次へ、Bで選択に戻る。','Route restored! A continues; B returns to selection.','こうろが なおった！ Aで つぎ、Bで えらびなおす。'],
 missed:['航路を復旧できなかった。Bで再挑戦、Aで選択。','Route not restored. B retries; A returns to selection.','こうろが なおらなかった。Bで さいちょうせん、Aで えらびなおす。'],
 rescued:['救出成功！','Rescued!','たすけた！'],noRescue:['今回は救出できなかった。','Rescue incomplete.','こんかいは たすけられなかった。'],
 ending:['星時計の記憶が戻り、最後の航路が光り始めた。AかBで航路選択へ。','The star clock’s memories return and the final route lights up. A or B returns to the route list.','ほしどけいの きおくが もどり、さいごの こうろが ひかった。Aか Bで こうろを えらぶ。'],
 loading:['飛行に必要なデータを読み込み中…','Loading the flight rules…','ひこうの データを よみこみちゅう…'],
 error:['飛行に必要なデータを読み込めませんでした。','Could not load the flight rules.','ひこうの データを よみこめなかった。'],
 retry:['読み直す','Retry','よみなおす'],
 display:['時間を止めて星を救う、横から見た宇宙航路','Side-view star rescue with time-stopping movement','じかんを とめて ほしを たすける、よこから みた うちゅう こうろ'],
 up:['上','Up','うえ'],down:['下','Down','した'],left:['左','Left','ひだり'],right:['右','Right','みぎ'],
 menu:['メニュー','Menu','メニュー'],back:['戻る','Back','もどる'],sound:['音楽','Music','おんがく'],
 source:['出典','Source notice','しゅってん'], upstream:['原作コード','Original rules','げんさく コード'],
} as const;
const routes=[
 ['天文部・星見展望台','Astronomy Club Observatory','てんもんぶ・ほしみ てんぼうだい'],
 ['氷晶の回廊','Ice Crystal Gallery','ひょうしょうの かいろう'],
 ['光の潮海','Aurora Tide','ひかりの しおうみ'],
 ['星時計の中枢','Star Clock Core','ほしどけいの ちゅうすう'],
] as const;
const official='https://github.com/gnargle/Stellar_Impact/blob/e56419cbbcf8e22e4633936d2acd0ddaf1bd87d6/player.h';
const saveKey='learning-rogue:stellar-rescue:v1';
const asset=(p:string)=>new URL('arcade/stellar-impact/'+p,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
const L=1,R=2,U=4,D=8,A=16,B=32,P=64;
const keys:Readonly<Record<string,number>>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,Escape:P,p:P};
function padRead(){
 try{
  const g=Array.from(navigator.getGamepads?.()??[]).find(i=>i?.connected);if(!g)return 0;
  return (g.buttons[14]?.pressed||(g.axes[0]??0)<-.25?L:0)|(g.buttons[15]?.pressed||(g.axes[0]??0)>.25?R:0)|
   (g.buttons[12]?.pressed||(g.axes[1]??0)<-.25?U:0)|(g.buttons[13]?.pressed||(g.axes[1]??0)>.25?D:0)|
   (g.buttons[0]?.pressed?A:0)|(g.buttons[1]?.pressed?B:0)|(g.buttons[9]?.pressed?P:0);
 }catch{return 0;}
}
type Page='cover'|'dock'|'flight'|'ending';
type View={page:Page;sector:number;phase:number;frozen:boolean;unlocked:number};
const initial:View={page:'cover',sector:0,phase:0,frozen:false,unlocked:1};
export type StellarSlots={lcd:ReactNode;directions:readonly [ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={languageMode?:LanguageMode;palette?:StellarInk;embedded?:boolean;untimedTrial?:boolean;paused?:boolean;coreUrl?:string;
 renderDevice?:(slots:StellarSlots)=>ReactNode;onBack?:()=>void;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void;};
export function StellarImpactPilot({languageMode='JAPANESE',palette='original',embedded=false,untimedTrial=false,paused=false,coreUrl,renderDevice,onBack,onPlayable,onTrialEnd,onScore}:Props){
 const pocketAudio=usePocketNativeAudio();
 const trial=embedded&&!!onTrialEnd, body=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null), held=useRef(new Map<string,number>()),pulse=useRef(0);
 const live=useRef({languageMode,palette,paused,onPlayable,onTrialEnd,onScore});live.current={languageMode,palette,paused,onPlayable,onTrialEnd,onScore};
 const [view,setView]=useState(initial),[failed,error]=useState(false),[loading,load]=useState(true),[attempt,retry]=useState(0),[sound,toggleSound]=useState(false);
 const effects=usePocketEffects(STELLAR_KEY,paused||view.phase===StellarPhase.Paused);
 const localPause=useRef(false);localPause.current=view.phase===StellarPhase.Paused;
 const lastTouch=useRef({mask:0,at:-1000}),active=useRef(false),done=useRef(false),controls=useRef<()=>void>(()=>{}),audio=useRef<StarSignalAudio|null>(null);
 const release=()=>{held.current.clear();pulse.current=0;};
 const input=(id:string,mask:number)=>{if(active.current&&!done.current&&!live.current.paused){held.current.set(id,mask);pulse.current|=mask;}};
 useEffect(()=>()=>{audio.current?.dispose();audio.current=null;},[]);
 useEffect(()=>{
   if(paused||embedded||view.phase===StellarPhase.Paused||!sound)audio.current?.suspend();
   else void audio.current?.resume();
 },[paused,embedded,view.phase,sound]);
 useEffect(()=>{
  const abort=new AbortController();let raf=0,last=0,budget=0,prior=0,blocked=0,neutralPad=false,reported=false,event=0,visual='',visible='';
  let page:Page=trial?'flight':'cover',sector=0,unlocked=1;
  active.current=done.current=false;error(false);load(true);setView(initial);release();
  const start=(c:StellarCore,mask=0)=>{c.st_start(sector,trial?(untimedTrial?2:1):0);page='flight';blocked=mask&(A|B);event=0;};
  const neutral=(c?:StellarCore)=>{release();c?.st_release();prior=0;neutralPad=true;last=budget=0;};
  const lostFocus=()=>controls.current();
  const visibility=()=>{
   lostFocus();
   if(document.hidden)audio.current?.suspend();
   else if(!live.current.paused&&!localPause.current&&audio.current?.enabled)void audio.current.resume();
  };
  document.addEventListener('visibilitychange',visibility);window.addEventListener('blur',lostFocus);
  const step=(c:StellarCore,ms:number)=>{
   if(abort.signal.aborted)return;
   const ref=live.current;
   if(document.hidden||ref.paused){neutral(c);last=ms;}
   else{
    if(last&&!done.current)budget+=Math.min(66,ms-last);last=ms;
    while(budget>=1000/60&&!done.current){
     budget-=1000/60;
     let mask=pulse.current;pulse.current=0;held.current.forEach(v=>{mask|=v;});
     const pad=padRead();if(!pad)neutralPad=false;if(!neutralPad)mask|=pad;
     const edges=mask&~prior;prior=mask;
     if(page==='cover'){if(edges&(A|B))page='dock';}
     else if(page==='dock'){
      if(edges&L)sector=Math.max(0,sector-1);
      if(edges&R)sector=Math.min(unlocked-1,STELLAR_SECTORS-1,sector+1);
      if(edges&A)start(c,mask);else if(edges&B)page='cover';
     }else if(page==='ending'){if(edges&(A|B))page='dock';}
     else{
      const before=c.st_get(2);
      if(!trial&&before===StellarPhase.Clear){
       if(edges&A){if(sector===STELLAR_SECTORS-1)page='ending';else{sector++;start(c,mask);}}
       else if(edges&B)page='dock';
      }else if(!trial&&before===StellarPhase.Lost){
       if(edges&B)start(c,mask);else if(edges&A)page='dock';
      }else{
       blocked&=mask;c.st_tick(mask&~blocked);
       const result=c.st_get(2);
       if(!reported&&(c.st_get(5)!==0||c.st_get(6)!==32||c.st_get(13)>0||c.st_get(14)>0)){
        reported=true;ref.onPlayable?.();
       }
       const e=c.st_get(16);
       if(e!==event){event=e;playCabinetEffect(c.st_get(17),effects.notes);}
       if(result>=StellarPhase.Clear){
        if(trial){
         done.current=true;if(result===StellarPhase.Clear)ref.onScore?.(c.st_get(19));
         ref.onTrialEnd?.(result===StellarPhase.Clear);
        }else if(result===StellarPhase.Clear){
         const next=Math.max(unlocked,sector+2);
         if(next!==unlocked){unlocked=next;try{localStorage.setItem(saveKey,String(unlocked));}catch{/* In-session play. */}}
         ref.onScore?.(c.st_get(19));
        }
       }
      }
     }
    }
   }
   const f=page==='flight'?readStellar(c):undefined;
   const k=[page,sector,unlocked,f?.phase,+!!f?.stopped].join('|');
   if(visible!==k){visible=k;setView({page,sector,phase:f?.phase??0,frozen:!!f?.stopped,unlocked});}
   const key=[k,ref.languageMode,ref.palette,f?.ticks].join('|');
   if(key!==visual){
    const ctx=canvas.current?.getContext('2d');
    if(ctx){drawStellar(ctx,page,f,sector,unlocked,ref.palette,ref.languageMode!=='ENGLISH');visual=key;}
    if(body.current){
     const vals={page,sector,unlocked,phase:f?.phase,ticks:f?.ticks,world:f?.world,x:f?.x,y:f?.y,hp:f?.hp,charges:f?.charges,cd:f?.cd,
      frozen:f?Number(f.stopped):undefined,left:f?.left,relays:f?.relays,shots:f?.shots,uses:f?.uses,hits:f?.frozenHits,
      objects:f?.objects.map(o=>[o.kind,o.x,o.y,o.hp].join(':')).join(','),pulses:f?.friendly.map(v=>v.join(':')).join(',')};
     for(const [key,v] of Object.entries(vals)){const n='data-stellar-'+key;if(v===undefined)body.current.removeAttribute(n);else if(body.current.getAttribute(n)!==String(v))body.current.setAttribute(n,String(v));}
    }
   }
   raf=requestAnimationFrame(t=>step(c,t));
  };
  void loadStellar(coreUrl??asset('core.wasm'),abort.signal).then(c=>{
   if(abort.signal.aborted)return;
   controls.current=()=>neutral(c);
   if(trial)start(c);
   else try{const n=Number(localStorage.getItem(saveKey));if(Number.isInteger(n)&&n>=1&&n<=STELLAR_SECTORS+1)unlocked=n;}catch{/* Session fallback. */}
   active.current=true;load(false);
   if(!live.current.paused&&!body.current?.contains(document.activeElement))focusPocketCabinet(body.current);
   raf=requestAnimationFrame(t=>step(c,t));
  }).catch(()=>{if(!abort.signal.aborted){error(true);load(false);}});
  return ()=>{abort.abort();cancelAnimationFrame(raf);active.current=false;release();controls.current=()=>{};document.removeEventListener('visibilitychange',visibility);window.removeEventListener('blur',lostFocus);};
 },[coreUrl,trial,untimedTrial,attempt]);
 const keyboard=(e:KeyboardEvent<HTMLElement>,down:boolean)=>{
  if(!down)held.current.delete(e.code);
  if(e.metaKey||e.altKey||e.ctrlKey||(e.key==='Enter'&&e.target instanceof HTMLButtonElement))return;
  const mask=keys[e.key.length===1?e.key.toLowerCase():e.key];if(!mask||(mask===P&&embedded))return;
  e.preventDefault();if(down&&!e.repeat)input(e.code,mask);
 };
 const touch=(e:PointerEvent<HTMLButtonElement>,m:number)=>{
  if(e.button!==0||!active.current||paused||done.current)return;
  e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);lastTouch.current={mask:m,at:performance.now()};input('p'+e.pointerId,m);
 };
 const audioToggle=()=>{
  if(sound){void audio.current?.set(false);toggleSound(false);return;}
  audio.current??=new StarSignalAudio(pocketAudio);
  void audio.current.set(true).then(toggleSound).catch(()=>toggleSound(false));
 };
 const t=(value:Parameters<typeof gameText>[1])=>gameText(languageMode,value);
 const key=(m:number,label:string)=><button key={m} type="button" className={m===P?'arduboy-case-reset':'arduboy-control'} aria-label={label} data-stellar-button={m}
  disabled={loading||failed||paused} onPointerDown={e=>touch(e,m)}
  onPointerUp={e=>{held.current.delete('p'+e.pointerId);lastTouch.current={mask:m,at:performance.now()};}}
  onPointerCancel={e=>{held.current.delete('p'+e.pointerId);pulse.current&=~m;}} onLostPointerCapture={e=>held.current.delete('p'+e.pointerId)}
  onClick={e=>{
   const n=e.nativeEvent as MouseEvent&{pointerType?:string;sourceCapabilities?:{firesTouchEvents?:boolean}};
   if(active.current&&!paused&&!done.current&&!e.detail&&!n.pointerType&&!n.sourceCapabilities?.firesTouchEvents&&
    !(lastTouch.current.mask===m&&performance.now()-lastTouch.current.at<350))pulse.current|=m;
  }}>{m>=A?label:null}</button>;
 const slots:StellarSlots={lcd:<canvas ref={canvas} width={128} height={64} aria-label={t(C.display)}/>,
  directions:[key(U,t(C.up)),key(L,t(C.left)),key(D,t(C.down)),key(R,t(C.right))],
  actions:[key(A,'A'),key(B,'B')],menu:!embedded&&view.page==='flight'&&view.phase<=StellarPhase.Paused?key(P,t(C.menu)):undefined,native:true,compact:embedded};
 const help=failed?C.error:loading?C.loading:view.page==='cover'?C.cover:view.page==='dock'?C.dock:view.page==='ending'?C.ending:
  view.phase===StellarPhase.Paused?C.paused:view.phase===StellarPhase.Clear?(trial?C.rescued:C.won):
  view.phase===StellarPhase.Lost?(trial?C.noRescue:C.missed):view.frozen?C.freeze:(trial?C.trial:C.help);
 return <section className="stellar-impact-pilot arduboy-device" tabIndex={0} ref={body} lang={languageMode==='ENGLISH'?'en':'ja'} data-stellar-trial={trial||undefined}
  aria-label={t(C.title)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))controls.current();}}
  onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t(C.back)}</button>}
   <h1>{t(C.title)} <small>{t(C.edition)}</small></h1><button type="button" aria-pressed={sound} onClick={audioToggle}>{t(C.sound)}</button>
  </header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}
   <figcaption aria-live="polite">{view.page==='dock'&&!loading&&!failed&&<strong>{t(routes[view.sector])} · </strong>}{t(help)}</figcaption>
  </figure>
  {failed&&<button type="button" onClick={()=>retry(v=>v+1)}>{t(C.retry)}</button>}
  {!embedded&&<footer>Stellar Impact © Athene Allen ·{' '}
   <a href={asset('COPYING.txt')} target="_blank" rel="noopener noreferrer">MIT</a>{' · '}
   <a href={asset('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{t(C.source)}</a>{' · '}
   <a href={official} target="_blank" rel="noopener noreferrer">{t(C.upstream)}</a>
  </footer>}
 </section>;
}
export default StellarImpactPilot;
