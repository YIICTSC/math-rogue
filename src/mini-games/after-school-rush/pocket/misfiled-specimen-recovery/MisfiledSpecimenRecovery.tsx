import {useEffect,useLayoutEffect,useRef,useState,type KeyboardEvent,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {openSpecimen,readSpecimen,type SpecimenCore,type SpecimenPalette,type SpecimenScene} from './specimenCore';
import {drawSpecimen} from './specimenDraw';
import './misfiled-specimen-recovery.css';
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
const SAVE='learning-rogue:misfiled-specimen-recovery:v1',base=import.meta.env.BASE_URL+'arcade/misfiled-specimen-recovery/';
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const copy={
 title:['置き直された標本の回収','Misfiled Specimen Recovery','おきなおされた ひょうほんの かいしゅう'],
 purpose:['標本を二つ集めて、提出机へ持ち帰ろう。','Recover both specimens and return them to the desk.','ひょうほんを ふたつ あつめて、つくえに もどそう。'],
 guide:['十字で歩く。標本の上でA、机でA。台車とぶつかると持ち物を運ばれるので別の棚で取り直そう。Bで1手待つ。','D-pad walks; A picks up or submits. A cart can take your carried specimen, move it and put it on another shelf. B waits one turn.','じゅうじで あるく。ひょうほんで A、つくえで A。だいしゃに もっていかれたら べつの たなで とりなおす。Bで ひとて まつ。'],
 choose:['十字でコース、Aで開始、Bで説明。','D-pad selects a course; A starts; B opens the guide.','じゅうじで コース、Aで はじめる、Bで せつめい。'],
 resume:['Aで保存した続きから再開。Bで説明。','A resumes the saved game; B shows the guide.','Aで つづきから。Bで せつめい。'],
 walk:['十字で歩いて標本へ。Aで持つ。Bで1手待つ。','Walk to a specimen. A picks it up; B waits.','じゅうじで ひょうほんへ。Aで もつ。Bで まつ。'],
 held:['台車の次の場所を見て、標本を机に運ぼう。','Watch the next cart cell and deliver your specimen.','だいしゃの つぎの ばしょを みて、つくえに はこぼう。'],
 cart:['台車が標本を移動中。置き直された棚で取り戻そう。','The cart is moving the same specimen. Recover it after it is put on a new shelf.','だいしゃが ひょうほんを はこんでいる。べつの たなで とりもどそう。'],
 relocated:['置き直された標本を探してA。','Find the relocated specimen and press A.','おきなおした ひょうほんを さがして A。'],
 clear:['二つの標本を提出できた！','Both specimens delivered!','ふたつの ひょうほんを だせた！'],
 loss:['提出を完了できなかった。','The archive task was not completed.','ていしゅつが できなかった。'],
 bump:['台車に3回運ばれてしまった。','Three specimens taken by the cart.','だいしゃに 3かい はこばれた。'],
 steps:['手数がなくなった。','No turns left.','てかずが なくなった。'],
 next:['Aで次へ、Bでコース一覧。','A advances; B returns to courses.','Aで つぎ、Bで コース。'],
 retry:['Aでもう一度、Bでコース一覧。','A retries; B returns to courses.','Aで もういちど、Bで コース。'],
 pause:['一時停止。Aで続き、Bでコース一覧。','Paused. A resumes; B returns to courses.','おやすみ。Aで つづき、Bで コース。'],
 complete:['全8コースを達成！','All eight archives completed!','8つの コースを ぜんぶ クリア！'],
 time:['時間切れ。','Time over.','じかんぎれ。'],
 loading:['標本室を準備中…','Preparing archive…','ひょうほんしつを じゅんびちゅう…'],error:['標本室を読み込めなかった','Could not load the archive','ひょうほんしつを よみこめなかった'],
 back:['戻る','Back','もどる'],reload:['再読み込み','Reload','もういちど よむ'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],lcd:['標本回収の液晶','Specimen recovery LCD','ひょうほんかいしゅうの がめん'],
 source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],license:['参考元ライセンス','Reference license','さんこう ライセンス'],
 remaining:['残り手数','Turns left','あと てかず'],cards:['提出済','Submitted','ていしゅつ'],faults:['移動された回数','Cart transfers','はこばれた かず']
} as const;
export type SpecimenDeviceSlots={lcd:ReactNode;directions:readonly [ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:SpecimenPalette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;trialVariant?:number;trialSeed?:number;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(p:SpecimenDeviceSlots)=>ReactNode};
type Active={stage:number;history:number[]};
type Machine={core?:SpecimenCore;scene:SpecimenScene;stage:number;open:number;best:number;scores:number[];turns:number[];pause:boolean;ended:boolean;qualified:boolean;active:Active|null;resumable:boolean};
const initial=(short:boolean):Machine=>({scene:short?'field':'title',stage:0,open:1,best:0,scores:Array(8).fill(0),turns:Array(8).fill(0),pause:false,ended:false,qualified:false,active:null,resumable:false});
const integer=(x:unknown,l:number,h:number):x is number=>typeof x==='number'&&Number.isInteger(x)&&x>=l&&x<=h;
function persist(v:Machine){try{localStorage.setItem(SAVE,JSON.stringify({v:1,open:v.open,best:v.best,scores:v.scores,turns:v.turns,active:v.active}));}catch{}}
function loadRecord(v:Machine){
 try{
  const o=JSON.parse(localStorage.getItem(SAVE)??'{}');
  if(o.v!==1||!integer(o.open,1,8)||!integer(o.best,0,1200)||!Array.isArray(o.scores)||o.scores.length!==8||!o.scores.every((x:unknown)=>integer(x,0,1200))||o.best!==Math.max(...o.scores)||!o.scores.slice(0,o.open-1).every((x:number)=>x>0)||!o.scores.slice(o.open).every((x:number)=>x===0)||!Array.isArray(o.turns)||o.turns.length!==8||!o.turns.every((x:unknown)=>integer(x,0,88))||!o.turns.every((x:number,i:number)=>Boolean(x)===Boolean(o.scores[i])))return;
  v.open=o.open;v.best=o.best;v.scores=o.scores.slice();v.turns=o.turns.slice();
  const a=o.active,c=v.core;
  if(c&&a&&integer(a.stage,0,v.open-1)&&Array.isArray(a.history)&&a.history.length<=88&&a.history.every((x:unknown)=>typeof x==='number'&&[L,R,U,D,A,B].includes(x))){
   c.specimen_begin(a.stage,0,0,0);
   let ok=true;for(const k of a.history)if(!c.specimen_act(k)||c.specimen_get(0)){ok=false;break;}
   if(ok){v.active={stage:a.stage,history:a.history.slice()};v.resumable=true;v.stage=a.stage;}
  }
 }catch{}
}
function padMask(){const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;const down=(i:number)=>p.buttons[i]?.pressed;
 return ((down(14)||(p.axes[0]??0)<-.55)?L:0)|((down(15)||(p.axes[0]??0)>.55)?R:0)|((down(12)||(p.axes[1]??0)<-.55)?U:0)|((down(13)||(p.axes[1]??0)>.55)?D:0)|(down(0)?A:0)|(down(1)?B:0)|(down(9)?MENU:0);
}
export function MisfiledSpecimenRecovery({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,hostTimedOut=false,untimedTrial=false,trialVariant,trialSeed,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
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
  if(short)c.specimen_begin(8,1,variant,+timed);
  else{
   const a=resume&&v.active?.stage===v.stage?v.active:null;c.specimen_begin(v.stage,0,0,0);
   let ok=true;if(a)for(const k of a.history)if(!c.specimen_act(k)||c.specimen_get(0)){ok=false;break;}
   if(!ok)c.specimen_begin(v.stage,0,0,0);
   v.active=ok&&a?a:{stage:v.stage,history:[]};v.resumable=true;persist(v);
  }
  clear();redraw();
 }
 function terminal(){
  const v=machine.current,c=v.core,o=opts.current;if(!c||v.ended||!c.specimen_get(0))return;
  v.ended=true;clear();const won=c.specimen_get(0)===1,score=c.specimen_get(35);
  if(short){if(won)o.onScore?.(score);o.onTrialEnd?.(won);}
  else{
   if(won){v.open=Math.max(v.open,Math.min(8,v.stage+2));v.scores[v.stage]=Math.max(v.scores[v.stage],score);v.turns[v.stage]=Math.min(v.turns[v.stage]||Infinity,c.specimen_get(8));v.best=Math.max(...v.scores);o.onScore?.(score);}
   v.active=null;v.resumable=false;persist(v);
  }
 }
 function action(k:number){
  const v=machine.current,c=v.core;if(!c||!canAct()||!k||short&&v.ended)return;
  if(v.scene==='title'){if(k===A){if(v.active){v.stage=v.active.stage;begin(true);return;}v.stage=v.open-1;v.scene='levels';}else if(k===B)v.scene='info';redraw();return;}
  if(v.scene==='info'){if(k===A){v.stage=v.active?.stage??v.open-1;v.scene='levels';}else if(k===B)v.scene='title';redraw();return;}
  if(v.scene==='levels'){if(k===L||k===U)v.stage=Math.max(0,v.stage-1);else if(k===R||k===D)v.stage=Math.min(v.open-1,v.stage+1);else if(k===A){begin(v.active?.stage===v.stage);return;}else if(k===B)v.scene='info';redraw();return;}
  if(v.scene==='complete'){if(k===A||k===B){v.stage=v.open-1;v.scene='levels';redraw();}return;}
  const phase=c.specimen_get(0);
  if(!embedded&&!phase&&k===MENU){v.pause=!v.pause;clear();redraw();return;}
  if(v.pause){if(k===A){v.pause=false;clear();redraw();}else if(k===B){v.scene='levels';v.pause=false;clear();redraw();}return;}
  if(phase){if(!short&&k===B){v.scene='levels';clear();redraw();}else if(!short&&k===A){if(phase===1&&v.stage===7){v.scene='complete';redraw();}else{if(phase===1)v.stage++;begin();}}return;}
  if(!c.specimen_act(k))return;
  if(short&&!v.qualified&&c.specimen_get(33)){v.qualified=true;opts.current.onPlayable?.();}
  // Every accepted action—including a deliberate wait—moves the cart.
  // Replay those exact real actions, preserving actual carried custody.
  if(!short&&v.active){v.active.history.push(k);persist(v);}
  terminal();redraw();
 }
 const actionRef=useRef(action);actionRef.current=action;
 const terminalRef=useRef(terminal);terminalRef.current=terminal;
 useEffect(()=>{
  const abort=new AbortController();let frame=0,last=-1,acc=0;machine.current=initial(short);setStatus('wait');clear();
  const blur=()=>{clear();last=-1;acc=0;};window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  void openSpecimen(coreUrl??base+'core.wasm',abort.signal).then(core=>{
   if(abort.signal.aborted)return;const v=machine.current;v.core=core;
   if(short)core.specimen_begin(8,1,variant,+timed);else loadRecord(v);
   setStatus('ok');redraw();if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);
   function poll(time:number){
    if(abort.signal.aborted)return;const i=input.current,o=opts.current,v=machine.current,pad=padMask();
    if(o.paused||o.cut||document.hidden){clear();acc=0;last=time;}
    else{
     if(!pad)i.blockPad=false;
     if(!i.blockPad){const mask=pad&~i.pad;i.pad=pad;for(const k of [MENU,A,B,U,L,D,R])if(mask&k){actionRef.current(k);break;}}
     if(last<0)last=time;acc+=Math.min(150,Math.max(0,time-last));last=time;
     if(v.scene==='field'&&!v.pause&&!v.ended){let changed=false;while(acc>=100){acc-=100;core.specimen_tick();changed=true;if(core.specimen_get(0)){terminalRef.current();break;}}if(changed)redraw();}else acc=0;
    }
    frame=requestAnimationFrame(poll);
   }
   last=performance.now();frame=requestAnimationFrame(poll);
  }).catch(()=>{if(!abort.signal.aborted)setStatus('error');});
  return()=>{abort.abort();cancelAnimationFrame(frame);machine.current.core=undefined;window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',blur);};
 },[coreUrl,short,variant,timed,attempt]);
 useEffect(()=>{if(paused||cut)clear();},[paused,cut]);
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(k:keyof typeof copy)=>copy[k][lang];
 const state=m.core&&m.scene==='field'?readSpecimen(m.core):undefined,phase=cut?3:state?.phase??0;
 const caption=status==='wait'?'loading':status==='error'?'error':m.scene==='title'?(m.resumable?'resume':'purpose'):m.scene==='info'?'guide':m.scene==='levels'?'choose':m.scene==='complete'?'complete':cut?'time':m.pause?'pause':phase===1?'clear':phase===2?state?.reason===1?'bump':state?.reason===2?'steps':state?.reason===3?'time':'loss':state?.cartheld?'cart':state?.held?'held':state?.relocatedmask?'relocated':'walk';
 useLayoutEffect(()=>{if(status!=='ok')return;const c=lcd.current?.getContext('2d');if(c)drawSpecimen(c,m.scene,state,short?8:m.stage,m.open,m.best,m.scores,lang,palette,m.pause,cut,m.resumable);},[revision,status,palette,lang,cut,short,m.scene,m.stage,m.open,m.best,m.pause,m.resumable]);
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
 const btn=(k:number,label:string)=><button key={k} type="button" data-specimen-control={k} className={k===MENU?'arduboy-case-reset':'arduboy-control'} aria-label={label} disabled={status!=='ok'||paused||cut} onPointerDown={e=>pointer(e,k)} onPointerUp={lift} onPointerCancel={lift} onLostPointerCapture={lift} onClick={e=>{if(!e.detail&&canAct()&&performance.now()-input.current.lastPointer>350)action(k);}}>{k>=A?label:undefined}</button>;
 const slots:SpecimenDeviceSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t('lcd')} data-specimen-lang={lang}/>,directions:[btn(U,t('up')),btn(L,t('left')),btn(D,t('down')),btn(R,t('right'))],actions:[btn(A,'A'),btn(B,'B')],menu:!embedded&&m.scene==='field'&&!phase?btn(MENU,'MENU'):undefined,native:true,compact:embedded};
 const attrs=Object.fromEntries(Object.entries({...state,scene:m.scene,stage:short?8:m.stage,open:m.open,best:m.best,scores:m.scores.join(','),turns:m.turns.join(','),pause:+m.pause,cut:+cut,qualified:short?+m.qualified:state?.qualified??0,phase,resumable:+m.resumable}).map(([k,v])=>['data-specimen-'+k.toLowerCase(),String(v)]));
 return <section {...attrs} className="misfiled-specimen-recovery arduboy-device" ref={root} tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')} onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clear();}}>
 {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1></header>}
 <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(caption)}{!short&&phase===2?' '+t('retry'):!short&&phase===1?' '+t('next'):''}</figcaption></figure>
 <span className="specimen-reader">{t(caption)}{state?' '+t('remaining')+' '+(state.budget-state.turn)+' '+t('cards')+' '+(Number(Boolean(state.filed&1))+Number(Boolean(state.filed&2)))+'/2 '+t('faults')+' '+state.faults+'/3':''}</span>
 <span className="specimen-reader" aria-live="polite">{phase?t(caption):''}</span>
 {status==='error'&&<button type="button" onClick={()=>setAttempt(n=>n+1)}>{t('reload')}</button>}
 {!embedded&&<footer>Claudio (ImMrShrike) · Cursed Mansion 1300 (rules reference) / Haunted House · <a href={base+'SOURCE.txt'}>{t('source')}</a> · <a href={base+'COPYING.txt'}>{t('license')}</a> · <a href={base+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default MisfiledSpecimenRecovery;
