import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {usePocketNativeAudio} from '../nativeAudio';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {TAILWIND_ROOMS,openTailwind,readTailwind,type TailwindCore,type TailwindFrame,type TailwindPalette} from './tailwindCore';
import {TailwindSound} from './tailwindSfx';
import {drawTailwind,type TailwindScene} from './tailwindDraw';
import './tailwind-handoff-lab.css';

const words={
 title:['追い風バトン工房','Tailwind Handoff Lab','おいかぜ バトン こうぼう'],
 cover:['Aでリレーコースを選ぶ。風を読んでバトンを渡そう。','Press A to choose a relay. Read the wind to pass the baton.','Aで リレーコースを えらぶ。かぜを よんで バトンを わたそう。'],
 choose:['左右でコースを選び、Aで開始。Bで戻る。','Left/Right picks a relay. A starts; B goes back.','さゆうで えらぶ。Aで はじめる。Bで もどる。'],
 task:['十字キーで速さを選び、予想の差（＋は先、−は後）が目安の範囲ならAでバトンを渡す。Bで一度だけ元気を補給。','Choose a pace. A positive gap means ahead; negative means behind. If the gap fits, press A to hand off. B restores charge once.','じゅうじキーで はやさを えらぶ。よそうの さは ＋が さき、−が あと。めやすの はんいなら Aで バトンを わたす。Bで いちどだけ げんきが もどる。'],
 win:['リレー成功！ Aで次のコース、Bで選択に戻る。','Relay complete! A opens the next relay; B chooses a course.','リレー せいこう！ Aで つぎ、Bで コースを えらぶ。'],
 shortWin:['リレー成功！','Relay complete!','リレー せいこう！'],
 time:['時間切れ。Aでコースを選ぶ、Bでもう一度。','Time up. A chooses a course; B tries again.','じかんぎれ。Aで えらぶ、Bで もういちど。'],
 shortTime:['時間切れ。','Time is up.','じかんぎれ。'],
 limit:['必要な回数の受け渡しができなかった。Aで選択、Bでもう一度。','The handoff requirement was missed. A chooses a course; B retries.','ひつような かいすうに とどかなかった。Aで えらぶ、Bで もういちど。'],
 shortLimit:['バトンが届かなかった。','The baton did not reach its mark.','バトンが とどかなかった。'],
 pause:['一時停止。メニューで再開。','Paused. Menu resumes.','やすみちゅう。メニューで つづける。'],
 end:['8つのリレーをクリア！ Aでコースを選ぶ。','All eight relays clear! A returns to the courses.','8つの リレーを クリア！ Aで コースを えらぶ。'],
 loading:['バトン工房を準備中…','Opening the handoff lab…','バトン こうぼうの じゅんびちゅう…'],
 fail:['バトン工房を開けませんでした。','Could not open the handoff lab.','バトン こうぼうを ひらけなかった。'],
 retry:['読み直す','Reload','よみなおす'],lcd:['リレー、相手の速さ、風、準備の元気','Relay, partner pace, wind and available charge','リレー、あいての はやさ、かぜ、のこりの げんき'],
 handoffs:['受け渡し','Handoffs','うけわたし'],charge:['残りの元気','Charge left','のこり げんき'],gap:['予想の差','Projected gap','よそうの さ'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上へ','Up','うえへ'],down:['下へ','Down','したへ'],
 menu:['メニュー','Menu','メニュー'],back:['戻る','Back','もどる'],sound:['ゲーム音','Game sounds','ゲームのおと'],
 source:['出典','Source','しゅってん'],build:['ビルド手順','Build','ビルドの てじゅん'],
} as const;
const L=1,R=2,U=4,D=8,A=16,B=32,M=64;
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':B,Escape:M,p:M};
const SAVE='learning-rogue:tailwind-handoff-lab:v1',SOUND=SAVE+':sound';
const asset=(name:string)=>new URL('arcade/tailwind-handoff-lab/'+name,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
export type TailwindDeviceSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;compact:boolean;native:true};
type Props={languageMode?:LanguageMode;palette?:TailwindPalette;embedded?:boolean;paused?:boolean;coreUrl?:string;hostOwnsDeadline?:boolean;untimedTrial?:boolean;hostTimedOut?:boolean;
 getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(win:boolean)=>void;onScore?:(score:number)=>void;onBack?:()=>void;
 renderDevice?:(slots:TailwindDeviceSlots)=>ReactNode;};
type View={scene:TailwindScene;stage:number;phase:number;paused:boolean;frame?:TailwindFrame};
const initial:View={scene:'title',stage:0,phase:0,paused:false};
function pad(){
 try{const g=Array.from(navigator.getGamepads?.()??[]).find(p=>p?.connected);if(!g)return 0;
 return (g.buttons[14]?.pressed||(g.axes[0]??0)<-.4?L:0)|(g.buttons[15]?.pressed||(g.axes[0]??0)>.4?R:0)|
  (g.buttons[12]?.pressed||(g.axes[1]??0)<-.4?U:0)|(g.buttons[13]?.pressed||(g.axes[1]??0)>.4?D:0)|
  (g.buttons[0]?.pressed?A:0)|(g.buttons[1]?.pressed?B:0)|(g.buttons[9]?.pressed?M:0);}catch{return 0;}
}
function getSound(){try{return localStorage.getItem(SOUND)!=='0';}catch{return true;}}
export function TailwindHandoffLab({languageMode='JAPANESE',palette='original',embedded=false,paused=false,coreUrl,hostOwnsDeadline=false,untimedTrial=false,hostTimedOut=false,
 getSfxLevel,onPlayable,onTrialEnd,onScore,onBack,renderDevice}:Props){
 const trial=embedded&&!!onTrialEnd, host=useRef<HTMLElement>(null), canvas=useRef<HTMLCanvasElement>(null);
 const [view,setView]=useState(initial),[loading,setLoading]=useState(true),[error,setError]=useState(false),[retry,setRetry]=useState(0),[loud,setLoud]=useState(getSound);
 const cfg=useRef({languageMode,palette,paused,hostOwnsDeadline,hostTimedOut,getSfxLevel,onPlayable,onTrialEnd,onScore,loud});
 cfg.current={languageMode,palette,paused,hostOwnsDeadline,hostTimedOut,getSfxLevel,onPlayable,onTrialEnd,onScore,loud};
 const edge=useRef<number[]>([]),lastPointer=useRef(-2000),isReady=useRef(false),scope=usePocketNativeAudio(),audio=useRef<TailwindSound|null>(null);
 const enqueue=(k:number)=>{if(edge.current.length<16)edge.current.push(k);};
 const wake=()=>{if(!cfg.current.loud||cfg.current.paused||(cfg.current.getSfxLevel?.()??1)<=0)return;
  audio.current??=new TailwindSound(scope);audio.current.start();};
 useEffect(()=>()=>{audio.current?.close();audio.current=null;},[scope]);
 useEffect(()=>{
  const stop=new AbortController();let raf=0,last=0,carry=0,blockedPad=true,prevPad=0;
  let scene:TailwindScene=trial?'board':'title',stage=0,open=1,best=0,halt=false,qual=false,done=false,prevNote=0,paint='',visible='';
  isReady.current=false;setLoading(true);setError(false);setView(initial);
  const reset=()=>{edge.current=[];carry=0;last=0;blockedPad=true;prevPad=0;};
  const visibility=()=>{reset();if(document.hidden)audio.current?.setLevel(0);};
  window.addEventListener('blur',reset);document.addEventListener('visibilitychange',visibility);
  const enter=(core:TailwindCore)=>{scene='board';halt=false;done=false;prevNote=0;edge.current=[];
   core.tailwind_begin(stage,trial?(untimedTrial?2:1):0);};
  const save=(score:number)=>{open=Math.min(TAILWIND_ROOMS,Math.max(stage+2,open));best=Math.max(best,score);
   try{localStorage.setItem(SAVE,JSON.stringify({unlocked:open,best}));}catch{/* continue for this session */}};
  const tick=(core:TailwindCore,time:number)=>{
   if(stop.signal.aborted)return;
   const c=cfg.current, cut=trial&&c.hostTimedOut, suspended=c.paused||document.hidden;
   const level=c.loud&&!halt&&!suspended&&!cut&&(c.getSfxLevel?.()??1)>0;
   audio.current?.setLevel(level?1:0);
   if(suspended||cut)reset();
   else if(!done){
    if(last)carry+=Math.min(135,time-last);last=time;
    while(carry>=1000/30){carry-=1000/30;
     const gp=pad();if(!gp)blockedPad=false;
     const fresh=blockedPad?0:gp&~prevPad;prevPad=gp;
     if(fresh){wake();for(const k of [L,R,U,D,A,B,M])if(fresh&k)enqueue(k);}
     const k=edge.current.shift()??0;
     if(scene==='title'){if(k===A)scene='choose';continue;}
     if(scene==='choose'){
      if(k===L||k===U)stage=Math.max(0,stage-1);
      else if(k===R||k===D)stage=Math.min(open-1,stage+1);
      else if(k===A)enter(core);
      else if(k===B)scene='title';
      continue;
     }
     if(scene==='end'){if(k===A||k===B)scene='choose';continue;}
     const current=core.tailwind_get(0);
     if(!current){
      if(k===M&&!trial){halt=!halt;if(halt)audio.current?.setLevel(0);continue;}
      if(halt)continue;
      const outcome=core.tailwind_tick(k), note=core.tailwind_get(18);
      if(note!==prevNote){prevNote=note;if(level)audio.current?.play(core.tailwind_get(19));}
      if(trial&&!qual&&core.tailwind_get(7)>0){qual=true;c.onPlayable?.();}
      if(outcome){
       const won=outcome===1,score=core.tailwind_get(20);
       if(trial){done=true;if(won)c.onScore?.(score);
        if(outcome!==2||!c.hostOwnsDeadline)c.onTrialEnd?.(won);break;}
       if(won){save(score);c.onScore?.(score);}
      }
     }else if(current===1){
      if(k===A){if(stage===TAILWIND_ROOMS-1)scene='end';else{stage++;enter(core);}}
      else if(k===B)scene='choose';
     }else if(k===A)scene='choose';else if(k===B)enter(core);
    }
   }
   const m=scene==='board'?readTailwind(core):undefined,shown=cut&&m?{...m,phase:2,time:0}:m;
   const signature=[scene,stage,+halt,shown?.phase,shown?.choice,shown?.pass,shown?.station,shown?.charge,shown?.last,shown?.event].join('/');
   if(visible!==signature){visible=signature;setView({scene,stage,paused:halt,phase:shown?.phase??0,frame:shown});}
   const paintSig=[signature,shown?.time,shown?.charge,open,c.languageMode,c.palette].join('/');
   if(paintSig!==paint){
    paint=paintSig;const surface=canvas.current?.getContext('2d');if(surface)drawTailwind(surface,scene,shown,stage,open,c.palette,c.languageMode!=='ENGLISH',halt,trial,untimedTrial);
   }
   const record:Record<string,string|number>={scene,stage,open,pause:+halt,...shown};
   for(const [key,val] of Object.entries(record)){const name='data-tailwind-'+key.replace(/[A-Z]/g,v=>'-'+v.toLowerCase());if(host.current?.getAttribute(name)!==String(val))host.current?.setAttribute(name,String(val));}
   raf=requestAnimationFrame(t=>tick(core,t));
  };
  void openTailwind(coreUrl??asset('core.wasm'),stop.signal).then(core=>{
   if(stop.signal.aborted)return;
   if(trial)enter(core);else try{
    const s=JSON.parse(localStorage.getItem(SAVE)??'{}');
    if(Number.isInteger(s.unlocked)&&s.unlocked>=1&&s.unlocked<=TAILWIND_ROOMS)open=s.unlocked;
    if(Number.isInteger(s.best)&&s.best>=0&&s.best<=800)best=s.best;
   }catch{/* invalid saves do not prevent opening */}
   isReady.current=true;setLoading(false);if(!host.current?.contains(document.activeElement))focusPocketCabinet(host.current);
   raf=requestAnimationFrame(t=>tick(core,t));
  }).catch(()=>{if(!stop.signal.aborted){setLoading(false);setError(true);}});
  return()=>{stop.abort();cancelAnimationFrame(raf);reset();isReady.current=false;window.removeEventListener('blur',reset);document.removeEventListener('visibilitychange',visibility);};
 },[untimedTrial,coreUrl,retry,trial]);
 const t=(w:readonly[string,string,string])=>w[languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0];
 const keyboard=(e:KeyboardEvent<HTMLElement>)=>{
  const k=keys[e.key.length===1?e.key.toLowerCase():e.key];
  if(!k||e.metaKey||e.altKey||e.ctrlKey||(embedded&&k===M)||((e.key==='Enter'||e.key===' ')&&e.target instanceof HTMLButtonElement))return;
  e.preventDefault();if(e.repeat||!isReady.current||paused)return;wake();enqueue(k);
 };
 const behavior=(e:PointerEvent<HTMLButtonElement>,k:number)=>{
  if(e.button!==0||!isReady.current||paused)return;
  e.preventDefault();lastPointer.current=performance.now();wake();enqueue(k);
 };
 const button=(k:number,label:string)=><button type="button" className={k===M?'arduboy-case-reset':'arduboy-control'}
  aria-label={label} data-tailwind-control={k} key={k} disabled={loading||error||paused}
  onPointerDown={e=>behavior(e,k)} onPointerUp={()=>{lastPointer.current=performance.now();}} onPointerCancel={()=>{lastPointer.current=performance.now();}}
  onClick={e=>{const native=e.nativeEvent as MouseEvent & {pointerType?:string;sourceCapabilities?:{firesTouchEvents?:boolean}};
   if(!e.detail&&!native.pointerType&&!native.sourceCapabilities?.firesTouchEvents&&performance.now()-lastPointer.current>400&&isReady.current&&!paused){wake();enqueue(k);}}}>{k>=A?label:null}</button>;
 const toggle=()=>{const next=!loud;if(next&&!paused&&(getSfxLevel?.()??1)>0){audio.current??=new TailwindSound(scope);audio.current.start();}
  else{audio.current?.close();audio.current=null;}setLoud(next);try{localStorage.setItem(SOUND,next?'1':'0');}catch{/* session only */}};
 const status=error?words.fail:loading?words.loading:view.scene==='title'?words.cover:view.scene==='choose'?words.choose:view.scene==='end'?words.end:
  view.paused?words.pause:view.phase===1?(trial?words.shortWin:words.win):view.phase===2?(trial?words.shortTime:words.time):
   view.phase===3?(trial?words.shortLimit:words.limit):words.task;
 const slots:TailwindDeviceSlots={lcd:<canvas ref={canvas} width={128} height={64} aria-label={t(words.lcd)}/>,
  directions:[button(U,t(words.up)),button(L,t(words.left)),button(D,t(words.down)),button(R,t(words.right))],
  actions:[button(A,'A'),button(B,'B')],menu:!embedded&&view.scene==='board'&&!view.phase?button(M,t(words.menu)):undefined,native:true,compact:embedded};
 const m=view.frame,detail=m&&view.scene==='board'&&!view.phase&&!view.paused?(' '+t(words.handoffs)+' '+m.pass+'/'+m.required+'。 '+t(words.charge)+' '+m.charge+'。 '+t(words.gap)+' '+m.gap):'';
 return <section className="tailwind-handoff-lab arduboy-device" tabIndex={0} ref={host} aria-label={t(words.title)} lang={languageMode==='ENGLISH'?'en':'ja'}
  onKeyDown={keyboard} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))edge.current=[];}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t(words.back)}</button>}<h1>{t(words.title)}</h1><button type="button" aria-pressed={loud} onClick={toggle}>{t(words.sound)}</button></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(status)}</figcaption></figure>
  <div className="tailwind-live" aria-live="polite">{t(status)+detail}</div>
  {error&&<button type="button" className="tailwind-handoff-lab-retry" onClick={()=>setRetry(x=>x+1)}>{t(words.retry)}</button>}
  {!embedded&&<footer>TEAM a.r.g. · <a href={asset('COPYING.txt')} target="_blank" rel="noreferrer">MIT</a>{' · '}<a href={asset('SOURCE.txt')} target="_blank" rel="noreferrer">{t(words.source)}</a>{' · '}<a href={asset('BUILD.txt')} target="_blank" rel="noreferrer">{t(words.build)}</a></footer>}
 </section>;
}
export default TailwindHandoffLab;
