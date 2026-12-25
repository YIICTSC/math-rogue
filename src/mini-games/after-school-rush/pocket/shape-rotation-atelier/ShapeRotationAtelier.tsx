import {useEffect,useLayoutEffect,useRef,useState,type KeyboardEvent,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {openShape,readShape,type ShapeCore,type ShapePalette,type ShapeScene} from './shapeCore';
import {drawShape} from './shapeDraw';
import './shape-rotation-atelier.css';
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
const SAVE='learning-rogue:shape-rotation-atelier:v1',base=import.meta.env.BASE_URL+'arcade/shape-rotation-atelier/';
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const copy={
 title:['かたち合わせの工作盤','Shape Match: Rotation Atelier','かたちあわせの こうさくばん'],
 cover:['部品の向きを見本に合わせよう。','Rotate the parts to match the model.','ぶひんの むきを みほんに あわせよう。'],
 choose:['十字でコースを選び、Aで開始。Bで案内。','Choose a board, A to start, B for guide.','じゅうじで えらぶ。Aで はじめる、Bで あんない。'],
 info:['Aは左に90度、Bは右に90度。少ない手数で星3つ。','A turns left 90°, B right 90°. Fewer moves earn three stars.','Aで ひだりに 90ど、Bで みぎに 90ど。すくない てすうで ほし3つ。'],
 guide:['十字で部品を選択。Aで左回転、Bで右回転。手数内にすべて見本と同じ向きにしよう。','D-pad selects fixed parts. A: turn left, B: turn right. Match every part within the move budget.','じゅうじで ぶひんを えらぶ。Aで ひだり、Bで みぎに まわす。てすうないに みほんと おなじ むきに。'],
 win:['ぴったり！ Aで次の盤、Bで一覧。','Perfect fit! A: next board; B: list.','ぴったり！ Aで つぎ、Bで えらぶ。'],
 shortwin:['すべての部品が見本と同じ向きになった！','All parts match the model!','ぜんぶ みほんと おなじ むきに なった！'],
 lose:['回転できる手数がなくなった。','The rotation budget ran out.','まわせる てすうが なくなった。'],
 retry:['Aでもう一度、Bでコース一覧。','A: retry, B: choose a board.','Aで もういちど、Bで えらぶ。'],
 pause:['一時停止。Aで再開、Bで一覧。','Paused. A: resume, B: list.','おやすみ。Aで つづき、Bで えらぶ。'],
 all:['全8枚の工作盤を完成！','All eight workbenches complete!','8つの こうさくばんを ぜんぶ クリア！'],
 time:['時間切れ','Time over','じかんぎれ'], wait:['工作盤を準備中…','Preparing the workbench…','こうさくばんを じゅんびちゅう…'],
 error:['工作盤を読み込めなかった','Could not load the board','こうさくばんを よみこめなかった'],
 reload:['再読み込み','Reload','もういちど よむ'],back:['戻る','Back','もどる'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],
 lcd:['かたち合わせの液晶','Rotation Atelier LCD','かたちあわせの がめん'],
 source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],menu:['MENU','MENU','MENU'],
 reference:['参考','reference','さんこう'],matched:['一致','Matched','そろった'],remaining:['残り','Moves left','のこり']
} as const;
export type ShapeRotationSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:ShapePalette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;trialVariant?:number;trialSeed?:number;
 getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(p:ShapeRotationSlots)=>ReactNode};
type Machine={core?:ShapeCore;scene:ShapeScene;stage:number;open:number;best:number;stars:number[];scores:number[];pause:boolean;ended:boolean;qualified:boolean};
type RecordSave={open:number;best:number;stars:number[];scores:number[]};
const initial=(short:boolean):Machine=>({scene:short?'field':'title',stage:0,open:1,best:0,stars:Array(8).fill(0),scores:Array(8).fill(0),pause:false,ended:false,qualified:false});
const countRecord=(v:unknown,max:number):v is number=>Number.isInteger(v)&&Number(v)>=0&&Number(v)<=max;
function loadRecord(v:Machine){
 try{
  const x=JSON.parse(localStorage.getItem(SAVE)??'{}') as Partial<RecordSave>;
  if(countRecord(x.open,8)&&x.open>=1&&countRecord(x.best,500)&&Array.isArray(x.stars)&&x.stars.length===8&&x.stars.every(n=>countRecord(n,3))&&Array.isArray(x.scores)&&x.scores.length===8&&x.scores.every(n=>countRecord(n,500))){
   // The open count cannot advance past genuinely completed prior boards.
   if(x.stars.slice(0,x.open-1).every(n=>n>0)&&x.scores.every((n,i)=>(n>0)===(x.stars![i]>0))&&x.best===Math.max(...x.scores)){
    v.open=x.open;v.best=x.best;v.stars=x.stars.slice();v.scores=x.scores.slice();
   }
  }
 }catch{}
}
function gamepad(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;const d=(i:number)=>p.buttons[i]?.pressed;
 return ((d(14)||(p.axes[0]??0)<-.55)?L:0)|((d(15)||(p.axes[0]??0)>.55)?R:0)|((d(12)||(p.axes[1]??0)<-.55)?U:0)|((d(13)||(p.axes[1]??0)>.55)?D:0)|(d(0)?A:0)|(d(1)?B:0)|(d(9)?MENU:0);
}
export function ShapeRotationAtelier({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostTimedOut=false,untimedTrial=false,trialVariant,trialSeed,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd,variant=(trialVariant??trialSeed??0)&7,cut=short&&hostTimedOut&&!untimedTrial;
 const root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),machine=useRef<Machine>(initial(short));
 const current=useRef({paused,cut,onPlayable,onTrialEnd,onScore});
 current.current={paused,cut,onPlayable,onTrialEnd,onScore};
 const inputs=useRef({keys:new Set<string>(),touch:new Set<number>(),pad:0,blockPad:true,lastPointer:-1000});
 const [status,setStatus]=useState<'wait'|'ok'|'error'>('wait'),[attempt,setAttempt]=useState(0),[revision,refresh]=useState(0);
 const redraw=()=>refresh(n=>n+1),m=machine.current;
 const canAct=()=>!!machine.current.core&&!current.current.paused&&!current.current.cut&&!document.hidden;
 function clear(){const i=inputs.current;i.keys.clear();i.touch.clear();i.pad=0;i.blockPad=true;}
 function begin(){const v=machine.current;if(!v.core)return;
  v.scene='field';v.pause=false;v.ended=false;v.core.shape_begin(v.stage,+short,variant);clear();redraw();
 }
 function action(edge:number){
  const v=machine.current,c=v.core,o=current.current;if(!c||!canAct()||short&&v.ended||!edge)return;
  if(v.scene==='title'){if(edge===A){v.stage=v.open-1;v.scene='levels';redraw();}else if(edge===B){v.scene='info';redraw();}return;}
  if(v.scene==='info'){if(edge===A){v.stage=v.open-1;v.scene='levels';redraw();}else if(edge===B){v.scene='title';redraw();}return;}
  if(v.scene==='levels'){
   if(edge===L||edge===U)v.stage=Math.max(0,v.stage-1);
   else if(edge===R||edge===D)v.stage=Math.min(v.open-1,v.stage+1);
   else if(edge===A){begin();return;}
   else if(edge===B)v.scene='info';redraw();return;
  }
  if(v.scene==='complete'){if(edge===A||edge===B){v.stage=v.open-1;v.scene='levels';redraw();}return;}
  const phase=c.shape_get(0);
  if(!short&&!phase&&edge===MENU){v.pause=!v.pause;clear();redraw();return;}
  if(v.pause){if(edge===A){v.pause=false;clear();redraw();}else if(edge===B){v.scene='levels';v.pause=false;clear();redraw();}return;}
  if(phase){
   if(!short&&edge===B){v.scene='levels';clear();redraw();}
   else if(!short&&edge===A){if(phase===1&&v.stage===7){v.scene='complete';redraw();}else{if(phase===1)v.stage++;begin();}}
   return;
  }
  const before=c.shape_get(5),result=c.shape_press(edge);
  if(short&&!v.qualified&&c.shape_get(5)>before){v.qualified=true;o.onPlayable?.();}
  redraw();
  if(!result)return;
  clear();
  if(short){
   v.ended=true;if(result===1)o.onScore?.(c.shape_get(10));o.onTrialEnd?.(result===1);
  }else if(result===1){
   const score=c.shape_get(10),stars=c.shape_get(11);
   v.open=Math.max(v.open,Math.min(8,v.stage+2));v.stars[v.stage]=Math.max(v.stars[v.stage],stars);v.scores[v.stage]=Math.max(v.scores[v.stage],score);v.best=Math.max(v.best,score);
   try{localStorage.setItem(SAVE,JSON.stringify({open:v.open,best:v.best,stars:v.stars,scores:v.scores}));}catch{}
   o.onScore?.(score);
  }
 }
 const actionRef=useRef(action);actionRef.current=action;
 useEffect(()=>{
  const abort=new AbortController();let frame=0;machine.current=initial(short);setStatus('wait');clear();
  const blur=()=>clear();window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  void openShape(coreUrl??base+'core.wasm',abort.signal).then(core=>{
   if(abort.signal.aborted)return;const v=machine.current;v.core=core;
   if(short)core.shape_begin(0,1,variant);else loadRecord(v);
   setStatus('ok');redraw();if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);
   function poll(){
    if(abort.signal.aborted)return;const i=inputs.current,o=current.current,p=gamepad();
    if(o.paused||o.cut||document.hidden){i.pad=0;i.blockPad=true;}
    else{if(!p)i.blockPad=false;if(!i.blockPad){const edge=p&~i.pad;i.pad=p;if(edge)actionRef.current(edge);}}
    frame=requestAnimationFrame(poll);
   }
   frame=requestAnimationFrame(poll);
  }).catch(()=>{if(!abort.signal.aborted)setStatus('error');});
  return()=>{abort.abort();cancelAnimationFrame(frame);machine.current.core=undefined;window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',blur);};
 },[coreUrl,short,attempt,variant]);
 useEffect(()=>{if(paused||cut)clear();},[paused,cut]);
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(k:keyof typeof copy)=>copy[k][lang];
 const state=m.core&&m.scene==='field'?readShape(m.core):undefined,phase=cut?3:state?.phase??0;
 const caption=status==='wait'?'wait':status==='error'?'error':m.scene==='title'?'cover':m.scene==='info'?'info':m.scene==='levels'?'choose':m.scene==='complete'?'all':phase===3?'time':m.pause?'pause':phase===1?short?'shortwin':'win':phase===2?'lose':'guide';
 useLayoutEffect(()=>{
  if(status!=='ok')return;const context=lcd.current?.getContext('2d');if(!context)return;
  drawShape(context,m.scene,state,short?8:m.stage,m.open,m.best,lang,palette,m.pause,cut);
 },[revision,status,palette,lang,cut,short,m.scene,m.stage,m.open,m.best,m.pause]);
 function keyboard(e:KeyboardEvent<HTMLElement>,down:boolean){
  const k=keys[e.key.length===1?e.key.toLowerCase():e.key];
  if(!k||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||embedded&&k===MENU||((e.key===' '||e.key==='Enter')&&e.target instanceof HTMLButtonElement))return;
  e.preventDefault();const i=inputs.current;if(!down){i.keys.delete(e.code);return;}
  if(e.repeat||i.keys.has(e.code)||!canAct())return;i.keys.add(e.code);action(k);
 }
 function pointer(e:ReactPointerEvent<HTMLButtonElement>,k:number){
  if(!canAct()||e.button!==0)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
  const i=inputs.current;if(i.touch.has(e.pointerId))return;i.touch.add(e.pointerId);i.lastPointer=performance.now();root.current?.focus({preventScroll:true});action(k);
 }
 function lift(e:ReactPointerEvent<HTMLButtonElement>){inputs.current.touch.delete(e.pointerId);inputs.current.lastPointer=performance.now();}
 const btn=(k:number,label:string)=><button key={k} type="button" data-shape-control={k} className={k===MENU?'arduboy-case-reset':'arduboy-control'}
  aria-label={label} disabled={status!=='ok'||paused||cut} onPointerDown={e=>pointer(e,k)} onPointerUp={lift} onPointerCancel={lift} onLostPointerCapture={lift}
  onClick={e=>{if(!e.detail&&canAct()&&performance.now()-inputs.current.lastPointer>350)action(k);}}>{k>=A?label:undefined}</button>;
 const slots:ShapeRotationSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t('lcd')} data-shape-lang={lang}/>,
  directions:[btn(U,t('up')),btn(L,t('left')),btn(D,t('down')),btn(R,t('right'))],actions:[btn(A,'A'),btn(B,'B')],menu:!embedded&&m.scene==='field'&&!phase?btn(MENU,t('menu')):undefined,native:true,compact:embedded};
 const data=Object.fromEntries(Object.entries({...state,shapes:state?.shapes.join(','),orient:state?.orient.join(','),target:state?.target.join(','),scene:m.scene,stage:short?8:m.stage,open:m.open,best:m.best,recordstars:m.stars.join(','),scores:m.scores.join(','),pause:+m.pause,cut:+cut,qualified:+m.qualified,phase}).map(([k,v])=>['data-shape-'+k,String(v)]));
 return <section {...data} className="shape-rotation-atelier arduboy-device" ref={root} tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')}
  onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clear();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(caption)}{!short&&phase===2?' '+t('retry'):''}</figcaption></figure>
  <span className="shape-reader" aria-live="polite">{t(caption)}{state?' '+t('matched')+' '+state.matched+'/'+state.count+' '+t('remaining')+' '+state.remaining:''}</span>
  {status==='error'&&<button type="button" onClick={()=>setAttempt(n=>n+1)}>{t('reload')}</button>}
  {!embedded&&<footer>darekbx · Arduboy Match-The-Shape · <a href={base+'SOURCE.txt'}>{t('source')}</a> · <a href={base+'COPYING.txt'}>GPL-3.0 ({t('reference')})</a> · <a href={base+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default ShapeRotationAtelier;
