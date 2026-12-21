import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {usePocketNativeAudio} from '../nativeAudio';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {SUN_FIELDS,SUN_ROOMS,openSun,readSun,type SunCore,type SunPalette} from './sunCore';
import {SunbeamSound} from './sunSfx';
import {drawSun,type SunScene} from './sunDraw';
import './sunbeam-sums.css';

const words={
 title:['ひだまり計算室','Sunbeam Sums','ひだまり けいさんしつ'],
 cover:['Aで計算室を選ぶ。正解すると少し時間が戻るよ。','Press A to choose a room. Correct answers restore a little time.','Aで へやを えらぶ。せいかいで じかんが すこし もどるよ。'],
 choose:['左右で部屋を選び、Aで開始。Bで戻る。','Choose a room with Left/Right. A starts; B goes back.','さゆうで へやを えらぶ。Aで はじめる。Bで もどる。'],
 task:['左右で答えを選びAで決定。正解で時間が戻る。','Choose with Left/Right, then A. Correct answers add time.','さゆうで こたえを えらび、Aで きめる。せいかいで じかんが もどる。'],
 win:['目標の数を正解！ Aで次の部屋、Bで部屋を選ぶ。','Goal reached! A opens the next room; B selects a room.','もくひょうの かずを せいかい！ Aで つぎ、Bで へやを えらぶ。'],
 loss:['時間切れ。Aで部屋を選ぶ、Bでもう一度。','Time is up. A selects a room; B tries again.','じかんぎれ。Aで へやを えらぶ、Bで もういちど。'],
 shortWin:['3問正解！','Three correct answers!','3もん せいかい！'],
 shortLoss:['時間切れ。','Time is up.','じかんぎれ。'],
 pause:['一時停止。Bかメニューで再開。','Paused. B or Menu resumes.','やすみちゅう。Bか メニューで さいかい。'],
 end:['全8部屋クリア！ Aで部屋選択へ。','All eight rooms clear! A returns to the rooms.','8つの へやを クリア！ Aで へやを えらぶ。'],
 loading:['計算室を準備中…','Opening the classroom…','けいさんしつの じゅんびちゅう…'],
 fail:['計算室を開けませんでした。','Could not open the classroom.','けいさんしつを ひらけなかった。'],
 retry:['読み直す','Reload','よみなおす'],
 lcd:['計算式、答えの候補、残り時間','Equation, answers and time remaining','けいさんしき、こたえの こうほ、のこりじかん'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],
 menu:['メニュー','Menu','メニュー'],back:['戻る','Back','もどる'],sound:['ゲーム音','Game sounds','ゲームのおと'],
 source:['出典','Source','しゅってん'],build:['ビルド手順','Build','ビルドの てじゅん'],
 plus:['足す','plus','たす'],minus:['引く','minus','ひく'],times:['掛ける','times','かける'],divide:['割る','divided by','わる'],picked:['選択','Selected','えらんだ こたえ'],
} as const;
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':B,Escape:MENU,p:MENU};
const SAVE='learning-rogue:sunbeam-sums:v1',SOUND=SAVE+':sound';
const asset=(file:string)=>new URL('arcade/sunbeam-sums/'+file,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
export type SunbeamDeviceSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;compact:boolean;native:true;};
type Props={languageMode?:LanguageMode;palette?:SunPalette;embedded?:boolean;paused?:boolean;coreUrl?:string;hostOwnsDeadline?:boolean;untimedTrial?:boolean;hostTimedOut?:boolean;
 getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(win:boolean)=>void;onScore?:(score:number)=>void;onBack?:()=>void;
 renderDevice?:(slots:SunbeamDeviceSlots)=>ReactNode;};
type View={scene:SunScene;stage:number;verdict:number;cut:boolean;q:number;a:number;b:number;op:number;option:number;};
const INITIAL:View={scene:'title',stage:0,verdict:0,cut:false,q:0,a:0,b:0,op:0,option:0};
function gamepad(){
 try{
  const g=Array.from(navigator.getGamepads?.()??[]).find(p=>p?.connected);if(!g)return 0;
  return (g.buttons[14]?.pressed||(g.axes[0]??0)<-.4?L:0)|(g.buttons[15]?.pressed||(g.axes[0]??0)>.4?R:0)|
  (g.buttons[12]?.pressed||(g.axes[1]??0)<-.4?U:0)|(g.buttons[13]?.pressed||(g.axes[1]??0)>.4?D:0)|
  (g.buttons[0]?.pressed?A:0)|(g.buttons[1]?.pressed?B:0)|(g.buttons[9]?.pressed?MENU:0);
 }catch{return 0;}
}
function localSound(){try{return localStorage.getItem(SOUND)!=='0';}catch{return true;}}
export function SunbeamSums({languageMode='JAPANESE',palette='original',embedded=false,paused=false,coreUrl,hostOwnsDeadline=false,untimedTrial=false,hostTimedOut=false,getSfxLevel,onPlayable,onTrialEnd,onScore,onBack,renderDevice}:Props){
 const trial=embedded&&!!onTrialEnd,host=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null);
 const [view,setView]=useState(INITIAL),[loading,setLoading]=useState(true),[error,setError]=useState(false),
  [retry,setRetry]=useState(0),[loud,setLoud]=useState(localSound);
 const options=useRef({languageMode,palette,paused,hostOwnsDeadline,hostTimedOut,getSfxLevel,onPlayable,onTrialEnd,onScore,loud});
 options.current={languageMode,palette,paused,hostOwnsDeadline,hostTimedOut,getSfxLevel,onPlayable,onTrialEnd,onScore,loud};
 const inputs=useRef({keyboard:new Map<string,number>(),touch:new Map<number,number>(),pulse:0});
 const ready=useRef(false),lastTouch=useRef(-500),scope=usePocketNativeAudio(),audio=useRef<SunbeamSound|null>(null);
 const erase=()=>{const q=inputs.current;q.keyboard.clear();q.touch.clear();q.pulse=0;};
 const wake=()=>{
  const cfg=options.current;if(!cfg.loud||cfg.paused||(cfg.getSfxLevel?.()??1)<=0)return;
  audio.current??=new SunbeamSound(scope);audio.current.start();
 };
 useEffect(()=>()=>{audio.current?.close();audio.current=null;},[scope]);
 useEffect(()=>{if(paused||view.cut||!loud)audio.current?.setLevel(0);},[paused,view.cut,loud]);
 useEffect(()=>{
  let raf=0,last=0,carry=0,blockPad=true,prev=0,cut=false,registered=false,done=false,pastNote=0,viewKey='',paintKey='',runs=0;
  let scene:SunScene=trial?'room':'title',stage=0,open=1,best=0;
  const abort=new AbortController();ready.current=false;erase();setLoading(true);setError(false);setView(INITIAL);
  const reset=()=>{erase();prev=carry=last=0;blockPad=true;};
  const visibility=()=>{reset();if(document.hidden)audio.current?.setLevel(0);};
  window.addEventListener('blur',reset);document.addEventListener('visibilitychange',visibility);
  const start=(w:SunCore)=>{scene='room';cut=false;pastNote=0;
   w.sun_begin(stage,trial?(untimedTrial?2:1):0,(Date.now()^(++runs*24917)^(stage*65537))>>>0);erase();
  };
  const step=(w:SunCore,time:number)=>{
   if(abort.signal.aborted)return;
   const cfg=options.current,q=inputs.current,level=!cfg.paused&&!cut&&!document.hidden&&cfg.loud&&(cfg.getSfxLevel?.()??1)>0;
   audio.current?.setLevel(level?1:0);
   if(document.hidden||cfg.paused||cfg.hostTimedOut)reset();
   else if(!done){
    if(last)carry+=Math.min(132,time-last);last=time;
    while(carry>=1000/30){
     carry-=1000/30;
     const p=gamepad();if(!p)blockPad=false;
     const mask=[...q.keyboard.values(),...q.touch.values(),q.pulse,blockPad?0:p].reduce((all,m)=>all|m,0);
     const fresh=(mask&~prev)|q.pulse;prev=mask;q.pulse=0;
     if(scene==='title'){if(fresh&A)scene='library';continue;}
     if(scene==='library'){
      if(fresh&(L|U))stage=Math.max(0,stage-1);
      else if(fresh&(R|D))stage=Math.min(open-1,stage+1);
      else if(fresh&A)start(w);
      else if(fresh&B)scene='title';
      continue;
     }
     if(scene==='finished'){if(fresh&(A|B))scene='library';continue;}
     const current=w.sun_get(0);
     if(!current){
      if(!trial&&(fresh&(MENU|B))){cut=!cut;erase();blockPad=true;if(cut)audio.current?.setLevel(0);continue;}
      if(cut)continue;
      // Vertical keys work as an accessible alternative to the same two directional moves.
      const gameBits=(fresh&~(U|D))|((fresh&U)?L:0)|((fresh&D)?R:0);
      const outcome=w.sun_tick(gameBits&(L|R|A));
      if(pastNote!==w.sun_get(13)){pastNote=w.sun_get(13);if(level)audio.current?.play(w.sun_get(14));}
      if(trial&&w.sun_get(4)>0&&!registered){registered=true;cfg.onPlayable?.();}
      if(outcome){
       const win=outcome===1,score=w.sun_get(16);
       if(trial){done=true;if(win)cfg.onScore?.(score);
        if(win||!cfg.hostOwnsDeadline)cfg.onTrialEnd?.(win);
        break;
       }
       if(win){
        best=Math.max(best,score);open=Math.min(SUN_ROOMS,Math.max(open,stage+2));
        try{localStorage.setItem(SAVE,JSON.stringify({unlocked:open,best}));}catch{/* session progress still applies */}
        cfg.onScore?.(score);
       }
      }
     }else if(current===1){
      if(fresh&A){if(stage===SUN_ROOMS-1)scene='finished';else{stage++;start(w);}}
      else if(fresh&B)scene='library';
     }else if(fresh&A)scene='library';else if(fresh&B)start(w);
    }
   }
   const native=scene==='room'?readSun(w):undefined,v=native?.metrics;
   // The common Rush deadline may end a round while recovered native time remains.
   // Freeze the authentic core and show the host's time verdict on the LCD too.
   const hostCut=trial&&cfg.hostTimedOut,verdict=hostCut?2:(v?.phase??0);
   const painted=hostCut&&native?{...native,metrics:{...native.metrics,phase:2,time:0,feedback:0}}:native;
   const info={scene,stage,verdict,cut,q:v?.question??0,a:v?.a??0,b:v?.b??0,op:v?.op??0,option:native?.answers[v?.choice??0]??0};
   const signature=[scene,stage,verdict,+cut,info.q,info.option].join('/');
   if(signature!==viewKey){viewKey=signature;setView(info);}
   const renderKey=[signature,+hostCut,cfg.palette,cfg.languageMode,v?.time??0,v?.feedback??0,open].join('/');
   if(renderKey!==paintKey){
    paintKey=renderKey;const c=canvas.current?.getContext('2d');if(c)drawSun(c,scene,painted,stage,open,best,cut,cfg.palette,cfg.languageMode!=='ENGLISH',untimedTrial);
    const fields:Record<string,string|number|undefined>={scene,selection:stage,open,cut:+cut,'host-cut':+hostCut,options:native?.answers.join(',')};
    for(const k of SUN_FIELDS)fields[k]=v?.[k];
    for(const [k,value] of Object.entries(fields)){
     const key='data-sun-'+k;
     if(value===undefined)host.current?.removeAttribute(key);
     else if(host.current?.getAttribute(key)!==String(value))host.current?.setAttribute(key,String(value));
    }
   }
   raf=requestAnimationFrame(t=>step(w,t));
  };
  void openSun(coreUrl??asset('core.wasm'),abort.signal).then(w=>{
   if(abort.signal.aborted)return;
   if(trial)start(w);
   else try{
    const saved=JSON.parse(localStorage.getItem(SAVE)??'{}');
    if(Number.isInteger(saved.unlocked)&&saved.unlocked>=1&&saved.unlocked<=SUN_ROOMS)open=saved.unlocked;
    if(Number.isInteger(saved.best)&&saved.best>=0&&saved.best<=800)best=saved.best;
   }catch{/* invalid storage cannot prevent boot */}
   setLoading(false);ready.current=true;
   if(!host.current?.contains(document.activeElement))focusPocketCabinet(host.current);
   raf=requestAnimationFrame(t=>step(w,t));
  }).catch(()=>{if(!abort.signal.aborted){setLoading(false);setError(true);}});
  return()=>{abort.abort();cancelAnimationFrame(raf);reset();ready.current=false;
   window.removeEventListener('blur',reset);document.removeEventListener('visibilitychange',visibility);};
 },[untimedTrial,coreUrl,retry,trial]);
 const t=(w:readonly[string,string,string])=>w[languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0];
 const keyboard=(e:KeyboardEvent<HTMLElement>,down:boolean)=>{
  const k=keys[e.key.length===1?e.key.toLowerCase():e.key];
  if(!k||e.metaKey||e.ctrlKey||e.altKey||embedded&&k===MENU||((e.key==='Enter'||e.key===' ')&&e.target instanceof HTMLButtonElement))return;
  e.preventDefault();
  if(!down){inputs.current.keyboard.delete(e.code);return;}
  if(e.repeat||!ready.current||paused)return;
  wake();inputs.current.keyboard.set(e.code,k);inputs.current.pulse|=k;
 };
 const pointer=(e:PointerEvent<HTMLButtonElement>,k:number)=>{
  if(!ready.current||paused||e.button!==0)return;
  e.preventDefault();wake();e.currentTarget.setPointerCapture(e.pointerId);lastTouch.current=performance.now();
  inputs.current.touch.set(e.pointerId,k);inputs.current.pulse|=k;
 };
 const release=(e:PointerEvent<HTMLButtonElement>,cancel=false)=>{
  const q=inputs.current,k=q.touch.get(e.pointerId);q.touch.delete(e.pointerId);
  if(cancel&&k!==undefined&&![...q.keyboard.values(),...q.touch.values()].includes(k))q.pulse&=~k;
 };
 const button=(k:number,label:string)=><button type="button" className={k===MENU?'arduboy-case-reset':'arduboy-control'} key={k}
  data-sun-control={k} aria-label={label} disabled={loading||error||paused}
  onPointerDown={e=>pointer(e,k)} onPointerUp={e=>release(e)} onPointerCancel={e=>release(e,true)} onLostPointerCapture={e=>release(e,true)}
  onClick={e=>{if(!e.detail&&ready.current&&!paused&&performance.now()-lastTouch.current>375){wake();inputs.current.pulse|=k;}}}>{k>=A?label:null}</button>;
 const toggle=()=>{
  const next=!loud;if(next&&(getSfxLevel?.()??1)>0&&!paused){audio.current??=new SunbeamSound(scope);audio.current.start();}
  else {audio.current?.close();audio.current=null;}setLoud(next);
  try{localStorage.setItem(SOUND,next?'1':'0');}catch{/* still applies for the session */}
 };
 const status=error?words.fail:loading?words.loading:view.scene==='title'?words.cover:view.scene==='library'?words.choose:
  view.scene==='finished'?words.end:view.cut?words.pause:view.verdict===1?(trial?words.shortWin:words.win):
  view.verdict===2?(trial?words.shortLoss:words.loss):words.task;
 const opLabel=t([words.plus,words.minus,words.times,words.divide][view.op]??words.plus);
 const slots:SunbeamDeviceSlots={lcd:<canvas ref={canvas} width={128} height={64} aria-label={t(words.lcd)}/>,
  directions:[button(U,t(words.up)),button(L,t(words.left)),button(D,t(words.down)),button(R,t(words.right))],
  actions:[button(A,'A'),button(B,'B')],menu:!embedded&&view.scene==='room'&&!view.verdict?button(MENU,t(words.menu)):undefined,native:true,compact:embedded};
 return <section className="sunbeam-sums arduboy-device" ref={host} tabIndex={0} aria-label={t(words.title)} lang={languageMode==='ENGLISH'?'en':'ja'}
  onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))erase();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t(words.back)}</button>}<h1>{t(words.title)}</h1>
   <button type="button" aria-pressed={loud} onClick={toggle}>{t(words.sound)}</button></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(status)}</figcaption></figure>
  <div className="sunbeam-live" aria-live="polite">{view.scene==='room'&&view.q>0&&!view.verdict&&!view.cut?
   view.a+' '+opLabel+' '+view.b+'。 '+t(words.picked)+': '+view.option:t(status)}</div>
  {error&&<button className="sunbeam-sums-retry" type="button" onClick={()=>setRetry(x=>x+1)}>{t(words.retry)}</button>}
  {!embedded&&<footer>Frank van de Ven · <a href={asset('COPYING.txt')} target="_blank" rel="noreferrer">MIT</a>{' · '}
   <a href={asset('SOURCE.txt')} target="_blank" rel="noreferrer">{t(words.source)}</a>{' · '}
   <a href={asset('BUILD.txt')} target="_blank" rel="noreferrer">{t(words.build)}</a></footer>}
 </section>;
}
export default SunbeamSums;
