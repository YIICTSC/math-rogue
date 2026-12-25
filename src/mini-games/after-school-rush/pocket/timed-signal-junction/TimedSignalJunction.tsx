import {useEffect,useLayoutEffect,useRef,useState,type KeyboardEvent,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {openSignal,readSignal,type SignalCore,type SignalPalette,type SignalScene} from './signalCore';
import {drawSignal} from './signalDraw';
import './timed-signal-junction.css';

const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64,BEAT=160;
const SAVE='learning-rogue:timed-signal-junction:v1',asset=import.meta.env.BASE_URL+'arcade/timed-signal-junction/';
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const copy={
 title:['時差信号の分岐室','Timed Signal Junction','じさ しんごうの ぶんきしつ'],
 tagline:['信号の道筋と時間差を調整し、指定順に届けよう。','Route and delay the signals to deliver them in order.','みちと じかんを あわせて、とどけよう。'],
 select:['十字で実験室を選ぶ。Aで開始、Bで説明。','D-pad chooses a junction. A starts, B opens guide.','じゅうじで へやを えらぶ。Aで はじめる、Bで せつめい。'],
 guide:['十字でマス選択。Aで直進・左折・右折、数字マスは待つ拍数を変更。Bで送信。分岐で門を開き、A・Bを指定順と時間差で届けよう。B@はBの開始拍。送信中も変更可。','D-pad selects a cell. A cycles straight/left/right or delay beats. B sends. Split a signal to open the gate, then deliver A and B in the displayed order and time gap. B@ marks when B starts. Edit even while signals travel.','じゅうじで えらぶ。Aで みちや まつ はくを かえる。Bで おくる。ぶんきで もんを あけ、じゅんばんと じさを あわせる。'],
 turn:['Aで直進→左折→右折。光は入ってきた方向から曲がる。Bで送信。','A: straight → left → right relative to incoming travel. B sends.','Aで まっすぐ・ひだり・みぎ。すすむ むきから まがる。Bで おくる。'],
 delay:['Aでこのマスの待ち時間を調整。Bで送信。受信順と時差を合わせよう。','A changes the wait beats here. B sends; match the order and gap.','Aで まつ はくを かえる。Bで おくる。じゅんばんと じさを あわせる。'],
 send:['送信中。信号を見て十字とAで経路を変えられる。','In transit. D-pad and A can still change upcoming cells.','おくって いるよ。じゅうじと Aで みちを かえられる。'],
 route:['信号が場外へ出たか届かなかった。残り試行を使って経路を直そう。','Signal did not arrive; edit the route and try again.','しんごうが とどかなかった。みちを なおそう。'],
 gate:['門が閉じていた。分岐の待ち時間を合わせよう。','The gate was closed. Adjust the branch delay.','もんが しまっていた。ぶんきの まつ はくを あわせよう。'],
 order:['受信の順番か時間差が違った。B側の待ち時間を合わせよう。','Wrong receiver order or gap. Adjust the second signal delay.','じゅんばんか じさが ちがった。まつ はくを あわせよう。'],
 overlap:['信号が重なり過ぎた。経路を変えよう。','Signals collided or overflowed. Change the route.','しんごうが かさなった。みちを かえよう。'],
 kind:['違う受信先に到着したか必要な分岐が未成立。','Wrong destination or required branch not completed.','とどける さきか ぶんきが ちがった。'],
 success:['指定順に受信！ Aで次の実験室、Bで一覧。','Signals delivered! A: next junction; B: list.','しんごう とうちゃく！ Aで つぎ、Bで えらぶ。'],
 shortwin:['分岐・門・二つの受信に成功！','Split, gate, and both deliveries complete!','ぶんき、もん、ふたつの しんごう クリア！'],
 lost:['試行回数がなくなった。','No test attempts remain.','しこうが なくなった。'],
 retry:['Aで再挑戦、Bで一覧。','A: retry; B: list.','Aで もういちど、Bで えらぶ。'],
 complete:['8つの分岐室をすべて実験完了！','All eight junctions complete!','8つの へや ぜんぶ クリア！'],
 pause:['一時停止。Aで再開、Bで一覧。','Paused. A to resume; B for list.','おやすみ。Aで つづき、Bで えらぶ。'],
 time:['時間切れ','Time over','じかんぎれ'],
 loading:['信号室を準備中…','Preparing the junction…','へやを じゅんびちゅう…'],
 error:['信号室を読み込めなかった','Unable to load the junction','へやを よみこめなかった'],
 reload:['もう一度読み込む','Reload','もういちど よむ'],
 back:['戻る','Back','もどる'],
 left:['左のマス','Select left','ひだり'],right:['右のマス','Select right','みぎ'],up:['上のマス','Select above','うえ'],down:['下のマス','Select below','した'],
 lcd:['時差信号の分岐室の液晶','Timed signal junction LCD','じさ しんごう がめん'],
 source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド']
} as const;
export type SignalDeviceSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:SignalPalette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(score:number)=>void;renderDevice?:(p:SignalDeviceSlots)=>ReactNode};
type Machine={core?:SignalCore;scene:SignalScene;stage:number;open:number;best:number;freeze:boolean;ended:boolean;last:number;notice:number;noticeUntil:number};
const init=(short:boolean):Machine=>({scene:short?'field':'title',stage:0,open:1,best:0,freeze:false,ended:false,last:0,notice:0,noticeUntil:0});
function padMask(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(v=>v?.connected);if(!p)return 0;const b=(i:number)=>p.buttons[i]?.pressed;
 return ((b(14)||(p.axes[0]??0)<-.55)?L:0)|((b(15)||(p.axes[0]??0)>.55)?R:0)|((b(12)||(p.axes[1]??0)<-.55)?U:0)|((b(13)||(p.axes[1]??0)>.55)?D:0)|(b(0)?A:0)|(b(1)?B:0)|(b(9)?MENU:0);
}
export function TimedSignalJunction({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,hostTimedOut:timedOut=false,untimedTrial=false,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd,hostTimedOut=timedOut&&!untimedTrial;
 const root=useRef<HTMLElement>(null),screen=useRef<HTMLCanvasElement>(null),machine=useRef<Machine>(init(short));
 const current=useRef({paused,hostTimedOut,hostOwnsDeadline:hostOwnsDeadline||untimedTrial,onPlayable,onTrialEnd,onScore});
 current.current={paused,hostTimedOut,hostOwnsDeadline:hostOwnsDeadline||untimedTrial,onPlayable,onTrialEnd,onScore};
 const input=useRef({keys:new Map<string,number>(),touch:new Map<number,number>(),queue:[] as number[],pad:0,released:false,pointerAt:-1000});
 const [status,setStatus]=useState<'wait'|'ok'|'error'>('wait'),[attempt,setAttempt]=useState(0),[revision,refresh]=useState(0);
 const discovered=useRef(false);
 const redraw=()=>refresh(v=>v+1),v=machine.current;
 const canAct=()=>!!machine.current.core&&!current.current.paused&&!current.current.hostTimedOut&&!document.hidden;
 function clearInput(){const i=input.current;i.keys.clear();i.touch.clear();i.queue.length=0;i.pad=0;i.released=false;}
 function begin(){const m=machine.current;if(!m.core)return;m.scene='field';m.freeze=false;m.ended=false;m.notice=m.noticeUntil=0;m.core.signal_begin(m.stage,+short,+current.current.hostOwnsDeadline);m.last=performance.now();clearInput();redraw();}
 function inputEdge(edge:number){
  const m=machine.current,c=m.core;if(!c||!canAct()||!edge||short&&m.ended)return;
  if(m.scene==='title'){if(edge&A){m.stage=m.open-1;m.scene='levels';}else if(edge&B)m.scene='guide';redraw();return;}
  if(m.scene==='guide'){if(edge&A){m.stage=m.open-1;m.scene='levels';redraw();}else if(edge&B){m.stage=0;begin();}return;}
  if(m.scene==='levels'){
   if(edge&(L|U))m.stage=Math.max(0,m.stage-1);else if(edge&(R|D))m.stage=Math.min(m.open-1,m.stage+1);
   else if(edge&A){begin();return;}else if(edge&B)m.scene='guide';redraw();return;
  }
  if(m.scene==='complete'){if(edge&(A|B)){m.stage=m.open-1;m.scene='levels';redraw();}return;}
  const phase=c.signal_get(0);
  if(!short&&!phase&&edge&MENU){m.freeze=!m.freeze;m.last=performance.now();clearInput();redraw();return;}
  if(m.freeze){if(edge&A){m.freeze=false;m.last=performance.now();clearInput();redraw();}else if(edge&B){m.scene='levels';m.freeze=false;clearInput();redraw();}return;}
  if(phase){
   if(short)return;if(edge&B){m.scene='levels';clearInput();redraw();return;}
   if(edge&A){if(phase===1&&m.stage===7){m.scene='complete';clearInput();redraw();}else{if(phase===1)m.stage++;begin();}}return;
  }
  if(input.current.queue.length<10)input.current.queue.push(edge&63);
 }
 function step(now:number){
  const m=machine.current,c=m.core,settings=current.current;
  if(!c||!canAct()||m.freeze||m.scene!=='field'||m.ended||c.signal_get(0)){m.last=now;return;}
  if(now-m.last<BEAT)return;m.last=now;
  const i=input.current,held=[...i.keys.values(),...i.touch.values()].reduce((a,b)=>a|b,i.pad)&15;
  const mask=(i.queue.shift()??0)|held;
  const outcome=c.signal_tick(mask),event=c.signal_get(30),ticks=c.signal_get(1);
  if(event){m.notice=event;m.noticeUntil=ticks+9;}else if(ticks>=m.noticeUntil)m.notice=0;
  if(short&&!discovered.current&&c.signal_get(26)){discovered.current=true;settings.onPlayable?.();}
  redraw();if(!outcome)return;
  clearInput();if(short){m.ended=true;if(outcome===1)settings.onScore?.(c.signal_get(27));settings.onTrialEnd?.(outcome===1);}
  else if(outcome===1){
   m.open=Math.max(m.open,Math.min(8,m.stage+2));m.best=Math.max(m.best,c.signal_get(27));
   try{localStorage.setItem(SAVE,JSON.stringify({open:m.open,best:m.best}));}catch{}
   settings.onScore?.(c.signal_get(27));
  }
 }
 const actionRef=useRef(inputEdge);actionRef.current=inputEdge;const stepRef=useRef(step);stepRef.current=step;
 useEffect(()=>{
  const abort=new AbortController();let raf=0;machine.current=init(short);setStatus('wait');clearInput();discovered.current=false;
  const quiesce=()=>{clearInput();machine.current.last=performance.now();};
  window.addEventListener('blur',quiesce);document.addEventListener('visibilitychange',quiesce);
  void openSignal(coreUrl??asset+'core.wasm',abort.signal).then(c=>{
   if(abort.signal.aborted)return;const m=machine.current;m.core=c;m.last=performance.now();
   if(short)c.signal_begin(0,1,+current.current.hostOwnsDeadline);
   else try{const s=JSON.parse(localStorage.getItem(SAVE)??'{}');if(Number.isInteger(s.open)&&s.open>=1&&s.open<=8)m.open=s.open;if(Number.isInteger(s.best)&&s.best>=0&&s.best<=10000)m.best=s.best;}catch{}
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
 const state=v.core&&v.scene==='field'?readSignal(v.core):undefined,phase=short&&hostTimedOut?3:state?.phase??0;
 const flowCaption=state?.running?'send':state?.reason===1?'route':state?.reason===2?'gate':state?.reason===3?'order':state?.reason===4?'overlap':state?.reason===5?'kind':'guide';
 const caption=status==='wait'?'loading':status==='error'?'error':v.scene==='title'?'tagline':v.scene==='guide'?'guide':v.scene==='levels'?'select':v.scene==='complete'?'complete':phase===3?'time':v.freeze?'pause':phase===1?short?'shortwin':'success':phase===2?'lost':flowCaption;
 useLayoutEffect(()=>{if(status!=='ok')return;const c=screen.current?.getContext('2d');if(c)drawSignal(c,v.scene,state,short?8:v.stage,v.open,v.best,lang,palette,v.freeze,short&&hostTimedOut,v.notice);},[revision,status,lang,palette,v.scene,v.stage,v.open,v.best,v.freeze,phase,short,hostTimedOut,state?.ticks]);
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
 function button(k:number,label:string){return <button key={k} type="button" data-signal-control={k} className={k===MENU?'arduboy-case-reset':'arduboy-control'} aria-label={label} disabled={status!=='ok'||paused||hostTimedOut}
  onPointerDown={e=>pointerStart(e,k)} onPointerUp={pointerEnd} onPointerCancel={pointerEnd} onLostPointerCapture={pointerEnd}
  onClick={e=>{if(!e.detail&&canAct()&&performance.now()-input.current.pointerAt>350)inputEdge(k);}}>{k>=A?label:undefined}</button>;}
 const slots:SignalDeviceSlots={lcd:<canvas ref={screen} width={128} height={64} data-signal-lang={lang} aria-label={t('lcd')}/>,directions:[button(U,t('up')),button(L,t('left')),button(D,t('down')),button(R,t('right'))],actions:[button(A,'A'),button(B,'B')],menu:!embedded&&v.scene==='field'&&!phase?button(MENU,'MENU'):undefined,native:true,compact:embedded};
 const attrs=Object.fromEntries(Object.entries({...state,tiles:state?.tiles.join(','),settings:state?.settings.join(','),packets:state?.packets.map(p=>[p.active,p.x,p.y,p.dir,p.tag,p.wait].join(',')).join('|'),notice:v.notice,scene:v.scene,stage:short?8:v.stage,open:v.open,best:v.best,pause:+v.freeze,cut:+(short&&hostTimedOut),phase}).map(([key,val])=>['data-signal-'+key.toLowerCase(),String(val)]));
 return <section {...attrs} className="timed-signal-junction arduboy-device" aria-label={t('title')} lang={lang===1?'en':'ja'} tabIndex={0} ref={root}
  onKeyDown={e=>keyEvent(e,true)} onKeyUp={e=>keyEvent(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clearInput();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(caption)}{!short&&phase===2?' '+t('retry'):''}</figcaption></figure>
  <span className="signal-reader" aria-live="polite">{t(caption)}</span>
  {status==='error'&&<button type="button" onClick={()=>setAttempt(x=>x+1)}>{t('reload')}</button>}
  {!embedded&&<footer>MostlyBuilds · Mostly Logic · <a href={asset+'SOURCE.txt'}>{t('source')}</a> · <a href={asset+'COPYING.txt'}>GPLv3 ({lang===1?'reference':'参考'})</a> · <a href={asset+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default TimedSignalJunction;
