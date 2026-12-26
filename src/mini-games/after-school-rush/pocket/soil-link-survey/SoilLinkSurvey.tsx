import {useEffect,useLayoutEffect,useRef,useState,type KeyboardEvent,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {openSoil,readSoil,checkpointSoil,restoreSoil,type SoilCore,type SoilPalette,type SoilScene,type SoilSave} from './soilCore';
import {drawSoil} from './soilDraw';
import './soil-link-survey.css';
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64,BEAT=100;
const SAVE='learning-rogue:soil-link-survey:v1',asset=import.meta.env.BASE_URL+'arcade/soil-link-survey/';
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const copy={
 title:['土層つなぎの観察路','Soil Link Survey','どそうつなぎの かんさつろ'],
 tagline:['土のつながりを観察し、2地点を調べ出口へ！','Observe the soil links, read two sites and reach the exit!','つちの つながりを みて、ふたつの ちてんを しらべ、でぐちへ！'],
 select:['十字で観察路を選ぶ。Aで開始・続き、Bで説明。','D-pad selects a survey site. A starts or resumes; B opens the guide.','じゅうじで みちを えらぶ。Aで はじめる・つづき、Bで せつめい。'],
 guide:['十字で進み軟らかい土を掘る。岩と縦横でつながらない土塊だけが落ちる。Aで切断予測、Bで支持図。目印1・2で停止し出口へ。','D-pad moves and cuts soft soil. Only groups not linked orthogonally to bedrock fall. A previews a cut; B shows support. Settle at sites 1 and 2, then exit.','じゅうじで すすむ。いわと たてよこで つながらない つちだけ おちる。Aで よそく、Bで つながり。ふたつの しるしで とまり、でぐちへ。'],
 linked:['岩につながっている土塊は空洞の上でも落ちない。','A soil group linked to bedrock stays above a cavity.','いわに つながる つちは、したが あいていても おちない。'],
 cut:['土のつながりが切れた。土塊を先に観察しよう。','A soil link broke. Watch the detached groups first.','つちの つながりが きれた。つちが さきに おちるよ。'],
 fall:['離れた土塊が形を保って落下している。','Detached groups are falling together, keeping their shapes.','はなれた つちが かたちを たもって おちるよ。'],
 crawler:['土が落ち着いた。観察クローラーが沈む。','Soil settled. Now the survey crawler settles.','つちが とまった。こんどは クローラーが おちるよ。'],
 observed:['観察地点に到着。二つの目印で止まってから出口へ。','Survey site read. Settle at both markers, then reach the exit.','しるしで とまって かんさつ。ふたつの しるしから でぐちへ。'],
 blocked:['岩または端には進めない。手数は減らない。','Bedrock or boundary blocks movement. No move spent.','いわや はしへは いけない。てかずは へらない。'],
 success:['観察完了！ Aで次の道、Bで一覧。','Survey complete! A: next route; B: list.','かんさつ クリア！ Aで つぎ、Bで えらぶ。'],
 shortwin:['2地点を観察し、出口に到着！','Both survey sites read and exit reached!','ふたつの かんさつと でぐち、クリア！'],
 crush:['落ちた土塊が通り道をふさいだ。','Falling soil closed the crawler’s path.','おちた つちが みちを ふさいだ。'],
 budget:['観察用の手数を使い切った。','The survey move budget is exhausted.','かんさつの てかずが なくなった。'],
 stranded:['観察路がふさがった。','The survey route is blocked.','かんさつろが ふさがった。'],
 retry:['Aで再挑戦、Bで一覧。','A: retry; B: list.','Aで もういちど、Bで えらぶ。'],
 complete:['8つの観察路をすべてクリア！','All eight survey routes complete!','やっつの かんさつろ、ぜんぶ クリア！'],
 pause:['一時停止。Aで再開、Bで一覧。','Paused. A resumes; B opens the list.','おやすみ。Aで つづき、Bで えらぶ。'],
 time:['時間切れ','Time over','じかんぎれ'],
 loading:['観察路を準備中…','Preparing the survey route…','かんさつろを じゅんびちゅう…'],
 error:['観察路を読み込めなかった','Unable to load the survey route','かんさつろを よみこめなかった'],
 reload:['もう一度読み込む','Reload','もういちど よむ'],back:['戻る','Back','もどる'],
 left:['左へ進む','Move left','ひだり'],right:['右へ進む','Move right','みぎ'],up:['上へ進む','Move up','うえ'],down:['下へ進む','Move down','した'],
 lcd:['土層つなぎの観察路の液晶','Soil Link Survey LCD','どそうつなぎの かんさつろの がめん'],
 source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド']
} as const;
export type SoilDeviceSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:SoilPalette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(score:number)=>void;renderDevice?:(p:SoilDeviceSlots)=>ReactNode;trialSeed?:number};
type Machine={core?:SoilCore;scene:SoilScene;stage:number;open:number;best:number;records:number[];resume:SoilSave|null;freeze:boolean;ended:boolean;last:number;notice:number;noticeUntil:number};
const init=(short:boolean):Machine=>({scene:short?'field':'title',stage:0,open:1,best:0,records:Array(8).fill(0),resume:null,freeze:false,ended:false,last:0,notice:0,noticeUntil:0});
function padMask(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(v=>v?.connected);if(!p)return 0;const b=(i:number)=>p.buttons[i]?.pressed;
 return ((b(14)||(p.axes[0]??0)<-.55)?L:0)|((b(15)||(p.axes[0]??0)>.55)?R:0)|((b(12)||(p.axes[1]??0)<-.55)?U:0)|((b(13)||(p.axes[1]??0)>.55)?D:0)|(b(0)?A:0)|(b(1)?B:0)|(b(9)?MENU:0);
}
export function SoilLinkSurvey({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,hostTimedOut:timedOut=false,untimedTrial=false,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd,hostTimedOut=timedOut&&!untimedTrial;
 const root=useRef<HTMLElement>(null),screen=useRef<HTMLCanvasElement>(null),machine=useRef<Machine>(init(short));
 const current=useRef({paused,hostTimedOut,hostOwnsDeadline:hostOwnsDeadline||untimedTrial,onPlayable,onTrialEnd,onScore});
 current.current={paused,hostTimedOut,hostOwnsDeadline:hostOwnsDeadline||untimedTrial,onPlayable,onTrialEnd,onScore};
 const input=useRef({keys:new Map<string,number>(),touch:new Map<number,number>(),queue:0,pad:0,released:false,pointerAt:-1000});
 const [status,setStatus]=useState<'wait'|'ok'|'error'>('wait'),[attempt,setAttempt]=useState(0),[revision,refresh]=useState(0);
 const discovered=useRef(false);
 const redraw=()=>refresh(v=>v+1),v=machine.current;
 const canAct=()=>!!machine.current.core&&!current.current.paused&&!current.current.hostTimedOut&&!document.hidden;
 function clearInput(){const i=input.current;i.keys.clear();i.touch.clear();i.queue=0;i.pad=0;i.released=false;}
 function persist(m:Machine){try{localStorage.setItem(SAVE,JSON.stringify({v:1,open:m.open,best:m.best,records:m.records,resume:m.resume}));}catch{}}
 function begin(){const m=machine.current;if(!m.core)return;m.scene='field';m.freeze=false;m.ended=false;m.notice=m.noticeUntil=0;m.core.soil_begin(m.stage,+short,+current.current.hostOwnsDeadline);
  if(!short&&m.resume?.stage===m.stage&&!restoreSoil(m.core,m.resume,m.stage)){m.resume=null;persist(m);}m.last=performance.now();clearInput();redraw();}
 function inputEdge(edge:number){
  const m=machine.current,c=m.core;if(!c||!canAct()||!edge||short&&m.ended)return;
  if(m.scene==='title'){if(edge&A){m.stage=m.resume?.stage??m.open-1;m.scene='levels';}else if(edge&B)m.scene='guide';redraw();return;}
  if(m.scene==='guide'){if(edge&A){m.stage=m.resume?.stage??m.open-1;m.scene='levels';redraw();}else if(edge&B){m.scene='title';redraw();}return;}
  if(m.scene==='levels'){
   if(edge&(L|U))m.stage=Math.max(0,m.stage-1);else if(edge&(R|D))m.stage=Math.min(m.open-1,m.stage+1);
   else if(edge&A){begin();return;}else if(edge&B)m.scene='guide';redraw();return;
  }
  if(m.scene==='complete'){if(edge&(A|B)){m.stage=m.resume?.stage??m.open-1;m.scene='levels';redraw();}return;}
  const phase=c.soil_get(0);
  if(!short&&!phase&&edge&MENU){m.freeze=!m.freeze;m.last=performance.now();clearInput();redraw();return;}
  if(m.freeze){if(edge&A){m.freeze=false;m.last=performance.now();clearInput();redraw();}else if(edge&B){m.scene='levels';m.freeze=false;clearInput();redraw();}return;}
  if(phase){
   if(short)return;if(edge&B){m.scene='levels';clearInput();redraw();return;}
   if(edge&A){if(phase===1&&m.stage===7){m.scene='complete';clearInput();redraw();}else{if(phase===1)m.stage++;begin();}}return;
  }
  if(edge&63)input.current.queue=edge&63; // only one buffered action during the falling animation
 }
 function step(now:number){
  const m=machine.current,c=m.core,settings=current.current;
  if(!c||!canAct()||m.freeze||m.scene!=='field'||m.ended||c.soil_get(0)){m.last=now;return;}
  if(now-m.last<BEAT)return;m.last=now;
  const i=input.current,held=[...i.keys.values(),...i.touch.values()].reduce((a,b)=>a|b,i.pad)&15;
  const inMotion=!!c.soil_get(6),mask=inMotion?0:i.queue||held;if(!inMotion)i.queue=0;
  const previous=c.soil_get(39),outcome=c.soil_tick(mask),event=c.soil_get(25),ticks=c.soil_get(1);
  if(event===9||event===1||event===2||event===3||event===4||event===5){m.notice=event===5&&c.soil_get(39)>previous?10:event;m.noticeUntil=ticks+5;}else if(ticks>=m.noticeUntil)m.notice=0;
  if(short&&!discovered.current&&c.soil_get(31)){discovered.current=true;settings.onPlayable?.();}
  if(!short&&!outcome&&event===5){const s=checkpointSoil(readSoil(c));if(s){m.resume=s;persist(m);}}
  redraw();if(!outcome)return;
  clearInput();if(short){m.ended=true;if(outcome===1)settings.onScore?.(c.soil_get(32));settings.onTrialEnd?.(outcome===1);}
  else{
   if(m.resume?.stage===m.stage)m.resume=null;
   if(outcome===1){m.open=Math.max(m.open,Math.min(8,m.stage+2));m.best=Math.max(m.best,c.soil_get(32));const steps=c.soil_get(9);m.records[m.stage]=m.records[m.stage]?Math.min(m.records[m.stage],steps):steps;settings.onScore?.(c.soil_get(32));}
   persist(m);
  }
 }
 const actionRef=useRef(inputEdge);actionRef.current=inputEdge;const stepRef=useRef(step);stepRef.current=step;
 useEffect(()=>{
  const abort=new AbortController();let raf=0;machine.current=init(short);setStatus('wait');clearInput();discovered.current=false;
  const quiesce=()=>{clearInput();machine.current.last=performance.now();};
  window.addEventListener('blur',quiesce);document.addEventListener('visibilitychange',quiesce);
  void openSoil(coreUrl??asset+'core.wasm',abort.signal).then(c=>{
   if(abort.signal.aborted)return;const m=machine.current;m.core=c;m.last=performance.now();
   if(short)c.soil_begin(0,1,+current.current.hostOwnsDeadline);
   else try{const s=JSON.parse(localStorage.getItem(SAVE)??'{}');if(s.v===1){if(Number.isInteger(s.open)&&s.open>=1&&s.open<=8)m.open=s.open;if(Number.isInteger(s.best)&&s.best>=0&&s.best<=10000)m.best=s.best;if(Array.isArray(s.records)&&s.records.length===8)m.records=s.records.map((n:unknown)=>typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<=100?n:0);if(s.resume&&Number.isInteger(s.resume.stage)&&s.resume.stage>=0&&s.resume.stage<m.open)m.resume=s.resume;}}catch{}
   setStatus('ok');redraw();if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);
   function poll(now:number){
    if(abort.signal.aborted)return;const i=input.current,q=current.current,p=padMask();
    if(q.paused||q.hostTimedOut||document.hidden){i.released=false;i.pad=0;}
    else{if(!p)i.released=true;if(i.released){const change=p&~i.pad;i.pad=p;if(change)actionRef.current(change);}}
    stepRef.current(now);raf=requestAnimationFrame(poll);
   }raf=requestAnimationFrame(poll);
  }).catch(()=>{if(!abort.signal.aborted)setStatus('error');});
  return()=>{abort.abort();cancelAnimationFrame(raf);machine.current.core=undefined;window.removeEventListener('blur',quiesce);document.removeEventListener('visibilitychange',quiesce);};
 },[coreUrl,short,attempt]);
 useEffect(()=>{if(paused||hostTimedOut){clearInput();machine.current.last=performance.now();}},[paused,hostTimedOut]);
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(k:keyof typeof copy)=>copy[k][lang];
 const state=v.core&&v.scene==='field'?readSoil(v.core):undefined,phase=short&&hostTimedOut?3:state?.phase??0;
 const flowCaption=v.notice===9?'blocked':state?.motion===1?state.lastDetachCount?'cut':'linked':state?.motion===2?'crawler':v.notice===10?'observed':'guide';
 const caption=status==='wait'?'loading':status==='error'?'error':v.scene==='title'?'tagline':v.scene==='guide'?'guide':v.scene==='levels'?'select':v.scene==='complete'?'complete':phase===3?'time':v.freeze?'pause':phase===1?short?'shortwin':'success':phase===2?state?.reason===1?'crush':state?.reason===2?'budget':'stranded':state?.event===2?'fall':flowCaption;
 useLayoutEffect(()=>{if(status!=='ok')return;const c=screen.current?.getContext('2d');if(c)drawSoil(c,v.scene,state,short?8:v.stage,v.open,v.best,v.records,v.resume?.stage??-1,lang,palette,v.freeze,short&&hostTimedOut);},[revision,status,lang,palette,v.scene,v.stage,v.open,v.best,v.freeze,phase,short,hostTimedOut,state?.ticks]);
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
 function button(k:number,label:string){return <button key={k} type="button" data-soil-control={k} className={k===MENU?'arduboy-case-reset':'arduboy-control'} aria-label={label} disabled={status!=='ok'||paused||hostTimedOut||short&&v.ended}
  onPointerDown={e=>pointerStart(e,k)} onPointerUp={pointerEnd} onPointerCancel={pointerEnd} onLostPointerCapture={pointerEnd}
  onClick={e=>{if(!e.detail&&canAct()&&performance.now()-input.current.pointerAt>350)inputEdge(k);}}>{k>=A?label:undefined}</button>;}
 const slots:SoilDeviceSlots={lcd:<canvas ref={screen} width={128} height={64} data-soil-lang={lang} aria-label={t('lcd')}/>,directions:[button(U,t('up')),button(L,t('left')),button(D,t('down')),button(R,t('right'))],actions:[button(A,'A'),button(B,'B')],menu:!embedded&&v.scene==='field'&&!phase?button(MENU,'MENU'):undefined,native:true,compact:embedded};
 const attrs=Object.fromEntries(Object.entries({...state,rock:state?.rock.join(''),earth:state?.earth.join(''),support:state?.support.join(''),predict:state?.predict.join(''),notice:v.notice,scene:v.scene,stage:short?8:v.stage,open:v.open,best:v.best,records:v.records.join(','),resume:v.resume?.stage??-1,pause:+v.freeze,cut:+(short&&hostTimedOut),phase}).map(([key,val])=>['data-soil-'+key.toLowerCase(),String(val)]));
 return <section {...attrs} className="soil-link-survey arduboy-device" aria-label={t('title')} lang={lang===1?'en':'ja'} tabIndex={0} ref={root}
  onKeyDown={e=>keyEvent(e,true)} onKeyUp={e=>keyEvent(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clearInput();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(caption)}{!short&&phase===2?' '+t('retry'):''}</figcaption></figure>
  <span className="soil-reader" aria-live="polite">{t(caption)}</span>
  {status==='error'&&<button type="button" onClick={()=>setAttempt(x=>x+1)}>{t('reload')}</button>}
  {!embedded&&<footer>Renato Grottesi · Onychophora · <a href={asset+'SOURCE.txt'}>{t('source')}</a> · <a href={asset+'COPYING.txt'}>MIT ({lang===1?'reference':'参考'})</a> · <a href={asset+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default SoilLinkSurvey;
