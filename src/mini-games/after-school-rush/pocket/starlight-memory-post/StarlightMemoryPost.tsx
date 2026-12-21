import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {gameText} from '../../copy';
import type {PocketPalette} from '../appearance';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {usePocketNativeAudio} from '../nativeAudio';
import {asset,loadMemoryCore,MEMORY_POST_SAVE,MEMORY_ROUTE_COUNT,routes,type MemoryCore} from './memoryCore';
import {paintMemory,type MemoryScene} from './memoryVisual';
import {MemoryPostSound} from './memorySound';
import './memoryPost.css';

const T={
 title:['星あかりの目印便','Starlight Memory Post','ほしあかりの めじるしびん'],
 cover:['消える星の道を覚えて、手紙を届けよう。Aではじめる。','Remember the fading starlight and deliver the letter. A to start.','きえる ほしの みちを おぼえて、てがみを とどけよう。Aで はじめる。'],
 select:['十字キーで道を選ぶ。Aで出発、Bでタイトル。','Pick a route with the D-pad. A starts; B returns to the title.','じゅうじで みちを えらぶ。Aで しゅっぱつ、Bで タイトル。'],
 preview:['光の道を覚えよう。光が消えたら出発。','Memorize the glowing route. Move when it fades.','ひかる みちを おぼえよう。ひかりが きえたら しゅっぱつ。'],
 recall:['十字キーで一歩ずつ。Bで道を見直す（出発地点に戻る）。','Step with the D-pad. B returns to the start and shows the route again.','じゅうじで いっぽずつ。Bで さいしょに もどって みなおす。'],
 miss:['道を外れたので、出発地点に戻りました。','Off the route. Back at the start.','みちを はずれたので、さいしょに もどったよ。'],
 stamp:['1通目を届けました。次の道を覚えよう！','First letter delivered. Get ready for the next route!','1つめの てがみが とどいたよ。つぎの みちを おぼえよう！'],
 win:['2通の手紙を届けました！','Both letters delivered!','2つの てがみが とどいたよ！'],
 time:['時間切れです。','Time is up.','じかんぎれ。'],
 mistakes:['4回道を外れたので終了です。','Four wrong turns. The trial is over.','4かい みちを はずれたので おしまい。'],
 delivered:['配達完了。Aで次の道、Bで道を選ぶ。','Delivered. A goes to the next route; B chooses a route.','はいだつ かんりょう。Aで つぎの みち、Bで みちを えらぶ。'],
 last:['最後の道を配達できました。Aで結果、Bで道を選ぶ。','Final route delivered. A shows the result; B chooses a route.','さいごの みちに とどいたよ。Aで けっか、Bで みちを えらぶ。'],
 complete:['全10コース配達完了。Aで道を選ぶ。','All 10 routes delivered. A chooses a route.','10この みちを クリア。Aで みちを えらぶ。'],
 paused:['一時停止中。メニューで再開。','Paused. Menu resumes.','いちじていし。メニューで さいかい。'],
 load:['目印を準備しています…','Lighting the route…','めじるしを じゅんび しています…'],
 error:['コースを読み込めませんでした。','The route could not load.','みちを よみこめませんでした。'],
 retry:['読み直す','Retry','よみなおす'],menu:['メニュー','Menu','メニュー'],back:['戻る','Back','もどる'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],
 lcd:['星の道と郵便受け','Starlight route and mailbox','ほしの みちと ゆうびんうけ'],
 controls:['ゲーム操作','Game controls','ゲームそうさ'],source:['出典','Source','しゅってん'],build:['ビルド手順','Build','ビルドの てじゅん']
} as const;
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64,TICK=1000/30;
const KEYS:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':B,p:MENU,Escape:MENU};
const FLAGS=['mode','stage','tick','phase-tick','preview','x','y','cursor','length','furthest','deliveries','misses','replays','steps','score','event','note','miss-x','miss-y','flash','remaining'] as const;
type Slots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean;controlsLabel:string};
type Props={languageMode?:LanguageMode;palette?:PocketPalette;embedded?:boolean;paused?:boolean;coreUrl?:string;
 renderDevice?:(props:Slots)=>ReactNode;hostOwnsDeadline?:boolean;untimedTrial?:boolean;getSfxLevel?:()=>number;
 onPlayable?:()=>void;onTrialEnd?:(win:boolean)=>void;onScore?:(score:number)=>void;onBack?:()=>void};
type Save={unlocked:number;best:number[]};
const newSave=():Save=>({unlocked:1,best:Array<number>(MEMORY_ROUTE_COUNT).fill(0)});
function readSave():Save{
 const s=newSave();
 try{
  const f=JSON.parse(localStorage.getItem(MEMORY_POST_SAVE)??'null');
  if(!f||!Array.isArray(f.best)||f.best.length!==MEMORY_ROUTE_COUNT)return s;
  s.best=f.best.map((n:unknown)=>typeof n==='number'&&Number.isInteger(n)&&n>=15&&n<=150?n:0);
  let contiguous=0;while(contiguous<MEMORY_ROUTE_COUNT&&s.best[contiguous]>0)++contiguous;
  s.unlocked=Math.min(MEMORY_ROUTE_COUNT,contiguous+1);
 }catch{/* Storage can be missing, malformed or unavailable. */}
 return s;
}
function gamepadBits(){
 try{
  const g=[...(navigator.getGamepads?.()??[])].find(p=>p?.connected);if(!g)return 0;
  return (g.buttons[14]?.pressed||g.axes[0]<-.46?L:0)|(g.buttons[15]?.pressed||g.axes[0]>.46?R:0)|
   (g.buttons[12]?.pressed||g.axes[1]<-.46?U:0)|(g.buttons[13]?.pressed||g.axes[1]>.46?D:0)|
   (g.buttons[0]?.pressed?A:0)|(g.buttons[1]?.pressed?B:0)|(g.buttons[9]?.pressed?MENU:0);
 }catch{return 0;}
}
export function StarlightMemoryPost(props:Props){
 const {languageMode='JAPANESE',embedded=false,paused=false,renderDevice,onBack,coreUrl}=props,trial=embedded&&!!props.onTrialEnd;
 const live=useRef(props);live.current=props;
 const root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),sound=useRef<MemoryPostSound|null>(null);
 const active=useRef(false),audio=usePocketNativeAudio(),keys=useRef(new Set<string>()),queue=useRef<number[]>([]),ptrTime=useRef(-1000);
 const [load,setLoad]=useState<'loading'|'ready'|'error'>('loading'),[retry,setRetry]=useState(0);
 const [view,setView]=useState<{scene:MemoryScene;stage:number;mode:number;pause:boolean;flash:boolean}>({scene:'title',stage:0,mode:0,pause:false,flash:false});
 const reset=()=>{queue.current=[];keys.current.clear();};
 const enqueue=(m:number)=>{
  if(!active.current||live.current.paused||queue.current.length>=12)return;
  queue.current.push(m);
  if(!audio||(live.current.getSfxLevel?.()??1)>0)void sound.current?.wake();
 };
 useEffect(()=>{sound.current=new MemoryPostSound(audio);return()=>{sound.current?.dispose();sound.current=null;};},[audio]);
 useEffect(()=>{
  const ac=new AbortController(),save=trial?newSave():readSave();
  let raf=0,scene:MemoryScene=trial?'map':'title',stage=0,pausedHere=false,won=false,qualified=false;
  let last=0,carry=0,pad=0,padWasReleased=false,soundEvent=0,paintMark='',viewMark='';
  const resetFrame=()=>{reset();last=carry=pad=0;padWasReleased=false;};
  const begin=(core:MemoryCore)=>{core.sm_start(stage,trial?(props.untimedTrial?2:1):0);scene='map';pausedHere=false;soundEvent=0;resetFrame();};
  setLoad('loading');active.current=false;
  window.addEventListener('blur',resetFrame);document.addEventListener('visibilitychange',resetFrame);
  function animate(core:MemoryCore,now:number){
   if(ac.signal.aborted)return;
   const cur=live.current;
   if(cur.paused||document.hidden)resetFrame();
   else if(!won){
    if(last)carry+=Math.min(110,now-last);last=now;
    while(carry>=TICK){
     carry-=TICK;
     const p=gamepadBits();if(!p)padWasReleased=true;const fresh=padWasReleased?p&~pad:0;pad=p;
     // Exactly one discrete step per attempt, including keyboard repeats and simultaneous gamepad axes.
     const bit=queue.current.shift()??([MENU,A,B,U,D,L,R].find(n=>(fresh&n)!==0)??0);
     if(scene==='title'){if(bit===A){scene='select';resetFrame();}}
     else if(scene==='select'){
      if(bit===L||bit===U)stage=Math.max(0,stage-1);
      else if(bit===R||bit===D)stage=Math.min(save.unlocked-1,stage+1);
      else if(bit===A)begin(core);
      else if(bit===B){scene='title';resetFrame();}
     }else if(scene==='complete'){if(bit===A||bit===B){scene='select';resetFrame();}}
     else {
      const before=core.sm_get(0);
      if(!trial&&bit===MENU&&before<2){pausedHere=!pausedHere;resetFrame();continue;}
      if(pausedHere)continue;
      if(!trial&&before===2){
       if(bit===A){
        if(stage===MEMORY_ROUTE_COUNT-1){scene='complete';resetFrame();}
        else{++stage;begin(core);}
       }else if(bit===B){scene='select';resetFrame();}
       continue;
      }
      core.sm_tick(bit);
      const event=core.sm_get(15),mode=core.sm_get(0),deliveries=core.sm_get(10);
      if(event!==soundEvent){soundEvent=event;if(!audio||(cur.getSfxLevel?.()??1)>0)sound.current?.effect(core.sm_get(16));}
      if(trial){
       if(deliveries>0&&!qualified){qualified=true;cur.onPlayable?.();}
       if(mode>=3){
        won=true;if(mode===3)cur.onScore?.(core.sm_get(14));
        if(mode!==4||!cur.hostOwnsDeadline)cur.onTrialEnd?.(mode===3);
        break;
       }
      }else if(before<2&&mode===2){
       const score=core.sm_get(14);
       save.best[stage]=Math.max(score,save.best[stage]);save.unlocked=Math.min(MEMORY_ROUTE_COUNT,Math.max(save.unlocked,stage+2));
       try{localStorage.setItem(MEMORY_POST_SAVE,JSON.stringify(save));}catch{/* A session need not have storage. */}
       cur.onScore?.(score);
      }
     }
    }
   }
   const map=scene==='map',mode=map?core.sm_get(0):0,index=trial?core.sm_get(1):stage,flash=map&&core.sm_get(19)>0;
   const v=[scene,mode,index,+pausedHere,+flash].join('/');
   if(v!==viewMark){viewMark=v;setView({scene,stage:index,mode,pause:pausedHere,flash});}
   const modeLang=cur.languageMode??'JAPANESE',ink=cur.palette??'original';
   const stamp=[v,modeLang,ink,save.unlocked,map?core.sm_get(2):0].join('/');
   if(stamp!==paintMark){
    paintMark=stamp;const c=lcd.current?.getContext('2d');if(c)paintMemory(c,scene,core,modeLang,ink,index,save.unlocked,pausedHere,trial,props.untimedTrial);
    const fields:Record<string,string|number|undefined>={scene,active:index,unlocked:save.unlocked,paused:+pausedHere,trial:+trial};
    FLAGS.forEach((k,n)=>fields[k]=map?core.sm_get(n):undefined);
    for(const [k,val] of Object.entries(fields)){
     if(val===undefined)root.current?.removeAttribute('data-smp-'+k);
     else if(root.current?.getAttribute('data-smp-'+k)!==String(val))root.current?.setAttribute('data-smp-'+k,String(val));
    }
   }
   raf=requestAnimationFrame(t=>animate(core,t));
  }
  void loadMemoryCore(coreUrl??asset('core.wasm'),ac.signal).then(core=>{
   if(ac.signal.aborted)return;if(trial)begin(core);active.current=true;setLoad('ready');
   if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);
   raf=requestAnimationFrame(now=>animate(core,now));
  }).catch(()=>{if(!ac.signal.aborted)setLoad('error');});
  return()=>{ac.abort();active.current=false;cancelAnimationFrame(raf);resetFrame();window.removeEventListener('blur',resetFrame);document.removeEventListener('visibilitychange',resetFrame);};
 },[props.untimedTrial,trial,retry,coreUrl,audio]);
 const tr=(s:Parameters<typeof gameText>[1])=>gameText(languageMode,s);
 function keyboard(e:KeyboardEvent<HTMLElement>,down:boolean){
  const k=e.key.length===1?e.key.toLowerCase():e.key,m=KEYS[k];
  if(!m||((e.key==='Enter'||e.key===' ')&&e.target instanceof HTMLButtonElement)||e.altKey||e.ctrlKey||e.metaKey||embedded&&m===MENU)return;
  e.preventDefault();
  if(!down){keys.current.delete(e.code);return;}
  if(e.repeat||keys.current.has(e.code)||!active.current||paused)return;
  keys.current.add(e.code);enqueue(m);
 }
 const pointer=(e:PointerEvent<HTMLButtonElement>,m:number)=>{
  if(e.button!==0||!active.current||paused)return;
  e.preventDefault();ptrTime.current=performance.now();e.currentTarget.setPointerCapture(e.pointerId);enqueue(m);
 };
 const lift=()=>{ptrTime.current=performance.now();};
 const control=(m:number,name:string)=><button type="button" key={m} aria-label={name} disabled={load!=='ready'||paused}
  data-smp-control={m} className={m===MENU?'arduboy-case-reset':'arduboy-control'} onPointerDown={e=>pointer(e,m)}
  onPointerUp={lift} onPointerCancel={lift} onLostPointerCapture={lift}
  onClick={e=>{if(!e.detail&&!(e.nativeEvent instanceof PointerEvent&&e.nativeEvent.pointerType)&&performance.now()-ptrTime.current>350)enqueue(m);}}>{m>=A?name:null}</button>;
 const cap=load==='error'?T.error:load==='loading'?T.load:view.scene==='title'?T.cover:view.scene==='select'?T.select:view.scene==='complete'?T.complete:
  view.pause?T.paused:view.mode===0?T.preview:view.mode===1?view.flash?T.miss:T.recall:view.mode===2?trial?T.stamp:view.stage===MEMORY_ROUTE_COUNT-1?T.last:T.delivered:
  view.mode===3?T.win:view.mode===4?T.time:T.mistakes;
 const slots:Slots={lcd:<canvas width={128} height={64} ref={lcd} aria-label={tr(T.lcd)}/>,
  directions:[control(U,tr(T.up)),control(L,tr(T.left)),control(D,tr(T.down)),control(R,tr(T.right))],actions:[control(A,'A'),control(B,'B')],
  menu:!embedded&&view.scene==='map'&&view.mode<2?control(MENU,tr(T.menu)):undefined,controlsLabel:tr(T.controls),native:true,compact:embedded};
 return <section className="starlight-memory-post arduboy-device" ref={root} tabIndex={0} lang={languageMode==='ENGLISH'?'en':'ja'} aria-label={tr(T.title)}
  onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))reset();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{tr(T.back)}</button>}<h1>{tr(T.title)}</h1></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption role="status" aria-live="polite">
   {load==='ready'&&view.scene==='select'&&<strong>{tr(routes[view.stage])} · </strong>}{tr(cap)}
  </figcaption></figure>
  {load==='error'&&<button type="button" onClick={()=>setRetry(v=>v+1)}>{tr(T.retry)}</button>}
  {!embedded&&<footer>Vincentius Madya ©2018 · <a href={asset('COPYING.txt')} target="_blank" rel="noopener noreferrer">MIT</a>{' · '}
   <a href={asset('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{tr(T.source)}</a>{' · '}
   <a href={asset('BUILD.txt')} target="_blank" rel="noopener noreferrer">{tr(T.build)}</a></footer>}
 </section>;
}
export default StarlightMemoryPost;
