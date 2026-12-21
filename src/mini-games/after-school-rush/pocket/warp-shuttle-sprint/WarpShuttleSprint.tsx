import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {usePocketNativeAudio} from '../nativeAudio';
import {openWarp,readWarp,type Palette,type Scene,type WarpCore} from './warpCore';
import {drawWarp} from './warpDraw';
import {WarpSound} from './warpSound';
import './warp-shuttle-sprint.css';

export type WarpDeviceSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean;};
type Props={embedded?:boolean;paused?:boolean;palette?:Palette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;
 getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(p:WarpDeviceSlots)=>ReactNode;};
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64,COURSES=8;
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const assets=import.meta.env.BASE_URL+'arcade/warp-shuttle-sprint/';
const SAVE='learning-rogue:warp-shuttle-sprint:v1',SFX='learning-rogue:warp-shuttle-sprint:sfx';
const copy={
 title:['放課後 はたおり急行','Warp Shuttle Sprint','ほうかご はたおりきゅうこう'],
 cover:['織り板に左右の糸を合わせよう。織るほど次が速くなる！','Align both thread hooks. Each good weave brings a faster row.','りょうはしを あわせよう。おるほど つぎが はやくなる！'],
 choose:['十字で柄を選び、Aで始める','Choose a pattern with the pad, A to start','じゅうじで もようを えらび Aで はじめる'],
 guide:['左右で位置、上下・Bで幅。両端が合ったらA長押し','Left/right: slide. Up/down or B: width. Hold A at both hooks.','さゆうで いち、じょうげ・Bで はば。あわせて A を おす'],
 win:['織り上がり！ Aで次へ、Bで柄を選ぶ','Woven! A: Next; B: Patterns','おれた！ Aで つぎ、Bで えらぶ'],
 shortwin:['きれいに織れた！','Three rows woven!','きれいに おれた！'],
 all:['すべての柄を織れた！','All patterns woven!','ぜんぶの もようが おれた！'],
 time:['時間切れ。Aで再挑戦、Bで柄を選ぶ','Time over. A: Retry; B: Patterns','じかんぎれ。Aで もういちど、Bで えらぶ'],
 spent:['糸がからまった。Aで再挑戦、Bで柄を選ぶ','Thread tangled. A: Retry; B: Patterns','いとが からまった。Aで もういちど'],
 shorttime:['時間切れ','Time over','じかんぎれ'],shortspent:['糸がからまった','Thread tangled','いとが からまった'],
 pause:['一時停止','Paused','いちじていし'],loading:['織り機を読み込み中','Preparing the loom','おりきを よみこみちゅう'],
 failed:['織り機を読み込めなかった','Could not load the loom','おりきを よみこめなかった'],
 retry:['再読み込み','Reload','もういちど よみこむ'],back:['戻る','Back','もどる'],sound:['ゲームのおと','Game sound','ゲームのおと'],
 l:['左','Left','ひだり'],r:['右','Right','みぎ'],u:['上','Up','うえ'],d:['下','Down','した'],
 lcd:['はたおり急行の液晶','Warp Shuttle Sprint LCD','はたおりきゅうこうの えきしょう'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],
}as const;
type View={scene:Scene;stage:number;phase:number;pause:boolean;progress:number;count:number};
function gamepad(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;
 const down=(i:number)=>p.buttons[i]?.pressed;
 return ((down(14)||(p.axes[0]??0)<-.55)?L:0)|((down(15)||(p.axes[0]??0)>.55)?R:0)|((down(12)||(p.axes[1]??0)<-.55)?U:0)
 |((down(13)||(p.axes[1]??0)>.55)?D:0)|(down(0)?A:0)|(down(1)?B:0)|(down(9)?MENU:0);
}
export function WarpShuttleSprint({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,hostTimedOut=false,
 getSfxLevel,onBack,onPlayable,onTrialEnd,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd,scope=usePocketNativeAudio();
 const root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),ready=useRef(false),audio=useRef<WarpSound|null>(null);
 const input=useRef({keys:new Map<string,number>(),touch:new Map<number,number>(),pulse:0,at:-1000});
 const [loud,setLoud]=useState(()=>{try{return localStorage.getItem(SFX)!=='0';}catch{return true;}});
 const [load,setLoad]=useState<'wait'|'ok'|'error'>('wait'),[attempt,setAttempt]=useState(0);
 const [view,setView]=useState<View>({scene:short?'field':'title',stage:0,phase:0,pause:false,progress:0,count:0});
 const current=useRef({paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,getSfxLevel,onPlayable,onTrialEnd,onScore,loud});
 current.current={paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,getSfxLevel,onPlayable,onTrialEnd,onScore,loud};
 function wipe(){const i=input.current;i.keys.clear();i.touch.clear();i.pulse=0;}
 function prime(){
  const o=current.current;
  if(short||o.paused||o.hostTimedOut||!o.loud||!(o.getSfxLevel?.()??1))return;
  audio.current??=new WarpSound(scope);audio.current.prime();
 }
 function allowed(){const o=current.current;return ready.current&&!o.paused&&!o.hostTimedOut;}
 useEffect(()=>()=>{audio.current?.close();audio.current=null;},[scope]);
 useEffect(()=>{
  const abort=new AbortController();
  let engine:WarpCore|undefined,scene:Scene=short?'field':'title',stage=0,open=1,records:number[]=Array(COURSES).fill(0),pause=false,ended=false;
  let frame=0,prev=0,blockPad=true,last=0,debt=0,serial=0,lastView='',lastPaint='';
  ready.current=false;setLoad('wait');
  const clear=()=>{wipe();prev=0;blockPad=true;last=debt=0;audio.current?.level(0);};
  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
  function begin(){
   if(!engine)return;
   scene='field';pause=false;serial=0;wipe();prev=0;blockPad=true;
   engine.warp_begin(stage,+short,+current.current.hostOwnsDeadline);
  }
  function step(mask:number,edge:number){
   const e=engine,o=current.current;if(!e)return;
   if(scene==='title'){if(edge&A){stage=open-1;scene='routes';}return;}
   if(scene==='routes'){
    if(edge&(L|U))stage=Math.max(0,stage-1);
    else if(edge&(R|D))stage=Math.min(open-1,stage+1);
    else if(edge&A)begin();
    else if(edge&B)scene='title';
    return;
   }
   if(scene==='complete'){if(edge&(A|B)){stage=open-1;scene='routes';}return;}
   const phase=e.warp_get(0);
   if(!short&&!phase&&(edge&MENU)){pause=!pause;wipe();return;}
   if(pause){if(edge&B){pause=false;wipe();}return;}
   if(phase){
    if(!short&&(edge&B)){scene='routes';wipe();}
    else if(!short&&(edge&A)){if(phase===1&&stage===COURSES-1){scene='complete';wipe();}else{if(phase===1)stage++;begin();}}
    return;
   }
   const outcome=e.warp_tick(mask&63,edge&63);
   if(e.warp_get(9)!==serial){serial=e.warp_get(9);if(!short){const level=o.loud?(o.getSfxLevel?.()??1):0;audio.current?.level(scope&&level>0?1:level);audio.current?.play(e.warp_get(10));}}
   if(!outcome)return;
   const points=e.warp_get(8);
   if(short){
    ended=true;
    if(outcome===1){o.onPlayable?.();o.onScore?.(points);}
    o.onTrialEnd?.(outcome===1);return;
   }
   if(outcome===1){
    open=Math.max(open,Math.min(COURSES,stage+2));const ticks=e.warp_get(2);records[stage]=records[stage]>0?Math.min(records[stage],ticks):ticks;
    try{localStorage.setItem(SAVE,JSON.stringify({open,records}));}catch{}
    o.onScore?.(points);
   }
  }
  function loop(now:number){
   if(abort.signal.aborted||!engine)return;
   const o=current.current,i=input.current,cut=short&&o.hostTimedOut,blocked=document.hidden||o.paused||cut;
   const level=(!short&&!blocked&&!pause&&o.loud)?o.getSfxLevel?.()??1:0;
   audio.current?.level(scope&&level>0?1:level);
   if(blocked)clear();
   else if(!ended){
    if(last)debt+=Math.min(125,now-last);last=now;
    while(debt>=1000/30&&!ended){
     debt-=1000/30;
     const pad=gamepad();if(!pad)blockPad=false;
     const mask=[...i.keys.values(),...i.touch.values(),blockPad?0:pad,i.pulse].reduce((a,b)=>a|b,0);
     const edge=(mask&~prev)|i.pulse;prev=mask;i.pulse=0;
     step(mask,edge);
    }
   }
   const m=scene==='field'?readWarp(engine):undefined;
   const v:View={scene,stage,phase:cut?3:m?.phase??0,pause,progress:m?.row??0,count:short?3:5};
   const vk=Object.values(v).join('/');if(vk!==lastView){lastView=vk;setView(v);}
   const shown=[vk,m?.ticks,m?.serial,m?.x,m?.grip,o.palette,o.languageMode,open,records[stage],+cut].join('/');
   if(shown!==lastPaint){
    lastPaint=shown;const c=lcd.current?.getContext('2d');
    if(c)drawWarp(c,scene,m,stage,open,records[stage],o.languageMode!=='ENGLISH',o.palette,pause,cut);
    const d=root.current?.dataset;
    if(d){
     d.warpScene=scene;d.warpStage=String(stage);d.warpPhase=String(v.phase);d.warpOpen=String(open);d.warpProgress=String(v.progress);
     d.warpX=String(m?.x??-1);d.warpSpan=String(m?.span??0);d.warpTarget=String(m?.target??-1);d.warpTargetSpan=String(m?.targetSpan??0);d.warpTicks=String(m?.ticks??0);
     d.warpFrame=String(m?.frame??0);d.warpGrip=String(m?.grip??0);d.warpRate=String(m?.rate??0);d.warpStock=String(m?.stock??0);d.warpStable=String(+!!m?.stable);
     d.warpScore=String(m?.points??0);d.warpCut=String(+cut);d.warpPause=String(+pause);
    }
   }
   frame=requestAnimationFrame(loop);
  }
  void openWarp(coreUrl??assets+'core.wasm',abort.signal).then(c=>{
   if(abort.signal.aborted)return;engine=c;
   if(short)begin();
   else try{const s=JSON.parse(localStorage.getItem(SAVE)??'{}');if(Number.isInteger(s.open)&&s.open>=1&&s.open<=COURSES)open=s.open;if(Array.isArray(s.records))records=records.map((_,i)=>Number.isInteger(s.records[i])&&s.records[i]>=0&&s.records[i]<=960?s.records[i]:0);}catch{}
   ready.current=true;setLoad('ok');
   if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);
   frame=requestAnimationFrame(loop);
  }).catch(()=>{if(!abort.signal.aborted)setLoad('error');});
  return()=>{abort.abort();ready.current=false;clear();cancelAnimationFrame(frame);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);};
 },[coreUrl,short,attempt,scope]);
 function key(e:KeyboardEvent<HTMLElement>,down:boolean){
  const k=keys[e.key.length===1?e.key.toLowerCase():e.key];
  if(!k||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||embedded&&k===MENU||((e.key===' '||e.key==='Enter')&&e.target instanceof HTMLButtonElement))return;
  e.preventDefault();const i=input.current;
  if(!down){i.keys.delete(e.code);return;}
  if(!allowed()||e.repeat)return;prime();i.keys.set(e.code,k);i.pulse|=k;
 }
 function press(e:ReactPointerEvent<HTMLButtonElement>,k:number){
  if(!allowed()||e.button!==0)return;
  e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
  prime();const i=input.current;i.touch.set(e.pointerId,k);i.pulse|=k;i.at=performance.now();
 }
 function lift(e:ReactPointerEvent<HTMLButtonElement>,cancel=false){
  const i=input.current,k=i.touch.get(e.pointerId);i.touch.delete(e.pointerId);i.at=performance.now();
  if(cancel&&k!==undefined&&![...i.touch.values(),...i.keys.values()].includes(k))i.pulse&=~k;
 }
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(k:keyof typeof copy)=>copy[k][lang];
 const caption=load==='wait'?'loading':load==='error'?'failed':view.scene==='title'?'cover':view.scene==='routes'?'choose':view.scene==='complete'?'all':
  view.pause?'pause':view.phase===1?short?'shortwin':'win':view.phase===2?short?'shortspent':'spent':view.phase===3?short?'shorttime':'time':'guide';
 const btn=(k:number,name:string)=><button key={k} type="button" className={k===MENU?'arduboy-case-reset':'arduboy-control'} data-warp-control={k}
  aria-label={name} disabled={load!=='ok'||paused||hostTimedOut} onPointerDown={e=>press(e,k)} onPointerUp={e=>lift(e)}
  onPointerCancel={e=>lift(e,true)} onLostPointerCapture={e=>lift(e,true)}
  onClick={e=>{if(!e.detail&&!(e.nativeEvent instanceof PointerEvent&&e.nativeEvent.pointerType)&&allowed()&&performance.now()-input.current.at>360){prime();input.current.pulse|=k;}}}>{k>=A?name:undefined}</button>;
 const slots:WarpDeviceSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t('lcd')}/>,directions:[btn(U,t('u')),btn(L,t('l')),btn(D,t('d')),btn(R,t('r'))],
  actions:[btn(A,'A'),btn(B,'B')],menu:!embedded&&view.scene==='field'&&!view.phase?btn(MENU,t('pause')):undefined,native:true,compact:embedded};
 function toggle(){
  const n=!loud;setLoud(n);try{localStorage.setItem(SFX,n?'1':'0');}catch{}
  if(!n){audio.current?.close();audio.current=null;}
  else if(!short&&!paused&&!hostTimedOut){audio.current??=new WarpSound(scope);audio.current.prime();}
 }
 return <section className="warp-shuttle-sprint arduboy-device" ref={root} tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')}
  onKeyDown={e=>key(e,true)} onKeyUp={e=>key(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))wipe();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1><button type="button" aria-pressed={loud} onClick={toggle}>{t('sound')}</button></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(caption)}</figcaption></figure>
  <div className="warp-reader" aria-live="polite">{t(caption)}{view.scene==='field'&&(' '+view.progress+'/'+view.count)}</div>
  {load==='error'&&<button type="button" onClick={()=>setAttempt(i=>i+1)}>{t('retry')}</button>}
  {!embedded&&<footer>DLeinHellios · <a href={assets+'COPYING.txt'} target="_blank" rel="noreferrer">MIT</a> · <a href={assets+'SOURCE.txt'}>{t('source')}</a> · <a href={assets+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default WarpShuttleSprint;
