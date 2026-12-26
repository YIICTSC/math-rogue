import {useEffect,useLayoutEffect,useRef,useState,type KeyboardEvent,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {openBuzz,readBuzz,checkpointBuzz,restoreBuzz,type BuzzCore,type BuzzPalette,type BuzzScene,type BuzzSave} from './buzzCore';
import {drawBuzz,questions} from './buzzDraw';
import './quick-buzz-quiz-meet.css';
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64,BEAT=100;
const SAVE='learning-rogue:quick-buzz-quiz-meet:v1',asset=import.meta.env.BASE_URL+'arcade/quick-buzz-quiz-meet/';
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const copy={
 title:['早押しひらめき大会','Quick-Buzz Quiz Meet','はやおし ひらめき たいかい'],
 goal:['相手より先に早押しし、正解数で勝とう。','Buzz before your rival and win with correct answers.','あいてより さきに はやおしし、せいかいして かとう。'],
 guide:['問題を読んで合図を待とう。Aで早押し、十字で答え、Bで決定。相手の番は答えられない。正解+2、誤答・時間切れ−1。双方早押ししないと各−1。正の得点で相手より高ければ勝利。','Read the question and wait for the signal. A buzzes, D-pad selects, B confirms. Only the first buzzer answers. Right +2; wrong or answer timeout −1; neither buzzes: both −1. Win by a positive score higher than your rival.','もんだいを よんで あいずを まつ。Aで はやおし、じゅうじで こたえを えらび、Bで きめる。あいての ばんは こたえられない。せいかいは +2、まちがい と じかんぎれは −1。ふたりとも おさないと −1 ずつ。てんすうが ゼロより おおく、あいてより たかいと かち。'],
 select:['十字で大会を選び、Aで開始・続き、Bで説明。','D-pad selects a round. A starts or resumes; B opens the guide.','じゅうじで たいかいを えらび、Aで はじめる・つづき、Bで せつめい。'],
 read:['まず問題を読もう。合図の前の早押しは無効。','Read first. Buzzing before the signal does not count.','まず もんだいを よもう。あいずの まえは おせない。'],
 race:['今だ！ Aで先に早押し。','Now! Press A to buzz first.','いまだ！ Aで さきに はやおし。'],
 answer:['回答権を獲得。十字で選び、Bで答えよう。','You have the answer right. D-pad selects; B confirms.','こたえる けんりを とった。じゅうじで えらび Bで きめよう。'],
 rival:['相手が先に早押しした。回答を待とう。','Your rival buzzed first. Wait for their answer.','あいてが さきに おした。こたえを まとう。'],
 right:['正解！ 2点獲得。','Correct! Gain 2 points.','せいかい！ 2てん もらった。'],
 wrong:['不正解。1点減点。','Incorrect. Lose 1 point.','まちがい。1てん へった。'],
 timeout:['回答時間切れ。1点減点。','Answer time expired. Lose 1 point.','こたえの じかんぎれ。1てん へった。'],
 rivalRight:['相手が正解、2点獲得。','Rival is right. They gain 2 points.','あいてが せいかい、2てん。'],
 rivalWrong:['相手が不正解、1点減点。','Rival is wrong. They lose 1 point.','あいてが まちがい、1てん へった。'],
 nobody:['早押しなし。双方1点減点。','No buzzer. Both lose 1 point.','はやおし なし。ふたりとも 1てん へった。'],
 win:['大会クリア！','Quiz meet clear!','たいかい クリア！'],
 lose:['相手の勝ち。','Your rival wins.','あいての かち。'],
 tie:['同点。勝利にならない。','Tied. No clear.','どうてん。かちに ならない。'],
 insufficient:['得点不足。正の得点が必要。','Score too low. A positive score is required.','てんが たりない。ゼロより おおくしよう。'],
 next:['Aで次の大会、Bで一覧。','A: next round; B: list.','Aで つぎの たいかい、Bで えらぶ。'],
 retry:['Aで再挑戦、Bで一覧。','A: retry; B: list.','Aで もういちど、Bで えらぶ。'],
 complete:['8大会すべてクリア！','All eight rounds complete!','やっつの たいかい、ぜんぶ クリア！'],
 pause:['一時停止。Aで再開、Bで一覧。','Paused. A resumes; B opens the list.','おやすみ。Aで つづき、Bで えらぶ。'],
 cutoff:['時間切れ','Time over','じかんぎれ'],
 loading:['大会を準備中…','Preparing quiz meet…','たいかいを じゅんびちゅう…'],
 error:['大会を読み込めなかった','Could not load quiz meet','たいかいを よみこめなかった'],
 reload:['もう一度読み込む','Reload','もういちど よむ'],back:['戻る','Back','もどる'],
 left:['前の答え','Previous answer','まえの こたえ'],moveRight:['次の答え','Next answer','つぎの こたえ'],up:['前の答え','Previous answer','まえの こたえ'],down:['次の答え','Next answer','つぎの こたえ'],
 lcd:['早押し大会の液晶','Quiz meet LCD','はやおし たいかいの がめん'],
 source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド']
} as const;
export type BuzzDeviceSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:BuzzPalette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(score:number)=>void;renderDevice?:(p:BuzzDeviceSlots)=>ReactNode;trialSeed?:number};
type Machine={core?:BuzzCore;scene:BuzzScene;stage:number;open:number;best:number;records:number[];resume:BuzzSave|null;freeze:boolean;ended:boolean;last:number};
const init=(short:boolean,stage:number):Machine=>({scene:short?'field':'title',stage,open:1,best:0,records:Array(8).fill(0),resume:null,freeze:false,ended:false,last:0});
function padMask(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(v=>v?.connected);if(!p)return 0;const b=(i:number)=>p.buttons[i]?.pressed;
 return ((b(14)||(p.axes[0]??0)<-.55)?L:0)|((b(15)||(p.axes[0]??0)>.55)?R:0)|((b(12)||(p.axes[1]??0)<-.55)?U:0)|((b(13)||(p.axes[1]??0)>.55)?D:0)|(b(0)?A:0)|(b(1)?B:0)|(b(9)?MENU:0);
}
export function QuickBuzzQuizMeet({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,hostTimedOut:timedOut=false,untimedTrial=false,onPlayable,onTrialEnd,onBack,onScore,renderDevice,trialSeed=0}:Props){
 const short=embedded&&!!onTrialEnd,hostTimedOut=timedOut&&!untimedTrial,trialStage=short&&Number.isSafeInteger(trialSeed)?((trialSeed%8)+8)%8:0;
 const root=useRef<HTMLElement>(null),screen=useRef<HTMLCanvasElement>(null),machine=useRef<Machine>(init(short,trialStage));
 const current=useRef({paused,hostTimedOut,noDeadline:hostOwnsDeadline||untimedTrial,onPlayable,onTrialEnd,onScore});
 current.current={paused,hostTimedOut,noDeadline:hostOwnsDeadline||untimedTrial,onPlayable,onTrialEnd,onScore};
 const input=useRef({keys:new Set<string>(),touch:new Set<number>(),queue:0,pad:0,released:false,pointerAt:-1000});
 const [status,setStatus]=useState<'wait'|'ok'|'error'>('wait'),[attempt,setAttempt]=useState(0),[revision,refresh]=useState(0);
 const discovered=useRef(false);
 const redraw=()=>refresh(v=>v+1),v=machine.current;
 const canAct=()=>!!machine.current.core&&!current.current.paused&&!current.current.hostTimedOut&&!document.hidden;
 function clearInput(){const i=input.current;i.keys.clear();i.touch.clear();i.queue=0;i.pad=0;i.released=false;}
 function persist(m:Machine){try{localStorage.setItem(SAVE,JSON.stringify({v:1,open:m.open,best:m.best,records:m.records,resume:m.resume}));}catch{}}
 function begin(){const m=machine.current;if(!m.core)return;m.scene='field';m.freeze=false;m.ended=false;m.core.buzz_begin(m.stage,+short,+current.current.noDeadline);
  if(!short&&m.resume?.stage===m.stage&&!restoreBuzz(m.core,m.resume,m.stage)){m.resume=null;persist(m);}
  m.last=performance.now();clearInput();redraw();}
 function inputEdge(edge:number){
  const m=machine.current,c=m.core;if(!c||!canAct()||!edge||short&&m.ended)return;
  if(m.scene==='title'){if(edge&A){m.stage=m.resume?.stage??m.open-1;m.scene='levels';}else if(edge&B)m.scene='guide';redraw();return;}
  if(m.scene==='guide'){if(edge&A){m.stage=m.resume?.stage??m.open-1;m.scene='levels';}else if(edge&B)m.scene='title';redraw();return;}
  if(m.scene==='levels'){if(edge&(L|U))m.stage=Math.max(0,m.stage-1);else if(edge&(R|D))m.stage=Math.min(m.open-1,m.stage+1);else if(edge&A){begin();return;}else if(edge&B)m.scene='guide';redraw();return;}
  if(m.scene==='complete'){if(edge&(A|B)){m.stage=m.resume?.stage??m.open-1;m.scene='levels';redraw();}return;}
  const phase=c.buzz_get(0);
  if(!short&&!phase&&edge&MENU){m.freeze=!m.freeze;m.last=performance.now();clearInput();redraw();return;}
  if(m.freeze){if(edge&A){m.freeze=false;m.last=performance.now();clearInput();redraw();}else if(edge&B){m.scene='levels';m.freeze=false;clearInput();redraw();}return;}
  if(phase){
   if(short)return;if(edge&B){m.scene='levels';clearInput();redraw();return;}
   if(edge&A){if(phase===1&&m.stage===7){m.scene='complete';clearInput();redraw();}else{if(phase===1)m.stage++;begin();}}return;
  }
  // Buffer one discrete press, never held repeats. Any wrong-phase press is
  // processed by the native core on its very next tick and cannot carry over.
  if(edge&63&&!input.current.queue)input.current.queue=edge&63;
 }
 function step(now:number){
  const m=machine.current,c=m.core,settings=current.current;
  if(!c||!canAct()||m.freeze||m.scene!=='field'||m.ended||c.buzz_get(0)){m.last=now;return;}
  if(now-m.last<BEAT)return;m.last=now;
  const i=input.current,mask=i.queue;i.queue=0;
  const previous=c.buzz_get(29),outcome=c.buzz_tick(mask),s=readBuzz(c);
  if(short&&!discovered.current&&s.started){discovered.current=true;settings.onPlayable?.();}
  if(!short&&s.committed>previous){
   if(s.committed<s.length)m.resume=checkpointBuzz(s);
   else{
    // Final grades are already decided by the completed last response.
    // Persist before its brief presentation delay so reload never drops it.
    m.resume=null;if(s.player>0&&s.player>s.cpu){m.open=Math.max(m.open,Math.min(8,m.stage+2));m.best=Math.max(m.best,s.score);m.records[m.stage]=Math.max(m.records[m.stage],s.score);}
   }
   persist(m);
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
  void openBuzz(coreUrl??asset+'core.wasm',abort.signal).then(c=>{
   if(abort.signal.aborted)return;const m=machine.current;m.core=c;m.last=performance.now();
   if(short)c.buzz_begin(trialStage,1,+current.current.noDeadline);
   else try{const s=JSON.parse(localStorage.getItem(SAVE)??'{}');if(s.v===1){if(Number.isInteger(s.open)&&s.open>=1&&s.open<=8)m.open=s.open;if(Number.isInteger(s.best)&&s.best>=0&&s.best<=3750)m.best=s.best;if(Array.isArray(s.records)&&s.records.length===8)m.records=s.records.map((n:unknown)=>typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<=3750?n:0);if(s.resume&&Number.isInteger(s.resume.stage)&&s.resume.stage>=0&&s.resume.stage<m.open)m.resume=s.resume;}}catch{}
   setStatus('ok');redraw();if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);
   function poll(now:number){
    if(abort.signal.aborted)return;const i=input.current,q=current.current,p=padMask();
    if(q.paused||q.hostTimedOut||document.hidden){i.released=false;i.pad=0;}
    else{if(!p)i.released=true;if(i.released){const change=p&~i.pad;i.pad=p;if(change)actionRef.current(change);}}
    stepRef.current(now);raf=requestAnimationFrame(poll);
   }raf=requestAnimationFrame(poll);
  }).catch(()=>{if(!abort.signal.aborted)setStatus('error');});
  return()=>{abort.abort();cancelAnimationFrame(raf);machine.current.core=undefined;window.removeEventListener('blur',quiesce);document.removeEventListener('visibilitychange',quiesce);};
 },[coreUrl,short,trialStage,attempt]);
 useEffect(()=>{if(paused||hostTimedOut){clearInput();machine.current.last=performance.now();}},[paused,hostTimedOut]);
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(k:keyof typeof copy)=>copy[k][lang];
 const state=v.core&&v.scene==='field'?readBuzz(v.core):undefined,phase=short&&hostTimedOut?3:state?.phase??0;
 const outcomeCopy=state?.result===3?'right':state?.result===4?'wrong':state?.result===5?'timeout':state?.result===6?'rivalRight':state?.result===7?'rivalWrong':'nobody';
 const activeCopy=state?.step===0?'read':state?.step===1?'race':state?.step===2?state.owner===1?'answer':'rival':outcomeCopy;
 const caption=status==='wait'?'loading':status==='error'?'error':v.scene==='title'?'goal':v.scene==='guide'?'guide':v.scene==='levels'?'select':v.scene==='complete'?'complete':phase===3?'cutoff':v.freeze?'pause':phase===1?'win':phase===2?(state?.player===state?.cpu?'tie':state&&state.player>state.cpu?'insufficient':'lose'):activeCopy;
 useLayoutEffect(()=>{if(status!=='ok')return;const c=screen.current?.getContext('2d');if(c)drawBuzz(c,v.scene,state,short?8:v.stage,v.open,v.best,v.records,v.resume?.stage??-1,lang,palette,v.freeze,short&&hostTimedOut);},[revision,status,lang,palette,v.scene,v.stage,v.open,v.best,v.freeze,phase,short,hostTimedOut,state?.ticks]);
 function keyEvent(e:KeyboardEvent<HTMLElement>,down:boolean){
  const k=keys[e.key.length===1?e.key.toLowerCase():e.key];
  if(!k||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||embedded&&k===MENU||((e.key===' '||e.key==='Enter')&&e.target instanceof HTMLButtonElement))return;
  e.preventDefault();const i=input.current;if(!down){i.keys.delete(e.code);return;}
  if(e.repeat||i.keys.has(e.code)||!canAct())return;i.keys.add(e.code);inputEdge(k);
 }
 function pointerStart(e:ReactPointerEvent<HTMLButtonElement>,k:number){
  if(!canAct()||e.button!==0)return;e.preventDefault();try{e.currentTarget.setPointerCapture(e.pointerId);}catch{}
  input.current.touch.add(e.pointerId);input.current.pointerAt=performance.now();root.current?.focus({preventScroll:true});inputEdge(k);
 }
 function pointerEnd(e:ReactPointerEvent<HTMLButtonElement>){input.current.touch.delete(e.pointerId);input.current.pointerAt=performance.now();}
 function button(k:number,label:string){return <button key={k} type="button" data-buzz-control={k} className={k===MENU?'arduboy-case-reset':'arduboy-control'} aria-label={label} disabled={status!=='ok'||paused||hostTimedOut||short&&v.ended}
  onPointerDown={e=>pointerStart(e,k)} onPointerUp={pointerEnd} onPointerCancel={pointerEnd} onLostPointerCapture={pointerEnd}
  onClick={e=>{if(!e.detail&&canAct()&&performance.now()-input.current.pointerAt>350)inputEdge(k);}}>{k>=A?label:undefined}</button>;}
 const question=state?questions[15*state.level+state.question]:undefined;
 const label=question?t('lcd')+' '+question.q[lang]+' '+question.options.map((o,i)=>String(i+1)+'. '+o[lang]).join(' '):t('lcd');
 const slots:BuzzDeviceSlots={lcd:<canvas ref={screen} width={128} height={64} data-buzz-lang={lang} aria-label={label}/>,directions:[button(U,t('up')),button(L,t('left')),button(D,t('down')),button(R,t('moveRight'))],actions:[button(A,'A'),button(B,'B')],menu:!embedded&&v.scene==='field'&&!phase?button(MENU,'MENU'):undefined,native:true,compact:embedded};
 const attrs=Object.fromEntries(Object.entries({...state,scene:v.scene,stage:short?8:v.stage,open:v.open,best:v.best,records:v.records.join(','),resume:v.resume?.stage??-1,paused:+v.freeze,cut:+(short&&hostTimedOut),phase}).map(([key,val])=>['data-buzz-'+key.toLowerCase(),String(val)]));
 return <section {...attrs} className="quick-buzz-quiz-meet arduboy-device" aria-label={t('title')} lang={lang===1?'en':'ja'} tabIndex={0} ref={root}
  onKeyDown={e=>keyEvent(e,true)} onKeyUp={e=>keyEvent(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clearInput();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(caption)}{!short&&phase===1?' '+t('next'):!short&&phase===2?' '+t('retry'):''}</figcaption></figure>
  <span className="buzz-reader" aria-live="polite">{t(caption)}</span>
  {status==='error'&&<button type="button" onClick={()=>setAttempt(x=>x+1)}>{t('reload')}</button>}
  {!embedded&&<footer>poevoid · FrankenMacCharDeeDen Level 1: MIND · <a href={asset+'SOURCE.txt'}>{t('source')}</a> · <a href={asset+'COPYING.txt'}>MIT ({lang===1?'reference':'参考'})</a> · <a href={asset+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default QuickBuzzQuizMeet;
