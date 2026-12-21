import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {gameText} from '../../copy';
import {loadRelay,readRelay,RELAY_ROUTES,type RelayInk,type RelayCore} from './relayCore';
import {drawRelay,type RelayScene} from './relayVisual';
import {RelaySound} from './relaySound';
import {usePocketNativeAudio} from '../nativeAudio';
import {focusPocketCabinet} from '../focusPocketCabinet';
import './relay.css';

const T={
 title:['星つなぎの整備便','Satellite Relay Workshop','ほしつなぎの せいびびん'],
 cover:['静かな星の回廊で、中継局に灯りをつなごう。Aで開始。','Link relay lights in a quiet star corridor. Press A.','しずかな ほしの かいろう。ちゅうけいきょくを つなごう。Aで はじめる。'],
 select:['十字キーで回廊を選び、Aで出発。Bで戻る。','Choose a corridor. A starts and B returns.','じゅうじキーで かいろうを えらぶ。Aで すすむ、Bで もどる。'],
 run:['十字で移動。Bで衛星の並びを変え、四角とひし形の枠に重ねる。メーターが満ちたらA。','Steer with the D-pad. B changes satellite alignment. Match both docks and press A when the meter is full.','じゅうじで いどう。Bで えいせいの ならびを かえる。しかくと ひしがたに かさね、メーターが いっぱいなら A。'],
 shortClear:["中継局に灯りがともりました。","The corridor is lit.","あかりが ともった。"],
 clear:['中継局に灯りがともりました。Aで次、Bで一覧。','The corridor is lit. A continues; B selects a route.','あかりが ともった。Aで つぎ、Bで えらぶ。'],
 shortLoss:["時間切れ。","Time is up.","じかんぎれ。"],
 loss:['時間切れ。Aで選択、Bでもう一度。','Time is up. A selects; B retries.','じかんぎれ。Aで えらぶ、Bで もういちど。'],
 end:['8つの回廊すべての灯りがつながりました。','All eight corridors are linked.','8つの かいろうの あかりが つながった。'],
 pause:['一時停止。メニューで再開。','Paused. Menu resumes.','おやすみちゅう。メニューで さいかい。'],
 wait:['星図を読み込み中…','Loading chart…','せいずを よみこみちゅう…'],
 error:['星図を読み込めませんでした。','The chart could not load.','せいずを よみこめなかった。'],
 retry:['読み直す','Retry','よみなおす'],
 screen:['回廊の機体と中継局、並び・合計・時間','Courier, relays, formation, score and time','かいろうの きたい、ちゅうけいきょく、ならび、ごうけい、じかん'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],
 menu:['メニュー','Menu','メニュー'],back:['戻る','Back','もどる'],music:['音楽','Music','おんがく'],
 source:['出典','Source','しゅってん'],build:['ビルド手順','Build','ビルドの てじゅん'],
} as const;
const routes=[
 ['薄明の試験回廊','Dawn Test Corridor','はくめいの しけんかいろう'],['水晶雲の船渠','Quartz Cloud Dock','すいしょうぐもの せんきょ'],
 ['蒼波の測路','Bluewave Passage','あおなみの そくろ'],['双灯の運用線','Twin Lantern Route','そうとうの うんようせん'],
 ['ゆらめく粒子帯','Shimmer Belt','ゆらめく りゅうしたい'],['緑輪の集配局','Jade Orbit Post','りょくりんの しゅうはいきょく'],
 ['銀針の軌道','Silver Compass Orbit','ぎんはりの きどう'],['星屑の終着駅','Stardust Terminal','ほしくずの しゅうちゃくえき'],
] as const;
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
const KEY:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':B,Escape:MENU,p:MENU};
const SAVE='learning-rogue:satellite-relay:v1';
const asset=(name:string)=>new URL('arcade/satellite-relay/'+name,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
export type RelaySlots={lcd:ReactNode;directions:readonly [ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;compact:boolean;native:true;};
type Props={languageMode?:LanguageMode;palette?:RelayInk;coreUrl?:string;embedded?:boolean;paused?:boolean;renderDevice?:(s:RelaySlots)=>ReactNode;
 hostOwnsDeadline?:boolean;untimedTrial?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(wins:boolean)=>void;onScore?:(score:number)=>void;onBack?:()=>void;};
type View={scene:RelayScene;stage:number;phase:number;pause:boolean;};
const INIT:View={scene:'cover',stage:0,phase:0,pause:false};
function gamepad(){
 try{
  const g=Array.from(navigator.getGamepads?.()??[]).find(g=>g?.connected);if(!g)return 0;
  return (g.buttons[14]?.pressed||(g.axes[0]??0)<-.4?L:0)|(g.buttons[15]?.pressed||(g.axes[0]??0)>.4?R:0)|
   (g.buttons[12]?.pressed||(g.axes[1]??0)<-.4?U:0)|(g.buttons[13]?.pressed||(g.axes[1]??0)>.4?D:0)|
   (g.buttons[0]?.pressed?A:0)|(g.buttons[1]?.pressed?B:0)|(g.buttons[9]?.pressed?MENU:0);
 }catch{return 0;}
}
export function SatelliteRelay({languageMode='JAPANESE',palette='original',coreUrl,embedded=false,paused=false,renderDevice,hostOwnsDeadline=false,untimedTrial=false,getSfxLevel,onBack,onPlayable,onTrialEnd,onScore}:Props){
 const trial=embedded&&!!onTrialEnd,root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null);
 const mode=useRef({languageMode,palette,paused,hostOwnsDeadline,getSfxLevel,onPlayable,onTrialEnd,onScore});mode.current={languageMode,palette,paused,hostOwnsDeadline,getSfxLevel,onPlayable,onTrialEnd,onScore};
 const input=useRef({keys:new Map<string,number>(),pointers:new Map<number,number>(),pulse:0,cancel:false});
 const audio=useRef<RelaySound|null>(null),audioScope=usePocketNativeAudio(),live=useRef(false),lastTouch=useRef(-500);
 const wakeEffects=()=>{if(audioScope&&(mode.current.getSfxLevel?.()??0)>0){audio.current??=new RelaySound(audioScope);audio.current.activateEffects();}};
 const [view,setView]=useState<View>(INIT),[loading,setLoading]=useState(true),[error,setError]=useState(false),[retry,setRetry]=useState(0),[music,setMusic]=useState(false);
 const flush=(cancel=true)=>{input.current.keys.clear();input.current.pointers.clear();input.current.pulse=0;input.current.cancel=cancel;};
 useEffect(()=>()=>{audio.current?.dispose();audio.current=null;},[]);
 useEffect(()=>{if(embedded||paused||view.pause||!music)audio.current?.pause();else void audio.current?.resume();},[embedded,paused,view.pause,music]);
 useEffect(()=>{
  let raf=0,last=0,bank=0,releasePad=true,prev=0,pause=false,scene:RelayScene=trial?'gallery':'cover',stage=0,unlocked=1,best=0;
  let qualified=false,ended=false,event=0,viewSig='',drawSig='',core:RelayCore|undefined;
  const abort=new AbortController();
  live.current=false;flush(false);setLoading(true);setError(false);setView(INIT);
  function resetInput(){flush(false);core?.rl_cancel();last=bank=prev=0;releasePad=true;}
  function visibility(){resetInput();if(document.hidden)audio.current?.pause();else if(!pause&&!mode.current.paused)void audio.current?.resume();}
  window.addEventListener('blur',resetInput);document.addEventListener('visibilitychange',visibility);
  const start=(w:RelayCore)=>{scene='gallery';pause=false;event=0;w.rl_begin(stage,trial&&untimedTrial?2:Number(trial));flush(false);};
  function frame(w:RelayCore,ms:number){
   if(abort.signal.aborted)return;
   const m=mode.current,clock=Math.floor(ms/90),inp=input.current;
   if(document.hidden||m.paused)resetInput();else if(!ended){
    if(inp.cancel){w.rl_cancel();inp.cancel=false;prev=0;}
    if(last)bank+=Math.min(132,ms-last);last=ms;
    while(bank>=1000/30){
     bank-=1000/30;
     const pad=gamepad();if(!pad)releasePad=false;
     const now=[...inp.keys.values(),...inp.pointers.values(),inp.pulse,releasePad?0:pad].reduce((v,i)=>v|i,0);
     const fresh=(now&~prev)|inp.pulse;prev=now;inp.pulse=0;
     if(scene==='cover'){if(fresh&(A|B))scene='select';}
     else if(scene==='select'){
      if(fresh&(L|U))stage=Math.max(0,stage-1);else if(fresh&(R|D))stage=Math.min(unlocked-1,stage+1);
      else if(fresh&A)start(w);else if(fresh&B)scene='cover';
     }else if(scene==='end'){if(fresh&(A|B))scene='select';}
     else if(w.rl_get(0)===0){
      if((fresh&MENU)&&!trial){pause=!pause;w.rl_cancel();flush(false);releasePad=true;continue;}
      if(!pause)w.rl_tick(now&63);
      if(event!==w.rl_get(18)){event=w.rl_get(18);if(!audioScope||(m.getSfxLevel?.()??0)>0)audio.current?.effect(w.rl_get(19));}
      if(w.rl_get(10)>0&&!qualified){qualified=true;m.onPlayable?.();}
      const phase=w.rl_get(0);
      if(phase){
       const win=phase===1,score=w.rl_get(12);
       if(trial){ended=true;if(win)m.onScore?.(score);if(win||!m.hostOwnsDeadline)m.onTrialEnd?.(win);}
       else if(win){
        best=Math.max(best,score);unlocked=Math.min(RELAY_ROUTES,Math.max(unlocked,stage+2));
        try{localStorage.setItem(SAVE,JSON.stringify({best,unlocked}));}catch{/* this session still works */}
        m.onScore?.(score);
       }
      }
     }else if(w.rl_get(0)===1){
      if(fresh&A){if(stage===RELAY_ROUTES-1)scene='end';else{++stage;start(w);}}
      else if(fresh&B)scene='select';
     }else if(fresh&A)scene='select';else if(fresh&B)start(w);
    }
   }
   const phase=scene==='gallery'?w.rl_get(0):0;
   const signature=[scene,stage,phase,+pause].join('/');
   if(signature!==viewSig){viewSig=signature;setView({scene,stage,phase,pause});}
   const stamp=[signature,m.languageMode,m.palette,scene==='gallery'?w.rl_get(1):clock,w.rl_get(18),unlocked].join('/');
   if(stamp!==drawSig){
    drawSig=stamp;const ctx=lcd.current?.getContext('2d'),s=scene==='gallery'?readRelay(w):undefined;
    if(ctx)drawRelay(ctx,scene,s,stage,unlocked,pause,m.palette,m.languageMode!=='ENGLISH',clock);
    const names=['phase','tick','x','y','sx','sy','tx','ty','form','stable','done','goal','score','miss','changes','gx','gy','gform','event','note','level','limit','trial','bumps'];
    const attrs:Record<string,string|number|undefined>={scene,stage,pause:+pause,unlocked,debris:s?.debris.map(g=>g.join(':')).join(';'),nodes:s?.nodes.map(g=>g.join(':')).join(';')};
    names.forEach((n,i)=>attrs[n]=s?.a[i]);
    for(const [n,v] of Object.entries(attrs)){const key='data-relay-'+n;
     if(v===undefined)root.current?.removeAttribute(key);else if(root.current?.getAttribute(key)!==String(v))root.current?.setAttribute(key,String(v));
    }
   }
   raf=requestAnimationFrame(t=>frame(w,t));
  }
  void loadRelay(coreUrl??asset('core.wasm'),abort.signal).then(w=>{
   if(abort.signal.aborted)return;core=w;
   if(trial)start(w);else try{
    const loaded=JSON.parse(localStorage.getItem(SAVE)??'{}');
    if(Number.isInteger(loaded.unlocked)&&loaded.unlocked>=1&&loaded.unlocked<=RELAY_ROUTES)unlocked=loaded.unlocked;
    if(Number.isSafeInteger(loaded.best)&&loaded.best>=0)best=loaded.best;
   }catch{/* first visit */}
   live.current=true;setLoading(false);if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);
   raf=requestAnimationFrame(t=>frame(w,t));
  }).catch(()=>{if(!abort.signal.aborted){setLoading(false);setError(true);}});
  return()=>{abort.abort();cancelAnimationFrame(raf);live.current=false;resetInput();window.removeEventListener('blur',resetInput);document.removeEventListener('visibilitychange',visibility);};
 },[audioScope,coreUrl,retry,trial,untimedTrial]);
 const t=(v:Parameters<typeof gameText>[1])=>gameText(languageMode,v);
 const press=(e:KeyboardEvent<HTMLElement>,down:boolean)=>{
  const key=e.key.length===1?e.key.toLowerCase():e.key,n=KEY[key];
  if(!n||e.metaKey||e.ctrlKey||e.altKey||((e.key==='Enter'||e.key===' ')&&e.target instanceof HTMLButtonElement)||embedded&&n===MENU)return;
  e.preventDefault();if(!down){input.current.keys.delete(e.code);return;}if(!live.current||paused||e.repeat)return;
  wakeEffects();input.current.keys.set(e.code,n);input.current.pulse|=n;
 };
 const down=(e:PointerEvent<HTMLButtonElement>,n:number)=>{
  if(!live.current||paused||e.button!==0)return;
  e.preventDefault();wakeEffects();e.currentTarget.setPointerCapture(e.pointerId);lastTouch.current=performance.now();
  input.current.pointers.set(e.pointerId,n);input.current.pulse|=n;
 };
 const up=(e:PointerEvent<HTMLButtonElement>,cancel=false)=>{
  const held=input.current.pointers.get(e.pointerId);
  input.current.pointers.delete(e.pointerId);
  if(cancel&&held!==undefined&&![...input.current.keys.values(),...input.current.pointers.values()].includes(held))input.current.pulse&=~held;
 };
 const button=(n:number,label:string)=><button key={n} type="button" className={n===MENU?'arduboy-case-reset':'arduboy-control'} aria-label={label}
  data-relay-control={n} disabled={loading||error||paused} onPointerDown={e=>down(e,n)} onPointerUp={e=>up(e)}
  onPointerCancel={e=>up(e,true)} onLostPointerCapture={e=>up(e,true)}
  onClick={e=>{if(!e.detail&&!paused&&live.current&&performance.now()-lastTouch.current>375)input.current.pulse|=n;}}>{n>=A?label:null}</button>;
 const caption=error?T.error:loading?T.wait:view.scene==='cover'?T.cover:view.scene==='select'?T.select:view.scene==='end'?T.end:
  view.pause?T.pause:view.phase===1?(trial?T.shortClear:T.clear):view.phase===2?(trial?T.shortLoss:T.loss):T.run;
 const slots:RelaySlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t(T.screen)}/>,
  directions:[button(U,t(T.up)),button(L,t(T.left)),button(D,t(T.down)),button(R,t(T.right))],actions:[button(A,'A'),button(B,'B')],
  menu:!embedded&&view.scene==='gallery'&&!view.phase?button(MENU,t(T.menu)):undefined,native:true,compact:embedded};
 return <section className="satellite-relay arduboy-device" tabIndex={0} ref={root} lang={languageMode==='ENGLISH'?'en':'ja'}
  aria-label={t(T.title)} onKeyDown={e=>press(e,true)} onKeyUp={e=>press(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))flush();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t(T.back)}</button>}
   <h1>{t(T.title)}</h1>
   <button type="button" aria-pressed={music} onClick={()=>{audio.current??=new RelaySound(audioScope);void audio.current.set(!music).then(setMusic);}}>{t(T.music)}</button>
  </header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}
   <figcaption>{view.scene==='select'&&!loading&&!error&&<strong>{t(routes[view.stage])} · </strong>}{t(caption)}</figcaption></figure>
  {error&&<button type="button" onClick={()=>setRetry(v=>v+1)}>{t(T.retry)}</button>}
  {!embedded&&<footer>Freezing Snail ©2023 · <a href={asset('COPYING.txt')} target="_blank" rel="noopener noreferrer">MIT</a>{' · '}
   <a href={asset('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{t(T.source)}</a>{' · '}
   <a href={asset('BUILD.txt')} target="_blank" rel="noopener noreferrer">{t(T.build)}</a></footer>}
 </section>;
}
export default SatelliteRelay;
