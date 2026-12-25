import {useEffect,useLayoutEffect,useRef,useState,type KeyboardEvent,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {openPrism,readPrism,type PrismCore,type PrismPalette,type PrismScene} from './prismCore';
import {drawPrism} from './prismDraw';
import './prism-cargo-path.css';
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
const SAVE='learning-rogue:prism-cargo-path:v1',base=import.meta.env.BASE_URL+'arcade/prism-cargo-path/';
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const copy={
 title:['光台の水路工房','Prism Cargo Path','ひかりだいの すいろこうぼう'],
 cover:['光で資材を運び、水路を越えよう。','Guide cargo with light and cross the canal.','ひかりで しざいを はこび、すいろを こえよう。'],
 choose:['十字で水路を選び、Aで開始。Bで案内。','Choose a canal with the D-pad, A to start, B for guide.','じゅうじで えらぶ。Aで はじめる、Bで あんない。'],
 info:['鏡で光を曲げ、資材を橋に。Aで続き、Bで第1水路。','Bend light with mirrors to form a bridge. A: continue; B: first canal.','かがみで まげ、はしを つくる。Aで つづき、Bで さいしょ。'],
 guide:['十字で移動・向き。Aで光を送り資材を押す。Bで光路を予告。鏡で曲げ、資材を水に入れて橋をつくり出口へ。','D-pad: move/face. A: send light to shift cargo. B: preview. Bend light with mirrors; move cargo into water to bridge it.','じゅうじで いどう、むき。Aで ひかり、Bで ひかりの みち。かがみで まげ、はしを つくって、でぐちへ。'],
 win:['水路開通！ Aで次の水路、Bで水路一覧。','Canal clear! A: next canal; B: list.','すいろ クリア！ Aで つぎ、Bで えらぶ。'],
 shortwin:['橋をつくって、水路を越えた！','Crossed the canal on a new bridge!','はしを つくり、すいろを こえた！'],
 lose:['橋のない水路に落ちてしまった。','You entered the unbridged canal.','はしの ない みずに おちた。'],
 retry:['Aでもう一度、Bで水路一覧。','A: retry, B: choose a canal.','Aで もういちど、Bで えらぶ。'],
 pause:['一時停止。Aで再開、Bで水路一覧。','Paused. A: resume, B: list.','おやすみ。Aで つづき、Bで えらぶ。'],
 all:['全8水路を工事完了！','All eight canals are open!','8つの すいろを すべて クリア！'],
 time:['時間切れ','Time over','じかんぎれ'],
 wait:['水路を読み込み中…','Loading canal…','すいろを よみこみちゅう…'],
 error:['水路を読み込めなかった','Could not load the canal','すいろを よみこめなかった'],
 reload:['再読み込み','Reload','もういちど よむ'],back:['戻る','Back','もどる'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],
 lcd:['光台の液晶','Prism cargo LCD','ひかりだいの がめん'],
 source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],menu:['MENU','MENU','MENU']
} as const;
export type PrismCargoSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:PrismPalette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(p:PrismCargoSlots)=>ReactNode};
type Machine={core?:PrismCore;scene:PrismScene;stage:number;open:number;best:number;pause:boolean;ended:boolean};
const initial=(short:boolean):Machine=>({scene:short?'field':'title',stage:0,open:1,best:0,pause:false,ended:false});
function gamepad(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;
 const d=(i:number)=>p.buttons[i]?.pressed;
 return ((d(14)||(p.axes[0]??0)<-.55)?L:0)|((d(15)||(p.axes[0]??0)>.55)?R:0)|((d(12)||(p.axes[1]??0)<-.55)?U:0)|((d(13)||(p.axes[1]??0)>.55)?D:0)|(d(0)?A:0)|(d(1)?B:0)|(d(9)?MENU:0);
}
const one=(m:number)=>m&L?L:m&R?R:m&U?U:m&D?D:m&A?A:m&B?B:m&MENU?MENU:0;
export function PrismCargoPath({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,hostTimedOut=false,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd;
 const root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),machine=useRef<Machine>(initial(short));
 const current=useRef({paused,hostTimedOut,hostOwnsDeadline,onPlayable,onTrialEnd,onScore});
 current.current={paused,hostTimedOut,hostOwnsDeadline,onPlayable,onTrialEnd,onScore};
 const input=useRef({keys:new Set<string>(),pad:0,blockPad:true,lastPointer:-1000});
 const [status,setStatus]=useState<'wait'|'ok'|'error'>('wait'),[attempt,setAttempt]=useState(0),[revision,refresh]=useState(0);
 const redraw=()=>refresh(n=>n+1),m=machine.current;
 const canAct=()=>!!machine.current.core&&!current.current.paused&&!current.current.hostTimedOut&&!document.hidden;
 function clear(){const i=input.current;i.keys.clear();i.pad=0;i.blockPad=true;}
 function begin(){
  const v=machine.current;if(!v.core)return;v.scene='field';v.pause=false;v.ended=false;v.core.prism_begin(v.stage,+short,+current.current.hostOwnsDeadline);clear();redraw();
 }
 function action(edge:number){
  const v=machine.current,c=v.core,o=current.current;if(!c||!canAct()||v.ended&&short||!edge)return;
  if(v.scene==='title'){if(edge&A){v.stage=v.open-1;v.scene='levels';redraw();}else if(edge&B){v.scene='info';redraw();}return;}
  if(v.scene==='info'){if(edge&A){v.stage=v.open-1;v.scene='levels';redraw();}else if(edge&B){v.stage=0;begin();}return;}
  if(v.scene==='levels'){
   if(edge&(L|U))v.stage=Math.max(0,v.stage-1);else if(edge&(R|D))v.stage=Math.min(v.open-1,v.stage+1);
   else if(edge&A){begin();return;}else if(edge&B)v.scene='info';
   redraw();return;
  }
  if(v.scene==='complete'){if(edge&(A|B)){v.stage=v.open-1;v.scene='levels';redraw();}return;}
  const phase=c.prism_get(0);
  if(!short&&!phase&&edge===MENU){v.pause=!v.pause;clear();redraw();return;}
  if(v.pause){if(edge&A){v.pause=false;clear();redraw();}else if(edge&B){v.scene='levels';v.pause=false;clear();redraw();}return;}
  if(phase){if(!short&&edge===B){v.scene='levels';clear();redraw();}else if(!short&&edge===A){if(phase===1&&v.stage===7){v.scene='complete';redraw();}else{if(phase===1)v.stage++;begin();}}return;}
  if(edge===MENU)return;
  const result=c.prism_step(edge);redraw();if(!result)return;clear();
  if(short){v.ended=true;if(result===1)o.onScore?.(c.prism_get(9));o.onTrialEnd?.(result===1);}
  else if(result===1){
   v.open=Math.max(v.open,Math.min(8,v.stage+2));v.best=Math.max(v.best,c.prism_get(9));
   try{localStorage.setItem(SAVE,JSON.stringify({open:v.open,best:v.best}));}catch{}
   o.onScore?.(c.prism_get(9));
  }
 }
 const actionRef=useRef(action);actionRef.current=action;
 const discovered=useRef(false);
 useEffect(()=>{
  const abort=new AbortController();let frame=0;machine.current=initial(short);setStatus('wait');clear();discovered.current=false;
  const blur=()=>clear();window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  void openPrism(coreUrl??base+'core.wasm',abort.signal).then(core=>{
   if(abort.signal.aborted)return;const v=machine.current;v.core=core;
   if(short)core.prism_begin(0,1,+current.current.hostOwnsDeadline);
   else try{const record=JSON.parse(localStorage.getItem(SAVE)??'{}');if(Number.isInteger(record.open)&&record.open>=1&&record.open<=8)v.open=record.open;if(Number.isInteger(record.best)&&record.best>=0&&record.best<=1000)v.best=record.best;}catch{}
   setStatus('ok');redraw();if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);
   function poll(){
    if(abort.signal.aborted)return;const i=input.current,o=current.current,p=gamepad();
    if(o.paused||o.hostTimedOut||document.hidden){if(i.pad)i.blockPad=true;i.pad=0;}
    else{if(!p)i.blockPad=false;if(!i.blockPad){const edge=p&~i.pad;i.pad=p;if(edge)actionRef.current(one(edge));}}
    frame=requestAnimationFrame(poll);
   }
   frame=requestAnimationFrame(poll);
  }).catch(()=>{if(!abort.signal.aborted)setStatus('error');});
  return()=>{abort.abort();cancelAnimationFrame(frame);machine.current.core=undefined;window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',blur);};
 },[coreUrl,short,attempt]);
 useEffect(()=>{if(paused||hostTimedOut)clear();},[paused,hostTimedOut]);
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(k:keyof typeof copy)=>copy[k][lang];
 const state=m.core&&m.scene==='field'?readPrism(m.core):undefined,phase=hostTimedOut&&short?3:state?.phase??0;
 const caption=status==='wait'?'wait':status==='error'?'error':m.scene==='title'?'cover':m.scene==='info'?'info':m.scene==='levels'?'choose':m.scene==='complete'?'all':phase===3?'time':m.pause?'pause':phase===1?short?'shortwin':'win':phase===2?'lose':'guide';
 useLayoutEffect(()=>{
  if(status!=='ok')return;const context=lcd.current?.getContext('2d');if(!context)return;
  drawPrism(context,m.scene,state,short?8:m.stage,m.open,m.best,lang,palette,m.pause,!!(short&&hostTimedOut));
  if(short&&!discovered.current&&state&&!hostTimedOut){discovered.current=true;current.current.onPlayable?.();}
 },[revision,status,palette,lang,hostTimedOut,short,m.scene,m.stage,m.open,m.best,m.pause,state?.actions,state?.phase]);
 function keyboard(e:KeyboardEvent<HTMLElement>,down:boolean){
  const k=keys[e.key.length===1?e.key.toLowerCase():e.key];
  if(!k||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||embedded&&k===MENU||((e.key===' '||e.key==='Enter')&&e.target instanceof HTMLButtonElement))return;
  e.preventDefault();const i=input.current;if(!down){i.keys.delete(e.code);return;}
  if(e.repeat||i.keys.has(e.code)||!canAct())return;i.keys.add(e.code);action(k);
 }
 function pointer(e:ReactPointerEvent<HTMLButtonElement>,k:number){
  if(!canAct()||e.button!==0)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);input.current.lastPointer=performance.now();root.current?.focus({preventScroll:true});action(k);
 }
 function lift(){input.current.lastPointer=performance.now();}
 const btn=(k:number,label:string)=><button key={k} type="button" data-prism-control={k} className={k===MENU?'arduboy-case-reset':'arduboy-control'}
  aria-label={label} disabled={status!=='ok'||paused||hostTimedOut} onPointerDown={e=>pointer(e,k)} onPointerUp={lift} onPointerCancel={lift} onLostPointerCapture={lift}
  onClick={e=>{if(!e.detail&&canAct()&&performance.now()-input.current.lastPointer>350)action(k);}}>{k>=A?label:undefined}</button>;
 const slots:PrismCargoSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t('lcd')} data-prism-lang={lang}/>,
  directions:[btn(U,t('up')),btn(L,t('left')),btn(D,t('down')),btn(R,t('right'))],actions:[btn(A,'A'),btn(B,'B')],menu:!embedded&&m.scene==='field'&&!phase?btn(MENU,t('menu')):undefined,native:true,compact:embedded};
 const data=Object.fromEntries(Object.entries({...state,grid:state?.grid.join(','),trace:state?.trace.join(','),scene:m.scene,stage:short?8:m.stage,open:m.open,best:m.best,pause:+m.pause,cut:+(short&&hostTimedOut),phase}).map(([k,v])=>['data-prism-'+k,String(v)]));
 return <section {...data} className="prism-cargo-path arduboy-device" ref={root} tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')}
  onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clear();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(caption)}{!short&&phase===2?' '+t('retry'):''}</figcaption></figure>
  <span className="prism-reader" aria-live="polite">{t(caption)}</span>
  {status==='error'&&<button type="button" onClick={()=>setAttempt(n=>n+1)}>{t('reload')}</button>}
  {!embedded&&<footer>Peter Brown · LaserTank Arduboy FX · Jim Kindley / JEK Software · <a href={base+'SOURCE.txt'}>{t('source')}</a> · <a href={base+'COPYING.txt'}>MIT ({lang===1?'reference':'参考'})</a> · <a href={base+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default PrismCargoPath;
