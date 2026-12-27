import {useEffect,useLayoutEffect,useRef,useState,type KeyboardEvent,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {openShape,readShape,type ShapeCore,type ShapePalette,type ShapeScene} from './shapeCore';
import {drawShape} from './shapeDraw';
import './hidden-shape-match.css';
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
const SAVE='learning-rogue:hidden-shape-match:v1',base=import.meta.env.BASE_URL+'arcade/hidden-shape-match/';
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const copy={
 title:['伏せ図形の照合競技','Hidden Shape Match','ふせずけいの しょうごうきょうぎ'],
 purpose:['相手の伏せ図形を全部、先に特定しよう。','Identify all opposing hidden shapes first.','あいての ふせずけいを ぜんぶ、さきに みつけよう。'],
 guide:['十字で位置を選び、Bで回転、Aで配置。照合では行・列の数字が図形のあるマス数。Aで1マスずつ照合。全部のマスがそろうと1つの図形が確定。相手も順番に照合する。','D-pad selects a cell; B turns a strip; A places it. Row and column numbers are occupied-cell totals. After setup, A checks one cell each turn; each complete strip is identified only when all its cells are checked. Your rival also checks in turn.','じゅうじで いち、Bで まわす、Aで おく。ぎょうと れつの すうじが ずけいの ある マスの かず。Aで 1マスずつ しらべる。ぜんぶの マスが そろえば ひとつ みつかる。あいても じゅんばんに しらべる。'],
 choose:['十字でコース、Aで開始、Bで説明。','D-pad selects a course; A starts; B opens the guide.','じゅうじで コース、Aで はじめる、Bで せつめい。'],
 resume:['Aで保存した続きから再開。Bで説明。','A resumes the saved game; B shows the guide.','Aで つづきから。Bで せつめい。'],
 place:['自分の図形を置こう。十字で位置、Bで回転、Aで確定。','Place your shapes. D-pad selects, B rotates, A confirms.','じぶんの ずけいを おこう。じゅうじで いち、Bで まわす、Aで きめる。'],
 invalid:['はみ出し・重なりは置けない。','Overlapping or out-of-board shapes cannot be placed.','はみだしや かさなりは おけない。'],
 query:['行と列の数を手掛かりに、Aで未照合のマスを調べよう。','Use row and column totals. A checks an untested cell.','ぎょうと れつの かずを たよりに、Aで まだの マスを しらべよう。'],
 duplicate:['ここは照合済み。別のマスを選ぼう。','Already checked. Choose another cell.','ここは しらべたよ。べつの マスを えらぼう。'],
 empty:['空のマスだった。相手も1マス照合。','Empty cell. Your rival also checked one.','からの マスだった。あいても 1マス しらべた。'],
 partial:['図形の一部を発見。全マスを調べよう。','Part of a shape found. Check its other cells.','ずけいの いちぶを みつけた。ぜんぶの マスを しらべよう。'],
 found:['図形を1個、すべて確定！','One complete shape identified!','ずけいを ひとつ、ぜんぶ みつけた！'],
 clear:['先にすべての図形を特定できた！','You identified every shape first!','さきに ぜんぶの ずけいを みつけた！'],
 loss:['照合を完了できなかった。','Could not complete the match.','しょうごうが できなかった。'],
 rival:['相手が先に全図形を特定した。','Your rival identified all shapes first.','あいてが さきに ぜんぶ みつけた。'],
 steps:['照合回数がなくなった。','No checks left.','しらべる かいすうが なくなった。'],
 next:['Aで次へ、Bでコース一覧。','A advances; B returns to courses.','Aで つぎ、Bで コース。'],
 retry:['Aでもう一度、Bでコース一覧。','A retries; B returns to courses.','Aで もういちど、Bで コース。'],
 pause:['一時停止。Aで続き、Bでコース一覧。','Paused. A resumes; B returns to courses.','おやすみ。Aで つづき、Bで コース。'],
 complete:['全8コースを達成！','All eight matches completed!','8つの コースを ぜんぶ クリア！'],
 time:['時間切れ。','Time over.','じかんぎれ。'],
 loading:['照合を準備中…','Preparing match…','しょうごうを じゅんびちゅう…'],error:['照合を読み込めなかった','Could not load the match','しょうごうを よみこめなかった'],
 back:['戻る','Back','もどる'],reload:['再読み込み','Reload','もういちど よむ'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],lcd:['伏せ図形照合の液晶','Hidden shape match LCD','ふせずけいの がめん'],
 source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],license:['参考元ライセンス','Reference license','さんこう ライセンス'],
 remaining:['照合残り','Checks left','あと かいすう'],cards:['自分の確定','Identified by you','じぶんの かず'],faults:['相手の確定','Rival identified','あいての かず']
} as const;
export type ShapeDeviceSlots={lcd:ReactNode;directions:readonly [ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:ShapePalette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;trialVariant?:number;trialSeed?:number;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(p:ShapeDeviceSlots)=>ReactNode};
type Active={stage:number;entries:[number,number][];cur:number;rot:number};
type Machine={core?:ShapeCore;scene:ShapeScene;stage:number;open:number;best:number;scores:number[];turns:number[];pause:boolean;ended:boolean;qualified:boolean;active:Active|null;resumable:boolean};
const initial=(short:boolean):Machine=>({scene:short?'field':'title',stage:0,open:1,best:0,scores:Array(8).fill(0),turns:Array(8).fill(0),pause:false,ended:false,qualified:false,active:null,resumable:false});
const integer=(x:unknown,l:number,h:number):x is number=>typeof x==='number'&&Number.isInteger(x)&&x>=l&&x<=h;
function persist(v:Machine){try{localStorage.setItem(SAVE,JSON.stringify({v:1,open:v.open,best:v.best,scores:v.scores,turns:v.turns,active:v.active}));}catch{}}
// Full games restore both immutable private arrangements and all legitimate
// observations by replaying compact placement/check coordinates. Nothing private
// is spread into the DOM; cursor/rotation are separate from accepted entries.
function position(c:ShapeCore,at:number,rot:number){
 const w=c.shape_get(4),h=c.shape_get(5);if(!integer(at,0,w*h-1)||!integer(rot,0,1))return false;
 while(c.shape_get(11)%w!==at%w)c.shape_act(c.shape_get(11)%w<at%w?R:L);
 while(Math.floor(c.shape_get(11)/w)!==Math.floor(at/w))c.shape_act(c.shape_get(11)<at?D:U);
 if(c.shape_get(10)&&rot!==0)return false;
 if(!c.shape_get(10)&&c.shape_get(12)!==rot)c.shape_act(B);
 return c.shape_get(11)===at&&c.shape_get(12)===rot;
}
function restore(c:ShapeCore,a:Active){
 c.shape_begin(a.stage,0,0,0);
 for(const [at,rot] of a.entries){
  const before=c.shape_get(13)+c.shape_get(14);
  if(!position(c,at,rot)||!c.shape_act(A)||c.shape_get(13)+c.shape_get(14)!==before+1||c.shape_get(0))return false;
 }
 return position(c,a.cur,a.rot);
}
function loadRecord(v:Machine){
 try{
  const o=JSON.parse(localStorage.getItem(SAVE)??'{}');
  if(o.v!==1||!integer(o.open,1,8)||!integer(o.best,0,1000)||!Array.isArray(o.scores)||o.scores.length!==8||!o.scores.every((x:unknown)=>integer(x,0,1000))||o.best!==Math.max(...o.scores)||!o.scores.slice(0,o.open-1).every((x:number)=>x>0)||!o.scores.slice(o.open).every((x:number)=>x===0)||!Array.isArray(o.turns)||o.turns.length!==8||!o.turns.every((x:unknown)=>integer(x,0,21))||!o.turns.every((x:number,i:number)=>Boolean(x)===Boolean(o.scores[i])&&(!x||o.scores[i]===1000-20*x)))return;
  v.open=o.open;v.best=o.best;v.scores=o.scores.slice();v.turns=o.turns.slice();
  const a=o.active,c=v.core;
  if(c&&a&&integer(a.stage,0,v.open-1)&&Array.isArray(a.entries)&&a.entries.length<=24&&a.entries.every((x:unknown)=>Array.isArray(x)&&x.length===2&&integer(x[0],0,29)&&integer(x[1],0,1))&&integer(a.cur,0,29)&&integer(a.rot,0,1)){
   if(restore(c,a)){v.active={stage:a.stage,entries:a.entries.map((x:[number,number])=>[...x]),cur:a.cur,rot:a.rot};v.resumable=true;v.stage=a.stage;}
  }
 }catch{}
}
function padMask(){const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;const down=(i:number)=>p.buttons[i]?.pressed;
 return ((down(14)||(p.axes[0]??0)<-.55)?L:0)|((down(15)||(p.axes[0]??0)>.55)?R:0)|((down(12)||(p.axes[1]??0)<-.55)?U:0)|((down(13)||(p.axes[1]??0)>.55)?D:0)|(down(0)?A:0)|(down(1)?B:0)|(down(9)?MENU:0);
}
export function HiddenShapeMatch({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,hostTimedOut=false,untimedTrial=false,trialVariant,trialSeed,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd,variant=(trialVariant??trialSeed??0)&7,cut=short&&hostTimedOut&&!untimedTrial,timed=short&&!hostOwnsDeadline&&!untimedTrial;
 const root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),machine=useRef<Machine>(initial(short)),opts=useRef({paused,cut,onPlayable,onTrialEnd,onScore});
 opts.current={paused,cut,onPlayable,onTrialEnd,onScore};
 const input=useRef({keys:new Set<string>(),touch:new Set<number>(),pad:0,blockPad:true,lastPointer:-1000});
 const [status,setStatus]=useState<'wait'|'ok'|'error'>('wait'),[attempt,setAttempt]=useState(0),[revision,refresh]=useState(0);
 const redraw=()=>refresh(n=>n+1),m=machine.current;
 const canAct=()=>!!machine.current.core&&!opts.current.paused&&!opts.current.cut&&!document.hidden;
 function clear(){input.current.keys.clear();input.current.touch.clear();input.current.pad=0;input.current.blockPad=true;}
 function begin(resume=false){
  const v=machine.current,c=v.core;if(!c)return;v.scene='field';v.pause=false;v.ended=false;v.qualified=false;
  if(short)c.shape_begin(8,1,variant,+timed);
  else{
   const a=resume&&v.active?.stage===v.stage?v.active:null;
   c.shape_begin(v.stage,0,0,0);
   const ok=!!a&&restore(c,a);if(!ok)c.shape_begin(v.stage,0,0,0);
   v.active=ok&&a?a:{stage:v.stage,entries:[],cur:0,rot:0};v.resumable=true;persist(v);
  }
  clear();redraw();
 }
 function terminal(){
  const v=machine.current,c=v.core,o=opts.current;if(!c||v.ended||!c.shape_get(0))return;
  v.ended=true;clear();const won=c.shape_get(0)===1,score=c.shape_get(19);
  if(short){if(won)o.onScore?.(score);o.onTrialEnd?.(won);}
  else{
   if(won){v.open=Math.max(v.open,Math.min(8,v.stage+2));v.scores[v.stage]=Math.max(v.scores[v.stage],score);v.turns[v.stage]=Math.min(v.turns[v.stage]||Infinity,c.shape_get(14));v.best=Math.max(...v.scores);o.onScore?.(score);}
   v.active=null;v.resumable=false;persist(v);
  }
 }
 function action(k:number){
  const v=machine.current,c=v.core;if(!c||!canAct()||!k||short&&v.ended)return;
  if(v.scene==='title'){if(k===A){if(v.active){v.stage=v.active.stage;begin(true);return;}v.stage=v.open-1;v.scene='levels';}else if(k===B)v.scene='info';redraw();return;}
  if(v.scene==='info'){if(k===A){v.stage=v.active?.stage??v.open-1;v.scene='levels';}else if(k===B)v.scene='title';redraw();return;}
  if(v.scene==='levels'){if(k===L||k===U)v.stage=Math.max(0,v.stage-1);else if(k===R||k===D)v.stage=Math.min(v.open-1,v.stage+1);else if(k===A){begin(v.active?.stage===v.stage);return;}else if(k===B)v.scene='info';redraw();return;}
  if(v.scene==='complete'){if(k===A||k===B){v.stage=v.open-1;v.scene='levels';redraw();}return;}
  const phase=c.shape_get(0);
  if(!embedded&&!phase&&k===MENU){v.pause=!v.pause;clear();redraw();return;}
  if(v.pause){if(k===A){v.pause=false;clear();redraw();}else if(k===B){v.scene='levels';v.pause=false;clear();redraw();}return;}
  if(phase){if(!short&&k===B){v.scene='levels';clear();redraw();}else if(!short&&k===A){if(phase===1&&v.stage===7){v.scene='complete';redraw();}else{if(phase===1)v.stage++;begin();}}return;}
  const before=c.shape_get(13)+c.shape_get(14),at=c.shape_get(11),rotation=c.shape_get(12);
  if(!c.shape_act(k))return;
  if(short&&!v.qualified&&c.shape_get(17)){v.qualified=true;opts.current.onPlayable?.();}
  if(!short&&v.active){
   if(c.shape_get(13)+c.shape_get(14)>before)v.active.entries.push([at,rotation]);
   v.active.cur=c.shape_get(11);v.active.rot=c.shape_get(12);persist(v);
  }
  terminal();redraw();
 }
 const actionRef=useRef(action);actionRef.current=action;
 const terminalRef=useRef(terminal);terminalRef.current=terminal;
 useEffect(()=>{
  const abort=new AbortController();let frame=0,last=-1,acc=0;machine.current=initial(short);setStatus('wait');clear();
  const blur=()=>{clear();last=-1;acc=0;};window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  void openShape(coreUrl??base+'core.wasm',abort.signal).then(core=>{
   if(abort.signal.aborted)return;const v=machine.current;v.core=core;
   if(short)core.shape_begin(8,1,variant,+timed);else loadRecord(v);
   setStatus('ok');redraw();if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);
   function poll(time:number){
    if(abort.signal.aborted)return;const i=input.current,o=opts.current,v=machine.current,pad=padMask();
    if(o.paused||o.cut||document.hidden){clear();acc=0;last=time;}
    else{
     if(!pad)i.blockPad=false;
     if(!i.blockPad){const mask=pad&~i.pad;i.pad=pad;for(const k of [MENU,A,B,U,L,D,R])if(mask&k){actionRef.current(k);break;}}
     if(last<0)last=time;acc+=Math.min(150,Math.max(0,time-last));last=time;
     if(short&&v.scene==='field'&&!v.pause&&!v.ended){let changed=false;while(acc>=100){acc-=100;core.shape_tick();changed=true;if(core.shape_get(0)){terminalRef.current();break;}}if(changed)redraw();}else acc=0;
    }
    frame=requestAnimationFrame(poll);
   }
   last=performance.now();frame=requestAnimationFrame(poll);
  }).catch(()=>{if(!abort.signal.aborted)setStatus('error');});
  return()=>{abort.abort();cancelAnimationFrame(frame);machine.current.core=undefined;window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',blur);};
 },[coreUrl,short,variant,timed,attempt]);
 useEffect(()=>{if(paused||cut)clear();},[paused,cut]);
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(k:keyof typeof copy)=>copy[k][lang];
 const state=m.core&&m.scene==='field'?readShape(m.core):undefined,phase=cut?3:state?.phase??0;
 const caption=status==='wait'?'loading':status==='error'?'error':m.scene==='title'?(m.resumable?'resume':'purpose'):m.scene==='info'?'guide':m.scene==='levels'?'choose':m.scene==='complete'?'complete':cut?'time':m.pause?'pause':phase===1?'clear':phase===2?state?.reason===1?'rival':state?.reason===2?'steps':state?.reason===3?'time':'loss':!state?.mode?state?.event===1?'invalid':'place':state.event===3?'duplicate':state.event===4?'empty':state.event===5?'partial':state.event===6?'found':'query';
 useLayoutEffect(()=>{if(status!=='ok')return;const c=lcd.current?.getContext('2d');if(c)drawShape(c,m.scene,state,short?8:m.stage,m.open,m.best,m.scores,lang,palette,m.pause,cut,m.resumable);},[revision,status,palette,lang,cut,short,m.scene,m.stage,m.open,m.best,m.pause,m.resumable]);
 function keyboard(e:KeyboardEvent<HTMLElement>,down:boolean){
  const k=keys[e.key.length===1?e.key.toLowerCase():e.key];
  if(!k||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||embedded&&k===MENU||((e.key===' '||e.key==='Enter')&&e.target instanceof HTMLButtonElement))return;
  e.preventDefault();const i=input.current;if(!down){i.keys.delete(e.code);return;}
  if(e.repeat||i.keys.has(e.code)||!canAct())return;i.keys.add(e.code);action(k);
 }
 function pointer(e:ReactPointerEvent<HTMLButtonElement>,k:number){
  if(!canAct()||e.button!==0)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);const i=input.current;if(i.touch.has(e.pointerId))return;
  i.touch.add(e.pointerId);i.lastPointer=performance.now();root.current?.focus({preventScroll:true});action(k);
 }
 function lift(e:ReactPointerEvent<HTMLButtonElement>){input.current.touch.delete(e.pointerId);input.current.lastPointer=performance.now();}
 const btn=(k:number,label:string)=><button key={k} type="button" data-shape-control={k} className={k===MENU?'arduboy-case-reset':'arduboy-control'} aria-label={label} disabled={status!=='ok'||paused||cut} onPointerDown={e=>pointer(e,k)} onPointerUp={lift} onPointerCancel={lift} onLostPointerCapture={lift} onClick={e=>{if(!e.detail&&canAct()&&performance.now()-input.current.lastPointer>350)action(k);}}>{k>=A?label:undefined}</button>;
 const slots:ShapeDeviceSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t('lcd')} data-shape-lang={lang}/>,directions:[btn(U,t('up')),btn(L,t('left')),btn(D,t('down')),btn(R,t('right'))],actions:[btn(A,'A'),btn(B,'B')],menu:!embedded&&m.scene==='field'&&!phase?btn(MENU,'MENU'):undefined,native:true,compact:embedded};
 // All state fields here are the intentional public presentation: own
 // shapes and observed cells/count clues only. Never expose unresolved identities.
 const attrs=Object.fromEntries(Object.entries({...state,scene:m.scene,stage:short?8:m.stage,open:m.open,best:m.best,scores:m.scores.join(','),turns:m.turns.join(','),pause:+m.pause,cut:+cut,qualified:short?+m.qualified:state?.qualified??0,phase,resumable:+m.resumable}).map(([k,v])=>['data-shape-'+k.toLowerCase(),String(v)]));
 return <section {...attrs} className="hidden-shape-match arduboy-device" ref={root} tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')} onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clear();}}>
 {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1></header>}
 <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(caption)}{!short&&phase===2?' '+t('retry'):!short&&phase===1?' '+t('next'):''}</figcaption></figure>
 <span className="shape-reader">{t(caption)}{state&&state.mode?' '+t('remaining')+' '+(state.budget-state.turn)+' '+t('cards')+' '+state.mine+'/'+state.count+' '+t('faults')+' '+state.theirs+'/'+state.count:''}</span>
 <span className="shape-reader" aria-live="polite">{phase?t(caption):''}</span>
 {status==='error'&&<button type="button" onClick={()=>setAttempt(n=>n+1)}>{t('reload')}</button>}
 {!embedded&&<footer>Atsuro Ida (iserlown-y) · PlainRadarWar (abstract rule reference only) · <a href={base+'SOURCE.txt'}>{t('source')}</a> · <a href={base+'COPYING.txt'}>{t('license')}</a> · <a href={base+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default HiddenShapeMatch;
