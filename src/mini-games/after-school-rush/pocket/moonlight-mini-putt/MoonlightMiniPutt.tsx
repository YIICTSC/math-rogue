import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {gameText} from '../../copy';
import {HOLES,PUTT_SAVE,loadPutt,puttFrame,type PuttCore,type PuttInk} from './puttCore';
import {drawPutt,type PuttScene} from './puttVisual';
import {PuttSound} from './puttSound';
import {usePocketNativeAudio} from '../nativeAudio';
import {focusPocketCabinet} from '../focusPocketCabinet';
import './putt.css';

const T={
 title:['月あかりミニパット','Moonlight Mini-Putt','つきあかり ミニパット'],
 cover:['月明かりの校庭でミニゴルフ。Aではじめる。','A round of garden golf after moonrise. A opens the hole list.','つきあかりの こうていで ミニゴルフ。Aで はじめる。'],
 select:['十字でホールを選ぶ。Aで開始、Bでタイトル。','Choose a hole. A starts; B returns to title.','じゅうじで ホールを えらぶ。Aで はじめる、Bで タイトル。'],
 aim:['左右で狙い、上下で強さ。Aを離して打つ。短押しは設定した強さ、長押しはメーター。Bで打ち直し（＋1打）。','Left/right aims; up/down sets power. Release A to putt: short uses set power, hold watches the meter. B returns to tee (+1).','さゆうで ねらい、じょうげで つよさ。Aを はなして うつ。ながく おすと メーター。Bで ティーへ（＋1だ）。'],
 roll:['ボールが転がっています。','The ball is rolling.','ボールが ころがって います。'],
 gap:['1ホール目に入りました！','In the first cup!','1つめの ホールに はいったよ！'],
 clear:['カップイン！ Aで次へ、Bでホール選択。','In the cup! A continues; B chooses a hole.','カップイン！ Aで つぎへ、Bで ホールを えらぶ。'],
 last:['最終ホールをクリア！ Aで結果、Bでホール選択。','Final hole cleared! A shows results; B chooses a hole.','さいごの ホールを クリア！ Aで けっか、Bで ホールを えらぶ。'],
 trialClear:['2つのカップに入りました！','Both cups sunk!','2つの カップに はいったよ！'],
 trialStrokes:['このホールの打数を使い切りました。','No putts left on this hole.','この ホールの だすうを つかいきったよ。'],
 trialTime:['時間切れです。','Time is up.','じかんぎれ。'],
 complete:['8ホールをクリアしました。Aでホール選択。','All eight holes cleared. A chooses a hole.','8つの ホールを クリア。Aで ホールを えらぶ。'],
 paused:['一時停止。メニューで再開。','Paused. Menu resumes.','おやすみちゅう。メニューで さいかい。'],
 load:['芝生を準備しています…','Preparing the green…','しばふを じゅんびちゅう…'],
 error:['コースを読み込めませんでした。','The green could not load.','コースを よみこめませんでした。'],
 retry:['読み直す','Retry','よみなおす'],menu:['メニュー','Menu','メニュー'],back:['戻る','Back','もどる'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],
 lcd:['ゴルフコース、カップと現在の打数','Mini-golf green, cup and current strokes','ゴルフコース、カップと いまの だすう'],
 controls:['ゲーム操作','Game controls','ゲームそうさ'],source:['出典','Source','しゅってん'],build:['ビルド手順','Build','ビルドの てじゅん']
} as const;
const NAMES=[
 ['朝露の芝生','Dewy Green','あさつゆの しばふ'],['野鳥の窓','Birdwatch Window','やちょうの まど'],
 ['反射の石垣','Echo Wall','はんしゃの いしがき'],['西庭のティー','West Court','にわの ティー'],
 ['月見の渡り廊下','Moonwalk','つきみの わたりろうか'],['砂時計の小庭','Hourglass Yard','すなどけいの こにわ'],
 ['雨池の遠回り','Rain Pond Detour','あめいけの とおまわり'],['星灯りの決勝','Starlit Final','ほしあかりの けっしょう']
] as const;
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64,DT=1000/30;
const KEY:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':B,Escape:MENU,p:MENU};
const asset=(f:string)=>new URL('arcade/moonlight-mini-putt/'+f,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
const fields=['phase','tick','hole','x','y','angle','power','charge','rolling','cups','strokes','local','banks','sand','water','retees','gap','tee-x','tee-y','cup-x','cup-y','par','event','note','score','limit','vx','vy'] as const;
type Slots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean;controlsLabel:string};
type Props={languageMode?:LanguageMode;palette?:PuttInk;embedded?:boolean;paused?:boolean;coreUrl?:string;renderDevice?:(props:Slots)=>ReactNode;
 hostOwnsDeadline?:boolean;untimedTrial?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(win:boolean)=>void;onScore?:(score:number)=>void;onBack?:()=>void};
type View={scene:PuttScene;index:number;phase:number;pause:boolean;gap:boolean;rolling:boolean};
type Save={unlocked:number;best:number[]};
const startView:View={scene:'title',index:0,phase:0,pause:false,gap:false,rolling:false};
function pad(){
 try{
  const g=Array.from(navigator.getGamepads?.()??[]).find(g=>g?.connected);if(!g)return 0;
  return (g.buttons[14]?.pressed||(g.axes[0]??0)<-.4?L:0)|(g.buttons[15]?.pressed||(g.axes[0]??0)>.4?R:0)|
   (g.buttons[12]?.pressed||(g.axes[1]??0)<-.4?U:0)|(g.buttons[13]?.pressed||(g.axes[1]??0)>.4?D:0)|
   (g.buttons[0]?.pressed?A:0)|(g.buttons[1]?.pressed?B:0)|(g.buttons[9]?.pressed?MENU:0);
 }catch{return 0;}
}
function loadSave():Save{
 const best=Array<number>(HOLES).fill(0);
 try{
  const s=JSON.parse(localStorage.getItem(PUTT_SAVE)??'null');
  if(s&&Array.isArray(s.best)&&s.best.length===HOLES&&Number.isInteger(s.unlocked)&&s.unlocked>=1&&s.unlocked<=HOLES){
   for(let i=0;i<HOLES;i++)if(Number.isSafeInteger(s.best[i])&&s.best[i]>0&&s.best[i]<10000)best[i]=s.best[i];
   return {unlocked:s.unlocked,best};
  }
 }catch{/* Bad or disabled store never blocks play. */}
 return {unlocked:1,best};
}
export function MoonlightMiniPutt(props:Props){
 const {languageMode='JAPANESE',palette='original',embedded=false,paused=false,renderDevice,onTrialEnd,onBack,coreUrl}=props;
 const trial=embedded&&!!onTrialEnd;
 const current=useRef(props);current.current=props;
 const root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null);
 const input=useRef({keys:new Map<string,number>(),pointers:new Map<number,number>(),pulse:0,cancel:false});
 const nativeAudio=usePocketNativeAudio(),sound=useRef<PuttSound|null>(null),ready=useRef(false),ptrTime=useRef(-1000);
 const [view,setView]=useState<View>(startView),[loading,setLoading]=useState(true),[error,setError]=useState(false),[attempt,setAttempt]=useState(0);
 const clearInput=(cancel=true)=>{const i=input.current;i.keys.clear();i.pointers.clear();i.pulse=0;i.cancel=cancel;};
 function wake(){if(nativeAudio&&(current.current.getSfxLevel?.()??0)<=0)return;void sound.current?.wake();}
 useEffect(()=>{
  sound.current=new PuttSound(nativeAudio);
  return()=>{sound.current?.dispose();sound.current=null;};
 },[nativeAudio]);
 useEffect(()=>{
  const ac=new AbortController();
  let scene:PuttScene=trial?'green':'title',stage=0,save=trial?{unlocked:1,best:[]}:loadSave(),p=false,reported=false,ended=false;
  let raf=0,last=0,carry=0,was=0,needsPadRelease=true,event=0,viewKey='',paintKey='',w:PuttCore|undefined;
  ready.current=false;clearInput(false);setLoading(true);setError(false);setView(startView);
  const restart=()=>{
   clearInput(false);w?.mp_cancel();needsPadRelease=true;last=carry=was=0;
  };
  const start=(c:PuttCore)=>{
   c.mp_start(stage,trial?(props.untimedTrial?2:1):0);event=0;p=false;scene='green';
   // All menu confirmations belong to that menu. A held to enter/advance cannot charge a shot.
   clearInput(false);was=0;needsPadRelease=true;
  };
  window.addEventListener('blur',restart);document.addEventListener('visibilitychange',restart);
  function frame(c:PuttCore,at:number){
   if(ac.signal.aborted)return;
   const o=current.current,ink=o.palette??'original',lang=o.languageMode??'JAPANESE',i=input.current;
   if(o.paused||document.hidden){restart();}
   else if(!ended){
    if(i.cancel){c.mp_cancel();i.cancel=false;was=0;}
    if(last)carry+=Math.min(125,at-last);last=at;
    while(carry>=DT){
     carry-=DT;
     const gp=pad();if(!gp)needsPadRelease=false;
     const pulse=i.pulse;
     const all=[...i.keys.values(),...i.pointers.values(),pulse,needsPadRelease?0:gp].reduce((a,b)=>a|b,0);
     const fresh=(all&~was)|pulse;was=all;i.pulse=0;
     if(scene==='title'){if(fresh&(A|B))scene='select';}
     else if(scene==='select'){
      if(fresh&(L|U))stage=Math.max(0,stage-1);
      else if(fresh&(R|D))stage=Math.min(save.unlocked-1,stage+1);
      else if(fresh&A)start(c);
      else if(fresh&B)scene='title';
     }else if(scene==='complete'){if(fresh&A)scene='select';}
     else if(c.mp_get(0)===0){
      if(!trial&&(fresh&MENU)){p=!p;c.mp_cancel();clearInput(false);needsPadRelease=true;continue;}
      if(!p)c.mp_tick(all&63);
      const step=c.mp_get(22);
      if(event!==step){event=step;if(!nativeAudio||(o.getSfxLevel?.()??0)>0)sound.current?.effect(c.mp_get(23));}
      if(c.mp_get(9)>0){if(trial&&!reported){reported=true;o.onPlayable?.();}}
      const phase=c.mp_get(0);
      if(phase){
       const score=c.mp_get(24);
       if(trial){
        ended=true;if(phase===1)o.onScore?.(score);
        if(phase!==3||!o.hostOwnsDeadline)o.onTrialEnd?.(phase===1);
        break;
       }
       if(phase===1){
        const strokes=c.mp_get(11);
        if(!save.best[stage]||strokes<save.best[stage])save.best[stage]=strokes;
        save.unlocked=Math.max(save.unlocked,Math.min(HOLES,stage+2));
        try{localStorage.setItem(PUTT_SAVE,JSON.stringify(save));}catch{/* Playing remains possible. */}
        o.onScore?.(score);
       }
      }
     }else if(c.mp_get(0)===1){
      if(fresh&A){if(stage===HOLES-1)scene='complete';else{++stage;start(c);}}
      else if(fresh&B)scene='select';
     }
    }
   }
   const g=scene==='green',index=g&&trial?c.mp_get(2):stage;
   const phase=g?c.mp_get(0):0,gap=g&&c.mp_get(16)>0,rolling=g&&!!c.mp_get(8),clk=Math.floor(at/110);
   const v=[scene,index,phase,+p,+gap,+rolling].join('/');
   if(v!==viewKey){viewKey=v;setView({scene,index,phase,pause:p,gap,rolling});}
   const stamp=[v,lang,ink,save.unlocked,event,g?c.mp_get(1):clk].join('/');
   if(stamp!==paintKey){
    paintKey=stamp;const ctx=lcd.current?.getContext('2d'),f=g?puttFrame(c):undefined;
    if(ctx)drawPutt(ctx,scene,f,index,save.unlocked,p,ink,lang!=='ENGLISH',clk);
    const attr:Record<string,string|number|undefined>={scene,stage:index,unlocked:save.unlocked,paused:+p,trial:+trial,terrain:f?.boxes.flat().join(',')};
    fields.forEach((n,k)=>attr[n]=f?.a[k]);
    for(const [n,value] of Object.entries(attr)){
     const key='data-putt-'+n;
     if(value===undefined)root.current?.removeAttribute(key);
     else if(root.current?.getAttribute(key)!==String(value))root.current?.setAttribute(key,String(value));
    }
   }
   raf=requestAnimationFrame(t=>frame(c,t));
  }
  void loadPutt(coreUrl??asset('core.wasm'),ac.signal).then(c=>{
   if(ac.signal.aborted)return;w=c;if(trial)start(c);ready.current=true;setLoading(false);
   if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);
   raf=requestAnimationFrame(t=>frame(c,t));
  }).catch(()=>{if(!ac.signal.aborted){setLoading(false);setError(true);}});
  return()=>{ac.abort();cancelAnimationFrame(raf);ready.current=false;restart();window.removeEventListener('blur',restart);document.removeEventListener('visibilitychange',restart);};
 },[props.untimedTrial,trial,coreUrl,attempt,nativeAudio]);
 const t=(s:Parameters<typeof gameText>[1])=>gameText(languageMode,s);
 function key(e:KeyboardEvent<HTMLElement>,down:boolean){
  const k=e.key.length===1?e.key.toLowerCase():e.key,m=KEY[k];
  if(!m||e.ctrlKey||e.altKey||e.metaKey||embedded&&m===MENU||((e.key==='Enter'||e.key===' ')&&e.target instanceof HTMLButtonElement))return;
  e.preventDefault();
  if(!down){input.current.keys.delete(e.code);return;}
  if(!ready.current||paused||e.repeat)return;
  wake();input.current.keys.set(e.code,m);input.current.pulse|=m;
 }
 function press(e:PointerEvent<HTMLButtonElement>,m:number){
  if(!ready.current||paused||e.button!==0)return;
  e.preventDefault();wake();ptrTime.current=performance.now();
  e.currentTarget.setPointerCapture(e.pointerId);
  input.current.pointers.set(e.pointerId,m);input.current.pulse|=m;
 }
 function lift(e:PointerEvent<HTMLButtonElement>,cancel=false){
  // Record the end as well as the start; a long touch can synthesize a zero-detail click.
  ptrTime.current=performance.now();
  const i=input.current,bit=i.pointers.get(e.pointerId);i.pointers.delete(e.pointerId);
  if(cancel&&bit!==undefined&&![...i.keys.values(),...i.pointers.values()].includes(bit)){
   i.pulse&=~bit;if(bit===A)i.cancel=true;
  }
 }
 const ctrl=(m:number,name:string)=><button type="button" key={m} aria-label={name} className={m===MENU?'arduboy-case-reset':'arduboy-control'}
  disabled={loading||error||paused} data-putt-control={m}
  onPointerDown={e=>press(e,m)} onPointerUp={e=>lift(e)} onPointerCancel={e=>lift(e,true)} onLostPointerCapture={e=>lift(e,true)}
  onClick={e=>{if(!e.detail&&!(e.nativeEvent instanceof PointerEvent&&e.nativeEvent.pointerType)&&ready.current&&!paused&&performance.now()-ptrTime.current>350){wake();input.current.pulse|=m;}}}>{m>=A?name:null}</button>;
 const cap=error?T.error:loading?T.load:view.scene==='title'?T.cover:view.scene==='select'?T.select:view.scene==='complete'?T.complete:
  view.pause?T.paused:view.phase===1?(trial?T.trialClear:view.index===HOLES-1?T.last:T.clear):
  view.phase===2?T.trialStrokes:view.phase===3?T.trialTime:view.gap?T.gap:view.rolling?T.roll:T.aim;
 const slots:Slots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t(T.lcd)}/>,
  directions:[ctrl(U,t(T.up)),ctrl(L,t(T.left)),ctrl(D,t(T.down)),ctrl(R,t(T.right))],actions:[ctrl(A,'A'),ctrl(B,'B')],
  menu:!embedded&&view.scene==='green'&&!view.phase?ctrl(MENU,t(T.menu)):undefined,controlsLabel:t(T.controls),compact:embedded,native:true};
 return <section className="moonlight-mini-putt arduboy-device" tabIndex={0} ref={root} lang={languageMode==='ENGLISH'?'en':'ja'}
  aria-label={t(T.title)} onKeyDown={e=>key(e,true)} onKeyUp={e=>key(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clearInput();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t(T.back)}</button>}<h1>{t(T.title)}</h1></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}
   <figcaption>{!trial&&view.scene==='select'&&!error&&!loading&&<strong>{t(NAMES[view.index])} · </strong>}{t(cap)}</figcaption></figure>
  {error&&<button type="button" onClick={()=>setAttempt(v=>v+1)}>{t(T.retry)}</button>}
  {!embedded&&<footer>David (Bennett) Ballentine ©2025 · <a href={asset('COPYING.txt')} target="_blank" rel="noopener noreferrer">MIT</a>{' · '}
   <a href={asset('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{t(T.source)}</a>{' · '}
   <a href={asset('BUILD.txt')} target="_blank" rel="noopener noreferrer">{t(T.build)}</a></footer>}
 </section>;
}
export default MoonlightMiniPutt;
