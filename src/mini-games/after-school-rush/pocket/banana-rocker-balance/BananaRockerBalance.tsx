import { usePocketNativeAudio } from '../nativeAudio';
import { focusPocketCabinet } from '../focusPocketCabinet';
import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {gameText} from '../../copy';
import {balanceSnapshot,balanceCore,BALANCE_STAGES,type BalanceInk,type BalanceCore} from './balanceCore';
import {drawBalance,type BalanceScene} from './balanceVisual';
import {BalanceSound,playCabinetEffect} from './balanceSound';
import { usePocketEffects } from '../pocketSound';
import { BANANA_ROCKER_BALANCE_KEY } from '../licensedEntries';
import './balance.css';

const T={
 title:['バナナロッカー','Banana Rocker','バナナロッカー'],
 edition:['学ロ・バランス工房','Learning Rogue: Balance Workshop','がくロ・バランス こうぼう'],
 cover:['文化祭のバランス工房へ。バナナの揺れを観察して、倒さずに実験を成功させよう。','At the school fair, keep a banana rocking without tipping it over.','ぶんかさいの バランスこうぼう。バナナを たおさず ゆらそう。'],
 select:['左右で工作台を選び、Aで開始。Bでタイトルへ戻ります。','Left/Right selects a bench. A begins; B returns.','ひだり・みぎで えらび、Aで はじめる。Bで もどる。'],
 trial:['矢印と同じ側を押して加速。左右かA・Bで傾け、上下でブレーキ。','Lean with the swing using Left/Right or A/B. Up/Down brakes.','やじるしと おなじ ほうへ。ひだり・みぎか A・B。うえ・したで ブレーキ。'],
 walk:['揺れの矢印に合わせると加速。目標点と回数を満たそう。','Match the swing to build momentum. Reach both the score and swing goals.','やじるしに あわせると はやくなる。てんと かいすうを あつめよう。'],
 warning:['揺れが大きい！ 上か下でブレーキ。','Too much swing! Press Up or Down to brake.','ゆれが おおきい！ うえか したで ブレーキ。'],
 clear:['実験成功！ Aで次へ、Bで工作台の一覧へ。','Experiment complete! A continues; B returns to the bench list.','じっけん せいこう！ Aで つぎ、Bで えらぶ。'],
 shortClear:['バランスを保てた！','You kept the balance!','バランスを たもてた！'],
 fallen:['バナナが倒れた。Aで一覧に戻る、Bで再挑戦。','The banana tipped. A selects a bench; B retries.','バナナが たおれた。Aで えらぶ、Bで さいちょうせん。'],
 shortLost:['バナナが倒れた。','The banana tipped.','バナナが たおれた。'],
 end:['全ての工作台をクリア！ AかBで一覧へ。','All benches cleared! A or B returns to the list.','ぜんぶの だいを クリア！ Aか Bで えらぶ。'],
 paused:['一時停止中。メニューかEscで再開。','Paused. Menu or Esc resumes.','やすみちゅう。メニューか Escで さいかい。'],
 load:['工房を読み込み中…','Loading the workshop…','こうぼうを よみこみちゅう…'],
 error:['工房を読み込めませんでした。','Could not load the workshop.','こうぼうを よみこめなかった。'],
 retry:['読み直す','Retry','よみなおす'],
 display:['バナナの揺れ、方向、勢い、目標点と回数','Balance, swing direction, momentum, points and swing goal','バナナの ゆれ、ほうこう、いきおい、めあて'],
 up:['上（ブレーキ）','Up (brake)','うえ（ブレーキ）'],down:['下（ブレーキ）','Down (brake)','した（ブレーキ）'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],menu:['メニュー','Menu','メニュー'],back:['戻る','Back','もどる'],
 music:['音楽','Music','おんがく'],source:['出典','Source notice','しゅってん'],build:['ビルド手順','Build instructions','ビルドの てじゅん'],
 rules:['原作コード','Original rules','げんさく コード'],
} as const;
const benches=[
 ['準備台','Warm-up Bench','じゅんびだい'],['木のゆりかご','Cedar Cradle','きの ゆりかご'],['風見台','Wind Bench','かざみだい'],
 ['紙のばね','Paper Springs','かみの ばね'],['青磁の軸','Celadon Axis','せいじの じく'],['鈴の天秤','Bell Balance','すずの てんびん'],
 ['光の支点','Light Pivot','ひかりの してん'],['真夜中の計測','Midnight Measure','まよなかの けいそく'],['まつりの大実験','Festival Finale','まつりの だいじっけん'],
] as const;
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
const KEY:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,' ':D,z:A,x:B,Enter:A,Escape:MENU,p:MENU};
const SAVE='learning-rogue:banana-rocker-balance:v1';
const asset=(name:string)=>new URL('arcade/banana-rocker-balance/'+name,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
const original='https://github.com/rocktronica/banana_rocker/blob/1fc2f1bf61ca9b8a01d75aefac933191e3cad8bc/banana_rocker/banana_rocker.ino#L282-L288';
export type BalanceSlots={lcd:ReactNode;directions:readonly [ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;compact:boolean;native:true;};
type Props={languageMode?:LanguageMode;palette?:BalanceInk;coreUrl?:string;embedded?:boolean;paused?:boolean;renderDevice?:(s:BalanceSlots)=>ReactNode;
 onPlayable?:()=>void;onTrialEnd?:(wins:boolean)=>void;onScore?:(score:number)=>void;onBack?:()=>void;};
type View={scene:BalanceScene;stage:number;phase:number;danger:boolean;pause:boolean;};
const INIT:View={scene:'cover',stage:0,phase:0,danger:false,pause:false};
function wMask(){
 try{
  const g=Array.from(navigator.getGamepads?.()??[]).find(g=>g?.connected);if(!g)return 0;
  return (g.buttons[14]?.pressed||(g.axes[0]??0)<-.4?L:0)|(g.buttons[15]?.pressed||(g.axes[0]??0)>.4?R:0)|
   (g.buttons[12]?.pressed||(g.axes[1]??0)<-.4?U:0)|(g.buttons[13]?.pressed||(g.axes[1]??0)>.4?D:0)|
   (g.buttons[0]?.pressed?A:0)|(g.buttons[1]?.pressed?B:0)|(g.buttons[9]?.pressed?MENU:0);
 } catch{return 0;}
}
export function BananaRockerBalance({languageMode='JAPANESE',palette='original',coreUrl,embedded=false,paused=false,renderDevice,onBack,onPlayable,onTrialEnd,onScore}:Props){
 const pocketAudio=usePocketNativeAudio();
 const trial=embedded&&!!onTrialEnd,root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null);
 const mode=useRef({languageMode,palette,paused,onPlayable,onTrialEnd,onScore});mode.current={languageMode,palette,paused,onPlayable,onTrialEnd,onScore};
 const devices=useRef({keys:new Map<string,number>(),pointers:new Map<number,number>(),pulse:0,last:0});
 const audio=useRef<BalanceSound|null>(null),live=useRef(false),lastTouch=useRef(-500);
 const [view,setView]=useState<View>(INIT),[load,setLoad]=useState(true),[error,setError]=useState(false),[retry,setRetry]=useState(0),[music,setMusic]=useState(false);
 const effects=usePocketEffects(BANANA_ROCKER_BALANCE_KEY,paused||view.pause);
 const flush=()=>{devices.current.keys.clear();devices.current.pointers.clear();devices.current.pulse=0;};
 useEffect(()=>()=>{audio.current?.dispose();audio.current=null;},[]);
 useEffect(()=>{if(embedded||paused||view.pause||!music)audio.current?.pause();else void audio.current?.resume();},[embedded,paused,view.pause,music]);
 useEffect(()=>{
  let raf=0,ms0=0,bank=0,releasePad=true,prev=0,gamePause=false,scene:BalanceScene=trial?'work':'cover',stage=0,unlocked=1,best=0;
  let result=false,reported=false,ended=false,event=0,viewSig='',scratchSig='';
  const abort=new AbortController();
  live.current=false;flush();setLoad(true);setError(false);setView(INIT);
  function clear(){flush();ms0=bank=prev=0;releasePad=true;}
  function visible(){clear();if(document.hidden)audio.current?.pause();else if(!gamePause&&!mode.current.paused)void audio.current?.resume();}
  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',visible);
  const start=(w:BalanceCore)=>{scene='work';gamePause=result=false;event=0;w.br_begin(stage,Number(trial));flush();};
  function loop(w:BalanceCore,ms:number){
   if(abort.signal.aborted)return;
   const m=mode.current,clock=Math.floor(ms/100),d=devices.current;
   if(document.hidden||m.paused){clear();}else if(!ended){
    if(ms0)bank+=Math.min(132,ms-ms0);
    ms0=ms;
    while(bank>=1000/30){
     bank-=1000/30;
     const gp=wMask();if(!gp)releasePad=false;
     const now=[...d.keys.values(),...d.pointers.values(),d.pulse,releasePad?0:gp].reduce((v,p)=>v|p,0);
     const fresh=(now&~prev)|d.pulse;prev=now;d.pulse=0;
     if(scene==='cover'){if(fresh&(A|B))scene='select';}
     else if(scene==='select'){
      if(fresh&(L|U))stage=Math.max(0,stage-1);else if(fresh&(R|D))stage=Math.min(unlocked-1,stage+1);
      else if(fresh&A)start(w);else if(fresh&B)scene='cover';
     }else if(scene==='end'){if(fresh&(A|B))scene='select';}
     else if(!result){
      if((fresh&MENU)&&!trial)gamePause=!gamePause;
      else if(!gamePause)w.br_tick(now&63);
      if(event!==w.br_get(13)){event=w.br_get(13);playCabinetEffect(w.br_get(14),effects.notes);}
      // A lean starts the physics; only finishing a scoring swing discovers the full game.
      if(w.br_get(26)>0&&!reported){reported=true;m.onPlayable?.();}
      const state=w.br_get(0);
      if(state>=3){
       const win=state===3;result=true;
       if(trial){ended=true;const score=w.br_get(7);if(win)m.onScore?.(score);m.onTrialEnd?.(win);}
       else if(win){best=Math.max(best,w.br_get(7));unlocked=Math.min(BALANCE_STAGES,Math.max(unlocked,stage+2));
        try{localStorage.setItem(SAVE,JSON.stringify({best,unlocked}));}catch{/* session only */}
        m.onScore?.(w.br_get(7));
       }
      }
     }else if(w.br_get(0)===3){
      if(fresh&A){if(stage===BALANCE_STAGES-1)scene='end';else{++stage;start(w);}}
      else if(fresh&B)scene='select';
     }else if(fresh&A)scene='select';else if(fresh&B)start(w);
    }
   }
   const phase=scene==='work'?w.br_get(0):0,danger=scene==='work'&&(w.br_get(5)>=8200||Math.abs(w.br_get(6))*100>=w.br_get(15)*65);
   const ui=[scene,stage,phase,+gamePause,+danger].join('/');
   if(ui!==viewSig){viewSig=ui;setView({scene,stage,phase,danger,pause:gamePause});}
   const signature=[ui,m.languageMode,m.palette,scene==='work'&&!m.paused?Math.floor(ms/16):phase,scene!=='work'?clock:0].join('/');
   if(signature!==scratchSig){
    scratchSig=signature;const ctx=lcd.current?.getContext('2d');const st=scene==='work'?balanceSnapshot(w):undefined;
    if(ctx)drawBalance(ctx,scene,st,stage,unlocked,gamePause,m.palette,m.languageMode!=='ENGLISH',clock);
    const names=['phase','tick','frame','side','direction','energy','angle','score','arcs','goal','arc-goal','period','played','event','note','threshold','brakes','pushes','peak','level','trial','wind','steady','growth','matched','braked','scoring-arcs','fall-tick'];
    const attributes:Record<string,string|number|undefined>={scene,stage,unlocked,pause:+gamePause,qualified:st?Number(st[26]>0):undefined};
    names.forEach((n,i)=>{attributes[n]=st?.[i];});
    for(const [name,v] of Object.entries(attributes)){const attr='data-balance-'+name;
     if(v===undefined)root.current?.removeAttribute(attr);else if(root.current?.getAttribute(attr)!==String(v))root.current?.setAttribute(attr,String(v));
    }
   }
   raf=requestAnimationFrame(t=>loop(w,t));
  }
  void balanceCore(coreUrl??asset('core.wasm'),abort.signal).then(w=>{
   if(abort.signal.aborted)return;
   if(trial)start(w);else try{
    const save=JSON.parse(localStorage.getItem(SAVE)??'{}');
    if(Number.isInteger(save.unlocked)&&save.unlocked>=1&&save.unlocked<=BALANCE_STAGES)unlocked=save.unlocked;
    if(Number.isSafeInteger(save.best)&&save.best>=0)best=save.best;
   }catch{/* first play */}
   live.current=true;setLoad(false);if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);
   raf=requestAnimationFrame(t=>loop(w,t));
  }).catch(()=>{if(!abort.signal.aborted){setLoad(false);setError(true);}});
  return()=>{abort.abort();cancelAnimationFrame(raf);live.current=false;clear();window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',visible);};
 },[coreUrl,retry,trial]);

 const t=(v:Parameters<typeof gameText>[1])=>gameText(languageMode,v);
 const press=(e:KeyboardEvent<HTMLElement>,down:boolean)=>{
  const k=e.key.length===1?e.key.toLowerCase():e.key,n=KEY[k];
  if(!n||e.metaKey||e.ctrlKey||e.altKey||(e.key==='Enter'&&e.target instanceof HTMLButtonElement)||embedded&&n===MENU)return;
  e.preventDefault();if(!down){devices.current.keys.delete(e.code);return;}
  if(!live.current||paused||e.repeat)return;
  devices.current.keys.set(e.code,n);devices.current.pulse|=n;
 };
 const down=(e:PointerEvent<HTMLButtonElement>,n:number)=>{
  if(!live.current||paused||e.button!==0)return;
  e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);lastTouch.current=performance.now();
  devices.current.pointers.set(e.pointerId,n);devices.current.pulse|=n;
 };
 const up=(e:PointerEvent<HTMLButtonElement>)=>devices.current.pointers.delete(e.pointerId);
 const button=(n:number,label:string)=><button key={n} type="button" className={n===MENU?'arduboy-case-reset':'arduboy-control'} aria-label={label}
  data-balance-control={n} disabled={load||error||paused} onPointerDown={e=>down(e,n)} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up}
  onClick={e=>{if(!e.detail&&!paused&&live.current&&performance.now()-lastTouch.current>375)devices.current.pulse|=n;}}>{n>=A?label:null}</button>;
 const caption=error?T.error:load?T.load:view.scene==='cover'?T.cover:view.scene==='select'?T.select:view.scene==='end'?T.end:
  view.pause?T.paused:view.phase===3?(trial?T.shortClear:T.clear):view.phase===4?(trial?T.shortLost:T.fallen):view.danger?T.warning:trial?T.trial:T.walk;
 const slots:BalanceSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t(T.display)}/>,
  directions:[button(U,t(T.up)),button(L,t(T.left)),button(D,t(T.down)),button(R,t(T.right))],actions:[button(A,'A'),button(B,'B')],
  menu:!embedded&&view.scene==='work'&&view.phase<3?button(MENU,t(T.menu)):undefined,native:true,compact:embedded};
 return <section className="banana-rocker-balance arduboy-device" tabIndex={0} ref={root} lang={languageMode==='ENGLISH'?'en':'ja'}
  aria-label={t(T.title)} onKeyDown={e=>press(e,true)} onKeyUp={e=>press(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))flush();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t(T.back)}</button>}
   <h1>{t(T.title)}<small>{t(T.edition)}</small></h1>
   <button type="button" aria-pressed={music} onClick={()=>{audio.current??=new BalanceSound(pocketAudio);void audio.current.set(!music).then(setMusic);}}>{t(T.music)}</button>
  </header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}
   <figcaption>{view.scene==='select'&&!load&&!error&&<strong>{t(benches[view.stage])} · </strong>}{t(caption)}</figcaption></figure>
  {error&&<button type="button" onClick={()=>setRetry(v=>v+1)}>{t(T.retry)}</button>}
  {!embedded&&<footer>Banana Rocker © Tommy (rockTronica) · <a href={asset('COPYING.txt')} target="_blank" rel="noopener noreferrer">MIT</a>{' · '}
   <a href={asset('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{t(T.source)}</a>{' · '}
   <a href={original} target="_blank" rel="noopener noreferrer">{t(T.rules)}</a>{' · '}
   <a href={asset('BUILD.txt')} target="_blank" rel="noopener noreferrer">{t(T.build)}</a></footer>}
 </section>;
}
export default BananaRockerBalance;
