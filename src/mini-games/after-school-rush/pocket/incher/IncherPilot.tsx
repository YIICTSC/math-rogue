import { usePocketNativeAudio } from '../nativeAudio';
import { focusPocketCabinet } from '../focusPocketCabinet';
import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {gameText} from '../../copy';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {INCHER_FLOORS,IncherPhase,loadIncher,readIncher,type Core,type IncherInk} from './incherCore';
import {drawIncher,type IncherScene} from './incherVisual';
import {GreenhouseAudio,playCabinetEffect} from './incherSound';
import { usePocketEffects } from '../pocketSound';
import { INCHER_KEY } from '../licensedEntries';
import './incher.css';

const C={
 title:['インチャー','Incher','インチャー'],
 edition:['学ロ・ひとマス温室','Learning Rogue: The Greenhouse','がくロ・ひとマス おんしつ'],
 cover:['理科室の温室に迷い込んだミミズを出口へ。Aで始める。','Guide the lost worms through the science club’s greenhouse. A starts.','りかしつの おんしつで まよった ミミズを でぐちへ。Aで はじめる。'],
 select:['左右で区画を選び、Aで入る。Bでタイトルへ。','Left/right selects a floor. A enters; B returns.','ひだり・みぎで くかくを えらぶ。Aで はいる、Bで もどる。'],
 trial:['十字キーで一歩ずつ。見回りとトゲをよけ、鍵を取って出口へ！','Step with the D-pad. Avoid patrols and thorns, take the key and reach the gate!','じゅうじキーで いっぽずつ。みまわりと トゲをよけ、かぎをとって でぐちへ！'],
 walk:['歩くたび見回りも動く。鍵を拾って出口へ。','Every step moves the patrols. Find the key and reach the gate.','あるくたび みまわりも うごく。かぎを ひろって でぐちへ。'],
 haveKey:['鍵を拾った！ 出口の柵が開いている。','Key found! The gate is open.','かぎを ひろった！ でぐちが あいた。'],
 pause:['一時停止。メニューまたは Esc で再開。','Paused. Menu or Esc resumes.','いちじていし。メニューか Escで さいかい。'],
 shortClear:['脱出成功！','Escaped!','だっしゅつ せいこう！'],shortLost:['今回は脱出できなかった。','The worm did not escape.','こんかいは だっしゅつ できなかった。'],
 clear:['脱出成功！ Aで次へ、Bで区画選択。','Escaped! A continues; B selects a floor.','だっしゅつ せいこう！ Aで つぎ、Bで くかくを えらぶ。'],
 final:['温室の出口に到着！ Aでエンディング、Bで区画選択。','You reached the greenhouse exit! A shows the ending; B selects a floor.','おんしつの でぐちに ついた！ Aで エンディング、Bで くかくを えらぶ。'],
 lost:['ミミズを守れなかった。Bで再挑戦、Aで区画選択。','The worms could not escape. B retries; A selects a floor.','ミミズを まもれなかった。Bで さいちょうせん、Aで くかくを えらぶ。'],
 end:['無事にミミズを外へ送り出した！ エンドレスで別の配置にも挑戦。','The worms are safe outdoors! Try new layouts in Endless.','ミミズを そとへ おくれた！ エンドレスで ちがう はいちにも ちょうせん。'],
 forever:['エンドレス','Endless','エンドレス'],
 load:['温室を読み込み中…','Loading the greenhouse…','おんしつを よみこみちゅう…'],
 error:['温室を読み込めませんでした。','The greenhouse did not load.','おんしつを よみこめなかった。'],
 retry:['読み直す','Retry','よみなおす'],
 display:['温室の通路、ミミズ、見回り、鍵と出口の盤面','Greenhouse board, worm, patrols, key, and gate','おんしつの つうろ、ミミズ、みまわり、かぎと でぐち'],
 up:['上','Up','うえ'],down:['下','Down','した'],left:['左','Left','ひだり'],right:['右','Right','みぎ'],
 menu:['メニュー','Menu','メニュー'],back:['戻る','Back','もどる'],sound:['音楽','Music','おんがく'],
 source:['出典','Source notice','しゅってん'],original:['原作コード','Original rules','げんさく コード'],
} as const;
const floors=[
 ['発芽室','Germination Room','はつがしつ'],['朝露の水路','Dew Channel','あさつゆの すいろ'],
 ['小さな石垣','Little Stone Bank','ちいさな いしがき'],['古い標本棚','Old Specimen Cabinet','ふるい ひょうほんだな'],
 ['夕暮れの温室','Dusk Greenhouse','ゆうぐれの おんしつ'],['湿地の研究室','Wetlands Lab','しっちの けんきゅうしつ'],
 ['ひだまり橋','Sunpatch Bridge','ひだまりばし'],['夜ふけの庭','Midnight Garden','よふけの にわ'],
 ['そよ風の出口','Breezy Exit','そよかぜの でぐち'],
] as const;
const upstream='https://github.com/DLeinHellios/arduboy-incher/blob/0d68b608f77efdd0b8afa5b8d2893d5838b72b32/game.h';
const asset=(p:string)=>new URL('arcade/incher/'+p,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
const SAVE='learning-rogue:incher-greenhouse:v1';
const L=1,R=2,U=3,D=4,A=5,B=6,P=7;
const keys:Readonly<Record<string,number>>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,Escape:P,p:P};
const phases=IncherPhase;
function gamepadRead(){
 try{
  const g=Array.from(navigator.getGamepads?.()??[]).find(v=>v?.connected);if(!g)return 0;
  return (g.buttons[14]?.pressed||(g.axes[0]??0)<-.4?L:g.buttons[15]?.pressed||(g.axes[0]??0)>.4?R:
   g.buttons[12]?.pressed||(g.axes[1]??0)<-.4?U:g.buttons[13]?.pressed||(g.axes[1]??0)>.4?D:
   g.buttons[0]?.pressed?A:g.buttons[1]?.pressed?B:g.buttons[9]?.pressed?P:0);
 }catch{return 0;}
}
export type IncherSlots={lcd:ReactNode;directions:readonly [ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={languageMode?:LanguageMode;palette?:IncherInk;embedded?:boolean;paused?:boolean;coreUrl?:string;
 renderDevice?:(slots:IncherSlots)=>ReactNode;onBack?:()=>void;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void;};
type View={scene:IncherScene;selected:number;unlocked:number;phase:number;key:boolean;paused:boolean};
const initial:View={scene:'cover',selected:0,unlocked:1,phase:0,key:false,paused:false};
export function IncherPilot({languageMode='JAPANESE',palette='original',embedded=false,paused=false,coreUrl,renderDevice,onBack,onPlayable,onTrialEnd,onScore}:Props){
 const pocketAudio=usePocketNativeAudio();
 const trial=embedded&&!!onTrialEnd, body=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null),queue=useRef<number[]>([]);
 const active=useRef(false),ended=useRef(false),audio=useRef<GreenhouseAudio|null>(null),controls=useRef<()=>void>(()=>{});
 const lastTouch=useRef({m:0,ms:-1000});
 const live=useRef({languageMode,palette,paused,onPlayable,onTrialEnd,onScore});
 live.current={languageMode,palette,paused,onPlayable,onTrialEnd,onScore};
 const [view,setView]=useState(initial),[loading,setLoading]=useState(true),[failed,setFailed]=useState(false),[attempt,retry]=useState(0),[music,setMusic]=useState(false);
 const effects=usePocketEffects(INCHER_KEY,paused||view.paused);
 const currentPause=useRef(false);currentPause.current=view.paused;
 const push=(m:number)=>{if(active.current&&!ended.current&&!live.current.paused&&queue.current.length<2)queue.current.push(m);};
 useEffect(()=>()=>{audio.current?.dispose();audio.current=null;},[]);
 useEffect(()=>{if(paused||!music||embedded||view.paused)audio.current?.suspend();else void audio.current?.resume();},[paused,music,embedded,view.paused]);
 useEffect(()=>{
  const abort=new AbortController();let raf=0,last=0,bank=0,gatePad=false,pad=0,queued=0,tick=0,events=0,reported=false,settled=false,visible='',visual='';
  let scene:IncherScene=trial?'board':'cover',selected=0,unlocked=1,localPause=false,endlessFloor=0,seed=0,best=0;
  active.current=ended.current=false;setLoading(true);setFailed(false);setView(initial);queue.current=[];
  const start=(c:Core,keep=false)=>{
   if(selected===INCHER_FLOORS&&!keep){seed=1+Math.floor(Math.random()*2**28);endlessFloor=seed%INCHER_FLOORS;}
   c.in_begin(trial?0:selected===INCHER_FLOORS?endlessFloor:selected,trial?1:0,selected===INCHER_FLOORS?seed:0);
   events=queued=0;settled=localPause=false;scene='board';
  };
  const reset=()=>{gatePad=true;queue.current=[];queued=0;pad=0;last=bank=0;};
  const visibility=()=>{
   reset();
   if(document.hidden)audio.current?.suspend();
   else if(!live.current.paused&&!currentPause.current&&audio.current?.enabled)void audio.current.resume();
  };
  controls.current=reset;window.addEventListener('blur',reset);document.addEventListener('visibilitychange',visibility);
  const loop=(c:Core,ms:number)=>{
   if(abort.signal.aborted)return;
   const l=live.current;
   if(l.paused||document.hidden){reset();last=ms;}
   else{
    if(last&&!ended.current)bank+=Math.min(ms-last,70);
    last=ms;
    while(bank>=1000/60&&!ended.current){
     bank-=1000/60;++tick;
     const g=gamepadRead();if(!g)gatePad=false;
     const gEdge=!gatePad&&g!==pad?g:0;pad=g;
     const m=queue.current.shift()??gEdge;
     if(scene==='cover'){if(m===A||m===B)scene='select';continue;}
     if(scene==='select'){
      if(m===L)selected=Math.max(0,selected-1);
      if(m===R)selected=Math.min(unlocked-1,selected+1);
      if(m===A)start(c);else if(m===B)scene='cover';
      continue;
     }
     if(scene==='ending'){if(m===A||m===B)scene='select';continue;}
     let phase=c.in_get(0);
     if(!trial&&m===P&&phase<phases.Clear){localPause=!localPause;queued=0;}
     if(localPause)continue;
     if(phase<phases.Clear){
      if(m>=L&&m<=D){
       if(phase===phases.Enemies)queued=m;
       else if(phase===phases.Walk)c.in_step(m);
      }else if(queued&&phase===phases.Walk){c.in_step(queued);queued=0;}
      c.in_tick();phase=c.in_get(0);if(phase===phases.Death||phase===phases.Lost)queued=0;
      if(!reported&&c.in_get(10)>0){reported=true;l.onPlayable?.();}
      const e=c.in_get(12);
      if(e!==events){events=e;playCabinetEffect(c.in_get(11),effects.notes);}
     }
     if(phase>=phases.Clear&&!settled){
      settled=true;
      if(phase===phases.Clear){
       const score=c.in_get(17);l.onScore?.(score);
       if(!trial&&selected<INCHER_FLOORS){
        unlocked=Math.min(INCHER_FLOORS+1,Math.max(unlocked,selected+2));
        best=Math.max(best,score);
        try{localStorage.setItem(SAVE,JSON.stringify({unlocked,best}));}catch{/* Session play still works. */}
       }
      }
      if(trial){ended.current=true;l.onTrialEnd?.(phase===phases.Clear);}
     }else if(!trial&&phase===phases.Clear){
      if(m===A){
       if(selected===INCHER_FLOORS){endlessFloor=(endlessFloor+1+seed%2)%INCHER_FLOORS;seed++;start(c,true);}
       else if(selected===INCHER_FLOORS-1)scene='ending';
       else{selected++;start(c);}
      }else if(m===B)scene='select';
     }else if(!trial&&phase===phases.Lost){if(m===B)start(c,true);else if(m===A)scene='select';}
    }
   }
   const frame=scene==='board'?readIncher(c):undefined;
   const v=[scene,selected,unlocked,+localPause,frame?.phase,+!!frame?.key].join('|');
   if(v!==visible){visible=v;setView({scene,selected,unlocked,phase:frame?.phase??0,key:!!frame?.key,paused:localPause});}
   const render=[v,l.palette,l.languageMode,frame?.events,frame?.turns,frame?Math.floor(tick/8):0].join('|');
   if(render!==visual){
    const ctx=canvas.current?.getContext('2d');
    if(ctx){drawIncher(ctx,scene,frame,selected,unlocked,localPause,l.palette,l.languageMode!=='ENGLISH',tick);visual=render;}
    if(body.current){
     const values={scene,selected,unlocked,paused:Number(localPause),x:frame?.x,y:frame?.y,kx:frame?.kx,ky:frame?.ky,gx:frame?.gx,gy:frame?.gy,
      key:frame?Number(frame.key):undefined,lives:frame?.lives,phase:frame?.phase,turns:frame?.turns,total:frame?.total,floor:frame?.floor,
      tiles:frame?.tiles.join(''),signal:frame?.signal,events:frame?.events,score:frame?.score,variant:frame?.variant};
     for(const [k,val] of Object.entries(values)){const n='data-incher-'+k; if(val===undefined)body.current.removeAttribute(n);else if(body.current.getAttribute(n)!==String(val))body.current.setAttribute(n,String(val));}
    }
   }
   raf=requestAnimationFrame(t=>loop(c,t));
  };
  void loadIncher(coreUrl??asset('core.wasm'),abort.signal).then(c=>{
   if(abort.signal.aborted)return;
   if(trial)start(c);
   else try{
    const p=JSON.parse(localStorage.getItem(SAVE)??'{}') as {unlocked?:number;best?:number};
    if(Number.isInteger(p.unlocked)&&(p.unlocked??0)>=1&&(p.unlocked??0)<=INCHER_FLOORS+1)unlocked=p.unlocked!;
    if(Number.isSafeInteger(p.best)&&(p.best??0)>=0)best=p.best!;
   }catch{/* Invalid or unavailable saves stay unmodified until a clear. */}
   active.current=true;setLoading(false);
   if(!live.current.paused&&!body.current?.contains(document.activeElement))focusPocketCabinet(body.current);
   raf=requestAnimationFrame(t=>loop(c,t));
  }).catch(()=>{if(!abort.signal.aborted){setLoading(false);setFailed(true);}});
  return ()=>{abort.abort();cancelAnimationFrame(raf);active.current=false;reset();controls.current=()=>{};window.removeEventListener('blur',reset);document.removeEventListener('visibilitychange',visibility);};
 },[coreUrl,trial,attempt]);
 const t=(txt:Parameters<typeof gameText>[1])=>gameText(languageMode,txt);
 const keyboard=(e:KeyboardEvent<HTMLElement>)=>{
  if(e.metaKey||e.altKey||e.ctrlKey||(e.key==='Enter'&&e.target instanceof HTMLButtonElement))return;
  const m=keys[e.key.length===1?e.key.toLowerCase():e.key];if(!m||(m===P&&embedded))return;
  e.preventDefault();if(!e.repeat)push(m);
 };
 const touch=(e:PointerEvent<HTMLButtonElement>,m:number)=>{
  if(e.button!==0||!active.current||paused||ended.current)return;
  e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);lastTouch.current={m,ms:performance.now()};push(m);
 };
 const button=(m:number,label:string)=><button type="button" key={m} className={m===P?'arduboy-case-reset':'arduboy-control'}
  aria-label={label} data-incher-button={m} disabled={loading||failed||paused} onPointerDown={e=>touch(e,m)}
  onClick={e=>{
   const n=e.nativeEvent as MouseEvent&{pointerType?:string;sourceCapabilities?:{firesTouchEvents?:boolean}};
   if(!e.detail&&!n.pointerType&&!n.sourceCapabilities?.firesTouchEvents&&
    !(lastTouch.current.m===m&&performance.now()-lastTouch.current.ms<350))push(m);
  }}>{m>=A?label:null}</button>;
 const slots:IncherSlots={lcd:<canvas ref={canvas} width={128} height={64} aria-label={t(C.display)}/>,
  directions:[button(U,t(C.up)),button(L,t(C.left)),button(D,t(C.down)),button(R,t(C.right))],
  actions:[button(A,'A'),button(B,'B')],menu:!embedded&&view.scene==='board'&&view.phase<phases.Clear?button(P,t(C.menu)):undefined,native:true,compact:embedded};
 const caption=failed?C.error:loading?C.load:view.scene==='cover'?C.cover:view.scene==='select'?C.select:view.scene==='ending'?C.end:
  view.paused?C.pause:view.phase===phases.Clear?(trial?C.shortClear:view.selected===INCHER_FLOORS-1?C.final:C.clear):view.phase===phases.Lost?(trial?C.shortLost:C.lost):
  view.key?C.haveKey:trial?C.trial:C.walk;
 return <section className="incher-pilot arduboy-device" tabIndex={0} ref={body} lang={languageMode==='ENGLISH'?'en':'ja'}
  data-incher-trial={trial||undefined} aria-label={t(C.title)} onKeyDown={keyboard}
  onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))controls.current();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t(C.back)}</button>}
   <h1>{t(C.title)} <small>{t(C.edition)}</small></h1>
   <button type="button" aria-pressed={music} onClick={()=>{
    audio.current??=new GreenhouseAudio(pocketAudio);void audio.current.set(!music).then(setMusic);
   }}>{t(C.sound)}</button>
  </header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}
   <figcaption aria-live="polite">{view.scene==='select'&&!loading&&!failed&&<strong>{t(floors[view.selected]??C.forever)} · </strong>}{t(caption)}</figcaption>
  </figure>
  {failed&&<button type="button" onClick={()=>retry(v=>v+1)}>{t(C.retry)}</button>}
  {!embedded&&<footer>Incher © Dial (DLeinHellios) ·{' '}
   <a href={asset('COPYING.txt')} target="_blank" rel="noopener noreferrer">MIT</a>{' · '}
   <a href={asset('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{t(C.source)}</a>{' · '}
   <a href={upstream} target="_blank" rel="noopener noreferrer">{t(C.original)}</a>
  </footer>}
 </section>;
}
export default IncherPilot;
