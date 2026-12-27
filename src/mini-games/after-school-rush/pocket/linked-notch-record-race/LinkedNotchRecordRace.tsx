import {useEffect,useLayoutEffect,useRef,useState,type KeyboardEvent,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {openNotch,readNotch,restoreNotch,targets,type NotchCore,type NotchPalette,type NotchScene,type NotchSave} from './notchCore';
import {drawNotch} from './notchDraw';
import './linked-notch-record-race.css';
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64,BEAT=100;
const SAVE='learning-rogue:linked-notch-record-race:v1',asset=import.meta.env.BASE_URL+'arcade/linked-notch-record-race/';
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const copy={
 title:['継ぎ印カードの研究競争','Linked-Notch Record Race','つぎじるしカードの けんきゅうきょうそう'],
 goal:['継ぎ印を合わせ、先に二つの記録をそろえよう。','Match consecutive card tags and finish both records first.','つぎじるしを あわせ、さきに ふたつの きろくを そろえよう。'],
 guide:['十字で移動。Aで手札選択、Bで札を実行。ゲージ12で山札から補充（手札は4枚）。前回の有効な札と同じ印ならゲージ+6。G・1・2の作業机から台を置く。台は2個まで、3個目で最古の台が片づく。Gの通路を空け、3カ所準備後X・Yの記録机で各札を使う。先に二つ記録した方が勝利、同時は引分。F整理机でBは不要札を永久に片づける（印加算なし）。必要札・歩行試行数が尽きると敗北。','D-pad moves. A selects a card, B uses it. Gauge 12 draws from your finite stock, up to four in hand. Same tag as your last successful station card adds 6. Place stands from G, 1 and 2 desks. Two stands fit; a third removes the oldest. Reopen G and, after all three sites are set, use the record cards at X and Y. First to both records wins; simultaneous is a draw. At filing desk F, B permanently files the selected unused card (no link bonus). Exhaust required cards or walk attempts and lose.','じゅうじで いどう、Aで てふだ、Bで つかう。ゲージ12で やまふだから ほじゅう（てふだ4まい）。まえの せいこうした ふだと おなじ しるしなら +6。G・1・2の つくえで だいを おく。だいは 2こまで、3こめで いちばん ふるい だいが かたづく。Gの みちを あけ、3かしょ じゅんびしたら X・Yで きろく。さきに ふたつ きろくした ほうが かち、どうじは ひきわけ。Fで Bは いらない ふだを かたづける（しるしボーナスなし）。ひつような ふだや あるける かずが なくなると まけ。'],
 select:['十字で研究室、Aで開始・続き、Bで説明。','D-pad selects a lab. A starts or resumes; B opens the guide.','じゅうじで けんきゅうしつ、Aで はじめる・つづき、Bで せつめい。'],
 wait:['ゲージで山札から手札を補充しよう。','Wait for the gauge to draw an actual card.','ゲージで てふだを ほじゅうしよう。'],
 filing:['整理机F。Bで選んだ札を片づけると戻らない。十字で作業机へ。','F filing desk: B permanently files the selected card. Walk to its station to use it instead.','せいりづくえ F。Bで ふだを かたづけると もどらない。じゅうじで つくえへ。'],
 gate:['Gの作業机へ。Bで通路の台を置く。最古になるよう先に置くと便利。','Go to G. B places a stand in the passage. Placing it first helps free the gate later.','Gの つくえへ。Bで みちの だいを おく。さきに おくと あとで みちが あく。'],
 stand1:['1の作業机へ。Bで台を置く。','Go to desk 1. B places its stand.','1の つくえへ。Bで だいを おく。'],
 stand2:['2の作業机へ。Bで台を置く。','Go to desk 2. B places its stand.','2の つくえへ。Bで だいを おく。'],
 prepare:['記録にはG・1・2の台の準備が必要。','Prepare all three stand sites before recording.','きろくには G・1・2の だいの じゅんびが ひつよう。'],
 record1:['Xの記録机へ。Bで記録する。','Go to record desk X. B records.','Xの きろくづくえへ。Bで きろく。'],
 record2:['Yの記録机へ。Bで記録する。','Go to record desk Y. B records.','Yの きろくづくえへ。Bで きろく。'],
 placed:['台を置いた。','Stand placed.','だいを おいた。'],
 fifo:['3個目の台。最古の台が片づき、その場所が通れる！','Third stand: the oldest is removed and its cell is walkable!','3こめの だい。いちばん ふるい だいが かたづき、そこを とおれる！'],
 linked:['同じ継ぎ印でゲージ+6！','Matching tag: gauge +6!','おなじ つぎじるしで ゲージ +6！'],
 recorded:['記録を一つそろえた！','One research record completed!','きろくを ひとつ そろえた！'],
 rejected:['この机・場所ではその札を使えない。消費なし。','This card cannot be used here. It was not spent.','この つくえ・ばしょでは ふだを つかえない。ふだは へらない。'],
 filed:['札を永久に整理した。印加算なし。','Card filed permanently. No tag bonus.','ふだを かたづけた。しるし ボーナスなし。'],
 blocked:['壁か台に進めない。台は最古から片づく。','Wall or stand blocks the way. The oldest stand clears first.','かべか だいを とおれない。ふるい だいから かたづく。'],
 win:['先に二つの記録をそろえた！','You completed both records first!','さきに ふたつの きろくを そろえた！'],
 rival:['相手が先に二つの記録をそろえた。','Your rival completed both records first.','あいてが さきに ふたつ きろくした。'],
 loss:['必要な札または歩行試行数がなくなった。','Required cards or walking attempts ran out.','ひつような ふだか あるける かずが なくなった。'],
 draw:['同時に二つ記録。引き分け。','Both finished on the same beat. Draw.','どうじに きろく。ひきわけ。'],
 next:['Aで次の研究室、Bで一覧。','A: next lab; B: list.','Aで つぎの へや、Bで えらぶ。'],
 retry:['Aで再挑戦、Bで一覧。','A: retry; B: list.','Aで もういちど、Bで えらぶ。'],
 complete:['8研究室すべてクリア！','All eight labs complete!','やっつの へや、ぜんぶ クリア！'],
 pause:['一時停止。Aで再開、Bで一覧。','Paused. A resumes; B opens the list.','おやすみ。Aで つづき、Bで えらぶ。'],
 cutoff:['時間切れ','Time over','じかんぎれ'],
 loading:['研究室を準備中…','Preparing lab…','けんきゅうしつを じゅんびちゅう…'],
 error:['研究室を読み込めなかった','Could not load lab','けんきゅうしつを よみこめなかった'],
 reload:['もう一度読み込む','Reload','もういちど よむ'],back:['戻る','Back','もどる'],
 left:['左','Left','ひだり'],moveRight:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],
 lcd:['継ぎ印研究競争の液晶','Linked-notch race LCD','つぎじるし きょうそうの がめん'],
 source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド']
} as const;
export type NotchDeviceSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:NotchPalette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(score:number)=>void;renderDevice?:(p:NotchDeviceSlots)=>ReactNode;trialSeed?:number;trialVariant?:number};
type Machine={core?:NotchCore;scene:NotchScene;stage:number;open:number;best:number;records:number[];resume:NotchSave|null;freeze:boolean;ended:boolean;last:number;notice:number;noticeKind:keyof typeof copy};
const init=(short:boolean,stage:number):Machine=>({scene:short?'field':'title',stage,open:1,best:0,records:Array(8).fill(0),resume:null,freeze:false,ended:false,last:0,notice:0,noticeKind:'wait'});
function padMask(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(v=>v?.connected);if(!p)return 0;const b=(i:number)=>p.buttons[i]?.pressed;
 return ((b(14)||(p.axes[0]??0)<-.55)?L:0)|((b(15)||(p.axes[0]??0)>.55)?R:0)|((b(12)||(p.axes[1]??0)<-.55)?U:0)|((b(13)||(p.axes[1]??0)>.55)?D:0)|(b(0)?A:0)|(b(1)?B:0)|(b(9)?MENU:0);
}
export function LinkedNotchRecordRace({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,hostTimedOut:timedOut=false,untimedTrial=false,onPlayable,onTrialEnd,onBack,onScore,renderDevice,trialVariant,trialSeed=0}:Props){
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
 function begin(){const m=machine.current;if(!m.core)return;m.scene='field';m.freeze=false;m.ended=false;m.notice=0;m.noticeKind='wait';m.core.notch_begin(m.stage,+short,+current.current.noDeadline);
  if(!short){const saved=m.resume?.stage===m.stage?m.resume:null;const ok=saved&&restoreNotch(m.core,saved,m.stage);if(!ok){m.core.notch_begin(m.stage,0,1);m.resume={stage:m.stage,history:[]};}persist(m);}
  m.last=performance.now();clearInput();redraw();}
 function inputEdge(edge:number){
  const m=machine.current,c=m.core;if(!c||!canAct()||!edge||short&&m.ended)return;
  if(m.scene==='title'){if(edge&A){m.stage=m.resume?.stage??m.open-1;m.scene='levels';}else if(edge&B)m.scene='guide';redraw();return;}
  if(m.scene==='guide'){if(edge&A){m.stage=m.resume?.stage??m.open-1;m.scene='levels';}else if(edge&B)m.scene='title';redraw();return;}
  if(m.scene==='levels'){if(edge&(L|U))m.stage=Math.max(0,m.stage-1);else if(edge&(R|D))m.stage=Math.min(m.open-1,m.stage+1);else if(edge&A){begin();return;}else if(edge&B)m.scene='guide';redraw();return;}
  if(m.scene==='complete'){if(edge&(A|B)){m.stage=m.resume?.stage??m.open-1;m.scene='levels';redraw();}return;}
  const phase=c.notch_get(0);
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
  if(!c||!canAct()||m.freeze||m.scene!=='field'||m.ended||c.notch_get(0)){m.last=now;return;}
  if(now-m.last<BEAT)return;m.last=now;
  const i=input.current,before=readNotch(c);let mask=i.queue;i.queue=0;
  if(!mask&&before.ticks%2===0)mask=[...i.keys.values(),...i.touch.values(),...[U,L,D,R].filter(k=>i.pad&k)].find(k=>[L,R,U,D].includes(k))??0;
  const outcome=c.notch_tick(mask),s=readNotch(c);
  if([3,4,5,6,7].includes(s.hevent)){
   m.notice=s.ticks+12;m.noticeKind=s.hevent===3?'blocked':s.hevent===7?'rejected':s.hevent===6?'filed':s.hevent===5?'recorded':s.hremoved>=0?'fifo':s.hbonuses>before.hbonuses?'linked':'placed';
  }else if(mask)m.notice=0;
  if(short&&!discovered.current&&s.hstarted){discovered.current=true;settings.onPlayable?.();}
  if(!short){
   if(outcome){m.resume=null;if(outcome===1){m.open=Math.max(m.open,Math.min(8,m.stage+2));m.records[m.stage]=Math.max(m.records[m.stage],s.score);m.best=Math.max(...m.records);}persist(m);}
   // EVERY native frame, including waits, replays both actual clocks and
   // independent rival decisions. No elapsed gauge or queue is fabricated.
   else if(m.resume){m.resume.history.push(mask);persist(m);}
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
  void openNotch(coreUrl??asset+'core.wasm',abort.signal).then(c=>{
   if(abort.signal.aborted)return;const m=machine.current;m.core=c;m.last=performance.now();
   if(short)c.notch_begin(trialStage,1,+current.current.noDeadline);
   else try{const s=JSON.parse(localStorage.getItem(SAVE)??'{}');if(s.v===1){if(Number.isInteger(s.open)&&s.open>=1&&s.open<=8)m.open=s.open;if(Number.isInteger(s.best)&&s.best>=0&&s.best<=1000)m.best=s.best;if(Array.isArray(s.records)&&s.records.length===8)m.records=s.records.map((n:unknown)=>typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<=1000?n:0);if(s.resume&&Number.isInteger(s.resume.stage)&&s.resume.stage>=0&&s.resume.stage<m.open&&Array.isArray(s.resume.history)&&s.resume.history.length<=5000&&s.resume.history.every((k:unknown)=>typeof k==='number'&&[0,1,2,4,8,16,32].includes(k)))m.resume=s.resume;}}catch{}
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
 const state=v.core&&v.scene==='field'?readNotch(v.core):undefined,phase=short&&hostTimedOut?3:state?.phase??0;
 const target=state&&state.hselected>=0?targets[state.hselected]:-1;
 const activeCopy:keyof typeof copy=!state||state.hselected<0?'wait':state.ticks<v.notice?v.noticeKind:state.hx===0&&state.hy===state.gate?'filing':target===0?'gate':target===1?'stand1':target===2?'stand2':state.hprepared!==7?'prepare':target===3?'record1':'record2';
 const caption=status==='wait'?'loading':status==='error'?'error':v.scene==='title'?'goal':v.scene==='guide'?'guide':v.scene==='levels'?'select':v.scene==='complete'?'complete':phase===3?'cutoff':v.freeze?'pause':phase===1?'win':phase===2?(state?.reason===1?'rival':state?.reason===3?'draw':'loss'):activeCopy;
 useLayoutEffect(()=>{if(status!=='ok')return;const c=screen.current?.getContext('2d');if(c)drawNotch(c,v.scene,state,short?8:v.stage,v.open,v.best,v.records,v.resume?.stage??-1,lang,palette,v.freeze,short&&hostTimedOut);},[revision,status,lang,palette,v.scene,v.stage,v.open,v.best,v.freeze,phase,short,hostTimedOut,state?.ticks]);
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
 function button(k:number,label:string){return <button key={k} type="button" data-notch-control={k} className={k===MENU?'arduboy-case-reset':'arduboy-control'} aria-label={label} disabled={status!=='ok'||paused||hostTimedOut||short&&v.ended}
  onPointerDown={e=>pointerStart(e,k)} onPointerUp={pointerEnd} onPointerCancel={pointerEnd} onLostPointerCapture={pointerEnd}
  onClick={e=>{if(!e.detail&&canAct()&&performance.now()-input.current.pointerAt>350)inputEdge(k);}}>{k>=A?label:undefined}</button>;}
 const label=state?t('lcd')+' '+(state.hcount)+'/2'+' '+t(activeCopy):t('lcd');
 const slots:NotchDeviceSlots={lcd:<canvas ref={screen} width={128} height={64} data-notch-lang={lang} aria-label={label}/>,directions:[button(U,t('up')),button(L,t('left')),button(D,t('down')),button(R,t('moveRight'))],actions:[button(A,'A'),button(B,'B')],menu:!embedded&&v.scene==='field'&&!phase?button(MENU,'MENU'):undefined,native:true,compact:embedded};
 const attrs=Object.fromEntries(Object.entries({...state,scene:v.scene,stage:short?8:v.stage,open:v.open,best:v.best,records:v.records.join(','),resume:v.resume?.stage??-1,paused:+v.freeze,cut:+(short&&hostTimedOut),phase}).map(([key,val])=>['data-notch-'+key.toLowerCase(),String(val)]));
 return <section {...attrs} className="linked-notch-record-race arduboy-device" aria-label={t('title')} lang={lang===1?'en':'ja'} tabIndex={0} ref={root}
  onKeyDown={e=>keyEvent(e,true)} onKeyUp={e=>keyEvent(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clearInput();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(caption)}{!short&&phase===1?' '+t('next'):!short&&phase===2?' '+t('retry'):''}</figcaption></figure>
  <span className="notch-reader" aria-live="polite">{t(caption)}</span>
  {status==='error'&&<button type="button" onClick={()=>setAttempt(x=>x+1)}>{t('reload')}</button>}
  {!embedded&&<footer>SUMA (SUMA-EXE) · BattleNetBoy · <a href={asset+'SOURCE.txt'}>{t('source')}</a> · <a href={asset+'COPYING.txt'}>MIT ({lang===1?'reference':'参考'})</a> · <a href={asset+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default LinkedNotchRecordRace;
