import {useEffect,useLayoutEffect,useRef,useState,type KeyboardEvent,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {openEnvelope,readEnvelope,type EnvelopeCore,type EnvelopePalette,type EnvelopeScene} from './envelopeCore';
import {drawEnvelope} from './envelopeDraw';
import './perimeter-envelope.css';
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
const SAVE='learning-rogue:perimeter-envelope-archive:v1',base=import.meta.env.BASE_URL+'arcade/perimeter-envelope-archive/';
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const copy={
 title:['封筒の四辺調査','Perimeter Envelope Archive','ふうとうの しへんちょうさ'],
 purpose:['箱の四辺を通り、二つの記録札を見つけよう。','Walk all four sides of each folder and recover both record cards.','はこの しへんを とおり、ふたつの きろくふだを みつけよう。'],
 guide:['十字で通路を歩く。箱の四辺をすべて通ると中が分かる。札の角でA、2枚取って入口でA。台車に注意。Bで辺数を表示。','Walk with D-pad. Complete the four sides to reveal a folder. A at a card corner files it; return to the hatch and A after both. Avoid the cart. B shows edge counts.','じゅうじで みちを あるく。しへんを とおると なかが わかる。ふだの かどで A。2まい とって いりぐちで A。だいしゃに ちゅうい。Bで へんの かず。'],
 choose:['十字でコース、Aで開始、Bで説明。','D-pad selects a course; A starts; B opens the guide.','じゅうじで コース、Aで はじめる、Bで せつめい。'],
 resume:['Aで保存した続きから再開。Bで説明。','A resumes the saved survey; B shows the guide.','Aで つづきから。Bで せつめい。'],
 walk:['十字で歩いて四辺を調査。台車の動きと残り歩数に注意。','Walk the four sides. Watch the moving cart and your remaining steps.','じゅうじで あるいて しへんを しらべる。だいしゃと あと なんぽか みよう。'],
 file:['記録札を発見！ 札の角でA。','Record card found! Press A at a corner of its folder.','きろくふだ はっけん！ ふだの かどで A。'],
 home:['2枚を記録！ 入口に戻りAで帰還。','Both cards filed! Return to the hatch and press A.','2まい きろく！ いりぐちに もどり A。'],
 clear:['二つの記録札を持ち帰れた！','Both cards safely returned!','ふたつの ふだを もちかえれた！'],
 loss:['調査を完了できなかった。','The survey was not completed.','ちょうさが かんせい しなかった。'],
 bump:['台車との接触が3回。','Three cart encounters.','だいしゃに 3かい ぶつかった。'],
 steps:['歩数がなくなった。','No steps left.','あるける かずが なくなった。'],
 next:['Aで次へ、Bでコース一覧。','A advances; B returns to courses.','Aで つぎ、Bで コース。'],
 retry:['Aでもう一度、Bでコース一覧。','A retries; B returns to courses.','Aで もういちど、Bで コース。'],
 pause:['一時停止。Aで続き、Bでコース一覧。','Paused. A resumes; B returns to courses.','おやすみ。Aで つづき、Bで コース。'],
 complete:['全8コースを達成！','All eight surveys completed!','8つの コースを ぜんぶ クリア！'],
 time:['時間切れ。','Time over.','じかんぎれ。'],
 loading:['調査室を準備中…','Preparing archive…','ちょうさしつを じゅんびちゅう…'],error:['調査室を読み込めなかった','Could not load the archive','ちょうさしつを よみこめなかった'],
 back:['戻る','Back','もどる'],reload:['再読み込み','Reload','もういちど よむ'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],lcd:['四辺調査の液晶','Envelope archive LCD','しへんちょうさの がめん'],
 source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],license:['参考元ライセンス','Reference license','さんこう ライセンス'],
 remaining:['残り歩数','Steps left','あと なんぽ'],cards:['記録札','Cards','きろくふだ'],faults:['接触','Encounters','ぶつかった かず']
} as const;
export type EnvelopeDeviceSlots={lcd:ReactNode;directions:readonly [ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:EnvelopePalette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;trialVariant?:number;trialSeed?:number;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(p:EnvelopeDeviceSlots)=>ReactNode};
type Active={stage:number;history:number[]};
type Machine={core?:EnvelopeCore;scene:EnvelopeScene;stage:number;open:number;best:number;scores:number[];walks:number[];pause:boolean;ended:boolean;qualified:boolean;active:Active|null;resumable:boolean};
const initial=(short:boolean):Machine=>({scene:short?'field':'title',stage:0,open:1,best:0,scores:Array(8).fill(0),walks:Array(8).fill(0),pause:false,ended:false,qualified:false,active:null,resumable:false});
const integer=(x:unknown,l:number,h:number):x is number=>typeof x==='number'&&Number.isInteger(x)&&x>=l&&x<=h;
function persist(v:Machine){try{localStorage.setItem(SAVE,JSON.stringify({v:1,open:v.open,best:v.best,scores:v.scores,walks:v.walks,active:v.active}));}catch{}}
function loadRecord(v:Machine){
 try{
  const o=JSON.parse(localStorage.getItem(SAVE)??'{}');
  if(o.v!==1||!integer(o.open,1,8)||!integer(o.best,0,1500)||!Array.isArray(o.scores)||o.scores.length!==8||!o.scores.every((x:unknown)=>integer(x,0,1500))||o.best!==Math.max(...o.scores)||!o.scores.slice(0,o.open-1).every((x:number)=>x>0)||!o.scores.slice(o.open).every((x:number)=>x===0)||!Array.isArray(o.walks)||o.walks.length!==8||!o.walks.every((x:unknown)=>integer(x,0,62))||!o.walks.every((x:number,i:number)=>Boolean(x)===Boolean(o.scores[i])))return;
  v.open=o.open;v.best=o.best;v.scores=o.scores.slice();v.walks=o.walks.slice();
  const a=o.active,c=v.core;
  if(c&&a&&integer(a.stage,0,v.open-1)&&Array.isArray(a.history)&&a.history.length<=64&&a.history.every((x:unknown)=>typeof x==='number'&&[L,R,U,D,A].includes(x))){
   c.envelope_begin(a.stage,0,0,0);
   let ok=true;for(const k of a.history)if(!c.envelope_act(k)||c.envelope_get(0)){ok=false;break;}
   if(ok){v.active={stage:a.stage,history:a.history.slice()};v.resumable=true;v.stage=a.stage;}
  }
 }catch{}
}
function padMask(){const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;const down=(i:number)=>p.buttons[i]?.pressed;
 return ((down(14)||(p.axes[0]??0)<-.55)?L:0)|((down(15)||(p.axes[0]??0)>.55)?R:0)|((down(12)||(p.axes[1]??0)<-.55)?U:0)|((down(13)||(p.axes[1]??0)>.55)?D:0)|(down(0)?A:0)|(down(1)?B:0)|(down(9)?MENU:0);
}
export function PerimeterEnvelopeArchive({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,hostTimedOut=false,untimedTrial=false,trialVariant,trialSeed,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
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
  if(short)c.envelope_begin(8,1,variant,+timed);
  else{
   const a=resume&&v.active?.stage===v.stage?v.active:null;c.envelope_begin(v.stage,0,0,0);
   let ok=true;if(a)for(const k of a.history)if(!c.envelope_act(k)||c.envelope_get(0)){ok=false;break;}
   if(!ok)c.envelope_begin(v.stage,0,0,0);
   v.active=ok&&a?a:{stage:v.stage,history:[]};v.resumable=true;persist(v);
  }
  clear();redraw();
 }
 function terminal(){
  const v=machine.current,c=v.core,o=opts.current;if(!c||v.ended||!c.envelope_get(0))return;
  v.ended=true;clear();const won=c.envelope_get(0)===1,score=c.envelope_get(17);
  if(short){if(won)o.onScore?.(score);o.onTrialEnd?.(won);}
  else{
   if(won){v.open=Math.max(v.open,Math.min(8,v.stage+2));v.scores[v.stage]=Math.max(v.scores[v.stage],score);v.walks[v.stage]=Math.min(v.walks[v.stage]||Infinity,c.envelope_get(10));v.best=Math.max(...v.scores);o.onScore?.(score);}
   v.active=null;v.resumable=false;persist(v);
  }
 }
 function action(k:number){
  const v=machine.current,c=v.core;if(!c||!canAct()||!k||short&&v.ended)return;
  if(v.scene==='title'){if(k===A){if(v.active){v.stage=v.active.stage;begin(true);return;}v.stage=v.open-1;v.scene='levels';}else if(k===B)v.scene='info';redraw();return;}
  if(v.scene==='info'){if(k===A){v.stage=v.active?.stage??v.open-1;v.scene='levels';}else if(k===B)v.scene='title';redraw();return;}
  if(v.scene==='levels'){if(k===L||k===U)v.stage=Math.max(0,v.stage-1);else if(k===R||k===D)v.stage=Math.min(v.open-1,v.stage+1);else if(k===A){begin(v.active?.stage===v.stage);return;}else if(k===B)v.scene='info';redraw();return;}
  if(v.scene==='complete'){if(k===A||k===B){v.stage=v.open-1;v.scene='levels';redraw();}return;}
  const phase=c.envelope_get(0);
  if(!embedded&&!phase&&k===MENU){v.pause=!v.pause;clear();redraw();return;}
  if(v.pause){if(k===A){v.pause=false;clear();redraw();}else if(k===B){v.scene='levels';v.pause=false;clear();redraw();}return;}
  if(phase){if(!short&&k===B){v.scene='levels';clear();redraw();}else if(!short&&k===A){if(phase===1&&v.stage===7){v.scene='complete';redraw();}else{if(phase===1)v.stage++;begin();}}return;}
  if(!c.envelope_act(k))return;
  if(short&&!v.qualified&&c.envelope_get(20)){v.qualified=true;opts.current.onPlayable?.();}
  // Only gameplay transitions are replayed after reload. B is a disposable
  // presentation hint, not a score/position/edge/clock/record intervention.
  if(!short&&v.active&&k!==B){v.active.history.push(k);persist(v);}
  terminal();redraw();
 }
 const actionRef=useRef(action);actionRef.current=action;
 const terminalRef=useRef(terminal);terminalRef.current=terminal;
 useEffect(()=>{
  const abort=new AbortController();let frame=0,last=-1,acc=0;machine.current=initial(short);setStatus('wait');clear();
  const blur=()=>{clear();last=-1;acc=0;};window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  void openEnvelope(coreUrl??base+'core.wasm',abort.signal).then(core=>{
   if(abort.signal.aborted)return;const v=machine.current;v.core=core;
   if(short)core.envelope_begin(8,1,variant,+timed);else loadRecord(v);
   setStatus('ok');redraw();if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);
   function poll(time:number){
    if(abort.signal.aborted)return;const i=input.current,o=opts.current,v=machine.current,pad=padMask();
    if(o.paused||o.cut||document.hidden){clear();acc=0;last=time;}
    else{
     if(!pad)i.blockPad=false;
     if(!i.blockPad){const mask=pad&~i.pad;i.pad=pad;for(const k of [MENU,A,B,U,L,D,R])if(mask&k){actionRef.current(k);break;}}
     if(last<0)last=time;acc+=Math.min(150,Math.max(0,time-last));last=time;
     if(v.scene==='field'&&!v.pause&&!v.ended){let changed=false;while(acc>=100){acc-=100;core.envelope_tick();changed=true;if(core.envelope_get(0)){terminalRef.current();break;}}if(changed)redraw();}else acc=0;
    }
    frame=requestAnimationFrame(poll);
   }
   last=performance.now();frame=requestAnimationFrame(poll);
  }).catch(()=>{if(!abort.signal.aborted)setStatus('error');});
  return()=>{abort.abort();cancelAnimationFrame(frame);machine.current.core=undefined;window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',blur);};
 },[coreUrl,short,variant,timed,attempt]);
 useEffect(()=>{if(paused||cut)clear();},[paused,cut]);
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(k:keyof typeof copy)=>copy[k][lang];
 const state=m.core&&m.scene==='field'?readEnvelope(m.core):undefined,phase=cut?3:state?.phase??0;
 const caption=status==='wait'?'loading':status==='error'?'error':m.scene==='title'?(m.resumable?'resume':'purpose'):m.scene==='info'?'guide':m.scene==='levels'?'choose':m.scene==='complete'?'complete':cut?'time':m.pause?'pause':phase===1?'clear':phase===2?state?.reason===1?'bump':state?.reason===2?'steps':state?.reason===3?'time':'loss':state?.filed===3?'home':state&&state.found!==state.filed?'file':'walk';
 useLayoutEffect(()=>{if(status!=='ok')return;const c=lcd.current?.getContext('2d');if(c)drawEnvelope(c,m.scene,state,short?8:m.stage,m.open,m.best,m.scores,lang,palette,m.pause,cut,m.resumable);},[revision,status,palette,lang,cut,short,m.scene,m.stage,m.open,m.best,m.pause,m.resumable]);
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
 const btn=(k:number,label:string)=><button key={k} type="button" data-envelope-control={k} className={k===MENU?'arduboy-case-reset':'arduboy-control'} aria-label={label} disabled={status!=='ok'||paused||cut} onPointerDown={e=>pointer(e,k)} onPointerUp={lift} onPointerCancel={lift} onLostPointerCapture={lift} onClick={e=>{if(!e.detail&&canAct()&&performance.now()-input.current.lastPointer>350)action(k);}}>{k>=A?label:undefined}</button>;
 const slots:EnvelopeDeviceSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t('lcd')} data-envelope-lang={lang}/>,directions:[btn(U,t('up')),btn(L,t('left')),btn(D,t('down')),btn(R,t('right'))],actions:[btn(A,'A'),btn(B,'B')],menu:!embedded&&m.scene==='field'&&!phase?btn(MENU,'MENU'):undefined,native:true,compact:embedded};
 const attrs=Object.fromEntries(Object.entries({...state,scene:m.scene,stage:short?8:m.stage,open:m.open,best:m.best,scores:m.scores.join(','),walks:m.walks.join(','),pause:+m.pause,cut:+cut,qualified:short?+m.qualified:state?.qualified??0,phase,resumable:+m.resumable}).map(([k,v])=>['data-envelope-'+k.toLowerCase(),String(v)]));
 return <section {...attrs} className="perimeter-envelope-archive arduboy-device" ref={root} tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')} onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clear();}}>
 {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1></header>}
 <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(caption)}{!short&&phase===2?' '+t('retry'):!short&&phase===1?' '+t('next'):''}</figcaption></figure>
 <span className="envelope-reader">{t(caption)}{state?' '+t('remaining')+' '+(state.budget-state.moves)+' '+t('cards')+' '+(Number(Boolean(state.filed&1))+Number(Boolean(state.filed&2)))+'/2 '+t('faults')+' '+state.faults+'/3':''}</span>
 <span className="envelope-reader" aria-live="polite">{phase?t(caption):''}</span>
 {status==='error'&&<button type="button" onClick={()=>setAttempt(n=>n+1)}>{t('reload')}</button>}
 {!embedded&&<footer>Matthew Vicaradge · Oh Mummy (rules reference) / Gem Software・Amsoft · <a href={base+'SOURCE.txt'}>{t('source')}</a> · <a href={base+'COPYING.txt'}>{t('license')}</a> · <a href={base+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default PerimeterEnvelopeArchive;
