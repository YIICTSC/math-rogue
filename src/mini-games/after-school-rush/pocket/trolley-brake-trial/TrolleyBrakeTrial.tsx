import {useEffect,useLayoutEffect,useRef,useState,type KeyboardEvent,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {openTrolley,readTrolley,type TrolleyCore,type TrolleyPalette,type TrolleyScene} from './trolleyCore';
import {drawTrolley} from './trolleyDraw';
import './trolley-brake-trial.css';
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
// Native fixed units are sampled at twelve real steps per second, leaving natural human time to push, jump and brake.
const TICK_MS=1000/12;
const SAVE='learning-rogue:trolley-brake-trial:v1',base=import.meta.env.BASE_URL+'arcade/trolley-brake-trial/';
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const copy={
 title:['坂道の台車検定','Trolley Brake Trial','さかみちの だいしゃけんてい'],
 purpose:['台車で標本札を拾い、安全な停止区間に止めよう。','Collect the tags and stop in the marked station.','だいしゃで ふだを ひろい、しるしの くかんで とまろう。'],
 guide:['Aで連打発車。走行中はAを押すと加速、Bは押す長さでジャンプが変わる。終点でAを連打して停止区間に止めよう。','Tap A to launch. Hold A to accelerate, hold B for longer jumps. Tap A repeatedly to stop in the marked zone.','Aを れんだで しゅっぱつ。はしるとき Aを おすと はやく、Bを ながく おすと おおきく とぶ。おわりは Aれんだで とまろう。'],
 choose:['十字でコース、Aで開始、Bで遊び方。','D-pad chooses a course, A starts, B opens the guide.','じゅうじで コース、Aで はじめる、Bで あそびかた。'],
 help:['2枚の札を取り、すべての間隔を飛び越えて、指定区間で速度を0にしよう。早止まりも行き過ぎも失敗。','Collect both tags, cross all gaps, then reach zero speed inside the stop zone. Too early or too far is a loss.','ふだを 2まい ひろい、すきまを とびこえ、しるしの ところで とまろう。はやすぎも いきすぎも しっぱい。'],
 launch:['A連打で発車。最初の速度を作ろう！','Tap A repeatedly to build launch speed.','Aを れんだして しゅっぱつ！'],
 ride:['A長押しで加速、Bで跳ぶ。押す長さでジャンプの高さが変わる。','Hold A for speed. Tap or hold B to change jump height.','Aで はやく、Bで ジャンプ。Bを ながく おすと たかく とぶ。'],
 brake:['斜線の停止区間へ。A連打でブレーキ、速度0で止まろう！','Tap A to brake; stop at zero speed in the striped zone.','しましまの ところへ。Aれんだで ブレーキ、しっかり とまろう！'],
 win:['停止成功！ Aで次へ、Bでコース一覧。','Safe stop! A: next; B: course list.','とまれた！ Aで つぎ、Bで コース。'],
 shortwin:['標本札を集め、安全に停止した！','Tags collected and safely stopped!','ふだを ひろい、ぶじに とまれた！'],
 fall:['すき間への落下。','Fell through a gap.','すきまに おちた。'],
 over:['停止区間を通り過ぎた。','Overshot the stop zone.','とまる ところを とおりすぎた。'],
 early:['停止区間の手前で止まった。','Stopped before the stop zone.','とまる ところの まえで とまった。'],
 missed:['標本札または通過目標が不足。','A tag or gap is missing.','ふだか すきまの もくひょうが たりない。'],
 retry:['Aでもう一度、Bでコース一覧。','A: retry; B: course list.','Aで もういちど、Bで コース。'],
 pause:['一時停止。Aで再開、Bでコース一覧。','Paused. A: resume; B: course list.','おやすみ。Aで つづき、Bで コース。'],
 all:['全8コース達成！','All eight courses complete!','8つの コースを ぜんぶ クリア！'],
 time:['時間切れ','Time over','じかんぎれ'],
 wait:['台車を準備中…','Preparing trolley…','だいしゃを じゅんびちゅう…'],
 error:['台車を読み込めなかった','Could not load trolley','だいしゃを よみこめなかった'],
 reload:['再読み込み','Reload','もういちど よむ'],back:['戻る','Back','もどる'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],
 lcd:['台車検定の液晶','Trolley Brake Trial LCD','だいしゃけんていの がめん'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],reference:['参考','reference','さんこう'],menu:['MENU','MENU','MENU'],
 speed:['速度','Speed','はやさ'],tags:['札','Tags','ふだ']
} as const;
export type TrolleyDeviceSlots={lcd:ReactNode;directions:readonly [ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:TrolleyPalette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;trialVariant?:number;trialSeed?:number;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(p:TrolleyDeviceSlots)=>ReactNode};
type Machine={core?:TrolleyCore;scene:TrolleyScene;stage:number;open:number;best:number;stars:number[];scores:number[];times:number[];pause:boolean;ended:boolean;qualified:boolean};
const initial=(short:boolean):Machine=>({scene:short?'field':'title',stage:0,open:1,best:0,stars:Array(8).fill(0),scores:Array(8).fill(0),times:Array(8).fill(0),pause:false,ended:false,qualified:false});
const count=(v:unknown,max:number):v is number=>Number.isInteger(v)&&Number(v)>=0&&Number(v)<=max;
function loadRecord(v:Machine){
 try{const s=JSON.parse(localStorage.getItem(SAVE)??'{}');
  if(count(s.open,8)&&s.open>=1&&count(s.best,3000)&&Array.isArray(s.stars)&&s.stars.length===8&&s.stars.every((n:unknown)=>count(n,3))&&Array.isArray(s.scores)&&s.scores.length===8&&s.scores.every((n:unknown)=>count(n,3000))&&Array.isArray(s.times)&&s.times.length===8&&s.times.every((n:unknown)=>count(n,1000000))&&s.scores.slice(0,s.open-1).every((n:number)=>n>0)&&s.scores.every((n:number,i:number)=>(n>0)===(s.stars[i]>0)&&(s.times[i]>0)===(n>0))&&s.best===Math.max(...s.scores)&&s.scores.slice(s.open).every((n:number)=>n===0)){
   v.open=s.open;v.best=s.best;v.stars=s.stars.slice();v.scores=s.scores.slice();v.times=s.times.slice();
  }
 }catch{}
}
function gamepad(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;const down=(i:number)=>p.buttons[i]?.pressed;
 return ((down(14)||(p.axes[0]??0)<-.55)?L:0)|((down(15)||(p.axes[0]??0)>.55)?R:0)|((down(12)||(p.axes[1]??0)<-.55)?U:0)|((down(13)||(p.axes[1]??0)>.55)?D:0)|(down(0)?A:0)|(down(1)?B:0)|(down(9)?MENU:0);
}
export function TrolleyBrakeTrial({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostTimedOut=false,untimedTrial=false,trialVariant,trialSeed,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd,variant=(trialVariant??trialSeed??0)&7,cut=short&&hostTimedOut&&!untimedTrial;
 const root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),machine=useRef<Machine>(initial(short)),nowProps=useRef({paused,cut,onPlayable,onTrialEnd,onScore});
 nowProps.current={paused,cut,onPlayable,onTrialEnd,onScore};
 const inputs=useRef({keys:new Map<string,number>(),touch:new Map<number,number>(),queue:[] as number[],pad:0,blockPad:true,lastPointer:-1000});
 const [status,setStatus]=useState<'wait'|'ok'|'error'>('wait'),[attempt,setAttempt]=useState(0),[revision,refresh]=useState(0);
 const redraw=()=>refresh(n=>n+1),m=machine.current;
 const canAct=()=>!!machine.current.core&&!nowProps.current.paused&&!nowProps.current.cut&&!document.hidden;
 function clear(){const i=inputs.current;i.keys.clear();i.touch.clear();i.queue.length=0;i.pad=0;i.blockPad=true;}
 function begin(){
  const v=machine.current;if(!v.core)return;v.scene='field';v.pause=false;v.ended=false;v.qualified=false;v.core.trolley_begin(v.stage,+short,variant);clear();redraw();
 }
 function action(edge:number){
  const v=machine.current,c=v.core;if(!c||!canAct()||!edge||short&&v.ended)return;
  if(v.scene==='title'){if(edge===A){v.stage=v.open-1;v.scene='levels';}else if(edge===B)v.scene='info';redraw();return;}
  if(v.scene==='info'){if(edge===A){v.stage=v.open-1;v.scene='levels';}else if(edge===B)v.scene='title';redraw();return;}
  if(v.scene==='levels'){if(edge===L||edge===U)v.stage=Math.max(0,v.stage-1);else if(edge===R||edge===D)v.stage=Math.min(v.open-1,v.stage+1);else if(edge===A){begin();return;}else if(edge===B)v.scene='info';redraw();return;}
  if(v.scene==='complete'){if(edge===A||edge===B){v.stage=v.open-1;v.scene='levels';redraw();}return;}
  const phase=c.trolley_get(0);
  if(!embedded&&phase<3&&edge===MENU){v.pause=!v.pause;clear();redraw();return;}
  if(v.pause){if(edge===A){v.pause=false;clear();redraw();}else if(edge===B){v.scene='levels';v.pause=false;clear();redraw();}return;}
  if(phase>=3){if(!short&&edge===B){v.scene='levels';clear();redraw();}else if(!short&&edge===A){if(phase===3&&v.stage===7){v.scene='complete';redraw();}else{if(phase===3)v.stage++;begin();}}return;}
  if((edge===A||edge===B)&&inputs.current.queue.length<8)inputs.current.queue.push(edge);
 }
 const actionRef=useRef(action);actionRef.current=action;
 function step(){
  const v=machine.current,c=v.core,o=nowProps.current;if(!c||v.scene!=='field'||v.pause||v.ended||!canAct())return false;
  if(c.trolley_get(0)>=3)return false;
  const i=inputs.current;
  let held=i.blockPad?0:i.pad;
  for(const k of i.keys.values())held|=k;for(const k of i.touch.values())held|=k;
  held&=A|B;
  // A real tap between two animation frames is still sampled once. Do not turn a held button into repeated presses.
  let queued=0;const previous=c.trolley_get(31);
  i.queue=i.queue.filter(k=>{
   // Retain separate real taps arriving between frames. A previous sampled high needs a sampled release before the next rising edge.
   if(queued&k)return true;if(previous&k){held&=~k;return true;}queued|=k;return false;
  });
  const before=c.trolley_get(3),result=c.trolley_tick(held|queued);
  if(short&&!v.qualified&&c.trolley_get(19)){v.qualified=true;o.onPlayable?.();}
  if(result>=3){
   v.ended=true;clear();
   if(short){if(result===3)o.onScore?.(c.trolley_get(17));o.onTrialEnd?.(result===3);}
   else if(result===3){
    const score=c.trolley_get(17),stars=c.trolley_get(18),time=c.trolley_get(3);
    v.open=Math.max(v.open,Math.min(8,v.stage+2));v.stars[v.stage]=Math.max(v.stars[v.stage],stars);if(score>=v.scores[v.stage]){v.scores[v.stage]=score;v.times[v.stage]=time;}v.best=Math.max(v.best,score);
    try{localStorage.setItem(SAVE,JSON.stringify({open:v.open,best:v.best,stars:v.stars,scores:v.scores,times:v.times}));}catch{}
    o.onScore?.(score);
   }
  }
  return before!==c.trolley_get(3)||result>=3;
 }
 const stepRef=useRef(step);stepRef.current=step;
 useEffect(()=>{
  const abort=new AbortController();let frame=0,last=-1,acc=0;machine.current=initial(short);setStatus('wait');clear();
  const blur=()=>{clear();last=-1;acc=0;};window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  void openTrolley(coreUrl??base+'core.wasm',abort.signal).then(core=>{
   if(abort.signal.aborted)return;const v=machine.current;v.core=core;if(short)core.trolley_begin(0,1,variant);else loadRecord(v);
   setStatus('ok');redraw();if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);
   function poll(time:number){
    if(abort.signal.aborted)return;const i=inputs.current,o=nowProps.current,pad=gamepad();
    if(o.paused||o.cut||document.hidden){clear();acc=0;last=time;}
    else {
     if(!pad)i.blockPad=false;
     if(!i.blockPad){const mask=pad&~i.pad;i.pad=pad;for(const k of [MENU,A,B,U,L,D,R])if(mask&k){actionRef.current(k);break;}}
     if(last<0)last=time;acc+=Math.min(100,Math.max(0,time-last));last=time;
     let changed=false,maxTicks=2;while(acc+0.01>=TICK_MS&&maxTicks-->0){acc-=TICK_MS;changed=stepRef.current()||changed;if(machine.current.ended)break;}
     if(machine.current.ended)acc=0;if(changed)redraw();
    }
    frame=requestAnimationFrame(poll);
   }
   // Start the physical clock when the core becomes ready; do not discard the first RAF interval on a cold launch.
   last=performance.now();frame=requestAnimationFrame(poll);
  }).catch(()=>{if(!abort.signal.aborted)setStatus('error');});
  return()=>{abort.abort();cancelAnimationFrame(frame);machine.current.core=undefined;window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',blur);};
 },[coreUrl,short,variant,attempt]);
 useEffect(()=>{if(paused||cut)clear();},[paused,cut]);
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(k:keyof typeof copy)=>copy[k][lang];
 const state=m.core&&m.scene==='field'?readTrolley(m.core):undefined,phase=cut?5:state?.phase??0;
 const loss=state?.reason===1?'fall':state?.reason===2?'over':state?.reason===3?'early':'missed';
 const caption=status==='wait'?'wait':status==='error'?'error':m.scene==='title'?'purpose':m.scene==='info'?'guide':m.scene==='levels'?'choose':m.scene==='complete'?'all':cut?'time':m.pause?'pause':phase===3?(short?'shortwin':'win'):phase===4?loss:phase===2?'brake':phase===1?'ride':'launch';
 useLayoutEffect(()=>{
  if(status!=='ok')return;const context=lcd.current?.getContext('2d');if(!context)return;
  drawTrolley(context,m.scene,state,short?8:m.stage,m.open,m.best,m.stars,lang,palette,m.pause,cut);
 },[revision,status,palette,lang,cut,short,m.scene,m.stage,m.open,m.best,m.pause]);
 function keyboard(e:KeyboardEvent<HTMLElement>,down:boolean){
  const k=keys[e.key.length===1?e.key.toLowerCase():e.key];if(!k||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||embedded&&k===MENU||((e.key===' '||e.key==='Enter')&&e.target instanceof HTMLButtonElement))return;
  e.preventDefault();const i=inputs.current;if(!down){i.keys.delete(e.code);return;}
  if(e.repeat||i.keys.has(e.code)||!canAct())return;i.keys.set(e.code,k);action(k);
 }
 function pointer(e:ReactPointerEvent<HTMLButtonElement>,k:number){
  if(!canAct()||e.button!==0)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);const i=inputs.current;if(i.touch.has(e.pointerId))return;
  i.touch.set(e.pointerId,k);i.lastPointer=performance.now();root.current?.focus({preventScroll:true});action(k);
 }
 function lift(e:ReactPointerEvent<HTMLButtonElement>){inputs.current.touch.delete(e.pointerId);inputs.current.lastPointer=performance.now();}
 const btn=(k:number,label:string)=><button key={k} type="button" data-trolley-control={k} className={k===MENU?'arduboy-case-reset':'arduboy-control'} aria-label={label} disabled={status!=='ok'||paused||cut} onPointerDown={e=>pointer(e,k)} onPointerUp={lift} onPointerCancel={lift} onLostPointerCapture={lift}
 onClick={e=>{if(!e.detail&&canAct()&&performance.now()-inputs.current.lastPointer>350)action(k);}}>{k>=A?label:undefined}</button>;
 const slots:TrolleyDeviceSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t('lcd')} data-trolley-lang={lang}/>,directions:[btn(U,t('up')),btn(L,t('left')),btn(D,t('down')),btn(R,t('right'))],actions:[btn(A,'A'),btn(B,'B')],menu:!embedded&&m.scene==='field'&&phase<3?btn(MENU,t('menu')):undefined,native:true,compact:embedded};
 const attrs=Object.fromEntries(Object.entries({...state,scene:m.scene,stage:short?8:m.stage,open:m.open,best:m.best,recordstars:m.stars.join(','),scores:m.scores.join(','),times:m.times.join(','),pause:+m.pause,cut:+cut,qualified:+m.qualified,phase}).map(([k,v])=>['data-trolley-'+k.toLowerCase(),String(v)]));
 return <section {...attrs} className="trolley-brake-trial arduboy-device" ref={root} tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')} onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clear();}}>
 {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1></header>}
 <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(caption)}{!short&&phase===4?' '+t('retry'):''}</figcaption></figure>
 <span className="trolley-reader">{t(caption)}{state?' '+t('speed')+' '+state.v+'　'+t('tags')+' '+((state.token&1)+((state.token>>1)&1))+'/2':''}</span>
 <span className="trolley-reader" aria-live="polite">{phase>=3?t(caption):''}</span>
 {status==='error'&&<button type="button" onClick={()=>setAttempt(n=>n+1)}>{t('reload')}</button>}
 {!embedded&&<footer>Jay Chugstein · Minecart Mayhem · <a href={base+'SOURCE.txt'}>{t('source')}</a> · <a href={base+'COPYING.txt'}>MIT ({t('reference')})</a> · <a href={base+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default TrolleyBrakeTrial;
