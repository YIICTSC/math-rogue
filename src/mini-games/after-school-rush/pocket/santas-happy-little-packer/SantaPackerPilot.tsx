import { usePocketNativeAudio } from '../nativeAudio';
import { focusPocketCabinet } from '../focusPocketCabinet';
import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {gameText} from '../../copy';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {loadPacker,readPacker,PACKER_BOARDS,PackerPhase,type PackerCore,type PackerPalette,type PackerScreen} from './packerCore';
import {drawPacker} from './packerVisual';
import {WinterCargoMusic,playCabinetEffect} from './packerMusic';
import { usePocketEffects } from '../pocketSound';
import { PACKER_KEY } from '../licensedEntries';
import './packer.css';

const C={
 title:['サンタのつめこみパズル','Santa’s Happy Little Packer','サンタの つめこみ パズル'],
 subtitle:['学ロ・星の配達便','Learning Rogue: Starlight Cargo','がくロ・ほしの はいたつびん'],
 cover:['AかBで出発。そりをすき間なくつめよう！','A or B to depart. Fill your sleigh without leaving a gap!','Aか Bで しゅっぱつ。そりを すきまなく つめよう！'],
 route:['左右で見たい荷台を選び、Aで開始。Bでタイトルへ。','Left/Right picks a route; A starts; B returns.','ひだり・みぎで えらぶ。Aで はじめる。Bで タイトルへ。'],
 choose:['左右で荷物を選び、Aで持つ。A＋Bで最初から。','Choose a parcel with Left/Right and pick it up with A. A+B restarts.','ひだり・みぎで にもつを えらび、Aで もつ。A＋Bで はじめから。'],
 place:['十字キーで移動。Aで置く、Bで選び直す。','D-pad moves it. A packs it; B returns to the parcels.','じゅうじキーで うごく。Aで おく、Bで えらびなおす。'],
 conflict:['重なった場所や、置いた荷物は使えません。','Occupied cells and parcels already packed cannot be used.','かさなる ところや、おいた にもつは つかえないよ。'],
 reset:['この荷台を最初から。','This route has been restarted.','この にだいを はじめから。'],
 clear:['満載！ Aで次の荷台、Bで一覧。','Full! A for the next route; B for the list.','いっぱい！ Aで つぎ、Bで いちらん。'],
 trialClear:['満載！','Full!','いっぱい！'],
 ending:['12の荷台をすべて満載にできた！','All 12 sleighs are filled!','12の にだいが ぜんぶ いっぱい！'],
 loading:['荷台を準備しています…','Preparing the sleigh…','にだいを じゅんびちゅう…'],
 failed:['荷台を読み込めませんでした。','Could not load the sleigh.','にだいが よみこめなかった。'],
 retry:['読み直す','Retry','よみなおす'],
 display:['荷台を形の異なる荷物で埋めるパズル','Fill the sleigh with parcels of different shapes','かたちの ちがう にもつで そりを うめる パズル'],
 upstream:['原作コード','Original code','げんさく コード'],source:['出典','Source notice','しゅってん'],
 back:['戻る','Back','もどる'],music:['音楽','Music','おんがく'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],
} as const;
const names=[
 ['星町の小さなそり','Starlight Starter','ほしまちの ちいさな そり'],
 ['校庭の雪小道','Snowy Schoolyard','こうていの ゆきこみち'],
 ['読書室の贈り物','Reading-room Parcels','どくしょしつの おくりもの'],
 ['街灯通りの配達','Lantern Lane','がいとうどおりの はいたつ'],
 ['灯台の積み荷','Lighthouse Cargo','とうだいの つみに'],
 ['真夜中の展望台','Midnight Overlook','まよなかの てんぼうだい'],
 ['窓明かりの市場','Winter Market','まどあかりの いちば'],
 ['雪洞を抜けて','Beneath the Snow','ゆきどうを ぬけて'],
 ['月影の橋','Moonshadow Bridge','つきかげの はし'],
 ['結晶坂の荷台','Crystal Hill Sled','けっしょうざかの にだい'],
 ['白樺の郵便局','Birch Grove Post','しらかばの ゆうびんきょく'],
 ['星明かりの終点','Last Starlight Stop','ほしあかりの しゅうてん'],
] as const;
const L=1,R=2,U=4,D=8,A=16,B=32;
const byKey:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A};
const storage='learning-rogue:starlight-packer:v1';
const original='https://github.com/eried/ArduboyXmasGame/blob/93b6456f3973de4c858821bd74cd020375c757a5/xmasgame/game.ino';
const asset=(value:string)=>new URL('arcade/santas-happy-little-packer/'+value,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
function controller(){
 try{
   const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;
   return (p.buttons[14]?.pressed||(p.axes[0]??0)<-.25?L:0)|(p.buttons[15]?.pressed||(p.axes[0]??0)>.25?R:0)|
    (p.buttons[12]?.pressed||(p.axes[1]??0)<-.25?U:0)|(p.buttons[13]?.pressed||(p.axes[1]??0)>.25?D:0)|
    (p.buttons[0]?.pressed?A:0)|(p.buttons[1]?.pressed?B:0);
 }catch{return 0;}
}
type Scene='cover'|'route'|'level'|'ending';
type View={page:Scene;l:number;unlocked:number;phase:number;notice:number;left:number};
const first:View={page:'cover',l:0,unlocked:1,phase:0,notice:0,left:0};
export type PackerSlots={lcd:ReactNode;directions:readonly [ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;native:true;compact:boolean};
type Props={languageMode?:LanguageMode;palette?:PackerPalette;embedded?:boolean;paused?:boolean;coreUrl?:string;
 renderDevice?:(props:PackerSlots)=>ReactNode;onBack?:()=>void;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void;};
export function SantaPackerPilot({languageMode='JAPANESE',palette='original',embedded=false,paused=false,coreUrl,renderDevice,onBack,onPlayable,onTrialEnd,onScore}:Props){
 const pocketAudio=usePocketNativeAudio();
 const trial=embedded&&!!onTrialEnd, scene=useRef<HTMLElement>(null),cv=useRef<HTMLCanvasElement>(null), held=useRef(new Map<string,number>());
 const pulse=useRef(0),loaded=useRef(false),done=useRef(false),audio=useRef<WinterCargoMusic|null>(null);
 const lastTouch=useRef({mask:0,at:-1000}), resetKeys=useRef<()=>void>(()=>{});
 const [view,show]=useState(first),[error,setError]=useState(false),[loading,setLoading]=useState(true),[reload,setReload]=useState(0),[music,setMusic]=useState(false);
 const effects=usePocketEffects(PACKER_KEY,paused);
 const live=useRef({languageMode,palette,paused,onPlayable,onTrialEnd,onScore});
 live.current={languageMode,palette,paused,onPlayable,onTrialEnd,onScore};
 const release=()=>{held.current.clear();pulse.current=0;};
 const press=(id:string,n:number)=>{if(loaded.current&&!live.current.paused&&!done.current){held.current.set(id,n);pulse.current|=n;}};
 useEffect(()=>()=>{audio.current?.dispose();audio.current=null;},[]);
 useEffect(()=>{
  if(!music||embedded||paused)audio.current?.suspend();
  else void audio.current?.resume();
 },[music,embedded,paused]);
 useEffect(()=>{
  const abort=new AbortController();let raf=0,last=0,budget=0,previous=0,reported=false,neutralPad=false,renderKey='',viewKey='',event=0,blocked=0;
  let page:Scene=trial?'level':'cover',level=0,unlocked=1;
  loaded.current=done.current=false;release();show(first);setError(false);setLoading(true);
  const reset=(c?:PackerCore)=>{release();c?.sp_release();previous=0;last=budget=0;neutralPad=true;};
  const start=(c:PackerCore,mask=0)=>{c.sp_start(level,trial?1:0);page='level';event=0;blocked=mask&(A|B);};
  const focusLost=()=>resetKeys.current();
  const visibility=()=>{focusLost();if(document.hidden)audio.current?.suspend();else if(!live.current.paused&&audio.current?.enabled)void audio.current.resume();};
  document.addEventListener('visibilitychange',visibility);window.addEventListener('blur',focusLost);
  const step=(c:PackerCore,ms:number)=>{
   if(abort.signal.aborted)return;
   const ref=live.current;
   if(document.hidden||ref.paused){reset(c);last=ms;}
   else{
    if(last&&!done.current)budget+=Math.min(66,ms-last);last=ms;
    while(budget>=1000/60&&!done.current){
     budget-=1000/60;
     let mask=pulse.current; pulse.current=0;held.current.forEach(n=>{mask|=n;});
     const gp=controller();if(!gp)neutralPad=false;if(!neutralPad)mask|=gp;
     const edge=mask&~previous;previous=mask;
     if(page==='cover'){if(edge&(A|B))page='route';}
     else if(page==='route'){
      if(edge&L)level=Math.max(0,level-1);
      if(edge&R)level=Math.min(unlocked-1,PACKER_BOARDS-1,level+1);
      if(edge&A)start(c,mask);else if(edge&B)page='cover';
     }else if(page==='ending'){if(edge&(A|B))page='route';}
     else{
      const was=c.sp_get(2);
      if(was===PackerPhase.Clear&&!trial){
       if(edge&A){if(level===PACKER_BOARDS-1)page='ending';else{level++;start(c,mask);}}
       else if(edge&B)page='route';
      }else{
       blocked&=mask;
       c.sp_tick(mask&~blocked);
       const phase=c.sp_get(2), change=c.sp_get(13);
       if(phase===PackerPhase.Place&&!reported){reported=true;live.current.onPlayable?.();}
       if(event!==change){event=change;playCabinetEffect(c.sp_get(12),effects.notes);}
       if(phase===PackerPhase.Clear){
        if(trial){done.current=true;ref.onScore?.(c.sp_get(10));ref.onTrialEnd?.(true);}
        else{
         const next=Math.max(unlocked,level+2);
         if(next!==unlocked){unlocked=next;try{localStorage.setItem(storage,String(unlocked));}catch{/* In-session play is retained. */}}
         ref.onScore?.(level+1);
        }
       }
      }
     }
    }
   }
   const key=[page,level,unlocked,page==='level'?Array.from({length:17},(_,i)=>c.sp_get(i)).join():null,ref.palette,ref.languageMode].join('|');
   if(key!==renderKey){
    const s=page==='level'?readPacker(c):undefined, v:View={page,l:level,unlocked,phase:s?.phase??0,notice:s?.notice??0,left:s?.left??0};
    const sig=[page,level,unlocked,v.phase,v.notice,v.left].join();
    if(sig!==viewKey){viewKey=sig;show(v);}
    if(scene.current){
     const fields={page,stage:level,unlocked,phase:v.phase,x:s?.x,y:s?.y,filled:s?.filled,left:s?.left,pick:s?.selection,notice:s?.notice,moves:s?.moves,valid:s?Number(s.canPlace):undefined};
     for(const [field,value] of Object.entries(fields)){const name='data-packer-'+field;if(value===undefined)scene.current.removeAttribute(name);else scene.current.setAttribute(name,String(value));}
    }
    const cr=cv.current?.getContext('2d');if(cr){renderKey=key;drawPacker(cr,page,s,level,unlocked,ref.palette,ref.languageMode!=='ENGLISH');}
   }
   raf=requestAnimationFrame(t=>step(c,t));
  };
  void loadPacker(coreUrl??asset('core.wasm'),abort.signal).then(c=>{
   if(abort.signal.aborted)return;
   resetKeys.current=()=>reset(c);
   if(trial)start(c);
   else try{const n=Number(localStorage.getItem(storage));if(Number.isInteger(n)&&n>=1&&n<=PACKER_BOARDS+1)unlocked=n;}catch{/* Optional persistence. */}
   loaded.current=true;setLoading(false);
   if(!live.current.paused&&!scene.current?.contains(document.activeElement))focusPocketCabinet(scene.current);
   raf=requestAnimationFrame(t=>step(c,t));
  }).catch(()=>{if(!abort.signal.aborted){setError(true);setLoading(false);}});
  return ()=>{abort.abort();cancelAnimationFrame(raf);loaded.current=false;release();resetKeys.current=()=>{};document.removeEventListener('visibilitychange',visibility);window.removeEventListener('blur',focusLost);};
 },[coreUrl,trial,reload]);

 const keyboard=(e:KeyboardEvent<HTMLElement>,down:boolean)=>{
  if(!down)held.current.delete(e.code);
  if(e.ctrlKey||e.altKey||e.metaKey||(e.key==='Enter'&&e.target instanceof HTMLButtonElement))return;
  const bit=byKey[e.key.length===1?e.key.toLowerCase():e.key];if(!bit)return;e.preventDefault();
  if(down&&!e.repeat)press(e.code,bit);
 };
 const startPointer=(e:PointerEvent<HTMLButtonElement>,bit:number)=>{
  if(e.button!==0||!loaded.current||paused||done.current)return;
  e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);lastTouch.current={mask:bit,at:performance.now()};press('p'+e.pointerId,bit);
 };
 const musicClick=()=>{
  if(music){audio.current?.setEnabled(false);setMusic(false);return;}
  audio.current??=new WinterCargoMusic(pocketAudio);
  void audio.current.setEnabled(true).then(ok=>setMusic(ok)).catch(()=>setMusic(false));
 };
 const t=(q:Parameters<typeof gameText>[1])=>gameText(languageMode,q);
 const key=(bit:number,label:string)=><button key={bit} type="button" className="arduboy-control" aria-label={label} data-packer-button={bit}
  disabled={loading||error||paused} onPointerDown={e=>startPointer(e,bit)}
  onPointerUp={e=>{held.current.delete('p'+e.pointerId);lastTouch.current={mask:bit,at:performance.now()};}}
  onPointerCancel={e=>{held.current.delete('p'+e.pointerId);pulse.current&=~bit;}} onLostPointerCapture={e=>held.current.delete('p'+e.pointerId)}
  onClick={e=>{
   const n=e.nativeEvent as MouseEvent&{pointerType?:string;sourceCapabilities?:{firesTouchEvents?:boolean}};
   if(loaded.current&&!paused&&!done.current&&!e.detail&&!n.pointerType&&!n.sourceCapabilities?.firesTouchEvents&&
    !(lastTouch.current.mask===bit&&performance.now()-lastTouch.current.at<350))pulse.current|=bit;
  }}>{bit>=A?label:null}</button>;
 const lcd=<canvas ref={cv} width={128} height={64} aria-label={t(C.display)}/>;
 const slots:PackerSlots={lcd,directions:[key(U,t(C.up)),key(L,t(C.left)),key(D,t(C.down)),key(R,t(C.right))],actions:[key(A,'A'),key(B,'B')],native:true,compact:embedded};
 const help=error?C.failed:loading?C.loading:view.page==='cover'?C.cover:view.page==='route'?C.route:view.page==='ending'?C.ending:
  view.phase===PackerPhase.Clear?(trial?C.trialClear:C.clear):view.notice===1?C.conflict:view.notice===3?C.reset:view.phase===PackerPhase.Place?C.place:C.choose;
 return <section ref={scene} tabIndex={0} lang={languageMode==='ENGLISH'?'en':'ja'} className="starlight-packer arduboy-device"
  data-packer-trial={trial||undefined} aria-label={t(C.title)} onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)}
  onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))resetKeys.current();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t(C.back)}</button>}
   <h1>{t(C.title)} <small>{t(C.subtitle)}</small></h1><button type="button" aria-pressed={music} onClick={musicClick}>{t(C.music)}</button>
  </header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}
   <figcaption aria-live="polite">{view.page==='route'&&!loading&&!error&&<strong>{t(names[view.l])} · </strong>}{t(help)}</figcaption>
  </figure>
  {error&&<button type="button" onClick={()=>setReload(v=>v+1)}>{t(C.retry)}</button>}
  {!embedded&&<footer>Santa's Happy Little Packer © Erwin Ried ·{' '}
    <a href={asset('COPYING.txt')} target="_blank" rel="noopener noreferrer">BSD-3-Clause</a>{' · '}
    <a href={asset('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{t(C.source)}</a>{' · '}
    <a href={original} target="_blank" rel="noopener noreferrer">{t(C.upstream)}</a>
  </footer>}
 </section>;
}
export default SantaPackerPilot;
