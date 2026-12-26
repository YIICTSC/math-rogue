import {useEffect,useLayoutEffect,useRef,useState,type KeyboardEvent,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {openCaravan,readCaravan,type CaravanCore,type CaravanPalette,type CaravanScene} from './caravanCore';
import {drawCaravan} from './caravanDraw';
import './knight-caravan-crossing.css';
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
const SAVE='learning-rogue:knight-caravan-crossing:v1';
const base=import.meta.env.BASE_URL+'arcade/knight-caravan-crossing/';
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const copy={
 "title": [
  "跳び駒の通学路",
  "Knight Caravan Crossing",
  "とびごまの つうがくろ"
 ],
 "cover": [
  "すべての旅駒を向こう端へ。",
  "Guide every courier to its far gate.",
  "すべての たびごまを むこうへ。"
 ],
 "choose": [
  "十字で道を選び、Aで開始。",
  "Choose a route, then A.",
  "じゅうじで みちを えらび、A。"
 ],
 "guide": [
  "十字でマス、Aで駒・行先。旅駒はL字、中立駒は縦横1マス。空きマスのみ。B取消。",
  "D-pad: square. A: select/move. Couriers jump L; blocks slide 1. Empty cells only. B cancels.",
  "じゅうじで ます、Aで こまと いきさき。たびごまは Lじ、しかくは ひとます。Bで とりけし。"
 ],
 "win": [
  "全員到着！ Aで次、Bで一覧。",
  "All arrived! A: next; B: list.",
  "ぜんいん ついた！ Aで つぎ、Bで えらぶ。"
 ],
 "shortwin": [
  "全員が向こう端に到着！",
  "Every courier reached the far gate!",
  "ぜんいん むこうへ ついた！"
 ],
 "lose": [
  "手数切れ・移動不能。",
  "Move budget or legal routes exhausted.",
  "てすうか いける みちが なくなった。"
 ],
 "retry": [
  "Aで同じ道、Bで一覧。",
  "A: retry; B: list.",
  "Aで おなじ みち、Bで えらぶ。"
 ],
 "pause": [
  "一時停止。Aで再開、Bで一覧。",
  "Paused. A: resume; B: list.",
  "おやすみ。Aで つづける、Bで えらぶ。"
 ],
 "all": [
  "全8路クリア！",
  "All eight routes complete!",
  "8みち ぜんぶ できた！"
 ],
 "time": [
  "時間切れ",
  "Time over",
  "じかんぎれ"
 ],
 "wait": [
  "通学路を準備中…",
  "Preparing the caravan…",
  "つうがくろを じゅんびちゅう…"
 ],
 "error": [
  "通学路を読み込めなかった",
  "Could not load the route",
  "みちを よみこめなかった"
 ],
 "reload": [
  "再読み込み",
  "Reload",
  "もういちど よむ"
 ],
 "back": [
  "戻る",
  "Back",
  "もどる"
 ],
 "left": [
  "左",
  "Left",
  "ひだり"
 ],
 "right": [
  "右",
  "Right",
  "みぎ"
 ],
 "up": [
  "上",
  "Up",
  "うえ"
 ],
 "down": [
  "下",
  "Down",
  "した"
 ],
 "lcd": [
  "通学路の液晶",
  "Knight Caravan LCD",
  "つうがくろの がめん"
 ],
 "source": [
  "出典",
  "Source",
  "しゅってん"
 ],
 "build": [
  "ビルド",
  "Build",
  "ビルド"
 ],
 "menu": [
  "MENU",
  "MENU",
  "MENU"
 ]
} as const;
export type KnightCaravanCrossingSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:CaravanPalette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;trialVariant?:number;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(slots:KnightCaravanCrossingSlots)=>ReactNode};
type Machine={core?:CaravanCore;scene:CaravanScene;stage:number;open:number;best:number;scores:number[];moveRecords:number[];pause:boolean;ended:boolean;qualified:boolean};
const SAVE_LIMIT=800;
const initial=(short:boolean):Machine=>({scene:short?'field':'title',stage:0,open:1,best:0,scores:Array(8).fill(0),moveRecords:Array(8).fill(0),pause:false,ended:false,qualified:false});
function gamepad(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;
 const d=(i:number)=>p.buttons[i]?.pressed;
 return ((d(14)||(p.axes[0]??0)<-.55)?L:0)|((d(15)||(p.axes[0]??0)>.55)?R:0)|
 ((d(12)||(p.axes[1]??0)<-.55)?U:0)|((d(13)||(p.axes[1]??0)>.55)?D:0)|(d(0)?A:0)|(d(1)?B:0)|(d(9)?MENU:0);
}
export function KnightCaravanCrossing({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostTimedOut=false,untimedTrial=false,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd,cut=short&&hostTimedOut&&!untimedTrial;
 const root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),machine=useRef<Machine>(initial(short));
 const latest=useRef({paused,cut,untimedTrial,onPlayable,onTrialEnd,onScore});
 latest.current={paused,cut,untimedTrial,onPlayable,onTrialEnd,onScore};
 const input=useRef({keys:new Map<string,number>(),touch:new Map<number,number>(),pad:0,blockPad:true,lastPointer:-1000});
 const [status,setStatus]=useState<'wait'|'ok'|'error'>('wait'),[attempt,setAttempt]=useState(0),[revision,refresh]=useState(0);
 const redraw=()=>refresh(n=>n+1),m=machine.current;
 const canAct=()=>!!machine.current.core&&!latest.current.paused&&!latest.current.cut&&!document.hidden;
 function clear(){const i=input.current;i.keys.clear();i.touch.clear();i.pad=0;i.blockPad=true;}
 function save(v:Machine){try{localStorage.setItem(SAVE,JSON.stringify({open:v.open,best:v.best,scores:v.scores,moveRecords:v.moveRecords}));}catch{}}
 function begin(){
  const v=machine.current;if(!v.core)return;
  v.scene='field';v.pause=false;v.ended=false;v.qualified=false;v.core.caravan_begin(v.stage,+short,+latest.current.untimedTrial);clear();redraw();
 }
 function action(edge:number){
  const v=machine.current,c=v.core,o=latest.current;if(!c||!canAct()||(short&&v.ended))return;
  if(v.scene==='title'){if(edge&A){v.stage=v.open-1;v.scene='levels';clear();redraw();}return;}
  if(v.scene==='levels'){
   if(edge&(L|U))v.stage=Math.max(0,v.stage-1);
   else if(edge&(R|D))v.stage=Math.min(v.open-1,v.stage+1);
   else if(edge&A){begin();return;}
   else if(edge&B)v.scene='title';
   redraw();return;
  }
  if(v.scene==='complete'){if(edge&(A|B)){v.stage=v.open-1;v.scene='levels';clear();redraw();}return;}
  const phase=c.caravan_get(0);
  if(!short&&!phase&&edge===MENU){v.pause=!v.pause;clear();redraw();return;}
  if(v.pause){if(edge&A){v.pause=false;clear();redraw();}else if(edge&B){v.scene='levels';v.pause=false;clear();redraw();}return;}
  if(phase){
   if(!short&&edge===B){v.scene='levels';clear();redraw();}
   else if(!short&&edge===A){if(phase===1&&v.stage===7){v.scene='complete';clear();redraw();}else{if(phase===1)v.stage++;begin();}}
   return;
  }
  const before=c.caravan_get(10),result=c.caravan_step(edge);
  if(short&&!v.qualified&&c.caravan_get(10)>before){v.qualified=true;o.onPlayable?.();}
  redraw();
  if(!result)return;
  clear();
  if(short){v.ended=true;if(result===1)o.onScore?.(c.caravan_get(14));o.onTrialEnd?.(result===1);}
  else if(result===1){
   const s=c.caravan_get(14);v.open=Math.max(v.open,Math.min(8,v.stage+2));v.best=Math.max(v.best,s);
   v.scores[v.stage]=Math.max(v.scores[v.stage],s);const used=c.caravan_get(10),old=v.moveRecords[v.stage];v.moveRecords[v.stage]=old?Math.min(old,used):used;save(v);o.onScore?.(s);
  }
 }
 const actionRef=useRef(action);actionRef.current=action;
 useEffect(()=>{
  const abort=new AbortController();let frame=0;machine.current=initial(short);setStatus('wait');clear();
  const blur=()=>clear();window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  void openCaravan(coreUrl??base+'core.wasm',abort.signal).then(core=>{
   if(abort.signal.aborted)return;
   const v=machine.current;v.core=core;
   if(short)core.caravan_begin(0,1,+latest.current.untimedTrial);
   else try{
    const record=JSON.parse(localStorage.getItem(SAVE)??'{}');
    if(Array.isArray(record.scores)&&record.scores.length===8&&record.scores.every((n:unknown)=>Number.isInteger(n)&&Number(n)>=0&&Number(n)<=SAVE_LIMIT)){
     const scores=record.scores as number[];let open=1;while(open<8&&scores[open-1]>0)open++;v.open=open;v.best=Math.max(...scores);v.scores=[...scores];if(Array.isArray(record.moveRecords)&&record.moveRecords.length===8&&record.moveRecords.every((n:unknown)=>Number.isInteger(n)&&Number(n)>=0&&Number(n)<=13))v.moveRecords=[...record.moveRecords];
    }
   }catch{}
   setStatus('ok');redraw();
   if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);
   function poll(){
    if(abort.signal.aborted)return;
    const i=input.current,o=latest.current,p=gamepad();
    if(o.paused||o.cut||document.hidden){if(i.pad)i.blockPad=true;i.pad=0;}
    else{
     if(!p)i.blockPad=false;
     if(!i.blockPad){const edge=p&~i.pad;i.pad=p;
      if(edge){const chosen=[L,R,U,D,A,B,MENU].find(k=>edge&k);if(chosen&&!(short&&chosen===MENU))actionRef.current(chosen);}
     }
    }
    frame=requestAnimationFrame(poll);
   }
   frame=requestAnimationFrame(poll);
  }).catch(()=>{if(!abort.signal.aborted)setStatus('error');});
  return()=>{abort.abort();cancelAnimationFrame(frame);machine.current.core=undefined;window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',blur);};
 },[coreUrl,short,attempt]);
 useEffect(()=>{if(paused||cut)clear();},[paused,cut]);
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(k:keyof typeof copy)=>copy[k][lang];
 const state=m.core&&m.scene==='field'?readCaravan(m.core):undefined;
 const phase=cut?3:state?.phase??0;
 const caption=status==='wait'?'wait':status==='error'?'error':m.scene==='title'?'cover':m.scene==='levels'?'choose':m.scene==='complete'?'all':phase===3?'time':m.pause?'pause':phase===1?short?'shortwin':'win':phase===2?'lose':'guide';
 useLayoutEffect(()=>{
  if(status!=='ok')return;
  const context=lcd.current?.getContext('2d');if(!context)return;
  drawCaravan(context,m.scene,state,short?8:m.stage,m.open,m.best,lang,palette,m.pause,cut);
 },[revision,status,palette,lang,cut,short,m.scene,m.stage,m.open,m.best,m.pause,state?.actions,state?.phase]);
 function keyboard(e:KeyboardEvent<HTMLElement>,down:boolean){
  const k=keys[e.key.length===1?e.key.toLowerCase():e.key];
  if(!k||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||embedded&&k===MENU||((e.key===' '||e.key==='Enter')&&e.target instanceof HTMLButtonElement))return;
  e.preventDefault();const i=input.current;
  if(!down){i.keys.delete(e.code);return;}
  if(e.repeat||i.keys.has(e.code)||!canAct())return;
  i.keys.set(e.code,k);action(k);
 }
 function pointer(e:ReactPointerEvent<HTMLButtonElement>,k:number){
  if(!canAct()||e.button!==0)return;
  e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);const i=input.current;i.touch.set(e.pointerId,k);i.lastPointer=performance.now();root.current?.focus({preventScroll:true});action(k);
 }
 function lift(e:ReactPointerEvent<HTMLButtonElement>){input.current.touch.delete(e.pointerId);input.current.lastPointer=performance.now();}
 const btn=(k:number,label:string)=><button key={k} type="button" data-caravan-control={k} className={k===MENU?'arduboy-case-reset':'arduboy-control'}
  aria-label={label} disabled={status!=='ok'||paused||cut} onPointerDown={e=>pointer(e,k)} onPointerUp={lift} onPointerCancel={lift} onLostPointerCapture={lift}
  onClick={e=>{if(e.detail||!canAct()||performance.now()-input.current.lastPointer<=350)return;action(k);}}>{k>=A?label:undefined}</button>;
 const slots:KnightCaravanCrossingSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t('lcd')} data-caravan-lang={lang}/>,
  directions:[btn(U,t('up')),btn(L,t('left')),btn(D,t('down')),btn(R,t('right'))],actions:[btn(A,'A'),btn(B,'B')],menu:!embedded&&m.scene==='field'&&!phase?btn(MENU,t('menu')):undefined,native:true,compact:embedded};
 const data=Object.fromEntries(Object.entries({...state,scene:m.scene,stage:short?8:m.stage,open:m.open,best:m.best,scores:m.scores,moveRecords:m.moveRecords,pause:+m.pause,cut:+cut,phase}).map(([k,v])=>['data-caravan-'+k,String(v)]));
 return <section {...data} className="knight-caravan-crossing arduboy-device" ref={root} tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')}
  onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clear();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(caption)}{!short&&phase===2?' '+t('retry'):''}</figcaption></figure>
  <span className="caravan-reader" aria-live="polite">{t(caption)}</span>
  {status==='error'&&<button type="button" onClick={()=>setAttempt(n=>n+1)}>{t('reload')}</button>}
  {!embedded&&<footer>Miguel Riaza Valverde · Hippodrome (rules reference) · <a href={base+'SOURCE.txt'}>{t('source')}</a> · <a href={base+'COPYING.txt'}>GPLv3 (reference)</a> · <a href={base+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default KnightCaravanCrossing;
