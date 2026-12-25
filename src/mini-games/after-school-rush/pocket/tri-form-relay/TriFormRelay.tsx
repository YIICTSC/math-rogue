import {useEffect,useLayoutEffect,useRef,useState,type KeyboardEvent,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {openTri,readTri,type TriCore,type TriPalette,type TriScene} from './triformCore';
import {drawTri} from './triformDraw';
import './tri-form-relay.css';
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64,TICK=150;
const SAVE='learning-rogue:tri-form-relay:v1',base=import.meta.env.BASE_URL+'arcade/tri-form-relay/';
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const copy={
 title:['三形態ロボの採集便','Tri-Form Relay','さんけいたい ロボの さいしゅうびん'],
 cover:['形を変え、品を集めて門を抜けよう。','Change form, collect parcels, pass gates.','かたちを かえ、ひろって もんを ぬけよう。'],
 choose:['十字でコースを選び、Aで開始。Bで案内。','Choose a route with the D-pad, A to start, B for guide.','じゅうじで えらぶ。Aで はじめる、Bで あんない。'],
 info:['四角は低い門、ばねは高い足場、翼は長い谷。','Roll fits low gates, Spring reaches high ledges, Sail crosses long gaps.','しかくは ひくい もん、ばねは たかい あしば、つばさは ながい たに。'],
 guide:['左右移動、A/上でジャンプ、Bで変形。四角は低い門、ばねは高い足場、翼は長い谷。下で急降下。全品と門をそろえ出口へ。','Left/right move, A/up jump, B morph. Roll: low gate; Spring: high ledge; Sail: long gap. Down dives. Collect all and exit.','さゆう いどう、A/うえ とぶ、B へんけい。しかくは ひくいもん、ばねは たかいあしば、つばさは ながいたに。したで おりる。ぜんぶ あつめよう。'],
 win:['採集完了！ Aで次のコース、Bで一覧。','Relay clear! A: next route; B: list.','さいしゅう クリア！ Aで つぎ、Bで えらぶ。'],
 shortwin:['三つの形で採集便を届けた！','Delivered with all three forms!','3つの かたちで とどけた！'],
 lose:['谷に落ちてしまった。翼で長い谷を越えよう。','Fell into the gap. Use Sail for long crossings.','たにに おちた。つばさで こえよう。'],
 retry:['Aでもう一度、Bでコース一覧。','A: retry, B: choose a route.','Aで もういちど、Bで えらぶ。'],
 pause:['一時停止。Aで再開、Bで一覧。','Paused. A: resume, B: list.','おやすみ。Aで つづき、Bで えらぶ。'],
 all:['全8コースを踏破！','All eight routes clear!','8つの みちを すべて クリア！'],
 time:['時間切れ','Time over','じかんぎれ'],
 wait:['コースを読み込み中…','Loading route…','みちを よみこみちゅう…'],
 error:['コースを読み込めなかった','Could not load route','みちを よみこめなかった'],
 reload:['再読み込み','Reload','もういちど よむ'],back:['戻る','Back','もどる'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],
 lcd:['三形態ロボの液晶','Tri-Form LCD','ロボの がめん'],
 source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],menu:['MENU','MENU','MENU']
} as const;
export type TriFormSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:TriPalette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(p:TriFormSlots)=>ReactNode};
type Machine={core?:TriCore;scene:TriScene;stage:number;open:number;best:number;pause:boolean;ended:boolean;last:number};
const initial=(short:boolean):Machine=>({scene:short?'field':'title',stage:0,open:1,best:0,pause:false,ended:false,last:0});
function gamepad(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;const d=(i:number)=>p.buttons[i]?.pressed;
 return ((d(14)||(p.axes[0]??0)<-.55)?L:0)|((d(15)||(p.axes[0]??0)>.55)?R:0)|((d(12)||(p.axes[1]??0)<-.55)?U:0)|((d(13)||(p.axes[1]??0)>.55)?D:0)|(d(0)?A:0)|(d(1)?B:0)|(d(9)?MENU:0);
}
export function TriFormRelay({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,hostTimedOut=false,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd;
 const root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),machine=useRef<Machine>(initial(short));
 const current=useRef({paused,hostTimedOut,hostOwnsDeadline,onPlayable,onTrialEnd,onScore});
 current.current={paused,hostTimedOut,hostOwnsDeadline,onPlayable,onTrialEnd,onScore};
 const input=useRef({keys:new Map<string,number>(),touch:new Map<number,number>(),queue:0,pad:0,blockPad:true,lastPointer:-1000});
 const [status,setStatus]=useState<'wait'|'ok'|'error'>('wait'),[attempt,setAttempt]=useState(0),[revision,refresh]=useState(0);
 const redraw=()=>refresh(n=>n+1),m=machine.current;
 const canAct=()=>!!machine.current.core&&!current.current.paused&&!current.current.hostTimedOut&&!document.hidden;
 const held=()=>Array.from(input.current.keys.values()).concat(Array.from(input.current.touch.values())).reduce((a,b)=>a|b,input.current.pad);
 function clear(){const i=input.current;i.keys.clear();i.touch.clear();i.queue=0;i.pad=0;i.blockPad=true;}
 function begin(){
  const v=machine.current;if(!v.core)return;v.scene='field';v.pause=false;v.ended=false;v.core.triform_begin(v.stage,+short,+current.current.hostOwnsDeadline);v.last=performance.now();clear();redraw();
 }
 function action(edge:number){
  const v=machine.current,c=v.core;if(!c||!canAct()||v.ended&&short||!edge)return;
  if(v.scene==='title'){if(edge&A){v.stage=v.open-1;v.scene='levels';redraw();}else if(edge&B){v.scene='info';redraw();}return;}
  if(v.scene==='info'){if(edge&A){v.stage=v.open-1;v.scene='levels';redraw();}else if(edge&B){v.stage=0;begin();}return;}
  if(v.scene==='levels'){
   if(edge&(L|U))v.stage=Math.max(0,v.stage-1);else if(edge&(R|D))v.stage=Math.min(v.open-1,v.stage+1);
   else if(edge&A){begin();return;}else if(edge&B)v.scene='info';redraw();return;
  }
  if(v.scene==='complete'){if(edge&(A|B)){v.stage=v.open-1;v.scene='levels';redraw();}return;}
  const phase=c.triform_get(0);
  if(!short&&!phase&&edge&MENU){v.pause=!v.pause;v.last=performance.now();clear();redraw();return;}
  if(v.pause){if(edge&A){v.pause=false;v.last=performance.now();clear();redraw();}else if(edge&B){v.scene='levels';v.pause=false;clear();redraw();}return;}
  if(phase){if(!short&&edge&B){v.scene='levels';clear();redraw();}else if(!short&&edge&A){if(phase===1&&v.stage===7){v.scene='complete';redraw();}else{if(phase===1)v.stage++;begin();}}return;}
  input.current.queue|=edge&63;
 }
 function step(now:number){
  const v=machine.current,c=v.core,o=current.current;
  if(!c||!canAct()||v.pause||v.scene!=='field'||v.ended||c.triform_get(0)){v.last=now;return;}
  if(now-v.last<TICK)return;v.last=now;
  // Only continuous movement and glide braking repeat. Form change and jump
  // are one-shot edges, and simultaneous controls combine before this beat.
  const mask=input.current.queue|(held()&(L|R|D));input.current.queue=0;
  const result=c.triform_tick(mask);redraw();if(!result)return;clear();
  if(short){v.ended=true;if(result===1)o.onScore?.(c.triform_get(12));o.onTrialEnd?.(result===1);}
  else if(result===1){
   v.open=Math.max(v.open,Math.min(8,v.stage+2));v.best=Math.max(v.best,c.triform_get(12));
   try{localStorage.setItem(SAVE,JSON.stringify({open:v.open,best:v.best}));}catch{}
   o.onScore?.(c.triform_get(12));
  }
 }
 const actionRef=useRef(action);actionRef.current=action;
 const stepRef=useRef(step);stepRef.current=step;
 const discovered=useRef(false);
 useEffect(()=>{
  const abort=new AbortController();let frame=0;machine.current=initial(short);setStatus('wait');clear();discovered.current=false;
  const blur=()=>{clear();machine.current.last=performance.now();};window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  void openTri(coreUrl??base+'core.wasm',abort.signal).then(core=>{
   if(abort.signal.aborted)return;const v=machine.current;v.core=core;v.last=performance.now();
   if(short)core.triform_begin(0,1,+current.current.hostOwnsDeadline);
   else try{const record=JSON.parse(localStorage.getItem(SAVE)??'{}');if(Number.isInteger(record.open)&&record.open>=1&&record.open<=8)v.open=record.open;if(Number.isInteger(record.best)&&record.best>=0&&record.best<=1000)v.best=record.best;}catch{}
   setStatus('ok');redraw();if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);
   function poll(now:number){
    if(abort.signal.aborted)return;const i=input.current,o=current.current,p=gamepad();
    if(o.paused||o.hostTimedOut||document.hidden){if(i.pad)i.blockPad=true;i.pad=0;}
    else{if(!p)i.blockPad=false;if(!i.blockPad){const edge=p&~i.pad;i.pad=p;if(edge)actionRef.current(edge);}}
    stepRef.current(now);frame=requestAnimationFrame(poll);
   }
   frame=requestAnimationFrame(poll);
  }).catch(()=>{if(!abort.signal.aborted)setStatus('error');});
  return()=>{abort.abort();cancelAnimationFrame(frame);machine.current.core=undefined;window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',blur);};
 },[coreUrl,short,attempt]);
 useEffect(()=>{if(paused||hostTimedOut){clear();machine.current.last=performance.now();}},[paused,hostTimedOut]);
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(k:keyof typeof copy)=>copy[k][lang];
 const state=m.core&&m.scene==='field'?readTri(m.core):undefined,phase=hostTimedOut&&short?3:state?.phase??0;
 const caption=status==='wait'?'wait':status==='error'?'error':m.scene==='title'?'cover':m.scene==='info'?'info':m.scene==='levels'?'choose':m.scene==='complete'?'all':phase===3?'time':m.pause?'pause':phase===1?short?'shortwin':'win':phase===2?'lose':'guide';
 useLayoutEffect(()=>{
  if(status!=='ok')return;const context=lcd.current?.getContext('2d');if(!context)return;
  drawTri(context,m.scene,state,short?8:m.stage,m.open,m.best,lang,palette,m.pause,!!(short&&hostTimedOut));
  if(short&&!discovered.current&&state&&!hostTimedOut){discovered.current=true;current.current.onPlayable?.();}
 },[revision,status,palette,lang,hostTimedOut,short,m.scene,m.stage,m.open,m.best,m.pause,state?.ticks,state?.phase]);
 function keyboard(e:KeyboardEvent<HTMLElement>,down:boolean){
  const k=keys[e.key.length===1?e.key.toLowerCase():e.key];
  if(!k||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||embedded&&k===MENU||((e.key===' '||e.key==='Enter')&&e.target instanceof HTMLButtonElement))return;
  e.preventDefault();const i=input.current;if(!down){i.keys.delete(e.code);return;}
  if(e.repeat||i.keys.has(e.code)||!canAct())return;i.keys.set(e.code,k);action(k);
 }
 function pointer(e:ReactPointerEvent<HTMLButtonElement>,k:number){
  if(!canAct()||e.button!==0)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
  input.current.touch.set(e.pointerId,k);input.current.lastPointer=performance.now();root.current?.focus({preventScroll:true});action(k);
 }
 function lift(e:ReactPointerEvent<HTMLButtonElement>){input.current.touch.delete(e.pointerId);input.current.lastPointer=performance.now();}
 const btn=(k:number,label:string)=><button key={k} type="button" data-triform-control={k} className={k===MENU?'arduboy-case-reset':'arduboy-control'}
  aria-label={label} disabled={status!=='ok'||paused||hostTimedOut} onPointerDown={e=>pointer(e,k)} onPointerUp={lift} onPointerCancel={lift} onLostPointerCapture={lift}
  onClick={e=>{if(!e.detail&&canAct()&&performance.now()-input.current.lastPointer>350)action(k);}}>{k>=A?label:undefined}</button>;
 const slots:TriFormSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t('lcd')} data-triform-lang={lang}/>,
  directions:[btn(U,t('up')),btn(L,t('left')),btn(D,t('down')),btn(R,t('right'))],actions:[btn(A,'A'),btn(B,'B')],menu:!embedded&&m.scene==='field'&&!phase?btn(MENU,t('menu')):undefined,native:true,compact:embedded};
 const data=Object.fromEntries(Object.entries({...state,floor:state?.floor.join(','),gate:state?.gate.join(','),item:state?.item.join(','),scene:m.scene,stage:short?8:m.stage,open:m.open,best:m.best,pause:+m.pause,cut:+(short&&hostTimedOut),phase}).map(([k,v])=>['data-triform-'+k,String(v)]));
 return <section {...data} className="tri-form-relay arduboy-device" ref={root} tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')}
  onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clear();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(caption)}{!short&&phase===2?' '+t('retry'):''}</figcaption></figure>
  <span className="triform-reader" aria-live="polite">{t(caption)}</span>
  {status==='error'&&<button type="button" onClick={()=>setAttempt(n=>n+1)}>{t('reload')}</button>}
  {!embedded&&<footer>PMunch · Arduboy Game Jam 5 · <a href={base+'SOURCE.txt'}>{t('source')}</a> · <a href={base+'COPYING.txt'}>MIT ({lang===1?'reference':'参考'})</a> · <a href={base+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default TriFormRelay;
