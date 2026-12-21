import {useEffect,useRef,useState,type KeyboardEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {usePocketNativeAudio} from '../nativeAudio';
import {boot,snapshot,type Engine,type Palette,type Scene} from './liftCore';
import {drawLift} from './liftDraw';
import {LiftSound} from './liftSound';
import './arrow-lift-courier.css';

export type LiftDeviceSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={
 embedded?:boolean;paused?:boolean;palette?:Palette;languageMode?:string;coreUrl?:string;
 hostOwnsDeadline?:boolean;hostTimedOut?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;
 onTrialEnd?:(success:boolean)=>void;onBack?:()=>void;onScore?:(score:number)=>void;
 renderDevice?:(slots:LiftDeviceSlots)=>ReactNode;
};
const LEFT=1,RIGHT=2,UP=4,DOWN=8,A=16,B=32,MENU=64,ROOMS=8;
const KEYS:Record<string,number>={ArrowLeft:LEFT,ArrowRight:RIGHT,ArrowUp:UP,ArrowDown:DOWN,a:LEFT,d:RIGHT,w:UP,s:DOWN,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const SRC=import.meta.env.BASE_URL+'arcade/arrow-lift-courier/';
const SAVE='learning-rogue:arrow-lift-courier:v1',SOUND='learning-rogue:arrow-lift-courier:sfx';
type View={scene:Scene;room:number;phase:number;frozen:boolean;rides:number;pos:number;parcel:boolean;survey:boolean;rider:number};
const strings={
 title:['矢印リフトの灯り便','Arrow Lift Courier','やじるし リフトの あかりびん'],
 cover:['矢印の足場に乗って、水辺に灯りを届けよう','Ride the arrow rafts across the water to deliver the lamp.','やじるしの あしばに のって、みずべに あかりを とどけよう'],
 choose:['十字キーで島を選んでAで始める','Choose an island with the D-pad, then press A.','じゅうじキーで しまを えらび、Aで はじめる'],
 act:['十字キーで歩く。矢印の足場に乗ってBで進む。Aで地図表示','D-pad: Walk. Board a raft and press B to ride. A: Survey.','じゅうじキーで あるく。やじるしに のって Bで すすむ。Aで ちず'],
 survey:['地図を確認中。Aでもどる、Bでやり直す','Survey. A: Resume. B: Retry without adding time.','ちずを みる。Aで もどる、Bで やりなおす'],
 won:['届いた！ Aで次、Bで島選び','Delivered! A: Next. B: Islands.','とどいた！ Aで つぎ、Bで しまえらび'],
 trialwon:['灯りを届けた！','Lamp delivered!','あかりを とどけた！'],
 end:['全8島に灯りを届けた！','All eight islands lit!','８しまに あかりを とどけた！'],
 time:['時間切れ','Time out','じかんぎれ'],retryRoom:['時間切れ。Aでやり直す、Bで島選び','Time out. A: Retry. B: Islands.','じかんぎれ。Aで やりなおす、Bで しまえらび'],
 pause:['一時停止','Paused','いちじていし'],loading:['島を読み込み中','Preparing islands','しまを よみこみちゅう'],load:['島を読み込めなかった','Could not load the islands','しまを よみこめなかった'],
 retry:['再読み込み','Reload','もういちど よみこむ'],back:['戻る','Back','もどる'],sfx:['ゲームのおと','Game sound','ゲームのおと'],
 up:['上','Up','うえ'],down:['下','Down','した'],left:['左','Left','ひだり'],right:['右','Right','みぎ'],
 lcd:['灯り便の液晶','Arrow lift LCD','あかりびんの えきしょう'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],
}as const;
function gamepad(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;
 const held=(i:number)=>p.buttons[i]?.pressed;
 return ((held(14)||p.axes[0]<-.5)?LEFT:0)|((held(15)||p.axes[0]>.5)?RIGHT:0)|((held(12)||p.axes[1]<-.5)?UP:0)|((held(13)||p.axes[1]>.5)?DOWN:0)
     |(held(0)?A:0)|(held(1)?B:0)|(held(9)?MENU:0);
}
export function ArrowLiftCourier({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,
 hostTimedOut=false,getSfxLevel,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd,scope=usePocketNativeAudio(),root=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null);
 const ready=useRef(false),inputs=useRef<number[]>([]),sound=useRef<LiftSound|null>(null);
 const [loud,setLoud]=useState(()=>{try{return localStorage.getItem(SOUND)!=='0';}catch{return true;}});
 const [load,setLoad]=useState<'waiting'|'ready'|'failed'>('waiting'),[tries,tryAgain]=useState(0);
 const [view,setView]=useState<View>({scene:short?'field':'title',room:0,phase:0,frozen:false,rides:0,pos:0,parcel:false,survey:false,rider:-1});
 const props=useRef({paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,getSfxLevel,loud,onPlayable,onTrialEnd,onScore});
 props.current={paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,getSfxLevel,loud,onPlayable,onTrialEnd,onScore};
 useEffect(()=>()=>{sound.current?.close();sound.current=null;},[scope]);
 function prime(){
  const p=props.current;if(short||p.paused||p.hostTimedOut||!p.loud||!(p.getSfxLevel?.()??1))return;
  sound.current??=new LiftSound(scope);sound.current.prime();
 }
 function enqueue(k:number){if(!ready.current||props.current.paused||props.current.hostTimedOut)return;prime();if(inputs.current.length<16)inputs.current.push(k);}
 function key(e:KeyboardEvent<HTMLElement>){
  const k=KEYS[e.key.length===1?e.key.toLowerCase():e.key];
  if(!k||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||short&&k===MENU||((e.key===' '||e.key==='Enter')&&e.target instanceof HTMLButtonElement))return;
  e.preventDefault();if(!e.repeat)enqueue(k);
 }
 useEffect(()=>{
  const abort=new AbortController();
  let engine:Engine|undefined,scene:Scene=short?'field':'title',room=0,open=1,best=0,frozen=false,complete=false;
  let last=0,elapsed=0,frame=0,padLock=true,oldPad=0,serial=0,drawKey='',viewKey='';
  ready.current=false;inputs.current=[];setLoad('waiting');
  const clear=()=>{inputs.current=[];last=elapsed=oldPad=0;padLock=true;sound.current?.level(0);};
  document.addEventListener('visibilitychange',clear);window.addEventListener('blur',clear);
  function begin(){
   scene='field';serial=0;frozen=false;inputs.current=[];
   engine?.lift_begin(room,+short,+props.current.hostOwnsDeadline);
  }
  function step(k:number){
   const e=engine,o=props.current;if(!e)return;
   if(scene==='title'){if(k&A){room=open-1;scene='levels';}return;}
   if(scene==='complete'){if(k&(A|B)){room=open-1;scene='levels';}return;}
   if(scene==='levels'){
    if(k&(LEFT|UP))room=Math.max(0,room-1);
    else if(k&(RIGHT|DOWN))room=Math.min(open-1,room+1);
    else if(k&A)begin();
    else if(k&B)scene='title';return;
   }
   const phase=e.lift_get(0);
   if(!short&&(k&MENU)){frozen=!frozen;inputs.current=[];return;}
   if(frozen){if(k&B)frozen=false;return;}
   if(phase===1){
    if(k&B)scene='levels';
    else if(k&A){if(room===ROOMS-1)scene='complete';else{room++;begin();}}return;
   }
   if(phase===3&&!short){if(k&A)begin();else if(k&B)scene='levels';return;}
   const outcome=e.lift_tick(k&63);
   const tickSerial=e.lift_get(7);
   if(tickSerial!==serial){serial=tickSerial;sound.current?.play(e.lift_get(6));}
   if(!outcome)return;
   if(short){
    complete=true;
    if(outcome===1){o.onPlayable?.();o.onScore?.(e.lift_get(8));}
    o.onTrialEnd?.(outcome===1);return;
   }
   if(outcome===1){
    const points=e.lift_get(8);best=Math.max(best,points);open=Math.max(open,Math.min(room+2,ROOMS));
    try{localStorage.setItem(SAVE,JSON.stringify({open,best}));}catch{}
    o.onScore?.(points);
   }
  }
  function loop(now:number){
   if(abort.signal.aborted||!engine)return;
   const o=props.current,cut=short&&o.hostTimedOut,blocked=document.hidden||o.paused||cut;
   const gain=(!short&&!blocked&&!frozen&&o.loud)?o.getSfxLevel?.()??1:0;
   sound.current?.level(scope&&gain>0?1:gain);
   if(blocked)clear();
   else if(!complete){
    if(last)elapsed+=Math.min(100,now-last);last=now;
    while(elapsed>=1000/30&&!complete){
     elapsed-=1000/30;
     const gp=gamepad();if(!gp)padLock=false;
     const edge=padLock?0:gp&~oldPad;oldPad=gp;
     step(inputs.current.shift()??edge);
    }
   }
   const state=scene==='field'?snapshot(engine):undefined;
   const next:View={scene,room,phase:cut?3:state?.phase??0,frozen,rides:state?.rides??0,pos:state?.player??-1,parcel:!!state?.parcel,survey:!!state?.survey,rider:state?.rider??-1};
   const v=Object.values(next).join('/');if(v!==viewKey){viewKey=v;setView(next);}
   const repaint=[v,state?.player,state?.serial,state?.ticks,state?.rafts.map(r=>r.pos).join(','),o.languageMode,o.palette,+cut,open,best].join(':');
   if(repaint!==drawKey){
    drawKey=repaint;
    const ctx=canvas.current?.getContext('2d');
    if(ctx)drawLift(ctx,scene,state,room,open,best,o.languageMode!=='ENGLISH',o.palette,frozen,cut);
    const d=root.current?.dataset;if(d){
     d.liftScene=scene;d.liftPhase=String(next.phase);d.liftRoom=String(room);d.liftOpen=String(open);
     d.liftPos=String(next.pos);d.liftParcel=String(+next.parcel);d.liftRides=String(next.rides);d.liftSurvey=String(+next.survey);d.liftRider=String(next.rider);
     d.liftMask=String(state?.mask??0);d.liftReady=String(+(state?.ready??false));d.liftTicks=String(state?.ticks??-1);
     d.liftRafts=state?.rafts.map(r=>r.pos).join(',')??'';d.liftScore=String(state?.score??0);d.liftHostCut=String(+cut);
    }
   }
   frame=requestAnimationFrame(loop);
  }
  void boot(coreUrl??SRC+'core.wasm',abort.signal).then(c=>{
   if(abort.signal.aborted)return;engine=c;if(short)begin();else try{
    const stored=JSON.parse(localStorage.getItem(SAVE)??'{}');
    if(Number.isInteger(stored.open)&&stored.open>=1&&stored.open<=ROOMS)open=stored.open;
    if(Number.isInteger(stored.best)&&stored.best>=0&&stored.best<=415)best=stored.best;
   }catch{}
   ready.current=true;setLoad('ready');
   if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);
   frame=requestAnimationFrame(loop);
  }).catch(()=>{if(!abort.signal.aborted)setLoad('failed');});
  return()=>{abort.abort();ready.current=false;clear();cancelAnimationFrame(frame);document.removeEventListener('visibilitychange',clear);window.removeEventListener('blur',clear);};
 },[coreUrl,tries,short,scope]);
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0;
 const t=(k:keyof typeof strings)=>strings[k][lang];
 const caption=load==='waiting'?'loading':load==='failed'?'load':view.scene==='title'?'cover':view.scene==='levels'?'choose':view.scene==='complete'?'end':
 view.frozen?'pause':view.phase===1?short?'trialwon':'won':view.phase===3?short?'time':'retryRoom':view.survey?'survey':'act';
 const b=(k:number,name:string)=><button key={k} className={k===MENU?'arduboy-case-reset':'arduboy-control'} type="button" aria-label={name}
  data-lift-control={k} onClick={()=>enqueue(k)} disabled={load!=='ready'||paused||hostTimedOut}>{k>=A?name:undefined}</button>;
 const slots:LiftDeviceSlots={lcd:<canvas width={128} height={64} ref={canvas} aria-label={t('lcd')}/>,
  directions:[b(UP,t('up')),b(LEFT,t('left')),b(DOWN,t('down')),b(RIGHT,t('right'))],
  actions:[b(A,'A'),b(B,'B')],menu:!embedded&&view.scene==='field'&&!view.phase?b(MENU,t('pause')):undefined,native:true,compact:embedded};
 function toggle(){const n=!loud;setLoud(n);try{localStorage.setItem(SOUND,n?'1':'0');}catch{}
  if(!n){sound.current?.close();sound.current=null;}
  else if(!short&&!paused&&!hostTimedOut){sound.current??=new LiftSound(scope);sound.current.prime();}
 }
 return <section ref={root} className="arrow-lift-courier arduboy-device" tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')}
  onKeyDown={key} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))inputs.current=[];}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1><button type="button" onClick={toggle} aria-pressed={loud}>{t('sfx')}</button></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(caption)}</figcaption></figure>
  <div className="lift-reader" aria-live="polite">{t(caption)}{view.scene==='field'&&(' '+view.rides+' / '+(+view.parcel))}</div>
  {load==='failed'&&<button type="button" onClick={()=>tryAgain(x=>x+1)}>{t('retry')}</button>}
  {!embedded&&<footer>Mr.Blinky · <a href={SRC+'COPYING.txt'} target="_blank" rel="noreferrer">CC0-1.0</a> · <a href={SRC+'SOURCE.txt'}>{t('source')}</a> · <a href={SRC+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default ArrowLiftCourier;
