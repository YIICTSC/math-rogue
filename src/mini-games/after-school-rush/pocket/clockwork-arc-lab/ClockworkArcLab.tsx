import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {arcFields,fetchArc,readArc,ARC_STAGES,type ArcCore,type ArcPalette} from './arcCore';
import {drawArc,type ArcScene} from './arcVisual';
import {ArcLabSound} from './arcSound';
import {usePocketNativeAudio} from '../nativeAudio';
import {focusPocketCabinet} from '../focusPocketCabinet';
import './clockwork-arc.css';

const copy={
 title:['ふりこの理科室','Clockwork Arc Lab','ふりこの りかしつ'],
 cover:['振り子をかわし、光るかけらを集めよう。Aではじめる。','Dodge the pendulum and gather the bright samples. Press A.','ふりこを かわし、ひかる かけらを あつめる。Aで はじめる。'],
 select:['十字キーで実験を選ぶ。Aで開始、Bで戻る。','Pick an experiment. A starts; B goes back.','じゅうじキーで じっけんを えらぶ。Aで はじめる、Bで もどる。'],
 play:['左右で移動、Aでジャンプ、空中でBを押すと早く降りる。振り子のおもりをよけ、光るひし形に空中で触れよう。','Move left/right. A jumps; B brings you down quickly in midair. Dodge the pendulum bob and touch the bright diamond in the air.','さゆうで いどう、Aで ジャンプ、くうちゅうで Bを おすと はやく おりる。ふりこの おもりを よけて、ひかる ひしがたに とびながら ふれよう。'],
 clear:['全部集まりました。Aで次の実験、Bで実験を選ぶ。','All samples recovered. A goes to the next experiment; B selects.','ぜんぶ あつまった。Aで つぎ、Bで じっけんを えらぶ。'],
 timeout:['時間切れ。Aで選択、Bでもう一度。','Time is up. A selects; B tries again.','じかんぎれ。Aで えらぶ、Bで もういちど。'],
 contact:['元気がなくなりました。Aで選択、Bでもう一度。','No hearts left. A selects; B tries again.','げんきが なくなった。Aで えらぶ、Bで もういちど。'],
 shortClear:['かけらを2つ集めました！','Both samples recovered!','かけらを 2つ あつめた！'],
 shortTimeout:['時間切れ。','Time is up.','じかんぎれ。'],
 shortContact:['元気がなくなりました。','No hearts left.','げんきが なくなった。'],
 end:['すべての実験をクリアしました。Aで一覧に戻る。','All experiments completed. Press A to select.','ぜんぶの じっけんを クリア。Aで いちらんへ。'],
 pause:['一時停止。メニューで再開。','Paused; Menu resumes.','やすみちゅう。メニューで さいかい。'],
 loading:['理科室を準備中…','Opening the lab…','りかしつの じゅんびちゅう…'],
 error:['理科室を開けませんでした。','Could not open the lab.','りかしつを ひらけなかった。'],
 retry:['読み直す','Retry','よみなおす'],
 screen:['理科室の振り子・光るかけら・残り時間','The moving pendulum, shining samples, and time remaining','ふりこと ひかる かけら、のこりじかん'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],
 menu:['メニュー','Menu','メニュー'],back:['戻る','Back','もどる'],sound:['ゲーム音','Game sounds','ゲームのおと'],
 source:['出典','Source','しゅってん'],build:['ビルド手順','Build','ビルドの てじゅん'],
} as const;
const plans=[
 ['黄銅のおもり','Brass Weights','おうどうの おもり'],['青い分度器','Blue Protractor','あおい ぶんどき'],
 ['振り子の小部屋','Pendulum Annex','ふりこの こべや'],['雨上がりの窓','After-Rain Windows','あめあがりの まど'],
 ['歯車の記録箱','Gear Notebook','はぐるまの きろくばこ'],['光学標本棚','Optics Cabinet','こうがくひょうほんだな'],
 ['時計塔実験室','Clock Tower Lab','とけいとう じっけんしつ'],['終鐘の理科室','Last Bell Lab','しゅうしょうの りかしつ'],
] as const;
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':B,Escape:MENU,p:MENU};
const SAVE='learning-rogue:clockwork-arc-lab:v1',SOUND=SAVE+':sound';
const asset=(f:string)=>new URL('arcade/clockwork-arc-lab/'+f,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
export type ArcLabSlots={lcd:ReactNode;directions:readonly [ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;compact:boolean;native:true;};
type Props={languageMode?:LanguageMode;palette?:ArcPalette;embedded?:boolean;paused?:boolean;coreUrl?:string;hostOwnsDeadline?:boolean;untimedTrial?:boolean;
 getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(win:boolean)=>void;onScore?:(score:number)=>void;onBack?:()=>void;
 renderDevice?:(s:ArcLabSlots)=>ReactNode;};
type View={scene:ArcScene;stage:number;phase:number;pause:boolean;};
const INIT:View={scene:'cover',stage:0,phase:0,pause:false};
function padBits(){
 try{
  const g=Array.from(navigator.getGamepads?.()??[]).find(p=>p?.connected);if(!g)return 0;
  return (g.buttons[14]?.pressed||(g.axes[0]??0)<-.4?L:0)|(g.buttons[15]?.pressed||(g.axes[0]??0)>.4?R:0)|
   (g.buttons[12]?.pressed||(g.axes[1]??0)<-.4?U:0)|(g.buttons[13]?.pressed||(g.axes[1]??0)>.4?D:0)|
   (g.buttons[0]?.pressed?A:0)|(g.buttons[1]?.pressed?B:0)|(g.buttons[9]?.pressed?MENU:0);
 }catch{return 0;}
}
function localSound(){
 try{return localStorage.getItem(SOUND)!=='0';}catch{return true;}
}
export function ClockworkArcLab({languageMode='JAPANESE',palette='original',embedded=false,paused=false,coreUrl,hostOwnsDeadline=false,untimedTrial=false,getSfxLevel,onPlayable,onTrialEnd,onScore,onBack,renderDevice}:Props){
 const trial=embedded&&!!onTrialEnd,root=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null);
 const [view,setView]=useState<View>(INIT),[waiting,setWaiting]=useState(true),[error,setError]=useState(false),[retry,setRetry]=useState(0),[sound,setSound]=useState(localSound);
 const m=useRef({languageMode,palette,paused,getSfxLevel,onPlayable,onTrialEnd,onScore,hostOwnsDeadline,sound});
 m.current={languageMode,palette,paused,getSfxLevel,onPlayable,onTrialEnd,onScore,hostOwnsDeadline,sound};
 const held=useRef({keys:new Map<string,number>(),touch:new Map<number,number>(),pulse:0,cancel:false});
 const live=useRef(false),context=usePocketNativeAudio(),audio=useRef<ArcLabSound|null>(null),lastTouch=useRef(-500);
 const erase=(cancel=true)=>{const inp=held.current;inp.keys.clear();inp.touch.clear();inp.pulse=0;inp.cancel=cancel;};
 const wake=()=>{
  const a=m.current;
  if(!a.sound||a.paused||(a.getSfxLevel?.()??1)<=0)return;
  audio.current??=new ArcLabSound(context);
  audio.current.wake(true);
 };
 useEffect(()=>()=>{audio.current?.close();audio.current=null;},[context]);
 useEffect(()=>{if(paused||view.pause||!sound)audio.current?.level(0);},[paused,view.pause,sound]);
 useEffect(()=>{
  let raf=0,last=0,bank=0,blockPad=true,prev=0,cut=false,qualified=false,finished=false,event=0,viewStamp='',paintStamp='';
  let scene:ArcScene=trial?'course':'cover',stage=0,unlocked=1,best=0,core:ArcCore|undefined;
  const abort=new AbortController();
  live.current=false;erase(false);setWaiting(true);setError(false);setView(INIT);
  const reset=()=>{erase(false);core?.arc_cancel();prev=bank=last=0;blockPad=true;};
  const visibility=()=>{reset();if(document.hidden)audio.current?.level(0);};
  window.addEventListener('blur',reset);document.addEventListener('visibilitychange',visibility);
  const start=(w:ArcCore)=>{scene='course';cut=false;event=0;w.arc_begin(stage,trial&&untimedTrial?2:Number(trial));erase(false);};
  const step=(w:ArcCore,time:number)=>{
   if(abort.signal.aborted)return;
   const cfg=m.current,i=held.current;
   const audible=(!cfg.paused&&!cut&&!document.hidden&&cfg.sound&&(cfg.getSfxLevel?.()??1)>0);
   audio.current?.level(audible?1:0);
   if(document.hidden||cfg.paused)reset();
   else if(!finished){
    if(i.cancel){w.arc_cancel();i.cancel=false;prev=0;}
    if(last)bank+=Math.min(132,time-last);last=time;
    while(bank>=1000/30){
     bank-=1000/30;
     const pad=padBits();if(!pad)blockPad=false;
     const mask=[...i.keys.values(),...i.touch.values(),i.pulse,blockPad?0:pad].reduce((o,b)=>o|b,0);
     const fresh=(mask&~prev)|i.pulse;prev=mask;i.pulse=0;
     if(scene==='cover'){if(fresh&A)scene='select';}
     else if(scene==='select'){
      if(fresh&(L|U))stage=Math.max(0,stage-1);
      else if(fresh&(R|D))stage=Math.min(unlocked-1,stage+1);
      else if(fresh&A)start(w);else if(fresh&B)scene='cover';
     }else if(scene==='end'){if(fresh&(A|B))scene='select';}
     else if(!w.arc_get(0)){
      if((fresh&MENU)&&!trial){cut=!cut;w.arc_cancel();erase(false);blockPad=true;if(cut)audio.current?.level(0);continue;}
      if(cut)continue;
      w.arc_tick(mask&63);
      if(event!==w.arc_get(19)){event=w.arc_get(19);if(audible)audio.current?.play(w.arc_get(20));}
      const verdict=w.arc_get(0),count=w.arc_get(11);
      if(count>0&&!qualified){qualified=true;cfg.onPlayable?.();}
      if(verdict){
       const win=verdict===1,score=w.arc_get(24);
       if(trial){finished=true;if(win)cfg.onScore?.(score);if(win||verdict===2||!cfg.hostOwnsDeadline)cfg.onTrialEnd?.(win);break;}
       if(win){
        best=Math.max(best,score);unlocked=Math.min(ARC_STAGES,Math.max(unlocked,stage+2));
        try{localStorage.setItem(SAVE,JSON.stringify({unlocked,best}));}catch{/* still works for this session */}
        cfg.onScore?.(score);
       }
      }
     }else if(w.arc_get(0)===1){
      if(fresh&A){if(stage===ARC_STAGES-1)scene='end';else{++stage;start(w);}}
      else if(fresh&B)scene='select';
     }else if(fresh&A)scene='select';else if(fresh&B)start(w);
    }
   }
   const phase=scene==='course'?w.arc_get(0):0;
   const signature=[scene,stage,phase,+cut].join('/');
   if(signature!==viewStamp){viewStamp=signature;setView({scene,stage,phase,pause:cut});}
   const stamp=[signature,cfg.languageMode,cfg.palette,scene==='course'?w.arc_get(1):0,unlocked].join('/');
   if(stamp!==paintStamp){
    paintStamp=stamp;
    const frame=scene==='course'?readArc(w):undefined,g=canvas.current?.getContext('2d');
    if(g)drawArc(g,scene,frame,stage,unlocked,best,cut,cfg.palette,cfg.languageMode!=='ENGLISH');
    const attributes:Record<string,string|number|undefined>={scene,selection:stage,pause:+cut,unlocked,samples:frame?.samples.map(d=>d.join(':')).join(';')};
    arcFields.forEach(k=>attributes[k]=frame?.v[k]);
    for(const [k,v] of Object.entries(attributes)){
     const name='data-arc-'+k;
     if(v===undefined)root.current?.removeAttribute(name);
     else if(root.current?.getAttribute(name)!==String(v))root.current?.setAttribute(name,String(v));
    }
   }
   raf=requestAnimationFrame(t=>step(w,t));
  };
  void fetchArc(coreUrl??asset('core.wasm'),abort.signal).then(w=>{
   if(abort.signal.aborted)return;core=w;
   if(trial)start(w);
   else try{
    const saved=JSON.parse(localStorage.getItem(SAVE)??'{}');
    if(Number.isInteger(saved.unlocked)&&saved.unlocked>0&&saved.unlocked<=ARC_STAGES)unlocked=saved.unlocked;
    if(Number.isSafeInteger(saved.best)&&saved.best>=0)best=saved.best;
   }catch{/* invalid or inaccessible local save */}
   live.current=true;setWaiting(false);
   if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);
   raf=requestAnimationFrame(t=>step(w,t));
  }).catch(()=>{if(!abort.signal.aborted){setWaiting(false);setError(true);}});
  return()=>{abort.abort();cancelAnimationFrame(raf);reset();live.current=false;
   window.removeEventListener('blur',reset);document.removeEventListener('visibilitychange',visibility);};
 },[coreUrl,retry,trial,untimedTrial]);
 const t=(x:readonly [string,string,string])=>x[languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0];
 const onkey=(e:KeyboardEvent<HTMLElement>,down:boolean)=>{
  const key=e.key.length===1?e.key.toLowerCase():e.key,n=keys[key];
  if(!n||e.metaKey||e.ctrlKey||e.altKey||((e.key==='Enter'||e.key===' ')&&e.target instanceof HTMLButtonElement)||embedded&&n===MENU)return;
  e.preventDefault();if(!down){held.current.keys.delete(e.code);return;}if(!live.current||paused||e.repeat)return;
  wake();held.current.keys.set(e.code,n);held.current.pulse|=n;
 };
 const pointer=(e:PointerEvent<HTMLButtonElement>,n:number)=>{
  if(!live.current||paused||e.button!==0)return;
  e.preventDefault();wake();e.currentTarget.setPointerCapture(e.pointerId);
  lastTouch.current=performance.now();held.current.touch.set(e.pointerId,n);held.current.pulse|=n;
 };
 const release=(e:PointerEvent<HTMLButtonElement>,cancel=false)=>{
  const n=held.current.touch.get(e.pointerId);
  held.current.touch.delete(e.pointerId);
  if(cancel&&n!==undefined&&![...held.current.keys.values(),...held.current.touch.values()].includes(n))held.current.pulse&=~n;
 };
 const button=(n:number,label:string)=><button type="button" key={n} className={n===MENU?'arduboy-case-reset':'arduboy-control'} aria-label={label}
  data-arc-control={n} disabled={waiting||error||paused} onPointerDown={e=>pointer(e,n)} onPointerUp={e=>release(e)}
  onPointerCancel={e=>release(e,true)} onLostPointerCapture={e=>release(e,true)}
  onClick={e=>{if(!e.detail&&live.current&&!paused&&performance.now()-lastTouch.current>375){wake();held.current.pulse|=n;}}}>{n>=A?label:null}</button>;
 const toggle=()=>{
  const next=!sound;
  if(next&&!paused&&(getSfxLevel?.()??1)>0){audio.current??=new ArcLabSound(context);audio.current.wake(true);}
  else audio.current?.level(0);
  setSound(next);
  try{localStorage.setItem(SOUND,next?'1':'0');}catch{/* session preference still applies */}
 };
 // A Rush trial reports the outcome only: its host, not the cabinet, selects what comes next.
 const msg=error?copy.error:waiting?copy.loading:view.scene==='cover'?copy.cover:view.scene==='select'?copy.select:view.scene==='end'?copy.end:
  view.pause?copy.pause:view.phase===1?(trial?copy.shortClear:copy.clear):view.phase===2?(trial?copy.shortContact:copy.contact):
  view.phase===3?(trial?copy.shortTimeout:copy.timeout):copy.play;
 const slots:ArcLabSlots={lcd:<canvas ref={canvas} width={128} height={64} aria-label={t(copy.screen)}/>,
  directions:[button(U,t(copy.up)),button(L,t(copy.left)),button(D,t(copy.down)),button(R,t(copy.right))],
  actions:[button(A,'A'),button(B,'B')],menu:!embedded&&view.scene==='course'&&!view.phase?button(MENU,t(copy.menu)):undefined,native:true,compact:embedded};
 return <section className="clockwork-arc-lab arduboy-device" ref={root} tabIndex={0} aria-label={t(copy.title)} lang={languageMode==='ENGLISH'?'en':'ja'}
  onKeyDown={e=>onkey(e,true)} onKeyUp={e=>onkey(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))erase();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t(copy.back)}</button>}<h1>{t(copy.title)}</h1>
   <button type="button" aria-pressed={sound} onClick={toggle}>{t(copy.sound)}</button></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}
   <figcaption>{view.scene==='select'&&!error&&!waiting&&<strong>{t(plans[view.stage])} · </strong>}{t(msg)}</figcaption></figure>
  {error&&<button type="button" className="clockwork-arc-retry" onClick={()=>setRetry(x=>x+1)}>{t(copy.retry)}</button>}
  {!embedded&&<footer>dima-78 · 1.02 · <a href={asset('COPYING.txt')} target="_blank" rel="noreferrer">CC0-1.0</a>{' · '}
   <a href={asset('SOURCE.txt')} target="_blank" rel="noreferrer">{t(copy.source)}</a>{' · '}
   <a href={asset('BUILD.txt')} target="_blank" rel="noreferrer">{t(copy.build)}</a></footer>}
 </section>;
}
export default ClockworkArcLab;
