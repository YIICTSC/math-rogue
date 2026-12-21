import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {usePocketNativeAudio} from '../nativeAudio';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {drawSpan,openSpan,readSpan,type Scene,type SpanCore,type SpanFrame} from './spanDraw';
import {SpanSound} from './spanSfx';
import './dusk-span-relay.css';

const LEFT=1,RIGHT=2,UP=4,DOWN=8,A=16,B=32,MENU=64,WON=5,TIME=7;
const keys:Record<string,number>={ArrowLeft:LEFT,ArrowRight:RIGHT,ArrowUp:UP,ArrowDown:DOWN,a:LEFT,d:RIGHT,w:UP,s:DOWN,z:A,x:B,Enter:A,' ':B,Escape:MENU,p:MENU};
const routes=8,SAVE='learning-rogue:dusk-span-relay:v1',MUTE=SAVE+':mute';
const path=(name:string)=>new URL('arcade/dusk-span-relay/'+name,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
type Word=readonly[string,string,string];
const words={
 title:['夕凪のものさし橋','Dusk Span Relay','ゆうなぎの ものさしばし'],
 cover:['Aでコースを選ぶ。夕暮れの観測所に橋を架けよう。','A: choose a route. Bridge the gaps to the sunset station.','Aで コースを えらぶ。ゆうぐれの かんそくじょに はしを かけよう。'],
 routes:['十字キーでコースを選び、Aで出発。Bで戻る。','D-pad: choose a route. A: depart. B: title.','じゅうじキーで えらぶ。Aで しゅっぱつ。Bで もどる。'],
 play:['Bを押し続けて橋を伸ばし、対岸に届く長さで離す。中央ならボーナス。','Hold B to grow a span. Release when it fits the far bank. Land in the middle for a bonus.','Bを おしつづけて はしを のばそう。むこうぎしに とどく ながさで はなす。まんなかは ボーナス。'],
 pass:['渡りきった！ Aで次、Bでコース選択。','Crossing complete! A: next. B: routes.','わたりきった！ Aで つぎ。Bで コースを えらぶ。'],
 shortWin:['渡りきった！','Crossing complete!','わたりきった！'],
 miss:['橋の先が対岸に乗らなかった。Aで再挑戦、Bでコース選択。','The tip missed the far bank. A: retry. B: routes.','はしの さきが とどかなかった。Aで さいちょうせん。Bで コースを えらぶ。'],
 shortMiss:['橋の先が対岸に乗らなかった。','The tip missed the far bank.','はしの さきが きしに のらなかった。'],
 time:['時間切れ。','Time is up.','じかんぎれ。'],
 pause:['一時停止。メニューで再開。','Paused. Menu resumes.','やすみちゅう。メニューで つづける。'],
 end:['全8コースを踏破！ Aでコース選択。','All eight routes crossed! A: routes.','8コースを わたりきった！ Aで コースを えらぶ。'],
 loading:['橋を準備中…','Preparing the bridge…','はしを じゅんびちゅう…'],
 error:['ゲームの読み込みに失敗しました。','Could not load the game.','ゲームを よみこめなかった。'],
 retry:['読み直す','Reload','よみなおす'],
 lcd:['夕暮れの川岸と伸びる橋','Sunset riverbank and extending bridge','ゆうぐれの かわぎしと のびる はし'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],
 menu:['メニュー','Menu','メニュー'],back:['戻る','Back','もどる'],sound:['ゲーム音','Game sounds','ゲームのおと'],source:['出典','Source','しゅってん'],build:['ビルド手順','Build','ビルドの てじゅん'],
} satisfies Record<string,Word>;

type Slots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;compact:boolean;native:true};
type Props={languageMode?:LanguageMode;palette?:'original'|'pocket';embedded?:boolean;paused?:boolean;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;
 getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(win:boolean)=>void;onScore?:(score:number)=>void;onBack?:()=>void;renderDevice?:(slots:Slots)=>ReactNode;};
type View={scene:Scene;phase:number;halt:boolean};
const init:View={scene:'title',phase:0,halt:false};
const pressed=(set:Map<number,number>)=>{let mask=0;for(const k of set.values())mask|=k;return mask;};
function gamepad(){
 try{const g=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!g)return 0;
 return (g.buttons[0]?.pressed?A:0)|(g.buttons[1]?.pressed?B:0)|(g.buttons[9]?.pressed?MENU:0)|
 (g.buttons[14]?.pressed||g.axes[0]<-.45?LEFT:0)|(g.buttons[15]?.pressed||g.axes[0]>.45?RIGHT:0)|
 (g.buttons[12]?.pressed||g.axes[1]<-.45?UP:0)|(g.buttons[13]?.pressed||g.axes[1]>.45?DOWN:0);}catch{return 0;}
}
function sounds(){try{return localStorage.getItem(MUTE)!=='1';}catch{return true;}}
export function DuskSpanRelay({languageMode='JAPANESE',palette='original',embedded=false,paused=false,coreUrl,hostOwnsDeadline=false,hostTimedOut=false,
 getSfxLevel,onPlayable,onTrialEnd,onScore,onBack,renderDevice}:Props){
 const trial=embedded&&!!onTrialEnd,host=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null);
 const [view,setView]=useState(init),[loading,setLoading]=useState(true),[error,setError]=useState(false),[attempt,setAttempt]=useState(0),[loud,setLoud]=useState(sounds);
 const config=useRef({languageMode,palette,paused,hostOwnsDeadline,hostTimedOut,getSfxLevel,onPlayable,onTrialEnd,onScore,loud});
 config.current={languageMode,palette,paused,hostOwnsDeadline,hostTimedOut,getSfxLevel,onPlayable,onTrialEnd,onScore,loud};
 const active=useRef(false), held=useRef(new Map<string,number>()), pointers=useRef(new Map<number,number>()), pulses=useRef(0), scratch=useRef(0),lastPointer=useRef(-2000);
 const scope=usePocketNativeAudio(),tone=useRef<SpanSound|null>(null);
 const clear=()=>{held.current.clear();pointers.current.clear();pulses.current=0;};
 const silence=()=>{tone.current?.close();tone.current=null;};
 const cancel=()=>{clear();scratch.current++;tone.current?.setLevel(0);};
 const wake=()=>{
  const c=config.current;
  if(trial||!c.loud||c.paused||(c.getSfxLevel?.()??1)<=0)return;
  tone.current??=new SpanSound(scope);tone.current.start();
 };
 useEffect(()=>silence,[scope]);
 useEffect(()=>{
  const abort=new AbortController();
  let core:SpanCore|undefined,raf=0,prev=0,clock=0,carry=0,blockPad=true,cancelSeen=scratch.current;
  let scene:Scene=trial?'board':'title',route=0,open=1,best=0,halt=false,done=false,frozen=false,signal=0,visual='',status='';
  let frame:SpanFrame|undefined;
  active.current=false;setView(init);setError(false);setLoading(true);
  const disturb=()=>cancel();
  window.addEventListener('blur',disturb);
  document.addEventListener('visibilitychange',disturb);
  const begin=()=>{
   if(!core)return;
   scene='board';core.span_begin(route,trial?(config.current.hostOwnsDeadline?2:1):0);frame=readSpan(core);
   signal=0;done=false;halt=false;
  };
  const store=(score:number)=>{
   open=Math.min(routes,Math.max(open,route+2));best=Math.max(best,score);
   try{localStorage.setItem(SAVE,JSON.stringify({unlocked:open,best}));}catch{/* session only */}
  };
  const draw=(time:number)=>{
   if(!core||abort.signal.aborted)return;
   const c=config.current,cut=trial&&c.hostTimedOut,suspended=c.paused||document.hidden||cut;
   if((suspended&&!frozen)||cancelSeen!==scratch.current){
    if(suspended&&!frozen)clear();
    cancelSeen=scratch.current;core.span_cancel();prev=clock=carry=0;blockPad=true;
    if(scene==='board')frame=readSpan(core);
   }
   frozen=suspended;
   const audible=!trial&&c.loud&&!halt&&!suspended&&(c.getSfxLevel?.()??1)>0;
   tone.current?.setLevel(audible?1:0);
   if(!suspended&&!done){
    if(clock)carry+=Math.min(time-clock,80);clock=time;
    while(carry>=1000/60){
     carry-=1000/60;
     const gp=gamepad();if(!gp)blockPad=false;
     let input=(blockPad?0:gp)|pressed(pointers.current)|pulses.current;
     for(const k of held.current.values())input|=k;
     pulses.current=0;
     const fresh=input&~prev;prev=input;
     if(fresh&&audible)wake();
     if(scene==='title'){if(fresh&A)scene='routes';continue;}
     if(scene==='routes'){
      if(fresh&(LEFT|UP))route=Math.max(0,route-1);
      else if(fresh&(RIGHT|DOWN))route=Math.min(open-1,route+1);
      else if(fresh&A)begin();
      else if(fresh&B)scene='title';
      continue;
     }
     if(scene==='end'){if(fresh&(A|B))scene='routes';continue;}
     if(!frame)continue;
     if(frame.phase>=WON){
      if(fresh&B)scene='routes';
      else if(fresh&A){if(frame.phase===WON){if(route===routes-1){scene='end';continue;}route++;}
       begin();}
      continue;
     }
     if(!trial&&fresh&MENU){halt=!halt;core.span_cancel();frame=readSpan(core);tone.current?.setLevel(halt?0:(audible?1:0));continue;}
     if(halt)continue;
     const phase=core.span_tick(input);frame=readSpan(core);
     if(frame.signal!==signal){signal=frame.signal;if(audible)tone.current?.play(frame.sound);}
     if(phase>=WON){
      if(trial){
       done=true;
       if(phase===WON){c.onPlayable?.();c.onScore?.(frame.score);}
       if(phase!==TIME||!c.hostOwnsDeadline)c.onTrialEnd?.(phase===WON);
       break;
      }
      if(phase===WON){store(frame.score);c.onScore?.(frame.score);}
     }
    }
   }
   const frameVisible=scene==='board'&&frame?(cut?{...frame,phase:TIME,remaining:0}:frame):undefined;
   const sig=[scene,frameVisible?.phase,+halt].join(':');
   if(sig!==status){status=sig;setView({scene,phase:frameVisible?.phase??0,halt});}
   const paint=[sig,route,open,best,c.palette,c.languageMode,frameVisible?.span,frameVisible?.length,frameVisible?.pos,frameVisible?.age,frameVisible?.marks].join(':');
   if(visual!==paint){
    visual=paint;
    const g=lcd.current?.getContext('2d');
    if(g)drawSpan(g,scene,frameVisible,route,open,best,c.palette==='pocket',c.languageMode!=='ENGLISH',halt);
   }
   const attrs={scene,route,open,paused:+halt,phase:frameVisible?.phase??0,gap:frameVisible?.gap??0,width:frameVisible?.width??0,pace:frameVisible?.pace??0,
    length:frameVisible?.length??0,span:frameVisible?.span??0,marks:frameVisible?.marks??0,score:frameVisible?.score??0,outcome:frameVisible?.outcome??0,remaining:frameVisible?.remaining??0};
   for(const [name,val] of Object.entries(attrs)){const attr='data-span-'+name;const str=String(val);if(host.current?.getAttribute(attr)!==str)host.current?.setAttribute(attr,str);}
   raf=requestAnimationFrame(draw);
  };
  void openSpan(coreUrl??path('core.wasm'),abort.signal).then(game=>{
   if(abort.signal.aborted)return;
   core=game;
   if(trial)begin();
   else try{
    const entry=JSON.parse(localStorage.getItem(SAVE)??'{}');
    if(Number.isInteger(entry.unlocked)&&entry.unlocked>=1&&entry.unlocked<=routes)open=entry.unlocked;
    if(Number.isInteger(entry.best)&&entry.best>=0&&entry.best<=480)best=entry.best;
    route=open-1;
   }catch{/* invalid saves are isolated */}
   active.current=true;setLoading(false);if(!host.current?.contains(document.activeElement))focusPocketCabinet(host.current);
   raf=requestAnimationFrame(draw);
  }).catch(()=>{if(!abort.signal.aborted){active.current=false;setLoading(false);setError(true);}});
  return()=>{abort.abort();cancelAnimationFrame(raf);active.current=false;clear();window.removeEventListener('blur',disturb);document.removeEventListener('visibilitychange',disturb);};
 },[coreUrl,attempt,trial]);
 const t=(w:Word)=>w[languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0];
 const keyboard=(e:KeyboardEvent<HTMLElement>,down:boolean)=>{
  const key=e.key.length===1?e.key.toLowerCase():e.key;
  const button=e.target instanceof HTMLButtonElement?Number(e.target.dataset.spanControl):0;
  const k=button&&[' ','Enter'].includes(key)?button:keys[key];
  if(!k||e.altKey||e.metaKey||e.ctrlKey||(trial&&k===MENU)||(!button&&e.target instanceof HTMLButtonElement&&[' ','Enter'].includes(key)))return;
  e.preventDefault();
  if(!down){held.current.delete(key);return;}
  if(!active.current||paused||e.repeat)return;
  held.current.set(key,k);pulses.current|=k;wake();
 };
 const touch=(e:PointerEvent<HTMLButtonElement>,k:number)=>{
  if(e.button!==0||!active.current||paused)return;
  e.preventDefault();lastPointer.current=performance.now();pulses.current|=k;pointers.current.set(e.pointerId,k);
  e.currentTarget.setPointerCapture(e.pointerId);wake();
 };
 const release=(e:PointerEvent<HTMLButtonElement>,canceled=false)=>{
  if(!pointers.current.delete(e.pointerId))return;
  lastPointer.current=performance.now();if(canceled)cancel();
 };
 const button=(k:number,label:string)=><button key={k} type="button" className={k===MENU?'arduboy-case-reset':'arduboy-control'} aria-label={label}
  disabled={loading||error||paused} data-span-control={k} onPointerDown={e=>touch(e,k)} onPointerUp={e=>release(e)}
  onPointerCancel={e=>release(e,true)} onLostPointerCapture={e=>release(e,true)}
  onClick={e=>{const ev=e.nativeEvent as MouseEvent & {pointerType?:string;sourceCapabilities?:{firesTouchEvents?:boolean}};
   if(!e.detail&&!ev.pointerType&&!ev.sourceCapabilities?.firesTouchEvents&&performance.now()-lastPointer.current>400&&active.current&&!paused){pulses.current|=k;wake();}
  }}>{k>=A?label:null}</button>;
 const toggle=()=>{const next=!loud;if(!next)silence();setLoud(next);
  try{localStorage.setItem(MUTE,next?'0':'1');}catch{/* session only */}};
 const label=error?words.error:loading?words.loading:view.scene==='title'?words.cover:view.scene==='routes'?words.routes:view.scene==='end'?words.end:
  view.halt?words.pause:view.phase===WON?(trial?words.shortWin:words.pass):view.phase===TIME?words.time:view.phase>WON?(trial?words.shortMiss:words.miss):words.play;
 const slots:Slots={lcd:<canvas width={128} height={64} ref={lcd} aria-label={t(words.lcd)} />,
  directions:[button(UP,t(words.up)),button(LEFT,t(words.left)),button(DOWN,t(words.down)),button(RIGHT,t(words.right))],
  actions:[button(A,'A'),button(B,'B')],menu:!embedded&&view.scene==='board'&&view.phase<WON?button(MENU,t(words.menu)):undefined,compact:embedded,native:true};
 return <section className="dusk-span-relay arduboy-device" tabIndex={0} ref={host} aria-label={t(words.title)} lang={languageMode==='ENGLISH'?'en':'ja'}
  onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)}
  onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))cancel();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t(words.back)}</button>}<h1>{t(words.title)}</h1>
   <button type="button" onClick={toggle} aria-pressed={loud}>{t(words.sound)}</button></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(label)}</figcaption></figure>
  <div className="span-live" aria-live="polite">{t(label)}</div>
  {error&&<button type="button" className="dusk-span-relay-retry" onClick={()=>setAttempt(x=>x+1)}>{t(words.retry)}</button>}
  {!embedded&&<footer>NoobGeek · <a href={path('COPYING.txt')} target="_blank" rel="noreferrer">Apache-2.0</a>{' · '}
   <a href={path('SOURCE.txt')} target="_blank" rel="noreferrer">{t(words.source)}</a>{' · '}<a href={path('BUILD.txt')} target="_blank" rel="noreferrer">{t(words.build)}</a></footer>}
 </section>;
}
