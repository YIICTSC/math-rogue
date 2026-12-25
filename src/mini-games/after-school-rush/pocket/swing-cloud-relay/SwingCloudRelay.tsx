import {useEffect,useLayoutEffect,useRef,useState,type KeyboardEvent,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {openSwing,readSwing,type SwingCore,type SwingPalette,type SwingScene} from './swingCore';
import {drawSwing} from './swingDraw';
import './swing-cloud-relay.css';
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
const SAVE='learning-rogue:swing-cloud-relay:v1',base=import.meta.env.BASE_URL+'arcade/swing-cloud-relay/';
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const copy={
 title:['ゆれる風紋の渡り便','Swing Cloud Relay','ゆれる かぜの わたりびん'],
 purpose:['風に揺れる係留体を渡って、観測便を届けよう。','Swing between drifting wind stations and deliver your survey.','かぜに ゆれる つなぎばを わたって とどけよう。'],
 guide:['振り子が前へ進む瞬間にAで離れよう。次の動く係留輪の内側に実際に届くと再連結。Bで予測案内を切替。','Press A while swinging forward. Ballistic motion must reach the actual moving ring. B toggles the trajectory guide.','まえへ ゆれる とき Aで はなす。うごく わに とどいたら つながる。Bで みちの あんない。'],
 choose:['十字で渡り便コース、Aで開始、Bで遊び方。','D-pad chooses a course, A starts, B opens the guide.','じゅうじで コース、Aで はじめる、Bで あそびかた。'],
 help:['ひもの長さは一定。向きと速さを見て離れ、風に揺れる次の輪へ。案内は現在の運動の予測だけ。','Fixed tether: watch the actual swing direction and speed. The guide predicts motion, never moves you.','ひもの ながさは おなじ。ゆれの むきと はやさを みて はなす。あんないは よそうだけ。'],
 flight:['飛行中。実際に輪に届くまで次の操作は待とう。','In flight. Wait for the physical arrival at the next ring.','とんでいるよ。つぎの わに とどくまで まとう。'],
 win:['渡り便成功！ Aで次へ、Bでコース一覧。','Relay complete! A: next; B: course list.','わたりびん クリア！ Aで つぎ、Bで コース。'],
 shortwin:['観測便を最後の係留体に届けた！','Survey delivered to the final station!','さいごの つなぎばに とどいた！'],
 lose:['係留輪を外してしまった。揺れに合わせて再挑戦！','Missed the ring. Try again with well-timed release.','わに とどかなかった。ゆれに あわせて もういちど！'],
 retry:['Aでもう一度、Bでコース一覧。','A: retry; B: course list.','Aで もういちど、Bで コース。'],
 pause:['一時停止。Aで再開、Bでコース一覧。','Paused. A: resume; B: course list.','おやすみ。Aで つづき、Bで コース。'],
 all:['8つの渡り便を達成！','All eight relays complete!','8つの コースを ぜんぶ クリア！'],
 time:['時間切れ','Time over','じかんぎれ'],
 wait:['渡り便を準備中…','Preparing the swing relay…','わたりびんを じゅんびちゅう…'],
 error:['渡り便を読み込めなかった','Could not load the swing relay','わたりびんを よみこめなかった'],
 reload:['再読み込み','Reload','もういちど よむ'],back:['戻る','Back','もどる'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],
 lcd:['風紋の渡り便の液晶','Swing relay LCD','わたりびんの がめん'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],reference:['参考','reference','さんこう'],originalLicense:['原典ライセンス','Original license','もとの ライセンス'],menu:['MENU','MENU','MENU'],
 transfers:['中継','Transfers','つなぎ'],distance:['距離','Distance','きょり'],guideState:['補助','Guide','あんない']
} as const;
export type SwingDeviceSlots={lcd:ReactNode;directions:readonly [ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:SwingPalette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;trialVariant?:number;trialSeed?:number;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(p:SwingDeviceSlots)=>ReactNode};
type Machine={core?:SwingCore;scene:SwingScene;stage:number;open:number;best:number;stars:number[];scores:number[];distances:number[];pause:boolean;ended:boolean;qualified:boolean};
const initial=(short:boolean):Machine=>({scene:short?'field':'title',stage:0,open:1,best:0,stars:Array(8).fill(0),scores:Array(8).fill(0),distances:Array(8).fill(0),pause:false,ended:false,qualified:false});
const count=(v:unknown,max:number):v is number=>Number.isInteger(v)&&Number(v)>=0&&Number(v)<=max;
function loadRecord(v:Machine){
 try{const x=JSON.parse(localStorage.getItem(SAVE)??'{}');
  if(count(x.open,8)&&x.open>=1&&count(x.best,50000)&&Array.isArray(x.stars)&&x.stars.length===8&&x.stars.every((n:unknown)=>count(n,3))&&Array.isArray(x.scores)&&x.scores.length===8&&x.scores.every((n:unknown)=>count(n,50000))&&Array.isArray(x.distances)&&x.distances.length===8&&x.distances.every((n:unknown)=>count(n,5000))&&x.stars.slice(0,x.open-1).every((n:number)=>n>0)&&x.open===Math.min(8,x.stars.filter((n:number)=>n>0).length+1)&&x.scores.every((n:number,i:number)=>(n>0)===(x.stars[i]>0)&&(x.distances[i]>0)===(n>0))&&x.best===Math.max(...x.scores)&&x.stars.slice(x.open).every((n:number)=>n===0)){
   v.open=x.open;v.best=x.best;v.stars=x.stars.slice();v.scores=x.scores.slice();v.distances=x.distances.slice();
  }
 }catch{}
}
function gamepad(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;const down=(i:number)=>p.buttons[i]?.pressed;
 return ((down(14)||(p.axes[0]??0)<-.55)?L:0)|((down(15)||(p.axes[0]??0)>.55)?R:0)|((down(12)||(p.axes[1]??0)<-.55)?U:0)|((down(13)||(p.axes[1]??0)>.55)?D:0)|(down(0)?A:0)|(down(1)?B:0)|(down(9)?MENU:0);
}
export function SwingCloudRelay({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostTimedOut=false,untimedTrial=false,trialVariant,trialSeed,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd,variant=(trialVariant??trialSeed??0)&7,cut=short&&hostTimedOut&&!untimedTrial;
 const root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),machine=useRef<Machine>(initial(short)),nowProps=useRef({paused,cut,onPlayable,onTrialEnd,onScore});
 nowProps.current={paused,cut,onPlayable,onTrialEnd,onScore};
 const inputs=useRef({keys:new Set<string>(),touch:new Set<number>(),queue:[] as number[],pad:0,blockPad:true,lastPointer:-1000});
 const [status,setStatus]=useState<'wait'|'ok'|'error'>('wait'),[attempt,setAttempt]=useState(0),[revision,refresh]=useState(0);
 const redraw=()=>refresh(n=>n+1),m=machine.current;
 const canAct=()=>!!machine.current.core&&!nowProps.current.paused&&!nowProps.current.cut&&!document.hidden;
 function clear(){const i=inputs.current;i.keys.clear();i.touch.clear();i.queue.length=0;i.pad=0;i.blockPad=true;}
 function begin(){
  const v=machine.current;if(!v.core)return;v.scene='field';v.pause=false;v.ended=false;v.core.swing_begin(v.stage,+short,variant);clear();redraw();
 }
 function action(edge:number){
  const v=machine.current,c=v.core;if(!c||!canAct()||!edge||short&&v.ended)return;
  if(v.scene==='title'){if(edge===A){v.stage=v.open-1;v.scene='levels';}else if(edge===B)v.scene='info';redraw();return;}
  if(v.scene==='info'){if(edge===A){v.stage=v.open-1;v.scene='levels';}else if(edge===B)v.scene='title';redraw();return;}
  if(v.scene==='levels'){if(edge===L||edge===U)v.stage=Math.max(0,v.stage-1);else if(edge===R||edge===D)v.stage=Math.min(v.open-1,v.stage+1);else if(edge===A){begin();return;}else if(edge===B)v.scene='info';redraw();return;}
  if(v.scene==='complete'){if(edge===A||edge===B){v.stage=v.open-1;v.scene='levels';redraw();}return;}
  const phase=c.swing_get(0);
  if(!embedded&&phase<2&&edge===MENU){v.pause=!v.pause;clear();redraw();return;}
  if(v.pause){if(edge===A){v.pause=false;clear();redraw();}else if(edge===B){v.scene='levels';v.pause=false;clear();redraw();}return;}
  if(phase>=2){if(!short&&edge===B){v.scene='levels';clear();redraw();}else if(!short&&edge===A){if(phase===2&&v.stage===7){v.scene='complete';redraw();}else{if(phase===2)v.stage++;begin();}}return;}
  // Fixed tether never changes length. A releases only while attached; B toggles the visual guide without physics changes.
  if((edge===A&&phase===0||edge===B)&&inputs.current.queue.length===0)inputs.current.queue.push(edge);
 }
 const actionRef=useRef(action);actionRef.current=action;
 function step(){
  const v=machine.current,c=v.core,o=nowProps.current;if(!c||v.scene!=='field'||v.pause||v.ended||!canAct())return false;
  const phase=c.swing_get(0);if(phase>=2)return false;
  const edge=inputs.current.queue.shift()??0,before=c.swing_get(27);
  const result=c.swing_tick(edge);
  if(short&&!v.qualified&&c.swing_get(27)>before){v.qualified=true;o.onPlayable?.();}
  if(result>=2){
   v.ended=true;clear();
   if(short){if(result===2)o.onScore?.(c.swing_get(29));o.onTrialEnd?.(result===2);}
   else if(result===2){
    const score=c.swing_get(29),stars=c.swing_get(30),distance=c.swing_get(34);
    v.open=Math.max(v.open,Math.min(8,v.stage+2));v.stars[v.stage]=Math.max(v.stars[v.stage],stars);v.scores[v.stage]=Math.max(v.scores[v.stage],score);v.distances[v.stage]=Math.max(v.distances[v.stage],distance);v.best=Math.max(v.best,score);
    try{localStorage.setItem(SAVE,JSON.stringify({open:v.open,best:v.best,stars:v.stars,scores:v.scores,distances:v.distances}));}catch{}
    o.onScore?.(score);
   }
  }
  return true;
 }
 const stepRef=useRef(step);stepRef.current=step;
 useEffect(()=>{
  const abort=new AbortController();let frame=0,last=-1,acc=0;machine.current=initial(short);setStatus('wait');clear();
  const blur=()=>{clear();last=-1;acc=0;};window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  void openSwing(coreUrl??base+'core.wasm',abort.signal).then(core=>{
   if(abort.signal.aborted)return;const v=machine.current;v.core=core;if(short)core.swing_begin(0,1,variant);else loadRecord(v);
   setStatus('ok');redraw();if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);
   function poll(time:number){
    if(abort.signal.aborted)return;const i=inputs.current,o=nowProps.current,pad=gamepad();
    if(o.paused||o.cut||document.hidden){i.pad=0;i.blockPad=true;i.queue.length=0;acc=0;last=time;}
    else {
     if(!pad)i.blockPad=false;
     if(!i.blockPad){const mask=pad&~i.pad;i.pad=pad;for(const k of [MENU,A,B,U,L,D,R])if(mask&k){actionRef.current(k);break;}}
     if(last<0)last=time;acc+=Math.min(100,Math.max(0,time-last));last=time;
     let changed=false,maxTicks=3;while(acc+0.01>=60&&maxTicks-->0){acc-=60;changed=stepRef.current()||changed;if(machine.current.ended)break;}
     if(machine.current.ended)acc=0;if(changed)redraw();
    }
    frame=requestAnimationFrame(poll);
   }
   frame=requestAnimationFrame(poll);
  }).catch(()=>{if(!abort.signal.aborted)setStatus('error');});
  return()=>{abort.abort();cancelAnimationFrame(frame);machine.current.core=undefined;window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',blur);};
 },[coreUrl,short,variant,attempt]);
 useEffect(()=>{if(paused||cut)clear();},[paused,cut]);
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(k:keyof typeof copy)=>copy[k][lang];
 const state=m.core&&m.scene==='field'?readSwing(m.core):undefined,phase=cut?4:state?.phase??0;
 const caption=status==='wait'?'wait':status==='error'?'error':m.scene==='title'?'purpose':m.scene==='info'?'help':m.scene==='levels'?'choose':m.scene==='complete'?'all':cut?'time':m.pause?'pause':phase===2?(short?'shortwin':'win'):phase===3?'lose':phase===1?'flight':'guide';
 useLayoutEffect(()=>{
  if(status!=='ok')return;const context=lcd.current?.getContext('2d');if(!context)return;
  drawSwing(context,m.scene,state,short?8:m.stage,m.open,m.best,m.stars,lang,palette,m.pause,cut);
 },[revision,status,palette,lang,cut,short,m.scene,m.stage,m.open,m.best,m.pause]);
 function keyboard(e:KeyboardEvent<HTMLElement>,down:boolean){
  const k=keys[e.key.length===1?e.key.toLowerCase():e.key];if(!k||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||embedded&&k===MENU||((e.key===' '||e.key==='Enter')&&e.target instanceof HTMLButtonElement))return;
  e.preventDefault();const i=inputs.current;if(!down){i.keys.delete(e.code);return;}
  if(e.repeat||i.keys.has(e.code)||!canAct())return;i.keys.add(e.code);action(k);
 }
 function pointer(e:ReactPointerEvent<HTMLButtonElement>,k:number){
  if(!canAct()||e.button!==0)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);const i=inputs.current;if(i.touch.has(e.pointerId))return;
  i.touch.add(e.pointerId);i.lastPointer=performance.now();root.current?.focus({preventScroll:true});action(k);
 }
 function lift(e:ReactPointerEvent<HTMLButtonElement>){inputs.current.touch.delete(e.pointerId);inputs.current.lastPointer=performance.now();}
 const btn=(k:number,label:string)=><button key={k} type="button" data-swing-control={k} className={k===MENU?'arduboy-case-reset':'arduboy-control'} aria-label={label} disabled={status!=='ok'||paused||cut} onPointerDown={e=>pointer(e,k)} onPointerUp={lift} onPointerCancel={lift} onLostPointerCapture={lift}
 onClick={e=>{if(!e.detail&&canAct()&&performance.now()-inputs.current.lastPointer>350)action(k);}}>{k>=A?label:undefined}</button>;
 const slots:SwingDeviceSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t('lcd')} data-swing-lang={lang}/>,directions:[btn(U,t('up')),btn(L,t('left')),btn(D,t('down')),btn(R,t('right'))],actions:[btn(A,'A'),btn(B,'B')],menu:!embedded&&m.scene==='field'&&phase<2?btn(MENU,t('menu')):undefined,native:true,compact:embedded};
 const attrs=Object.fromEntries(Object.entries({...state,scene:m.scene,stage:short?8:m.stage,open:m.open,best:m.best,recordstars:m.stars.join(','),scores:m.scores.join(','),distances:m.distances.join(','),pause:+m.pause,cut:+cut,qualified:+m.qualified,phase}).map(([k,v])=>['data-swing-'+k.toLowerCase(),String(v)]));
 return <section {...attrs} className="swing-cloud-relay arduboy-device" ref={root} tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')} onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clear();}}>
 {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1></header>}
 <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(caption)}{!short&&phase===3?' '+t('retry'):''}</figcaption></figure>
 <span className="swing-reader">{t(caption)}{state?' '+t('transfers')+' '+state.transfers+'/'+state.goal+'　'+t('distance')+' '+state.distance+'　'+t('guideState')+' '+(state.guide?'ON':'OFF'):''}</span>
 <span className="swing-reader" aria-live="polite">{phase>=2?t(caption):''}</span>
 {status==='error'&&<button type="button" onClick={()=>setAttempt(n=>n+1)}>{t('reload')}</button>}
 {!embedded&&<footer>OBONO / ABA Games · Ball Tour · <a href={base+'SOURCE.txt'}>{t('source')}</a> · <a href={base+'COPYING.txt'}>MIT ({t('reference')})</a> · <a href={base+'ORIGINAL-LICENSE.txt'}>{t('originalLicense')}</a> · <a href={base+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default SwingCloudRelay;
