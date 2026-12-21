import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {gameText} from '../../copy';
import {loadPost,getPost,POST_ROUTES,type PostInk,type PostCore} from './pressCore';
import {drawPost,type PostScene} from './pressVisual';
import {PostSound} from './pressSound';
import {usePocketNativeAudio} from '../nativeAudio';
import {focusPocketCabinet} from '../focusPocketCabinet';
import './press.css';

const T={
 title:['活字のこみち','Letterpress Paths','かつじの こみち'],
 cover:['活字を届け、工房の印刷機を動かそう。Aではじめる。','Deliver loose type and light the workshop. A starts.','かつじを とどけて、こうぼうを うごかそう。Aで はじめる。'],
 select:['十字で小径を選び、Aで出発、Bで戻る。','Choose a passage. A starts; B returns.','じゅうじで こみちを えらぶ。Aで すすむ、Bで もどる。'],
 run:['左上と右下でA。左右で足場を渡り、はしごで上下に切り替える。空荷の帰りはBでひとつ飛ばせる。','A picks up at upper left and prints at lower right. Step Left/Right and switch levels at ladders. B skips a tray when empty.','ひだりうえと みぎしたで A。ひだり・みぎで わたり、はしごで うえ・した。からの かえりは Bで ひとつ とべる。'],
 clear:['印刷できました。Aで次へ、Bで選び直す。','Prints complete. A continues; B chooses.','いんさつ できた。Aで つぎへ、Bで えらぶ。'],
 loss:['印刷できませんでした。Aで選択、Bでもう一度。','Could not finish printing. A selects, B retries.','いんさつ できなかった。Aで えらぶ、Bで もういちど。'],
 trialClear:['活字を2つ印刷しました！','Printed both deliveries!','かつじを 2つ すったよ！'],
 trialSlip:['足場でつまずき、手袋がなくなりました。','No work gloves left after slipping.','あしばで つまずいて、てぶくろが なくなった。'],
 trialTime:['時間切れです。','Time is up.','じかんぎれ。'],
 end:['8つの工房すべてに活字を届けました。','All eight workshops received their type.','8つの こうぼうに かつじを とどけた。'],
 pause:['一時停止。メニューで再開。','Paused. Menu resumes.','おやすみちゅう。メニューで さいかい。'],
 wait:['工房を読み込み中…','Loading the workshop…','こうぼうを よみこみちゅう…'],
 error:['工房を読み込めませんでした。','The workshop could not load.','こうぼうを よみこめなかった。'],
 retry:['読み直す','Retry','よみなおす'],
 screen:['工房の二段の足場、印刷部数と残り時間','Two shelf lanes, print count and time','こうぼうの ふただんの あしば、いんさつの かずと のこり じかん'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],
 menu:['メニュー','Menu','メニュー'],back:['戻る','Back','もどる'],music:['音楽','Music','おんがく'],
 source:['出典','Source','しゅってん'],build:['ビルド手順','Build','ビルドの てじゅん'],
} as const;
const routes=[
 ['木箱の小径','Crate Aisle','きばこの こみち'],['染み紙工房','Blotting Paper Studio','しみがみ こうぼう'],
 ['封蝋棚','Sealing Wax Loft','ふうろうだな'],['双窓の梁','Twin-window Beam','ふたまどの はり'],
 ['インクの渡し棚','Ink Crossing','インクの わたしだな'],['回転版の天蓋','Rotary Canopy','かいてんばんの てんがい'],
 ['真鍮時計の廊下','Brass Clock Hall','しんちゅうどけいの ろうか'],['巻紙の本工房','Paper-roll Press','まきがみの ほんこうぼう'],
] as const;
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
const KEY:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':B,Escape:MENU,p:MENU};
const SAVE='learning-rogue:letterpress-paths:v1';
const asset=(name:string)=>new URL('arcade/letterpress-paths/'+name,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
export type PostSlots={lcd:ReactNode;directions:readonly [ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;compact:boolean;native:true;};
type Props={languageMode?:LanguageMode;palette?:PostInk;coreUrl?:string;embedded?:boolean;paused?:boolean;renderDevice?:(s:PostSlots)=>ReactNode;
 hostOwnsDeadline?:boolean;untimedTrial?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(wins:boolean)=>void;onScore?:(score:number)=>void;onBack?:()=>void;};
type View={scene:PostScene;stage:number;phase:number;pause:boolean;};
const INIT:View={scene:'cover',stage:0,phase:0,pause:false};
function gamepad(){
 try{
  const g=Array.from(navigator.getGamepads?.()??[]).find(g=>g?.connected);if(!g)return 0;
  return (g.buttons[14]?.pressed||(g.axes[0]??0)<-.4?L:0)|(g.buttons[15]?.pressed||(g.axes[0]??0)>.4?R:0)|
   (g.buttons[12]?.pressed||(g.axes[1]??0)<-.4?U:0)|(g.buttons[13]?.pressed||(g.axes[1]??0)>.4?D:0)|
   (g.buttons[0]?.pressed?A:0)|(g.buttons[1]?.pressed?B:0)|(g.buttons[9]?.pressed?MENU:0);
 }catch{return 0;}
}
export function LetterpressPaths({languageMode='JAPANESE',palette='original',coreUrl,embedded=false,paused=false,renderDevice,hostOwnsDeadline=false,untimedTrial=false,getSfxLevel,onBack,onPlayable,onTrialEnd,onScore}:Props){
 const trial=embedded&&!!onTrialEnd,root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null);
 const mode=useRef({languageMode,palette,paused,hostOwnsDeadline,getSfxLevel,onPlayable,onTrialEnd,onScore});mode.current={languageMode,palette,paused,hostOwnsDeadline,getSfxLevel,onPlayable,onTrialEnd,onScore};
 const input=useRef({keys:new Map<string,number>(),pointers:new Map<number,number>(),pulse:0,cancel:false});
 const audio=useRef<PostSound|null>(null),audioScope=usePocketNativeAudio(),live=useRef(false),lastTouch=useRef(-500);
 const wakeEffects=()=>{if(audioScope&&(mode.current.getSfxLevel?.()??0)>0){audio.current??=new PostSound(audioScope);audio.current.activateEffects();}};
 const [view,setView]=useState<View>(INIT),[loading,setLoading]=useState(true),[error,setError]=useState(false),[retry,setRetry]=useState(0),[music,setMusic]=useState(false);
 const flush=(cancel=true)=>{input.current.keys.clear();input.current.pointers.clear();input.current.pulse=0;input.current.cancel=cancel;};
 useEffect(()=>()=>{audio.current?.dispose();audio.current=null;},[]);
 useEffect(()=>{if(embedded||paused||view.pause||!music)audio.current?.pause();else void audio.current?.resume();},[embedded,paused,view.pause,music]);
 useEffect(()=>{
  let raf=0,last=0,bank=0,releasePad=true,prev=0,pause=false,scene:PostScene=trial?'gallery':'cover',stage=0,unlocked=1,best=0;
  let qualified=false,ended=false,event=0,viewSig='',drawSig='',core:PostCore|undefined;
  const abort=new AbortController();
  live.current=false;flush(false);setLoading(true);setError(false);setView(INIT);
  function resetInput(){flush(false);core?.lp_cancel();last=bank=prev=0;releasePad=true;}
  function visibility(){resetInput();if(document.hidden)audio.current?.pause();else if(!pause&&!mode.current.paused)void audio.current?.resume();}
  window.addEventListener('blur',resetInput);document.addEventListener('visibilitychange',visibility);
  const start=(w:PostCore)=>{scene='gallery';pause=false;event=0;w.lp_begin(stage,trial&&untimedTrial?2:Number(trial));flush(false);};
  function frame(w:PostCore,ms:number){
   if(abort.signal.aborted)return;
   const m=mode.current,clock=Math.floor(ms/90),inp=input.current;
   if(document.hidden||m.paused)resetInput();else if(!ended){
    if(inp.cancel){w.lp_cancel();inp.cancel=false;prev=0;}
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
     else if(w.lp_get(0)===0){
      if((fresh&MENU)&&!trial){pause=!pause;w.lp_cancel();flush(false);releasePad=true;continue;}
      if(!pause)w.lp_tick(now&63);
      if(event!==w.lp_get(19)){event=w.lp_get(19);if(!audioScope||(m.getSfxLevel?.()??0)>0)audio.current?.effect(w.lp_get(20));}
      if(w.lp_get(9)>0&&!qualified){qualified=true;m.onPlayable?.();}
      const phase=w.lp_get(0);
      if(phase){
       const win=phase===1,score=w.lp_get(12);
       if(trial){ended=true;if(win)m.onScore?.(score);if(win||phase===2||!m.hostOwnsDeadline)m.onTrialEnd?.(win);}
       else if(win){
        best=Math.max(best,score);unlocked=Math.min(POST_ROUTES,Math.max(unlocked,stage+2));
        try{localStorage.setItem(SAVE,JSON.stringify({best,unlocked}));}catch{/* this session still works */}
        m.onScore?.(score);
       }
      }
     }else if(w.lp_get(0)===1){
      if(fresh&A){if(stage===POST_ROUTES-1)scene='end';else{++stage;start(w);}}
      else if(fresh&B)scene='select';
     }else if(fresh&A)scene='select';else if(fresh&B)start(w);
    }
   }
   const phase=scene==='gallery'?w.lp_get(0):0;
   const signature=[scene,stage,phase,+pause].join('/');
   if(signature!==viewSig){viewSig=signature;setView({scene,stage,phase,pause});}
   const stamp=[signature,m.languageMode,m.palette,scene==='gallery'?w.lp_get(1):clock,w.lp_get(19),unlocked].join('/');
   if(stamp!==drawSig){
    drawSig=stamp;const ctx=lcd.current?.getContext('2d'),s=scene==='gallery'?getPost(w):undefined;
    if(ctx)drawPost(ctx,scene,s,stage,unlocked,pause,m.palette,m.languageMode!=='ENGLISH',clock);
    const names=['phase','tick','lane','col','tlane','tcol','flight','flight-length','vault-flight','letters','loaded','goal','score','steps','vaults','falls','gloves','dir','tries','event','note','recover','avoid','collects','crosses','level','trial','limit','press','cross','press-age','maxlife'];
    const attrs:Record<string,string|number|undefined>={scene,stage,pause:+pause,unlocked,walks:s?.walks.map(g=>g.join('')).join(';'),targets:s?.targets.map(g=>g.join('')).join(';')};
    names.forEach((n,i)=>attrs[n]=s?.a[i]);
    for(const [n,v] of Object.entries(attrs)){const key='data-post-'+n;
     if(v===undefined)root.current?.removeAttribute(key);else if(root.current?.getAttribute(key)!==String(v))root.current?.setAttribute(key,String(v));
    }
   }
   raf=requestAnimationFrame(t=>frame(w,t));
  }
  void loadPost(coreUrl??asset('core.wasm'),abort.signal).then(w=>{
   if(abort.signal.aborted)return;core=w;
   if(trial)start(w);else try{
    const loaded=JSON.parse(localStorage.getItem(SAVE)??'{}');
    if(Number.isInteger(loaded.unlocked)&&loaded.unlocked>=1&&loaded.unlocked<=POST_ROUTES)unlocked=loaded.unlocked;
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
  data-post-control={n} disabled={loading||error||paused} onPointerDown={e=>down(e,n)} onPointerUp={e=>up(e)}
  onPointerCancel={e=>up(e,true)} onLostPointerCapture={e=>up(e,true)}
  onClick={e=>{if(!e.detail&&!paused&&live.current&&performance.now()-lastTouch.current>375)input.current.pulse|=n;}}>{n>=A?label:null}</button>;
 const caption=error?T.error:loading?T.wait:view.scene==='cover'?T.cover:view.scene==='select'?T.select:view.scene==='end'?T.end:
  view.pause?T.pause:view.phase===1?(embedded?T.trialClear:T.clear):view.phase>=2?(embedded?(view.phase===2?T.trialSlip:T.trialTime):T.loss):T.run;
 const slots:PostSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t(T.screen)}/>,
  directions:[button(U,t(T.up)),button(L,t(T.left)),button(D,t(T.down)),button(R,t(T.right))],actions:[button(A,'A'),button(B,'B')],
  menu:!embedded&&view.scene==='gallery'&&!view.phase?button(MENU,t(T.menu)):undefined,native:true,compact:embedded};
 return <section className="letterpress-paths arduboy-device" tabIndex={0} ref={root} lang={languageMode==='ENGLISH'?'en':'ja'}
  aria-label={t(T.title)} onKeyDown={e=>press(e,true)} onKeyUp={e=>press(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))flush();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t(T.back)}</button>}
   <h1>{t(T.title)}</h1>
   <button type="button" aria-pressed={music} onClick={()=>{audio.current??=new PostSound(audioScope);void audio.current.set(!music).then(setMusic);}}>{t(T.music)}</button>
  </header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}
   <figcaption>{view.scene==='select'&&!loading&&!error&&<strong>{t(routes[view.stage])} · </strong>}{t(caption)}</figcaption></figure>
  {error&&<button type="button" onClick={()=>setRetry(v=>v+1)}>{t(T.retry)}</button>}
  {!embedded&&<footer>Press Play On Tape ©2019 · <a href={asset('COPYING.txt')} target="_blank" rel="noopener noreferrer">BSD-3</a>{' · '}
   <a href={asset('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{t(T.source)}</a>{' · '}
   <a href={asset('BUILD.txt')} target="_blank" rel="noopener noreferrer">{t(T.build)}</a></footer>}
 </section>;
}
export default LetterpressPaths;
