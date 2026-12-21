import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {loadRain,readRain,rainBedHint,RAIN_FIELDS,RAIN_STAGES,type RainCore,type RainPalette} from './rainCore';
import {paintRain,type RainScene} from './rainVisual';
import {RainGardenSound} from './rainSound';
import {usePocketNativeAudio} from '../nativeAudio';
import {focusPocketCabinet} from '../focusPocketCabinet';
import './rain-garden.css';

const copy={
 title:['雨粒温室便','Rain Garden Relay','あまつぶ おんしつびん'],
 cover:['温室の雨粒を苗へ運ぼう。Aではじめる。','Carry greenhouse rain to both beds. Press A.','あまつぶを なえへ おとどけ。Aで はじめる。'],
 select:['十字キーで温室を選ぶ。Aで出発、Bで戻る。','Pick a greenhouse with the D-pad. A starts; B goes back.','じゅうじキーで おんしつを えらぶ。Aで すすむ、Bで もどる。'],
 play:['左右で雨粒の真下へ。端の苗床に▼が出たら、Aか外向きでもう一度押して水やり。Bは右移動。','Move under falling drops. At an end bed, wait for ▼, then press A or nudge outward again. B moves right.','さゆうで あまつぶの したへ。はしの なえどこに ▼ がでたら Aか そとむきで みずやり。Bは みぎ。'],
 shortClear:["両方の苗が育ちました。","Both beds are in bloom.","りょうほうの なえが そだった。"],
 clear:['両方の苗が育ちました。Aで次の温室、Bで選択。','Both beds are in bloom. A goes to the next greenhouse; B selects.','りょうほうの なえが そだった。Aで つぎ、Bで えらぶ。'],
 shortLoss:["苗を育てきれませんでした。","The seedlings did not finish growing.","なえを そだてきれなかった。"],
 over:['Aで選び直す。Bでもう一度。','A returns to selection; B tries again.','Aで えらびなおす。Bで もういちど。'],
 end:['8つの温室に花が咲きました。Aで選び直す。','All eight greenhouses are in bloom. A selects again.','8つの おんしつに はなが さいた。Aで えらびなおす。'],
 pause:['一時停止。メニューで再開。','Paused; Menu resumes.','やすみちゅう。メニューで さいかい。'],
 loading:['温室の準備中…','Opening the greenhouse…','おんしつの じゅんびちゅう…'],
 error:['温室を開けませんでした。','Could not open the greenhouse.','おんしつを ひらけなかった。'],
 retry:['読み直す','Retry','よみなおす'],
 screen:['温室の雨粒・水筒・苗床・残り時間','Rain drops, carried supply, two beds and time','あまつぶと すいとう、なえどこ、のこりじかん'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],
 menu:['メニュー','Menu','メニュー'],back:['戻る','Back','もどる'],sound:['ゲーム音','Game sounds','ゲームのおと'],
 source:['出典','Source','しゅってん'],build:['ビルド手順','Build','ビルドの てじゅん'],
} as const;
const stages=[
 ['雨上がりの温室','After-Rain Greenhouse','あめあがりの おんしつ'],['朝露の育苗棚','Dew Bench','あさつゆの いくびょうだな'],
 ['水晶窓の実験棟','Crystal Window Lab','すいしょうまどの じっけんとう'],['風見坂の高窓','Windward Skylight','かざみざかの たかまど'],
 ['虹色の蘭工房','Rainbow Orchid Lab','にじいろの ランこうぼう'],['緑雨の標本園','Green Rain Nursery','りょくうの ひょうほんえん'],
 ['月明かりの温室','Moonlit Glasshouse','つきあかりの おんしつ'],['星降る花園','Starlit Flower Beds','ほしふる はなぞの'],
] as const;

const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':B,Escape:MENU,p:MENU};
const SAVE='learning-rogue:rain-garden-relay:v1',SOUND=SAVE+':sound';
const asset=(f:string)=>new URL('arcade/rain-garden-relay/'+f,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
export type RainSlots={lcd:ReactNode;directions:readonly [ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;compact:boolean;native:true;};
type Props={languageMode?:LanguageMode;palette?:RainPalette;embedded?:boolean;paused?:boolean;coreUrl?:string;hostOwnsDeadline?:boolean;untimedTrial?:boolean;
 getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(win:boolean)=>void;onScore?:(score:number)=>void;onBack?:()=>void;
 renderDevice?:(s:RainSlots)=>ReactNode;};
type View={scene:RainScene;stage:number;phase:number;pause:boolean;};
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
export function RainGardenRelay({languageMode='JAPANESE',palette='original',embedded=false,paused=false,coreUrl,hostOwnsDeadline=false,untimedTrial=false,getSfxLevel,onPlayable,onTrialEnd,onScore,onBack,renderDevice}:Props){
 const trial=embedded&&!!onTrialEnd,root=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null);
 const [view,setView]=useState<View>(INIT),[waiting,setWaiting]=useState(true),[error,setError]=useState(false),[retry,setRetry]=useState(0),[sound,setSound]=useState(localSound);
 const m=useRef({languageMode,palette,paused,getSfxLevel,onPlayable,onTrialEnd,onScore,hostOwnsDeadline,sound});
 m.current={languageMode,palette,paused,getSfxLevel,onPlayable,onTrialEnd,onScore,hostOwnsDeadline,sound};
 const held=useRef({keys:new Map<string,number>(),touch:new Map<number,number>(),pulse:0,cancel:false});
 const live=useRef(false),context=usePocketNativeAudio(),audio=useRef<RainGardenSound|null>(null),lastTouch=useRef(-500);
 const erase=(cancel=true)=>{const inp=held.current;inp.keys.clear();inp.touch.clear();inp.pulse=0;inp.cancel=cancel;};
 const wake=()=>{
  const a=m.current;
  if(!a.sound||a.paused||(a.getSfxLevel?.()??1)<=0)return;
  audio.current??=new RainGardenSound(context);
  audio.current.wake(true);
 };
 useEffect(()=>()=>{audio.current?.close();audio.current=null;},[context]);
 useEffect(()=>{if(paused||view.pause||!sound)audio.current?.level(0);},[paused,view.pause,sound]);
 useEffect(()=>{
  let raf=0,last=0,bank=0,blockPad=true,prev=0,cut=false,qualified=false,finished=false,event=0,viewStamp='',paintStamp='';
  let scene:RainScene=trial?'bed':'cover',stage=0,unlocked=1,best=0,core:RainCore|undefined;
  const abort=new AbortController();
  live.current=false;erase(false);setWaiting(true);setError(false);setView(INIT);
  const reset=()=>{erase(false);core?.rain_cancel();prev=bank=last=0;blockPad=true;};
  const visibility=()=>{reset();if(document.hidden)audio.current?.level(0);};
  window.addEventListener('blur',reset);document.addEventListener('visibilitychange',visibility);
  const start=(w:RainCore)=>{scene='bed';cut=false;event=0;w.rain_begin(stage,trial&&untimedTrial?2:Number(trial));erase(false);};
  const step=(w:RainCore,time:number)=>{
   if(abort.signal.aborted)return;
   const cfg=m.current,i=held.current;
   const audible=(!cfg.paused&&!cut&&!document.hidden&&cfg.sound&&(cfg.getSfxLevel?.()??1)>0);
   audio.current?.level(audible?1:0);
   if(document.hidden||cfg.paused)reset();
   else if(!finished){
    if(i.cancel){w.rain_cancel();i.cancel=false;prev=0;}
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
     else if(!w.rain_get(0)){
      if((fresh&MENU)&&!trial){cut=!cut;w.rain_cancel();erase(false);blockPad=true;if(cut)audio.current?.level(0);continue;}
      if(cut)continue;
      w.rain_tick(mask&63);
      if(event!==w.rain_get(15)){event=w.rain_get(15);if(audible)audio.current?.play(w.rain_get(16));}
      const verdict=w.rain_get(0),count=w.rain_get(12);
      if(count>0&&!qualified){qualified=true;cfg.onPlayable?.();}
      if(verdict){
       const win=verdict===1,score=w.rain_get(13);
       if(trial){finished=true;if(win)cfg.onScore?.(score);if(win||!cfg.hostOwnsDeadline)cfg.onTrialEnd?.(win);break;}
       if(win){
        best=Math.max(best,score);unlocked=Math.min(RAIN_STAGES,Math.max(unlocked,stage+2));
        try{localStorage.setItem(SAVE,JSON.stringify({unlocked,best}));}catch{/* still works for this session */}
        cfg.onScore?.(score);
       }
      }
     }else if(w.rain_get(0)===1){
      if(fresh&A){if(stage===RAIN_STAGES-1)scene='end';else{++stage;start(w);}}
      else if(fresh&B)scene='select';
     }else if(fresh&A)scene='select';else if(fresh&B)start(w);
    }
   }
   const phase=scene==='bed'?w.rain_get(0):0;
   const signature=[scene,stage,phase,+cut].join('/');
   if(signature!==viewStamp){viewStamp=signature;setView({scene,stage,phase,pause:cut});}
   const stamp=[signature,cfg.languageMode,cfg.palette,scene==='bed'?w.rain_get(1):0,unlocked].join('/');
   if(stamp!==paintStamp){
    paintStamp=stamp;
    const frame=scene==='bed'?readRain(w):undefined,g=canvas.current?.getContext('2d');
    if(g)paintRain(g,scene,frame,stage,unlocked,cut,cfg.palette,cfg.languageMode!=='ENGLISH',trial);
    const attributes:Record<string,string|number|undefined>={scene,selection:stage,pause:+cut,unlocked,edge:frame?rainBedHint(frame.f):undefined,drops:frame?.drops.map(d=>d.join(':')).join(';')};
    RAIN_FIELDS.forEach(k=>attributes[k]=frame?.f[k]);
    for(const [k,v] of Object.entries(attributes)){
     const name='data-rain-'+k;
     if(v===undefined)root.current?.removeAttribute(name);
     else if(root.current?.getAttribute(name)!==String(v))root.current?.setAttribute(name,String(v));
    }
   }
   raf=requestAnimationFrame(t=>step(w,t));
  };
  void loadRain(coreUrl??asset('core.wasm'),abort.signal).then(w=>{
   if(abort.signal.aborted)return;core=w;
   if(trial)start(w);
   else try{
    const saved=JSON.parse(localStorage.getItem(SAVE)??'{}');
    if(Number.isInteger(saved.unlocked)&&saved.unlocked>0&&saved.unlocked<=RAIN_STAGES)unlocked=saved.unlocked;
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
  data-rain-control={n} disabled={waiting||error||paused} onPointerDown={e=>pointer(e,n)} onPointerUp={e=>release(e)}
  onPointerCancel={e=>release(e,true)} onLostPointerCapture={e=>release(e,true)}
  onClick={e=>{if(!e.detail&&live.current&&!paused&&performance.now()-lastTouch.current>375){wake();held.current.pulse|=n;}}}>{n>=A?label:null}</button>;
 const toggle=()=>{
  const next=!sound;
  if(next&&!paused&&(getSfxLevel?.()??1)>0){audio.current??=new RainGardenSound(context);audio.current.wake(true);}
  else audio.current?.level(0);
  setSound(next);
  try{localStorage.setItem(SOUND,next?'1':'0');}catch{/* session preference still applies */}
 };
 const msg=error?copy.error:waiting?copy.loading:view.scene==='cover'?copy.cover:view.scene==='select'?copy.select:view.scene==='end'?copy.end:
  view.pause?copy.pause:view.phase===1?(trial?copy.shortClear:copy.clear):view.phase===2?(trial?copy.shortLoss:copy.over):copy.play;
 const slots:RainSlots={lcd:<canvas ref={canvas} width={128} height={64} aria-label={t(copy.screen)}/>,
  directions:[button(U,t(copy.up)),button(L,t(copy.left)),button(D,t(copy.down)),button(R,t(copy.right))],
  actions:[button(A,'A'),button(B,'B')],menu:!embedded&&view.scene==='bed'&&!view.phase?button(MENU,t(copy.menu)):undefined,native:true,compact:embedded};
 return <section className="rain-garden-relay arduboy-device" ref={root} tabIndex={0} aria-label={t(copy.title)} lang={languageMode==='ENGLISH'?'en':'ja'}
  onKeyDown={e=>onkey(e,true)} onKeyUp={e=>onkey(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))erase();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t(copy.back)}</button>}<h1>{t(copy.title)}</h1>
   <button type="button" aria-pressed={sound} onClick={toggle}>{t(copy.sound)}</button></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}
   <figcaption>{view.scene==='select'&&!error&&!waiting&&<strong>{t(stages[view.stage])} · </strong>}{t(msg)}</figcaption></figure>
  {error&&<button type="button" className="rain-garden-retry" onClick={()=>setRetry(x=>x+1)}>{t(copy.retry)}</button>}
  {!embedded&&<footer>Press Play On Tape · Simon Holmes ©2020 · <a href={asset('COPYING.txt')} target="_blank" rel="noreferrer">BSD-3-Clause</a>{' · '}
   <a href={asset('SOURCE.txt')} target="_blank" rel="noreferrer">{t(copy.source)}</a>{' · '}
   <a href={asset('BUILD.txt')} target="_blank" rel="noreferrer">{t(copy.build)}</a></footer>}
 </section>;
}
export default RainGardenRelay;
