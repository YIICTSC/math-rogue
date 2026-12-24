import {useEffect,useLayoutEffect,useRef,useState,type KeyboardEvent,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {openDrift,readDrift,type DriftCore,type DriftPalette,type DriftScene} from './driftCore';
import {drawDrift} from './driftDraw';
import './crystal-drift.css';
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64,TICK=220;
const SAVE='learning-rogue:crystal-drift:v1',base=import.meta.env.BASE_URL+'arcade/crystal-drift/';
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const copy={
 title:['結晶洞の探査便','Crystal Drift Survey','けっしょうどうの たんさびん'],
 cover:['落石をかわし、結晶をすべて集めよう。','Dodge falling stones and collect every crystal.','おちる いしを よけ、けっしょうを ぜんぶ あつめよう。'],
 choose:['十字で洞窟を選び、Aで開始。Bで案内。','Choose a cave with the D-pad, A to start, B for info.','じゅうじで えらぶ。Aで はじめる、Bで あんない。'],
 info:['土を掘って結晶採取。Aで続き、Bで第1洞窟。','Dig to collect crystals. A: continue; B: first cave.','つちを ほって あつめる。Aで つづき、Bで さいしょ。'],
 guide:['十字で土を掘り進む。落ちてくる石・結晶、巡回する生物に注意。横へ石を押せる。','D-pad: dig. Avoid falling stones and gems, and roaming cave creatures. Push stones sideways.','じゅうじで つちを ほる。おちる いし・けっしょうと、うごく むしに ちゅうい。'],
 win:['探査完了！ Aで次の洞窟、Bで洞窟一覧。','Survey clear! A: next cave; B: list.','たんさ クリア！ Aで つぎ、Bで えらぶ。'],
 shortwin:['全結晶を回収した！','Every crystal collected!','けっしょうを ぜんぶ あつめた！'],
 crush:['落ちてきた石・結晶にあたった。','A falling stone or crystal hit you.','おちてきた いし・けっしょうに あたった。'],
 crawler:['巡回する洞窟生物にあたった。','A roaming cave creature caught you.','どうくつの むしに ぶつかった。'],
 retry:['Aでもう一度、Bで洞窟一覧。','A: retry, B: choose a cave.','Aで もういちど、Bで えらぶ。'],
 pause:['一時停止。Aで再開、Bで洞窟一覧。','Paused. A: resume, B: cave list.','おやすみ。Aで つづき、Bで えらぶ。'],
 all:['全8洞窟を調査した！','All eight caves surveyed!','8つの どうくつを たんさした！'],
 time:['時間切れ','Time over','じかんぎれ'],
 wait:['洞窟を読み込み中…','Loading cave…','どうくつを よみこみちゅう…'],
 error:['洞窟を読み込めなかった','Could not load cave','どうくつを よみこめなかった'],
 reload:['再読み込み','Reload','もういちど よむ'],back:['戻る','Back','もどる'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],
 lcd:['結晶洞の液晶','Crystal Drift LCD','けっしょうどうの がめん'],
 source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],menu:['MENU','MENU','MENU']
} as const;
export type CrystalDriftSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:DriftPalette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(p:CrystalDriftSlots)=>ReactNode};
type Machine={core?:DriftCore;scene:DriftScene;stage:number;open:number;best:number;pause:boolean;ended:boolean;last:number};
const initial=(short:boolean):Machine=>({scene:short?'field':'title',stage:0,open:1,best:0,pause:false,ended:false,last:0});
function gamepad(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;const d=(i:number)=>p.buttons[i]?.pressed;
 return ((d(14)||(p.axes[0]??0)<-.55)?L:0)|((d(15)||(p.axes[0]??0)>.55)?R:0)|((d(12)||(p.axes[1]??0)<-.55)?U:0)|((d(13)||(p.axes[1]??0)>.55)?D:0)|(d(0)?A:0)|(d(1)?B:0)|(d(9)?MENU:0);
}
const one=(m:number)=>m&L?L:m&R?R:m&U?U:m&D?D:0;
export function CrystalDriftSurvey({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,hostTimedOut=false,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd;
 const root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),machine=useRef<Machine>(initial(short));
 const current=useRef({paused,hostTimedOut,hostOwnsDeadline,onPlayable,onTrialEnd,onScore});
 current.current={paused,hostTimedOut,hostOwnsDeadline,onPlayable,onTrialEnd,onScore};
 const input=useRef({keys:new Map<string,number>(),touch:new Map<number,number>(),queue:[] as number[],pad:0,blockPad:true,lastPointer:-1000});
 const [status,setStatus]=useState<'wait'|'ok'|'error'>('wait'),[attempt,setAttempt]=useState(0),[revision,refresh]=useState(0);
 const redraw=()=>refresh(n=>n+1),m=machine.current;
 const canAct=()=>!!machine.current.core&&!current.current.paused&&!current.current.hostTimedOut&&!document.hidden;
 const held=()=>Array.from(input.current.keys.values()).concat(Array.from(input.current.touch.values())).reduce((a,b)=>a|b,input.current.pad);
 function clear(){const i=input.current;i.keys.clear();i.touch.clear();i.queue.length=0;i.pad=0;i.blockPad=true;}
 function begin(){
  const v=machine.current;if(!v.core)return;v.scene='field';v.pause=false;v.ended=false;v.core.drift_begin(v.stage,+short,+current.current.hostOwnsDeadline);
  v.last=performance.now();clear();redraw();
 }
 function action(edge:number){
  const v=machine.current,c=v.core;if(!c||!canAct()||v.ended&&short)return;
  if(v.scene==='title'){if(edge&A){v.stage=v.open-1;v.scene='levels';redraw();}else if(edge&B){v.scene='info';redraw();}return;}
  if(v.scene==='info'){if(edge&A){v.stage=v.open-1;v.scene='levels';redraw();}else if(edge&B){v.stage=0;begin();}return;}
  if(v.scene==='levels'){
   if(edge&(L|U))v.stage=Math.max(0,v.stage-1);else if(edge&(R|D))v.stage=Math.min(v.open-1,v.stage+1);
   else if(edge&A){begin();return;}else if(edge&B)v.scene='info';
   redraw();return;
  }
  if(v.scene==='complete'){if(edge&(A|B)){v.stage=v.open-1;v.scene='levels';redraw();}return;}
  const phase=c.drift_get(0);
  if(!short&&!phase&&edge===MENU){v.pause=!v.pause;v.last=performance.now();clear();redraw();return;}
  if(v.pause){if(edge&A){v.pause=false;v.last=performance.now();clear();redraw();}else if(edge&B){v.scene='levels';v.pause=false;clear();redraw();}return;}
  if(phase){
   if(!short&&edge===B){v.scene='levels';clear();redraw();}
   else if(!short&&edge===A){if(phase===1&&v.stage===7){v.scene='complete';redraw();}else{if(phase===1)v.stage++;begin();}}
   return;
  }
  if(edge&15&&input.current.queue.length<3)input.current.queue.push(one(edge));
 }
 function step(now:number){
  const v=machine.current,c=v.core,o=current.current;
  if(!c||!canAct()||v.pause||v.scene!=='field'||v.ended||c.drift_get(0)){v.last=now;return;}
  if(now-v.last<TICK)return;
  // Deliberately no catch-up after hidden/paused tabs. Input remains responsive
  // and simulation always processes at most one intention per visible beat.
  v.last=now;
  const dir=input.current.queue.shift()??one(held());
  const result=c.drift_tick(dir);redraw();
  if(!result)return;clear();
  if(short){v.ended=true;if(result===1)o.onScore?.(c.drift_get(7));o.onTrialEnd?.(result===1);}
  else if(result===1){
   v.open=Math.max(v.open,Math.min(8,v.stage+2));v.best=Math.max(v.best,c.drift_get(7));
   try{localStorage.setItem(SAVE,JSON.stringify({open:v.open,best:v.best}));}catch{}
   o.onScore?.(c.drift_get(7));
  }
 }
 const actionRef=useRef(action);actionRef.current=action;
 const stepRef=useRef(step);stepRef.current=step;
 const discovered=useRef(false);
 useEffect(()=>{
  const abort=new AbortController();let frame=0;machine.current=initial(short);setStatus('wait');clear();discovered.current=false;
  const blur=()=>{clear();machine.current.last=performance.now();};
  window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  void openDrift(coreUrl??base+'core.wasm',abort.signal).then(core=>{
   if(abort.signal.aborted)return;
   const v=machine.current;v.core=core;v.last=performance.now();
   if(short)core.drift_begin(0,1,+current.current.hostOwnsDeadline);
   else try{const record=JSON.parse(localStorage.getItem(SAVE)??'{}');if(Number.isInteger(record.open)&&record.open>=1&&record.open<=8)v.open=record.open;if(Number.isInteger(record.best)&&record.best>=0&&record.best<=1000)v.best=record.best;}catch{}
   setStatus('ok');redraw();if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);
   function poll(now:number){
    if(abort.signal.aborted)return;
    const i=input.current,o=current.current,p=gamepad();
    if(o.paused||o.hostTimedOut||document.hidden){if(i.pad)i.blockPad=true;i.pad=0;}
    else{if(!p)i.blockPad=false;if(!i.blockPad){const edge=p&~i.pad;i.pad=p;if(edge)actionRef.current(edge&15?one(edge):edge&A?A:edge&B?B:edge&MENU?MENU:0);}}
    stepRef.current(now);frame=requestAnimationFrame(poll);
   }
   frame=requestAnimationFrame(poll);
  }).catch(()=>{if(!abort.signal.aborted)setStatus('error');});
  return()=>{abort.abort();cancelAnimationFrame(frame);machine.current.core=undefined;window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',blur);};
 },[coreUrl,short,attempt]);
 useEffect(()=>{if(paused||hostTimedOut){clear();machine.current.last=performance.now();}},[paused,hostTimedOut]);
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(k:keyof typeof copy)=>copy[k][lang];
 const state=m.core&&m.scene==='field'?readDrift(m.core):undefined,phase=hostTimedOut&&short?3:state?.phase??0;
 const caption=status==='wait'?'wait':status==='error'?'error':m.scene==='title'?'cover':m.scene==='info'?'info':m.scene==='levels'?'choose':m.scene==='complete'?'all':phase===3?'time':m.pause?'pause':phase===1?short?'shortwin':'win':phase===2?state?.reason===1?'crush':'crawler':'guide';
 useLayoutEffect(()=>{
  if(status!=='ok')return;const context=lcd.current?.getContext('2d');if(!context)return;
  drawDrift(context,m.scene,state,short?8:m.stage,m.open,m.best,lang,palette,m.pause,!!(short&&hostTimedOut));
  if(short&&!discovered.current&&state&&!hostTimedOut){discovered.current=true;current.current.onPlayable?.();}
 },[revision,status,palette,lang,hostTimedOut,short,m.scene,m.stage,m.open,m.best,m.pause,state?.ticks,state?.phase]);
 function keyboard(e:KeyboardEvent<HTMLElement>,down:boolean){
  const k=keys[e.key.length===1?e.key.toLowerCase():e.key];
  if(!k||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||embedded&&k===MENU||((e.key===' '||e.key==='Enter')&&e.target instanceof HTMLButtonElement))return;
  e.preventDefault();const i=input.current;
  if(!down){i.keys.delete(e.code);return;}
  if(e.repeat||i.keys.has(e.code)||!canAct())return;i.keys.set(e.code,k);action(k);
 }
 function pointer(e:ReactPointerEvent<HTMLButtonElement>,k:number){
  if(!canAct()||e.button!==0)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
  const i=input.current;i.touch.set(e.pointerId,k);i.lastPointer=performance.now();
  root.current?.focus({preventScroll:true});action(k);
 }
 function lift(e:ReactPointerEvent<HTMLButtonElement>){input.current.touch.delete(e.pointerId);input.current.lastPointer=performance.now();}
 const btn=(k:number,label:string)=><button key={k} type="button" data-drift-control={k} className={k===MENU?'arduboy-case-reset':'arduboy-control'}
  aria-label={label} disabled={status!=='ok'||paused||hostTimedOut} onPointerDown={e=>pointer(e,k)} onPointerUp={lift} onPointerCancel={lift} onLostPointerCapture={lift}
  onClick={e=>{if(!e.detail&&canAct()&&performance.now()-input.current.lastPointer>350)action(k);}}>{k>=A?label:undefined}</button>;
 const slots:CrystalDriftSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t('lcd')} data-drift-lang={lang}/>,
  directions:[btn(U,t('up')),btn(L,t('left')),btn(D,t('down')),btn(R,t('right'))],actions:[btn(A,'A'),btn(B,'B')],menu:!embedded&&m.scene==='field'&&!phase?btn(MENU,t('menu')):undefined,native:true,compact:embedded};
 const data=Object.fromEntries(Object.entries({...state,grid:state?.grid.join(','),scene:m.scene,stage:short?8:m.stage,open:m.open,best:m.best,pause:+m.pause,cut:+(short&&hostTimedOut),phase}).map(([k,v])=>['data-drift-'+k,String(v)]));
 return <section {...data} className="crystal-drift arduboy-device" ref={root} tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')}
  onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clear();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(caption)}{!short&&phase===2?' '+t('retry'):''}</figcaption></figure>
  <span className="drift-reader" aria-live="polite">{t(caption)}</span>
  {status==='error'&&<button type="button" onClick={()=>setAttempt(n=>n+1)}>{t('reload')}</button>}
  {!embedded&&<footer>Frank van de Ven · Tiny Dash · <a href={base+'SOURCE.txt'}>{t('source')}</a> · <a href={base+'COPYING.txt'}>MIT ({lang===1?'reference':'参考'})</a> · <a href={base+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default CrystalDriftSurvey;
