import {useEffect,useLayoutEffect,useRef,useState,type KeyboardEvent,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {openPrism,readPrism,type PrismCore,type PrismPalette,type PrismScene} from './prismCore';
import {drawPrism} from './prismDraw';
import './prism-ball-lab.css';
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64,TICK=40;
const SAVE='learning-rogue:prism-ball-lab:v1',base=import.meta.env.BASE_URL+'arcade/prism-ball-lab/';
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const copy={
 title:['ダイヤモンズ 虹球実験室','Diamonds: Prism Ball Lab','ダイヤモンズ にじたま じっけんしつ'],
 cover:['球の模様を変え、すべての結晶を消して出口を開こう。',"Change the ball's pattern, clear the crystals and open the final seal.",'たまの もようを かえ、けっしょうを ぜんぶ けして でぐちを あけよう。'],
 choose:['十字で実験室を選び、Aで開始。','Choose a lab using the D-pad; A to start.','じゅうじで へやを えらび、Aで はじめる。'],
 guide:['左右で跳ねる球を操る。枠の模様で球を変え、同じ模様の結晶を消す。全部消したら封印へ。危険マスに注意。','Left/right steer the bouncing ball. Touch outlined marks to change its pattern, clear matching crystals, then touch the final seal. Avoid hazards.','ひだりみぎで たまを うごかす。わくの もように ふれて、たまを かえる。おなじ もようを けし、さいごに でぐちへ。'],
 win:['実験完了！ Aで次の部屋、Bで一覧。','Lab clear! A: next room; B: list.','じっけん クリア！ Aで つぎ、Bで えらぶ。'],
 shortwin:['すべての結晶を消して封印を開いた！','All crystals cleared and the seal opened!','けっしょうを ぜんぶ けして でぐちを あけた！'],
 lose:['危険マスに当たって球がこわれた。','The ball broke on a hazard.','きけんな マスに ぶつかり、たまが こわれた。'],
 retry:['Aでもう一度、Bで実験室一覧。','A: retry; B: choose a lab.','Aで もういちど、Bで えらぶ。'],
 pause:['一時停止。Aで再開、Bで一覧。','Paused. A: resume; B: lab list.','おやすみ。Aで つづき、Bで えらぶ。'],
 all:['全8実験室クリア！','All eight labs clear!','8つの へやを ぜんぶ クリア！'],
 time:['時間切れ','Time over','じかんぎれ'],wait:['実験室を準備中…','Preparing lab…','へやを じゅんびちゅう…'],
 error:['実験室を読み込めなかった','Could not load lab','へやを よみこめなかった'],reload:['再読み込み','Reload','もういちど よむ'],
 back:['戻る','Back','もどる'],left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],
 lcd:['虹球実験室の液晶','Prism Ball LCD','にじたまの えきしょう'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],menu:['MENU','MENU','MENU']
} as const;
export type PrismBallSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean;};
type Props={embedded?:boolean;paused?:boolean;palette?:PrismPalette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(p:PrismBallSlots)=>ReactNode};
type Machine={core?:PrismCore;scene:PrismScene;stage:number;open:number;best:number;completed:number[];pause:boolean;ended:boolean;last:number};
const initial=(short:boolean):Machine=>({scene:short?'field':'title',stage:0,open:1,best:0,completed:[],pause:false,ended:false,last:0});
function gamepad(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;const d=(i:number)=>p.buttons[i]?.pressed;
 return ((d(14)||(p.axes[0]??0)<-.55)?L:0)|((d(15)||(p.axes[0]??0)>.55)?R:0)|((d(12)||(p.axes[1]??0)<-.55)?U:0)|((d(13)||(p.axes[1]??0)>.55)?D:0)|(d(0)?A:0)|(d(1)?B:0)|(d(9)?MENU:0);
}
export function PrismBallLab({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,hostTimedOut=false,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd;
 const root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),machine=useRef<Machine>(initial(short));
 const current=useRef({paused,hostTimedOut,hostOwnsDeadline,onPlayable,onTrialEnd,onScore});current.current={paused,hostTimedOut,hostOwnsDeadline,onPlayable,onTrialEnd,onScore};
 const input=useRef({keys:new Map<string,number>(),touch:new Map<number,number>(),pending:0,pad:0,blockPad:true,lastPointer:-1000});
 const [status,setStatus]=useState<'wait'|'ok'|'error'>('wait'),[attempt,setAttempt]=useState(0),[revision,refresh]=useState(0);
 const redraw=()=>refresh(n=>n+1),m=machine.current,discovered=useRef(false);
 const canAct=()=>!!machine.current.core&&!current.current.paused&&!current.current.hostTimedOut&&!document.hidden;
 const held=()=>Array.from(input.current.keys.values()).concat(Array.from(input.current.touch.values())).reduce((a,b)=>a|b,input.current.pad);
 function clear(){const i=input.current;i.keys.clear();i.touch.clear();i.pad=0;i.pending=0;i.blockPad=true;}
 function begin(){
  const v=machine.current;if(!v.core)return;v.scene='field';v.pause=false;v.ended=false;v.core.prism_begin(v.stage,+short,+current.current.hostOwnsDeadline);v.last=performance.now();clear();redraw();
 }
 function save(v:Machine){try{localStorage.setItem(SAVE,JSON.stringify({open:v.open,best:v.best,cleared:v.completed}));}catch{}}
 function action(edge:number){
  const v=machine.current,c=v.core;if(!c||!canAct()||v.ended&&short)return;
  if(v.scene==='title'){if(edge&A){v.stage=v.open-1;v.scene='levels';redraw();}return;}
  if(v.scene==='levels'){
   if(edge&(L|U))v.stage=Math.max(0,v.stage-1);else if(edge&(R|D))v.stage=Math.min(v.open-1,v.stage+1);
   else if(edge&A){begin();return;}else if(edge&B)v.scene='title';
   redraw();return;
  }
  if(v.scene==='complete'){if(edge&(A|B)){v.stage=v.open-1;v.scene='levels';redraw();}return;}
  const phase=c.prism_get(0);
  if(!short&&!phase&&!v.pause&&(edge===MENU||edge===B)){v.pause=true;clear();v.last=performance.now();redraw();return;}
  if(v.pause){if(edge&A||edge===MENU){v.pause=false;v.last=performance.now();clear();redraw();}else if(edge&B){v.pause=false;v.scene='levels';clear();redraw();}return;}
  if(phase){
   if(!short&&edge===B){v.scene='levels';clear();redraw();}
   else if(!short&&edge===A){if(phase===1&&v.stage===7){v.scene='complete';clear();redraw();}else{if(phase===1)v.stage++;begin();}}
   return;
  }
  if(edge&(L|R))input.current.pending|=edge&(L|R);
 }
 function step(now:number){
  const v=machine.current,c=v.core,o=current.current;
  if(!c||!canAct()||v.pause||v.scene!=='field'||v.ended||c.prism_get(0)){v.last=now;return;}
  if(now-v.last<TICK)return;
  // While focused use fixed cadence. No large catch-up after hidden or paused.
  let steps=0;
  while(now-v.last>=TICK&&steps++<3){
   v.last+=TICK;
   const i=input.current,mask=(held()|i.pending)&3;i.pending=0;
   const result=c.prism_tick(mask);redraw();if(!result)continue;
   clear();
   if(short){v.ended=true;if(result===1)o.onScore?.(c.prism_get(15));o.onTrialEnd?.(result===1);}
   else if(result===1){
    v.open=Math.max(v.open,Math.min(8,v.stage+2));v.best=Math.max(v.best,c.prism_get(15));if(!v.completed.includes(v.stage))v.completed.push(v.stage);
    v.completed.sort((a,b)=>a-b);save(v);o.onScore?.(c.prism_get(15));
   }
   return;
  }
  if(now-v.last>3*TICK)v.last=now;
 }
 const actionRef=useRef(action),stepRef=useRef(step);actionRef.current=action;stepRef.current=step;
 useEffect(()=>{
  const abort=new AbortController();let frame=0;machine.current=initial(short);clear();discovered.current=false;setStatus('wait');
  const blur=()=>{clear();machine.current.last=performance.now();};window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  void openPrism(coreUrl??base+'core.wasm',abort.signal).then(core=>{
   if(abort.signal.aborted)return;const v=machine.current;v.core=core;v.last=performance.now();
   if(short)core.prism_begin(0,1,+current.current.hostOwnsDeadline);
   else try{
    const r=JSON.parse(localStorage.getItem(SAVE)??'{}');
    if(Number.isInteger(r.open)&&r.open>=1&&r.open<=8)v.open=r.open;
    if(Number.isInteger(r.best)&&r.best>=0&&r.best<=300)v.best=r.best;
    if(Array.isArray(r.cleared))v.completed=[...new Set<number>(r.cleared.filter((x:unknown):x is number=>typeof x==='number'&&Number.isInteger(x)&&x>=0&&x<8))].sort((a,b)=>a-b);
   }catch{}
   setStatus('ok');redraw();if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);
   function poll(now:number){
    if(abort.signal.aborted)return;const i=input.current,o=current.current,p=gamepad();
    if(o.paused||o.hostTimedOut||document.hidden){i.pad=0;i.blockPad=true;}
    else {if(!p)i.blockPad=false;if(!i.blockPad){const edge=p&~i.pad;i.pad=p;if(edge)actionRef.current(edge&15?edge&15:edge&A?A:edge&B?B:MENU);}}
    stepRef.current(now);frame=requestAnimationFrame(poll);
   }
   frame=requestAnimationFrame(poll);
  }).catch(()=>{if(!abort.signal.aborted)setStatus('error');});
  return()=>{abort.abort();cancelAnimationFrame(frame);machine.current.core=undefined;window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',blur);};
 },[coreUrl,short,attempt]);
 useEffect(()=>{if(paused||hostTimedOut){clear();machine.current.last=performance.now();}},[paused,hostTimedOut]);
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(k:keyof typeof copy)=>copy[k][lang];
 const state=m.core&&m.scene==='field'?readPrism(m.core):undefined,phase=hostTimedOut&&short?3:state?.phase??0;
 const caption=status==='wait'?'wait':status==='error'?'error':m.scene==='title'?'cover':m.scene==='levels'?'choose':m.scene==='complete'?'all':phase===3?'time':m.pause?'pause':phase===1?short?'shortwin':'win':phase===2?'lose':'guide';
 useLayoutEffect(()=>{
  if(status!=='ok')return;const context=lcd.current?.getContext('2d');if(!context)return;
  drawPrism(context,m.scene,state,short?8:m.stage,m.open,m.best,lang,palette,m.pause,!!(short&&hostTimedOut));
  if(short&&!discovered.current&&state&&!hostTimedOut){discovered.current=true;current.current.onPlayable?.();}
 },[revision,status,palette,lang,hostTimedOut,short,m.scene,m.stage,m.open,m.best,m.pause,state?.age,state?.phase]);
 function keyboard(e:KeyboardEvent<HTMLElement>,down:boolean){
  const k=keys[e.key.length===1?e.key.toLowerCase():e.key];if(!k||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||embedded&&k===MENU||((e.key===' '||e.key==='Enter')&&e.target instanceof HTMLButtonElement))return;
  e.preventDefault();const i=input.current;if(!down){i.keys.delete(e.code);return;}
  if(e.repeat||i.keys.has(e.code)||!canAct())return;i.keys.set(e.code,k);action(k);
 }
 function pointer(e:ReactPointerEvent<HTMLButtonElement>,k:number){
  if(!canAct()||e.button!==0)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);const i=input.current;i.touch.set(e.pointerId,k);i.lastPointer=performance.now();root.current?.focus({preventScroll:true});action(k);
 }
 function lift(e:ReactPointerEvent<HTMLButtonElement>){input.current.touch.delete(e.pointerId);input.current.lastPointer=performance.now();}
 const btn=(k:number,label:string)=><button type="button" key={k} data-prism-control={k} className={k===MENU?'arduboy-case-reset':'arduboy-control'} aria-label={label}
 disabled={status!=='ok'||paused||hostTimedOut} onPointerDown={e=>pointer(e,k)} onPointerUp={lift} onPointerCancel={lift} onLostPointerCapture={lift}
 onClick={e=>{if(!e.detail&&canAct()&&performance.now()-input.current.lastPointer>350)action(k);}}>{k>=A?label:undefined}</button>;
 const slots:PrismBallSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t('lcd')} data-prism-lang={lang}/>,directions:[btn(U,t('up')),btn(L,t('left')),btn(D,t('down')),btn(R,t('right'))],actions:[btn(A,'A'),btn(B,'B')],menu:!embedded&&m.scene==='field'&&!phase?btn(MENU,t('menu')):undefined,native:true,compact:embedded};
 const data=Object.fromEntries(Object.entries({...state,tiles:state?.tiles.join(','),scene:m.scene,stage:short?8:m.stage,open:m.open,best:m.best,pause:+m.pause,cut:+(short&&hostTimedOut),phase}).map(([k,v])=>['data-prism-'+k,String(v)]));
 return <section {...data} className="prism-ball-lab arduboy-device" ref={root} tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')} onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clear();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(caption)}{!short&&phase===2?' '+t('retry'):''}</figcaption></figure>
  <span className="prism-reader" aria-live="polite">{t(caption)}</span>
  {status==='error'&&<button type="button" onClick={()=>setAttempt(n=>n+1)}>{t('reload')}</button>}
  {!embedded&&<footer>RedBug / kyuranGames · Diamonds · <a href={base+'SOURCE.txt'}>{t('source')}</a> · <a href={base+'COPYING.txt'}>MIT ({lang===1?'reference':'参考'})</a> · <a href={base+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default PrismBallLab;
