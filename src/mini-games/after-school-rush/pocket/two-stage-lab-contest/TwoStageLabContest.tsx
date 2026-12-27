import {useEffect,useLayoutEffect,useRef,useState,type KeyboardEvent,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {openLab,readLab,checkpointLab,restoreLab,type LabCore,type LabPalette,type LabScene,type LabSave} from './labCore';
import {drawLab} from './labDraw';
import './two-stage-lab-contest.css';
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64,BEAT=100;
const SAVE='learning-rogue:two-stage-lab-contest:v1',asset=import.meta.env.BASE_URL+'arcade/two-stage-lab-contest/';
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const copy={
 title:['二段測定の対抗実験','Two-Stage Lab Contest','にだんそくていの たいこうじっけん'],
 goal:['二段の測定と守り方を選び、相手に勝とう。','Choose a second reading or protection and outscore your rival.','にかいめの そくていか まもりを えらび、あいてに かとう。'],
 guide:['最初の測定値を見てAで再測定、Bでエネルギー1を使って守る。相手も独立して測定と選択をする。測定値の合計＋残エネルギーで比較。高い方が記録印1つ、低い方が守っていれば印なし。同点は双方エネルギー1減。残り0ならB不可。全測定後に印が多い方の勝ち。','See the first reading. A takes a second reading; B spends one energy to guard. Rival reads and chooses independently. Compare readings plus remaining energy. Higher total earns one seal unless the lower side guarded. Equal totals cost both one energy. No B at zero. Most seals at the end wins.','さいしょの そくていちを みて Aで もういちど、Bで エネルギー1を つかって まもる。あいても そくていして えらぶ。そくていちの ごうけいと のこりエネルギーを くらべる。おおいほうが しるし1つ、ちいさいほうが まもると しるし なし。どうてんは ふたりとも エネルギー1へる。ゼロなら Bは つかえない。しるしの おおいほうが かち。'],
 select:['十字で実験を選び、Aで開始・続き、Bで説明。','D-pad selects an experiment. A starts or resumes; B opens the guide.','じゅうじで じっけんを えらび、Aで はじめる・つづき、Bで せつめい。'],
 read:['Aで二回目、Bでエネルギー1を使い守る。','A: second reading. B: spend one energy to guard.','Aで にかいめ、Bで エネルギー1を つかい まもる。'],
 zero:['エネルギー0。Bで守れない。Aで二回目。','Energy 0: cannot guard. A takes a second reading.','エネルギー0。Bで まもれない。Aで にかいめ。'],
 waiting:['相手の測定を待とう。','Wait for your rival’s measurement.','あいての そくていを まとう。'],
 rival:['相手が一回目を測定。独自に選択する。','Rival reads once and makes their own choice.','あいてが いっかいめを はかり、じぶんで えらぶ。'],
 right:['比較に勝ち、記録印を一つ獲得。','Higher total: you earn a seal.','くらべて かち。しるしを ひとつ もらった。'],
 wrong:['相手の比較値が高く、相手に記録印。','Rival has the higher total and earns a seal.','あいてが たかい。あいてに しるし。'],
 tied:['同点。双方エネルギー1減、印なし。','Equal totals: both lose one energy if available; no seal.','どうてん。ふたりとも エネルギー1へる。しるしなし。'],
 guarded:['自分の守りで相手の印を阻止。','Your guard prevents the rival’s seal.','まもりで あいての しるしを ふせいだ。'],
 rivalGuard:['相手の守りで自分の印が阻止された。','Rival guard prevents your seal.','あいての まもりで しるしを ふせがれた。'],
 win:['実験クリア！','Contest clear!','じっけん クリア！'],
 lose:['相手の記録印が多い。','Rival has more seals.','あいての しるしが おおい。'],
 tie:['記録印が同数。勝利にならない。','Equal seals. No clear.','しるしが おなじ。かちに ならない。'],
 next:['Aで次の実験、Bで一覧。','A: next experiment; B: list.','Aで つぎの じっけん、Bで えらぶ。'],
 retry:['Aで再挑戦、Bで一覧。','A: retry; B: list.','Aで もういちど、Bで えらぶ。'],
 complete:['8実験すべてクリア！','All eight experiments complete!','やっつの じっけん、ぜんぶ クリア！'],
 pause:['一時停止。Aで再開、Bで一覧。','Paused. A resumes; B opens the list.','おやすみ。Aで つづき、Bで えらぶ。'],
 cutoff:['時間切れ','Time over','じかんぎれ'],
 loading:['実験を準備中…','Preparing contest…','じっけんを じゅんびちゅう…'],
 error:['実験を読み込めなかった','Could not load contest','じっけんを よみこめなかった'],
 reload:['もう一度読み込む','Reload','もういちど よむ'],back:['戻る','Back','もどる'],
 left:['前の実験','Previous experiment','まえの じっけん'],moveRight:['次の実験','Next experiment','つぎの じっけん'],up:['前の実験','Previous experiment','まえの じっけん'],down:['次の実験','Next experiment','つぎの じっけん'],
 lcd:['測定対抗実験の液晶','Measurement contest LCD','そくてい たいこうじっけんの がめん'],
 source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド']
} as const;
export type LabDeviceSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:LabPalette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(score:number)=>void;renderDevice?:(p:LabDeviceSlots)=>ReactNode;trialSeed?:number};
type Machine={core?:LabCore;scene:LabScene;stage:number;open:number;best:number;records:number[];resume:LabSave|null;freeze:boolean;ended:boolean;last:number};
const init=(short:boolean,stage:number):Machine=>({scene:short?'field':'title',stage,open:1,best:0,records:Array(8).fill(0),resume:null,freeze:false,ended:false,last:0});
function padMask(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(v=>v?.connected);if(!p)return 0;const b=(i:number)=>p.buttons[i]?.pressed;
 return ((b(14)||(p.axes[0]??0)<-.55)?L:0)|((b(15)||(p.axes[0]??0)>.55)?R:0)|((b(12)||(p.axes[1]??0)<-.55)?U:0)|((b(13)||(p.axes[1]??0)>.55)?D:0)|(b(0)?A:0)|(b(1)?B:0)|(b(9)?MENU:0);
}
export function TwoStageLabContest({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,hostTimedOut:timedOut=false,untimedTrial=false,onPlayable,onTrialEnd,onBack,onScore,renderDevice,trialSeed=0}:Props){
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
 function begin(){const m=machine.current;if(!m.core)return;m.scene='field';m.freeze=false;m.ended=false;m.core.lab_begin(m.stage,+short,+current.current.noDeadline);
  if(!short&&m.resume?.stage===m.stage&&!restoreLab(m.core,m.resume,m.stage)){m.resume=null;persist(m);}
  m.last=performance.now();clearInput();redraw();}
 function inputEdge(edge:number){
  const m=machine.current,c=m.core;if(!c||!canAct()||!edge||short&&m.ended)return;
  if(m.scene==='title'){if(edge&A){m.stage=m.resume?.stage??m.open-1;m.scene='levels';}else if(edge&B)m.scene='guide';redraw();return;}
  if(m.scene==='guide'){if(edge&A){m.stage=m.resume?.stage??m.open-1;m.scene='levels';}else if(edge&B)m.scene='title';redraw();return;}
  if(m.scene==='levels'){if(edge&(L|U))m.stage=Math.max(0,m.stage-1);else if(edge&(R|D))m.stage=Math.min(m.open-1,m.stage+1);else if(edge&A){begin();return;}else if(edge&B)m.scene='guide';redraw();return;}
  if(m.scene==='complete'){if(edge&(A|B)){m.stage=m.resume?.stage??m.open-1;m.scene='levels';redraw();}return;}
  const phase=c.lab_get(0);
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
  if(!c||!canAct()||m.freeze||m.scene!=='field'||m.ended||c.lab_get(0)){m.last=now;return;}
  if(now-m.last<BEAT)return;m.last=now;
  const i=input.current,mask=i.queue;i.queue=0;
  const previous=c.lab_get(23),outcome=c.lab_tick(mask),s=readLab(c);
  if(short&&!discovered.current&&s.started){discovered.current=true;settings.onPlayable?.();}
  if(!short&&s.committed>previous){
   if(s.committed<s.length)m.resume=checkpointLab(s);
   else{
    // Final seals are already decided by the completed last report.
    // Persist before its brief presentation delay so reload never drops it.
    m.resume=null;if(s.hseals>0&&s.hseals>s.cseals){m.open=Math.max(m.open,Math.min(8,m.stage+2));m.best=Math.max(m.best,s.score);m.records[m.stage]=Math.max(m.records[m.stage],s.score);}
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
  void openLab(coreUrl??asset+'core.wasm',abort.signal).then(c=>{
   if(abort.signal.aborted)return;const m=machine.current;m.core=c;m.last=performance.now();
   if(short)c.lab_begin(trialStage,1,+current.current.noDeadline);
   else try{const s=JSON.parse(localStorage.getItem(SAVE)??'{}');if(s.v===1){if(Number.isInteger(s.open)&&s.open>=1&&s.open<=8)m.open=s.open;if(Number.isInteger(s.best)&&s.best>=0&&s.best<=860)m.best=s.best;if(Array.isArray(s.records)&&s.records.length===8)m.records=s.records.map((n:unknown)=>typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<=860?n:0);if(s.resume&&Number.isInteger(s.resume.stage)&&s.resume.stage>=0&&s.resume.stage<m.open)m.resume=s.resume;}}catch{}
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
 const state=v.core&&v.scene==='field'?readLab(v.core):undefined,phase=short&&hostTimedOut?3:state?.phase??0;
 const activeCopy=state?.step===0?(state.henergy?'read':'zero'):state?.step===1?'waiting':state?.step===2?'rival':state?.result===1?'right':state?.result===2?'wrong':state?.result===3?'tied':state?.result===4?'guarded':'rivalGuard';
 const caption=status==='wait'?'loading':status==='error'?'error':v.scene==='title'?'goal':v.scene==='guide'?'guide':v.scene==='levels'?'select':v.scene==='complete'?'complete':phase===3?'cutoff':v.freeze?'pause':phase===1?'win':phase===2?(state?.hseals===state?.cseals?'tie':'lose'):activeCopy;
 useLayoutEffect(()=>{if(status!=='ok')return;const c=screen.current?.getContext('2d');if(c)drawLab(c,v.scene,state,short?8:v.stage,v.open,v.best,v.records,v.resume?.stage??-1,lang,palette,v.freeze,short&&hostTimedOut);},[revision,status,lang,palette,v.scene,v.stage,v.open,v.best,v.freeze,phase,short,hostTimedOut,state?.ticks]);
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
 function button(k:number,label:string){return <button key={k} type="button" data-lab-control={k} className={k===MENU?'arduboy-case-reset':'arduboy-control'} aria-label={label} disabled={status!=='ok'||paused||hostTimedOut||short&&v.ended}
  onPointerDown={e=>pointerStart(e,k)} onPointerUp={pointerEnd} onPointerCancel={pointerEnd} onLostPointerCapture={pointerEnd}
  onClick={e=>{if(!e.detail&&canAct()&&performance.now()-input.current.pointerAt>350)inputEdge(k);}}>{k>=A?label:undefined}</button>;}
 const label=state?t('lcd')+' '+(state.round+1)+'/'+state.length+' '+t(activeCopy):t('lcd');
 const slots:LabDeviceSlots={lcd:<canvas ref={screen} width={128} height={64} data-lab-lang={lang} aria-label={label}/>,directions:[button(U,t('up')),button(L,t('left')),button(D,t('down')),button(R,t('moveRight'))],actions:[button(A,'A'),button(B,'B')],menu:!embedded&&v.scene==='field'&&!phase?button(MENU,'MENU'):undefined,native:true,compact:embedded};
 const attrs=Object.fromEntries(Object.entries({...state,scene:v.scene,stage:short?8:v.stage,open:v.open,best:v.best,records:v.records.join(','),resume:v.resume?.stage??-1,paused:+v.freeze,cut:+(short&&hostTimedOut),phase}).map(([key,val])=>['data-lab-'+key.toLowerCase(),String(val)]));
 return <section {...attrs} className="two-stage-lab-contest arduboy-device" aria-label={t('title')} lang={lang===1?'en':'ja'} tabIndex={0} ref={root}
  onKeyDown={e=>keyEvent(e,true)} onKeyUp={e=>keyEvent(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clearInput();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(caption)}{!short&&phase===1?' '+t('next'):!short&&phase===2?' '+t('retry'):''}</figcaption></figure>
  <span className="lab-reader" aria-live="polite">{t(caption)}</span>
  {status==='error'&&<button type="button" onClick={()=>setAttempt(x=>x+1)}>{t('reload')}</button>}
  {!embedded&&<footer>Tom Millichamp & Jamie Millichamp · Tunnel Terror · <a href={asset+'SOURCE.txt'}>{t('source')}</a> · <a href={asset+'COPYING.txt'}>GPLv3 ({lang===1?'reference':'参考'})</a> · <a href={asset+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default TwoStageLabContest;
