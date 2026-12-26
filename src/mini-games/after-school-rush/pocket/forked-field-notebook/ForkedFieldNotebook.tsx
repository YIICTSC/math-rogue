import {useEffect,useLayoutEffect,useRef,useState,type KeyboardEvent,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {openNotebook,readNotebook,type NotebookCore,type NotebookPalette,type NotebookScene} from './fieldCore';
import {drawNotebook} from './fieldDraw';
import './field-notebook.css';
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
const SAVE='learning-rogue:forked-field-notebook:v1',base=import.meta.env.BASE_URL+'arcade/forked-field-notebook/';
const fullSeeds=[3,0,0,0,0,0,0,1] as const;
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const copy={
 title:['分岐調査の旅手帳','Forked Field Notebook','ぶんき ちょうさの たびてちょう'],
 purpose:['二つの地域を調べ、補給と記録を残して帰ろう。','Explore two regions, record your findings and return with supplies.','ふたつの ちいきを しらべ、もちものと きろくを のこして かえろう。'],
 purposeFull:['地域を調べ、補給と記録を残して帰ろう。','Explore regions, record your findings and return with supplies.','ちいきを しらべ、もちものと きろくを のこして かえろう。'],
 guide:['十字で一方の観測所を選びA。Aで印を振る。明るい印からAで追加、空白なら未記録分をすべて失う。Bで記録しAで補給を使って進む。','Choose one station with D-pad and A. Roll with A. A bright mark allows an extra roll; blank erases the unbanked report. B banks, A pays supplies to cross.','じゅうじで ひとつの ばしょを えらび A。Aで ためす。あかるい しるしなら Aで もういちど。からなら きろくまえの しるしが きえる。Bで きろくし Aで すすむ。'],
 choose:['十字でコースを選びA。Bで遊び方。','D-pad selects a course, A begins, B opens the guide.','じゅうじで コース、Aで はじめる、Bで あそびかた。'],
 resume:['Aで保存した調査から再開。Bで遊び方。','A resumes your saved survey; B shows the guide.','Aで ほぞんした ちょうさの つづき。Bで あそびかた。'],
 fork:['片方の道しか調べられない。目標、補給の出入り、級の成長を見てAで決定。','Choose exactly one route. Compare goal, supply cost and rank gain; A commits.','ひとつの みちだけ えらぶ。めあて、もちもの、きゅうを みて Aで きめる。'],
 forkShort:['二つの地域を調査。目標・補給・級の成長を比べ、片方の道をAで決定。','Explore two regions. Compare goals, supplies and rank gain; A commits one route.','ふたつの ちいきを しらべる。めあて、もちもの、きゅうを みて Aで ひとつの みちを きめる。'],
 ready:['Aで級の数だけ印を振ろう。','Press A to roll as many marks as your rank.','Aで きゅうの かずの しるしを ためす。'],
 rolled:['Bで記録。明るい印があればAで追加可能。空白は未記録分がすべて消える。','B banks the report; a bright mark allows A to extend it. Blank erases all unbanked marks.','Bで きろく。あかるい しるしが あれば Aで ふやせる。からなら きろくまえの しるしが きえる。'],
 retry:['不足・失効。Aは補給1を使い同じ場所で再調査、Bで終了。','Report lost or too low. A spends one supply to retry here; B ends the expedition.','しるしが たりないか きえた。Aで もちものを 1つ つかい もういちど、Bで おわる。'],
 review:['記録確定！ 成長した級と補給を確認しAで次の地域へ。通過には補給が必要。','Report recorded! Check rank and supplies, then A pays the crossing cost.','きろく できた！ きゅうと もちものを みて Aで すすむ。'],
 clear:['記録を完成して帰れた！','Field record completed and safely returned!','きろくを かんせいして かえれた！'],
 loss:['調査を完了できなかった。','The expedition was not completed.','ちょうさが かんせい しなかった。'],
 shortage:['補給が不足。次の地域に進めない。','Out of supplies for the region crossing.','もちものが たりない。つぎへ すすめない。'],
 retryFull:['Aでもう一度、Bでコース一覧。','A retries; B returns to courses.','Aで もういちど、Bで コース。'],
 nextFull:['Aで次へ、Bでコース一覧。','A advances; B returns to courses.','Aで つぎ、Bで コース。'],
 pause:['一時停止。Aで続き、Bでコース一覧。','Paused. A resumes; B returns to courses.','おやすみ。Aで つづき、Bで コース。'],
 complete:['全8コースを達成！','All eight expeditions completed!','8つの コースを ぜんぶ クリア！'],
 time:['時間切れ。','Time over.','じかんぎれ。'],
 loading:['観測手帳を準備中…','Preparing field notebook…','てちょうを じゅんびちゅう…'],error:['観測手帳を読み込めなかった','Could not load the field notebook','てちょうを よみこめなかった'],
 back:['戻る','Back','もどる'],reload:['再読み込み','Reload','もういちど よむ'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],lcd:['分岐調査の液晶','Field notebook LCD','ぶんきちょうさの がめん'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],license:['原典ライセンス（参考）','Reference license','さんこう ライセンス'],
 supplies:['補給','Supplies','もちもの'],rank:['級','Rank','きゅう'],target:['目標','Goal','めあて'],marks:['印','Marks','しるし']
} as const;
export type NotebookDeviceSlots={lcd:ReactNode;directions:readonly [ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:NotebookPalette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;trialVariant?:number;trialSeed?:number;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(p:NotebookDeviceSlots)=>ReactNode};
type Active={stage:number;history:number[]};
type Machine={core?:NotebookCore;scene:NotebookScene;stage:number;open:number;best:number;scores:number[];pause:boolean;ended:boolean;qualified:boolean;active:Active|null;resumable:boolean};
function initial(short:boolean):Machine{return {scene:short?'field':'title',stage:0,open:1,best:0,scores:Array(8).fill(0),pause:false,ended:false,qualified:false,active:null,resumable:false};}
const integer=(x:unknown,lo:number,hi:number):x is number=>typeof x==='number'&&Number.isInteger(x)&&x>=lo&&x<=hi;
function persist(v:Machine){
 try{localStorage.setItem(SAVE,JSON.stringify({v:1,open:v.open,best:v.best,scores:v.scores,active:v.active}));}catch{}
}
function loadRecord(v:Machine){
 try{
  const o=JSON.parse(localStorage.getItem(SAVE)??'{}');
  if(o.v!==1||!integer(o.open,1,8)||!integer(o.best,0,2000)||!Array.isArray(o.scores)||o.scores.length!==8||!o.scores.every((x:unknown)=>integer(x,0,2000))||o.best!==Math.max(...o.scores)||!o.scores.slice(0,o.open-1).every((x:number)=>x>0)||!o.scores.slice(o.open).every((x:number)=>x===0))return;
  v.open=o.open;v.best=o.best;v.scores=o.scores.slice();
  const a=o.active;
  if(a&&integer(a.stage,0,v.open-1)&&Array.isArray(a.history)&&a.history.length<=180&&a.history.every((x:unknown)=>typeof x==='number'&&[R,A,B].includes(x))){
   // Only deterministic accepted inputs are persisted. Replay through real
   // engine transitions, never import arbitrary internal score or RNG values.
   const c=v.core;if(!c)return;c.notebook_begin(a.stage,0,fullSeeds[a.stage],0);
   let ok=true;for(let k of a.history)if(!c.notebook_act(k)||c.notebook_get(0)>=5){ok=false;break;}
   if(ok){v.active={stage:a.stage,history:a.history.slice()};v.resumable=true;v.stage=a.stage;}
  }
 }catch{}
}
function padMask(){const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;const down=(i:number)=>p.buttons[i]?.pressed;
 return ((down(14)||(p.axes[0]??0)<-.55)?L:0)|((down(15)||(p.axes[0]??0)>.55)?R:0)|((down(12)||(p.axes[1]??0)<-.55)?U:0)|((down(13)||(p.axes[1]??0)>.55)?D:0)|(down(0)?A:0)|(down(1)?B:0)|(down(9)?MENU:0);
}
const dir=(k:number)=>k===L||k===R||k===U||k===D;
export function ForkedFieldNotebook({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,hostTimedOut=false,untimedTrial=false,trialVariant,trialSeed,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd,variant=(trialVariant??trialSeed??0)&7,cut=short&&hostTimedOut&&!untimedTrial,timed=short&&!hostOwnsDeadline&&!untimedTrial;
 const root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),machine=useRef<Machine>(initial(short)),opts=useRef({paused,cut,onPlayable,onTrialEnd,onScore});
 opts.current={paused,cut,onPlayable,onTrialEnd,onScore};
 const input=useRef({keys:new Set<string>(),touch:new Set<number>(),pad:0,blockPad:true,lastPointer:-1000});
 const [status,setStatus]=useState<'wait'|'ok'|'error'>('wait'),[attempt,setAttempt]=useState(0),[revision,refresh]=useState(0);
 const redraw=()=>refresh(n=>n+1),m=machine.current;
 const canAct=()=>!!machine.current.core&&!opts.current.paused&&!opts.current.cut&&!document.hidden;
 function clear(){input.current.keys.clear();input.current.touch.clear();input.current.pad=0;input.current.blockPad=true;}
 function begin(resume=false){
  const v=machine.current,c=v.core;if(!c)return;
  v.scene='field';v.pause=false;v.ended=false;v.qualified=false;
  if(short){c.notebook_begin(8,1,variant,+timed);}
  else{
   const a=resume&&v.active?.stage===v.stage?v.active:null;
   c.notebook_begin(v.stage,0,fullSeeds[v.stage],0);
   let ok=true;if(a)for(const k of a.history)if(!c.notebook_act(k)||c.notebook_get(0)>=5){ok=false;break;}
   if(!ok)c.notebook_begin(v.stage,0,fullSeeds[v.stage],0);
   v.active=ok&&a?a:{stage:v.stage,history:[]};v.resumable=true;persist(v);
  }
  clear();redraw();
 }
 function terminal(){
  const v=machine.current,c=v.core,o=opts.current;if(!c||v.ended||c.notebook_get(0)<5)return;
  v.ended=true;clear();const won=c.notebook_get(0)===5,score=c.notebook_get(21);
  if(short){if(won)o.onScore?.(score);o.onTrialEnd?.(won);}
  else{
   if(won){v.open=Math.max(v.open,Math.min(8,v.stage+2));v.scores[v.stage]=Math.max(v.scores[v.stage],score);v.best=Math.max(...v.scores);o.onScore?.(score);}
   v.active=null;v.resumable=false;persist(v);
  }
 }
 function action(k:number){
  const v=machine.current,c=v.core;if(!c||!canAct()||!k||short&&v.ended)return;
  if(v.scene==='title'){if(k===A){if(v.active){v.stage=v.active.stage;begin(true);return;}v.stage=v.open-1;v.scene='levels';}else if(k===B)v.scene='info';redraw();return;}
  if(v.scene==='info'){if(k===A){v.stage=v.active?.stage??v.open-1;v.scene='levels';}else if(k===B)v.scene='title';redraw();return;}
  if(v.scene==='levels'){
   if(k===L||k===U)v.stage=Math.max(0,v.stage-1);else if(k===R||k===D)v.stage=Math.min(v.open-1,v.stage+1);
   else if(k===A){begin(v.active?.stage===v.stage);return;}else if(k===B)v.scene='info';
   redraw();return;
  }
  if(v.scene==='complete'){if(k===A||k===B){v.stage=v.open-1;v.scene='levels';redraw();}return;}
  const phase=c.notebook_get(0);
  if(!embedded&&phase<5&&k===MENU){v.pause=!v.pause;clear();redraw();return;}
  if(v.pause){if(k===A){v.pause=false;clear();redraw();}else if(k===B){v.scene='levels';v.pause=false;clear();redraw();}return;}
  if(phase>=5){if(!short&&k===B){v.scene='levels';clear();redraw();}else if(!short&&k===A){if(phase===5&&v.stage===7){v.scene='complete';redraw();}else{if(phase===5)v.stage++;begin();}}return;}
  if(!c.notebook_act(k))return;
  if(short&&!v.qualified&&c.notebook_get(26)){v.qualified=true;opts.current.onPlayable?.();}
  if(!short&&v.active){
   const h=v.active.history;
   // Only the final cursor position before a fork decision matters. A
   // reversible cursor is compressed; all committed actions remain exact.
   if(phase===0&&dir(k)){if(h.at(-1)===R)h.pop();if(c.notebook_get(6)===1)h.push(R);}
   else h.push(k);
   persist(v);
  }
  terminal();redraw();
 }
 const actionRef=useRef(action);actionRef.current=action;
 const terminalRef=useRef(terminal);terminalRef.current=terminal;
 useEffect(()=>{
  const abort=new AbortController();let frame=0,last=-1,acc=0;machine.current=initial(short);setStatus('wait');clear();
  const blur=()=>{clear();last=-1;acc=0;};window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  void openNotebook(coreUrl??base+'core.wasm',abort.signal).then(core=>{
   if(abort.signal.aborted)return;const v=machine.current;v.core=core;
   if(short)core.notebook_begin(8,1,variant,+timed);else loadRecord(v);
   setStatus('ok');redraw();if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);
   function poll(time:number){
    if(abort.signal.aborted)return;
    const i=input.current,o=opts.current,v=machine.current,pad=padMask();
    if(o.paused||o.cut||document.hidden){clear();acc=0;last=time;}
    else{
     if(!pad)i.blockPad=false;
     if(!i.blockPad){const mask=pad&~i.pad;i.pad=pad;for(const k of [MENU,A,B,U,L,D,R])if(mask&k){actionRef.current(k);break;}}
     if(last<0)last=time;acc+=Math.min(150,Math.max(0,time-last));last=time;
     if(v.scene==='field'&&!v.pause&&!v.ended){let changed=false;while(acc>=100){acc-=100;const old=core.notebook_get(0);core.notebook_tick();changed=true;if(core.notebook_get(0)!==old){terminalRef.current();break;}}if(changed)redraw();}
     else acc=0;
    }
    frame=requestAnimationFrame(poll);
   }
   last=performance.now();frame=requestAnimationFrame(poll);
  }).catch(()=>{if(!abort.signal.aborted)setStatus('error');});
  return()=>{abort.abort();cancelAnimationFrame(frame);machine.current.core=undefined;window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',blur);};
 },[coreUrl,short,variant,timed,attempt]);
 useEffect(()=>{if(paused||cut)clear();},[paused,cut]);
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(k:keyof typeof copy)=>copy[k][lang];
 const state=m.core&&m.scene==='field'?readNotebook(m.core):undefined,phase=cut?7:state?.phase??0;
 const caption=status==='wait'?'loading':status==='error'?'error':m.scene==='title'?(m.resumable?'resume':short?'purpose':'purposeFull'):m.scene==='info'?'guide':m.scene==='levels'?'choose':m.scene==='complete'?'complete':cut?'time':m.pause?'pause':phase===5?'clear':phase===6?state&&[1,2,3].includes(state.reason)?'shortage':state?.reason===5?'time':'loss':phase===4?'review':phase===3?'retry':phase===2?'rolled':phase===1?'ready':short?'forkShort':'fork';
 useLayoutEffect(()=>{
  if(status!=='ok')return;const context=lcd.current?.getContext('2d');if(!context)return;
  drawNotebook(context,m.scene,state,short?8:m.stage,m.open,m.best,m.scores,lang,palette,m.pause,cut,m.resumable);
 },[revision,status,palette,lang,cut,short,m.scene,m.stage,m.open,m.best,m.pause,m.resumable]);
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
 const btn=(k:number,label:string)=><button key={k} type="button" data-notebook-control={k} className={k===MENU?'arduboy-case-reset':'arduboy-control'} aria-label={label} disabled={status!=='ok'||paused||cut} onPointerDown={e=>pointer(e,k)} onPointerUp={lift} onPointerCancel={lift} onLostPointerCapture={lift} onClick={e=>{if(!e.detail&&canAct()&&performance.now()-input.current.lastPointer>350)action(k);}}>{k>=A?label:undefined}</button>;
 const slots:NotebookDeviceSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t('lcd')} data-notebook-lang={lang}/>,directions:[btn(U,t('up')),btn(L,t('left')),btn(D,t('down')),btn(R,t('right'))],actions:[btn(A,'A'),btn(B,'B')],menu:!embedded&&m.scene==='field'&&phase<5?btn(MENU,'MENU'):undefined,native:true,compact:embedded};
 const attrs=Object.fromEntries(Object.entries({...state,scene:m.scene,stage:short?8:m.stage,open:m.open,best:m.best,scores:m.scores.join(','),pause:+m.pause,cut:+cut,qualified:short?+m.qualified:state?.qualified??0,phase,resumable:+m.resumable}).map(([k,v])=>['data-notebook-'+k.toLowerCase(),String(v)]));
 return <section {...attrs} className="forked-field-notebook arduboy-device" ref={root} tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')} onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clear();}}>
 {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1></header>}
 <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(caption)}{!short&&phase===6?' '+t('retryFull'):!short&&phase===5?' '+t('nextFull'):''}</figcaption></figure>
 <span className="notebook-reader">{t(caption)}{state?' '+t('supplies')+' '+state.supplies+' '+t('rank')+' '+state.rank+' '+t('marks')+' '+state.provisional+' '+t('target')+' '+state.target:''}</span>
 <span className="notebook-reader" aria-live="polite">{phase>=5?t(caption):''}</span>
 {status==='error'&&<button type="button" onClick={()=>setAttempt(n=>n+1)}>{t('reload')}</button>}
 {!embedded&&<footer>Filmote / Vampirics · Mini Rogue (Paolo Di Stefano / Gabriel Gendron) · <a href={base+'SOURCE.txt'}>{t('source')}</a> · <a href={base+'COPYING.txt'}>{t('license')}</a> · <a href={base+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default ForkedFieldNotebook;
