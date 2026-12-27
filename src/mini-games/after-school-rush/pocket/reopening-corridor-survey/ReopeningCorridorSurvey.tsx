import {useEffect,useLayoutEffect,useRef,useState,type KeyboardEvent,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {openFold,readFold,restoreFold,type FoldCore,type FoldPalette,type FoldScene,type FoldSave} from './foldCore';
import {drawFold} from './foldDraw';
import './reopening-corridor-survey.css';
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64,BEAT=100;
const SAVE='learning-rogue:reopening-corridor-survey:v1',asset=import.meta.env.BASE_URL+'arcade/reopening-corridor-survey/';
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const copy={
 title:['ひらく壁の回廊調査','Reopening Corridor Survey','ひらく かべの かいろうちょうさ'],
 goal:['壁が開く間に二つの印を測り、戻ろう。','Survey both marks while the walls open and return safely.','かべが ひらくあいだに ふたつの しるしを はかり、もどろう。'],
 guide:['十字で移動。ひし形の合図を取ると折り畳み壁がすべて開く。数字の印の上でA。固定壁は通れない。残り時間がなくなる前に入口側へ。閉じ込められると安全通路に戻され、安全札と最後の印を一つ失う。二つの印を測って入口へ実際に戻るとクリア。Bで状態確認。歩行試行数と合図は有限。','Walk with D-pad. Pick up a diamond switch to open all folding panels. Press A on each numbered mark. Fixed walls stay blocked. Return to the entrance side before closure; getting trapped loses a safety seal and the last mark, sending you to the last safe corridor. Walk back to the entrance with both marks to clear. B inspects. Switches and walking attempts are limited.','じゅうじで いどう。ひしがたの あいずを とると おりたたみの かべが ぜんぶ ひらく。かずの しるしで A。ふつうの かべは とおれない。しまるまえに いりぐちがわへ。とじこめられると あんぜんふだと さいごの しるしが へり、あんぜんな みちに もどる。ふたつ はかって いりぐちまで あるくと クリア。Bで かくにん。あいずと あるける かいすうは かぎられる。'],
 select:['十字で回廊を選び、Aで開始・続き、Bで説明。','D-pad selects a corridor. A starts or resumes; B opens the guide.','じゅうじで かいろうを えらび、Aで はじめる・つづき、Bで せつめい。'],
 shut:['合図を取り、折り畳み壁を開こう。','Reach a diamond switch to unfold the panels.','あいずを とり、かべを ひらこう。'],
 active:['開いた壁の印でA。閉じる前に安全通路へ。','A on a revealed mark. Return before closure.','ひらいた かべの しるしで A。しまるまえに もどろう。'],
 soon:['まもなく閉じる！ 入口側の安全通路へ。','Closing soon! Return to the entrance side.','もうすぐ しまる！ いりぐちがわへ もどろう。'],
 home:['二つの印を記録！ 入口まで歩いて戻ろう。','Both marks recorded! Walk back to the entrance.','ふたつ しるしを きろく！ いりぐちまで あるこう。'],
 picked:['記録した！ もう一つの印を測ろう。','Marked! Survey the other panel.','きろくした！ もうひとつ はかろう。'],
 duplicate:['この印は記録済み。','This mark is already recorded.','この しるしは きろくずみ。'],
 blocked:['壁は通れない。別の通路を選ぼう。','Wall blocked. Choose another passage.','かべは とおれない。べつの みちへ。'],
 forced:['閉鎖！ 安全通路に戻り、札と最後の印を失った。','Closed! Returned to safety; lost a seal and the last recorded mark.','しまった！ あんぜんな みちに もどり、ふだと さいごの しるしが へった。'],
 inspect:['折り畳み壁は斜線、固定壁は格子。残り時間に注意。','Striped panels fold; solid grid walls do not. Watch the countdown.','ななめじまの かべは ひらく。こうしの かべは ひらかない。じかんに ちゅうい。'],
 win:['二つの印を持ち帰った！','Both marks safely returned!','ふたつの しるしを もちかえった！'],
 seals:['安全札がなくなった。','No safety seals left.','あんぜんふだが なくなった。'],
 switches:['入口側の合図がなくなった。','No reachable switches left.','いりぐちがわの あいずが なくなった。'],
 budget:['歩行試行数がなくなった。','No walking attempts left.','あるける かいすうが なくなった。'],
 next:['Aで次の回廊、Bで一覧。','A: next corridor; B: list.','Aで つぎの かいろう、Bで えらぶ。'],
 retry:['Aで再挑戦、Bで一覧。','A: retry; B: list.','Aで もういちど、Bで えらぶ。'],
 complete:['8回廊すべてクリア！','All eight corridors complete!','やっつの かいろう、ぜんぶ クリア！'],
 pause:['一時停止。Aで再開、Bで一覧。','Paused. A resumes; B opens the list.','おやすみ。Aで つづき、Bで えらぶ。'],
 cutoff:['時間切れ','Time over','じかんぎれ'],
 loading:['回廊を準備中…','Preparing corridor…','かいろうを じゅんびちゅう…'],
 error:['回廊を読み込めなかった','Could not load corridor','かいろうを よみこめなかった'],
 reload:['もう一度読み込む','Reload','もういちど よむ'],back:['戻る','Back','もどる'],
 left:['左','Left','ひだり'],moveRight:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],
 lcd:['回廊調査の液晶','Corridor survey LCD','かいろうちょうさの がめん'],
 source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド']
} as const;
export type FoldDeviceSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:FoldPalette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(score:number)=>void;renderDevice?:(p:FoldDeviceSlots)=>ReactNode;trialSeed?:number;trialVariant?:number};
type Machine={core?:FoldCore;scene:FoldScene;stage:number;open:number;best:number;records:number[];resume:FoldSave|null;freeze:boolean;ended:boolean;last:number;notice:number};
const init=(short:boolean,stage:number):Machine=>({scene:short?'field':'title',stage,open:1,best:0,records:Array(8).fill(0),resume:null,freeze:false,ended:false,last:0,notice:0});
function padMask(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(v=>v?.connected);if(!p)return 0;const b=(i:number)=>p.buttons[i]?.pressed;
 return ((b(14)||(p.axes[0]??0)<-.55)?L:0)|((b(15)||(p.axes[0]??0)>.55)?R:0)|((b(12)||(p.axes[1]??0)<-.55)?U:0)|((b(13)||(p.axes[1]??0)>.55)?D:0)|(b(0)?A:0)|(b(1)?B:0)|(b(9)?MENU:0);
}
export function ReopeningCorridorSurvey({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,hostTimedOut:timedOut=false,untimedTrial=false,onPlayable,onTrialEnd,onBack,onScore,renderDevice,trialVariant,trialSeed=0}:Props){
 const short=embedded&&!!onTrialEnd,hostTimedOut=timedOut&&!untimedTrial,trialStage=short&&Number.isSafeInteger(trialVariant??trialSeed)?((((trialVariant??trialSeed)%8)+8)%8):0;
 const root=useRef<HTMLElement>(null),screen=useRef<HTMLCanvasElement>(null),machine=useRef<Machine>(init(short,trialStage));
 const current=useRef({paused,hostTimedOut,noDeadline:hostOwnsDeadline||untimedTrial,onPlayable,onTrialEnd,onScore});
 current.current={paused,hostTimedOut,noDeadline:hostOwnsDeadline||untimedTrial,onPlayable,onTrialEnd,onScore};
 const input=useRef({keys:new Map<string,number>(),touch:new Map<number,number>(),queue:0,pad:0,released:false,pointerAt:-1000});
 const [status,setStatus]=useState<'wait'|'ok'|'error'>('wait'),[attempt,setAttempt]=useState(0),[revision,refresh]=useState(0);
 const discovered=useRef(false);
 const redraw=()=>refresh(v=>v+1),v=machine.current;
 const canAct=()=>!!machine.current.core&&!current.current.paused&&!current.current.hostTimedOut&&!document.hidden;
 function clearInput(){const i=input.current;i.keys.clear();i.touch.clear();i.queue=0;i.pad=0;i.released=false;}
 function persist(m:Machine){try{localStorage.setItem(SAVE,JSON.stringify({v:1,open:m.open,best:m.best,records:m.records,resume:m.resume}));}catch{}}
 function begin(){const m=machine.current;if(!m.core)return;m.scene='field';m.freeze=false;m.ended=false;m.notice=0;m.core.fold_begin(m.stage,+short,+current.current.noDeadline);
  if(!short){const saved=m.resume?.stage===m.stage?m.resume:null;const ok=saved&&restoreFold(m.core,saved,m.stage);if(!ok){m.core.fold_begin(m.stage,0,1);m.resume={stage:m.stage,history:[]};}persist(m);}
  m.last=performance.now();clearInput();redraw();}
 function inputEdge(edge:number){
  const m=machine.current,c=m.core;if(!c||!canAct()||!edge||short&&m.ended)return;
  if(m.scene==='title'){if(edge&A){m.stage=m.resume?.stage??m.open-1;m.scene='levels';}else if(edge&B)m.scene='guide';redraw();return;}
  if(m.scene==='guide'){if(edge&A){m.stage=m.resume?.stage??m.open-1;m.scene='levels';}else if(edge&B)m.scene='title';redraw();return;}
  if(m.scene==='levels'){if(edge&(L|U))m.stage=Math.max(0,m.stage-1);else if(edge&(R|D))m.stage=Math.min(m.open-1,m.stage+1);else if(edge&A){begin();return;}else if(edge&B)m.scene='guide';redraw();return;}
  if(m.scene==='complete'){if(edge&(A|B)){m.stage=m.resume?.stage??m.open-1;m.scene='levels';redraw();}return;}
  const phase=c.fold_get(0);
  if(!short&&!phase&&edge&MENU){m.freeze=!m.freeze;m.last=performance.now();clearInput();redraw();return;}
  if(m.freeze){if(edge&A){m.freeze=false;m.last=performance.now();clearInput();redraw();}else if(edge&B){m.scene='levels';m.freeze=false;clearInput();redraw();}return;}
  if(phase){
   if(short)return;if(edge&B){m.scene='levels';clearInput();redraw();return;}
   if(edge&A){if(phase===1&&m.stage===7){m.scene='complete';clearInput();redraw();}else{if(phase===1)m.stage++;begin();}}return;
  }
  // Buffer a discrete press; directional holds repeat only within the frame loop. Any wrong-phase press is
  // processed by the native core on its very next tick and cannot carry over.
  if(edge&63&&!input.current.queue)input.current.queue=edge&63;
 }
 function step(now:number){
  const m=machine.current,c=m.core,settings=current.current;
  if(!c||!canAct()||m.freeze||m.scene!=='field'||m.ended||c.fold_get(0)){m.last=now;return;}
  if(now-m.last<BEAT)return;m.last=now;
  const i=input.current,before=readFold(c);let mask=i.queue;i.queue=0;
  // A/B are discrete; only directional movement repeats at a deliberate
  // two-beat cadence while a d-pad input is physically held.
  if(!mask&&before.ticks%2===0)mask=[...i.keys.values(),...i.touch.values(),...[U,L,D,R].filter(k=>i.pad&k)].find(k=>[L,R,U,D].includes(k))??0;
  const outcome=c.fold_tick(mask),s=readFold(c);if(s.event===4)m.notice=s.ticks+12;
  if(short&&!discovered.current&&s.started){discovered.current=true;settings.onPlayable?.();}
  if(!short){
   if(outcome){m.resume=null;if(outcome===1){m.open=Math.max(m.open,Math.min(8,m.stage+2));m.records[m.stage]=Math.max(m.records[m.stage],s.score);m.best=Math.max(...m.records);}persist(m);}
   else if(m.resume&&(before.timer>0||s.spent!==before.spent||s.found!==before.found)){
    // Outside an active phase, idle and B are presentation-only. While
    // active every real frame is saved, so timed closure cannot be reset.
    m.resume.history.push(mask);persist(m);
   }
  }
  redraw();if(!outcome)return;clearInput();
  if(short){m.ended=true;if(outcome===1)settings.onScore?.(s.score);settings.onTrialEnd?.(outcome===1);}
  else if(outcome===1)settings.onScore?.(s.score);
 }
 const actionRef=useRef(inputEdge);actionRef.current=inputEdge;const stepRef=useRef(step);stepRef.current=step;
 useEffect(()=>{
  const abort=new AbortController();let raf=0;machine.current=init(short,trialStage);setStatus('wait');clearInput();discovered.current=false;
  const quiesce=()=>{clearInput();machine.current.last=performance.now();};
  window.addEventListener('blur',quiesce);document.addEventListener('visibilitychange',quiesce);
  void openFold(coreUrl??asset+'core.wasm',abort.signal).then(c=>{
   if(abort.signal.aborted)return;const m=machine.current;m.core=c;m.last=performance.now();
   if(short)c.fold_begin(trialStage,1,+current.current.noDeadline);
   else try{const s=JSON.parse(localStorage.getItem(SAVE)??'{}');if(s.v===1){if(Number.isInteger(s.open)&&s.open>=1&&s.open<=8)m.open=s.open;if(Number.isInteger(s.best)&&s.best>=0&&s.best<=900)m.best=s.best;if(Array.isArray(s.records)&&s.records.length===8)m.records=s.records.map((n:unknown)=>typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<=900?n:0);if(s.resume&&Number.isInteger(s.resume.stage)&&s.resume.stage>=0&&s.resume.stage<m.open&&Array.isArray(s.resume.history)&&s.resume.history.length<=680&&s.resume.history.every((k:unknown)=>typeof k==='number'&&[0,1,2,4,8,16,32].includes(k)))m.resume=s.resume;}}catch{}
   setStatus('ok');redraw();if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);
   function poll(now:number){
    if(abort.signal.aborted)return;const i=input.current,q=current.current,p=padMask();
    if(q.paused||q.hostTimedOut||document.hidden){i.released=false;i.pad=0;}
    else{if(!p)i.released=true;if(i.released){const change=p&~i.pad;i.pad=p;for(const k of [MENU,A,B,U,L,D,R])if(change&k){actionRef.current(k);break;}}}
    stepRef.current(now);raf=requestAnimationFrame(poll);
   }raf=requestAnimationFrame(poll);
  }).catch(()=>{if(!abort.signal.aborted)setStatus('error');});
  return()=>{abort.abort();cancelAnimationFrame(raf);machine.current.core=undefined;window.removeEventListener('blur',quiesce);document.removeEventListener('visibilitychange',quiesce);};
 },[coreUrl,short,trialStage,attempt]);
 useEffect(()=>{if(paused||hostTimedOut){clearInput();machine.current.last=performance.now();}},[paused,hostTimedOut]);
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(k:keyof typeof copy)=>copy[k][lang];
 const state=v.core&&v.scene==='field'?readFold(v.core):undefined,phase=short&&hostTimedOut?3:state?.phase??0;
 const activeCopy=!state?'shut':(state.event===4||state.ticks<v.notice)?'forced':state.event===7?'duplicate':state.event===5?'blocked':state.found===3?'home':state.timer>0&&state.timer<=20?'soon':state.event===3?'picked':state.hint?'inspect':state.timer?'active':'shut';
 const caption=status==='wait'?'loading':status==='error'?'error':v.scene==='title'?'goal':v.scene==='guide'?'guide':v.scene==='levels'?'select':v.scene==='complete'?'complete':phase===3?'cutoff':v.freeze?'pause':phase===1?'win':phase===2?(state?.reason===1?'seals':state?.reason===2?'switches':'budget'):activeCopy;
 useLayoutEffect(()=>{if(status!=='ok')return;const c=screen.current?.getContext('2d');if(c)drawFold(c,v.scene,state,short?8:v.stage,v.open,v.best,v.records,v.resume?.stage??-1,lang,palette,v.freeze,short&&hostTimedOut);},[revision,status,lang,palette,v.scene,v.stage,v.open,v.best,v.freeze,phase,short,hostTimedOut,state?.ticks]);
 function keyEvent(e:KeyboardEvent<HTMLElement>,down:boolean){
  const k=keys[e.key.length===1?e.key.toLowerCase():e.key];
  if(!k||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||embedded&&k===MENU||((e.key===' '||e.key==='Enter')&&e.target instanceof HTMLButtonElement))return;
  e.preventDefault();const i=input.current;if(!down){i.keys.delete(e.code);return;}
  if(e.repeat||i.keys.has(e.code)||!canAct())return;i.keys.set(e.code,k);inputEdge(k);
 }
 function pointerStart(e:ReactPointerEvent<HTMLButtonElement>,k:number){
  if(!canAct()||e.button!==0)return;e.preventDefault();try{e.currentTarget.setPointerCapture(e.pointerId);}catch{}
  input.current.touch.set(e.pointerId,k);input.current.pointerAt=performance.now();root.current?.focus({preventScroll:true});inputEdge(k);
 }
 function pointerEnd(e:ReactPointerEvent<HTMLButtonElement>){input.current.touch.delete(e.pointerId);input.current.pointerAt=performance.now();}
 function button(k:number,label:string){return <button key={k} type="button" data-fold-control={k} className={k===MENU?'arduboy-case-reset':'arduboy-control'} aria-label={label} disabled={status!=='ok'||paused||hostTimedOut||short&&v.ended}
  onPointerDown={e=>pointerStart(e,k)} onPointerUp={pointerEnd} onPointerCancel={pointerEnd} onLostPointerCapture={pointerEnd}
  onClick={e=>{if(!e.detail&&canAct()&&performance.now()-input.current.pointerAt>350)inputEdge(k);}}>{k>=A?label:undefined}</button>;}
 const label=state?t('lcd')+' '+(state.count)+'/2'+' '+t(activeCopy):t('lcd');
 const slots:FoldDeviceSlots={lcd:<canvas ref={screen} width={128} height={64} data-fold-lang={lang} aria-label={label}/>,directions:[button(U,t('up')),button(L,t('left')),button(D,t('down')),button(R,t('moveRight'))],actions:[button(A,'A'),button(B,'B')],menu:!embedded&&v.scene==='field'&&!phase?button(MENU,'MENU'):undefined,native:true,compact:embedded};
 const attrs=Object.fromEntries(Object.entries({...state,scene:v.scene,stage:short?8:v.stage,open:v.open,best:v.best,records:v.records.join(','),resume:v.resume?.stage??-1,paused:+v.freeze,cut:+(short&&hostTimedOut),phase}).map(([key,val])=>['data-fold-'+key.toLowerCase(),String(val)]));
 return <section {...attrs} className="reopening-corridor-survey arduboy-device" aria-label={t('title')} lang={lang===1?'en':'ja'} tabIndex={0} ref={root}
  onKeyDown={e=>keyEvent(e,true)} onKeyUp={e=>keyEvent(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clearInput();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(caption)}{!short&&phase===1?' '+t('next'):!short&&phase===2?' '+t('retry'):''}</figcaption></figure>
  <span className="fold-reader" aria-live="polite">{t(caption)}</span>
  {status==='error'&&<button type="button" onClick={()=>setAttempt(x=>x+1)}>{t('reload')}</button>}
  {!embedded&&<footer>TEAM a.r.g. / JO3RI · YUM YUM · <a href={asset+'SOURCE.txt'}>{t('source')}</a> · <a href={asset+'COPYING.txt'}>MIT ({lang===1?'reference':'参考'})</a> · <a href={asset+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default ReopeningCorridorSurvey;
