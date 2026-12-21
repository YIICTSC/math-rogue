import {useEffect,useRef,useState,type KeyboardEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {usePocketNativeAudio} from '../nativeAudio';
import {boot,snapshot,type Engine,type Palette,type Scene} from './trioCore';
import {drawTrio} from './trioDraw';
import {TrioSound} from './trioSound';
import './market-trio-conveyor.css';

export type TrioDeviceSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={
 embedded?:boolean;paused?:boolean;palette?:Palette;languageMode?:string;coreUrl?:string;
 hostOwnsDeadline?:boolean;hostTimedOut?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;
 onTrialEnd?:(success:boolean)=>void;onBack?:()=>void;onScore?:(score:number)=>void;
 renderDevice?:(slots:TrioDeviceSlots)=>ReactNode;
};
const LEFT=1,RIGHT=2,UP=4,DOWN=8,A=16,B=32,MENU=64,ROOMS=8;
const KEYS:Record<string,number>={ArrowLeft:LEFT,ArrowRight:RIGHT,ArrowUp:UP,ArrowDown:DOWN,a:LEFT,d:RIGHT,w:UP,s:DOWN,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const SRC=import.meta.env.BASE_URL+'arcade/market-trio-conveyor/';
const SAVE='learning-rogue:market-trio-conveyor:v1',SOUND='learning-rogue:market-trio-conveyor:sfx';
type View={scene:Scene;room:number;phase:number;frozen:boolean;sent:number;count:number;track:number};
const strings={
 title:['あさ市の三つ組便','Market Trio Conveyor','あさいちの みつぐみびん'],
 cover:['流れる三つ組を、箱の並びと同じにして届けよう','Match the lane and all three stamps before docking.','ながれる みつぐみを、はこの ならびと おなじにして とどけよう'],
 choose:['十字キーでお店を選んでAで出発','Choose a market with the D-pad, then press A.','じゅうじキーで みせを えらび、Aで しゅっぱつ'],
 act:['上下で列、Aで回す。左長押しで加速、Bで一度だけ減速','Up/Down: Lane. A: Rotate. Hold Left: Speed. B: One brake.','うえしたで れつ、Aで まわす。ひだりで はやく、Bで いちど おくらせる'],
 won:['配達できた！ Aで次、Bでお店選び','Delivered! A: Next. B: Markets.','とどいた！ Aで つぎ、Bで みせえらび'],
 trialwon:['二便とも届けた！','Both orders delivered!','２びんとも とどいた！'],
 end:['全8店に届けた！','All eight markets served!','８つの みせに とどいた！'],
 miss:['箱が違った。Aでやり直す、Bでお店選び','Wrong dock or order. A: Retry. B: Markets.','はこが ちがった。Aで やりなおす、Bで みせえらび'],
 shortmiss:['箱か並びが違った','Wrong dock or stamp order','はこか ならびが ちがった'],
 time:['時間切れ','Time out','じかんぎれ'],retryRoom:['時間切れ。Aでやり直す、Bでお店選び','Time out. A: Retry. B: Markets.','じかんぎれ。Aで やりなおす、Bで みせえらび'],
 pause:['一時停止','Paused','いちじていし'],loading:['市場を読み込み中','Preparing the markets','いちばを よみこみちゅう'],load:['市場を読み込めなかった','Could not load the markets','いちばを よみこめなかった'],
 retry:['再読み込み','Reload','もういちど よみこむ'],back:['戻る','Back','もどる'],sfx:['ゲームのおと','Game sound','ゲームのおと'],
 up:['上','Up','うえ'],down:['下','Down','した'],left:['左','Left','ひだり'],right:['右','Right','みぎ'],
 lcd:['市場の液晶','Market conveyor LCD','いちばの えきしょう'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],
}as const;
function gamepad(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;
 const held=(i:number)=>p.buttons[i]?.pressed;
 return ((held(14)||p.axes[0]<-.5)?LEFT:0)|((held(15)||p.axes[0]>.5)?RIGHT:0)|((held(12)||p.axes[1]<-.5)?UP:0)|((held(13)||p.axes[1]>.5)?DOWN:0)
     |(held(0)?A:0)|(held(1)?B:0)|(held(9)?MENU:0);
}
export function MarketTrioConveyor({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,
 hostTimedOut=false,getSfxLevel,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd,scope=usePocketNativeAudio(),root=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null);
 const ready=useRef(false),inputs=useRef<number[]>([]),sound=useRef<TrioSound|null>(null);
 const leftKey=useRef(false),leftTouch=useRef(new Set<number>());
 function stopBoost(){leftKey.current=false;leftTouch.current.clear();}
 const [loud,setLoud]=useState(()=>{try{return localStorage.getItem(SOUND)!=='0';}catch{return true;}});
 const [load,setLoad]=useState<'waiting'|'ready'|'failed'>('waiting'),[tries,tryAgain]=useState(0);
 const [view,setView]=useState<View>({scene:short?'field':'title',room:0,phase:0,frozen:false,sent:0,count:0,track:0});
 const props=useRef({paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,getSfxLevel,loud,onPlayable,onTrialEnd,onScore});
 props.current={paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,getSfxLevel,loud,onPlayable,onTrialEnd,onScore};
 useEffect(()=>()=>{sound.current?.close();sound.current=null;},[scope]);
 function prime(){
  const p=props.current;if(short||p.paused||p.hostTimedOut||!p.loud||!(p.getSfxLevel?.()??1))return;
  sound.current??=new TrioSound(scope);sound.current.prime();
 }
 function enqueue(k:number){if(!ready.current||props.current.paused||props.current.hostTimedOut)return;prime();if(inputs.current.length<16)inputs.current.push(k);}
 function key(e:KeyboardEvent<HTMLElement>){
  const k=KEYS[e.key.length===1?e.key.toLowerCase():e.key];
  if(!k||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||short&&k===MENU||((e.key===' '||e.key==='Enter')&&e.target instanceof HTMLButtonElement))return;
  e.preventDefault();if(k===LEFT&&root.current?.dataset.trioScene==='field'){if(ready.current&&!props.current.paused&&!props.current.hostTimedOut){prime();leftKey.current=true;}return;}
  if(!e.repeat)enqueue(k);
 }
 useEffect(()=>{
  const abort=new AbortController();
  let engine:Engine|undefined,scene:Scene=short?'field':'title',room=0,open=1,best=0,frozen=false,complete=false;
  let last=0,elapsed=0,frame=0,padLock=true,oldPad=0,serial=0,drawKey='',viewKey='';
  ready.current=false;inputs.current=[];setLoad('waiting');
  const clear=()=>{stopBoost();inputs.current=[];last=elapsed=oldPad=0;padLock=true;sound.current?.level(0);};
  document.addEventListener('visibilitychange',clear);window.addEventListener('blur',clear);
  function begin(){
   scene='field';serial=0;frozen=false;inputs.current=[];
   engine?.trio_begin(room,+short,+props.current.hostOwnsDeadline);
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
   const phase=e.trio_get(0);
   if(!short&&(k&MENU)){frozen=!frozen;inputs.current=[];return;}
   if(frozen){if(k&B)frozen=false;return;}
   if(phase===1){
    if(k&B)scene='levels';
    else if(k&A){if(room===ROOMS-1)scene='complete';else{room++;begin();}}return;
   }
   if((phase===2||phase===3)&&!short){if(k&A)begin();else if(k&B)scene='levels';return;}
   const outcome=e.trio_tick(k&63);
   const tickSerial=e.trio_get(7);
   if(tickSerial!==serial){serial=tickSerial;sound.current?.play(e.trio_get(6));}
   if(!outcome)return;
   if(short){
    complete=true;
    if(outcome===1){o.onPlayable?.();o.onScore?.(e.trio_get(8));}
    o.onTrialEnd?.(outcome===1);return;
   }
   if(outcome===1){
    const points=e.trio_get(8);best=Math.max(best,points);open=Math.max(open,Math.min(room+2,ROOMS));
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
     const boost=scene==='field'&&(leftKey.current||leftTouch.current.size||(!padLock&&(gp&LEFT)))?LEFT:0;
     step((inputs.current.shift()??edge)|boost);
    }
   }
   const state=scene==='field'?snapshot(engine):undefined;
   const next:View={scene,room,phase:cut?3:state?.phase??0,frozen,sent:state?.sent??0,count:state?.count??0,track:state?.track??0};
   const v=Object.values(next).join('/');if(v!==viewKey){viewKey=v;setView(next);}
   const repaint=[v,state?.track,state?.position,state?.gap,state?.serial,state?.ticks,state?.tray.join(''),o.languageMode,o.palette,+cut,open,best].join(':');
   if(repaint!==drawKey){
    drawKey=repaint;
    const ctx=canvas.current?.getContext('2d');
    if(ctx)drawTrio(ctx,scene,state,room,open,best,o.languageMode!=='ENGLISH',o.palette,frozen,cut);
    const d=root.current?.dataset;if(d){
     d.trioScene=scene;d.trioPhase=String(next.phase);d.trioRoom=String(room);d.trioOpen=String(open);
     d.trioIndex=String(state?.index??-1);d.trioTrack=String(next.track);d.trioSent=String(next.sent);d.trioCount=String(next.count);
     d.trioPos=String(state?.position??-1);d.trioGoal=String(state?.lane??-1);d.trioSpin=String(state?.spin??0);
     d.trioGap=String(state?.gap??0);d.trioBrake=String(+(state?.brake??false));d.trioTicks=String(state?.ticks??-1);
     d.trioScore=String(state?.score??0);d.trioHostCut=String(+cut);
    }
   }
   frame=requestAnimationFrame(loop);
  }
  void boot(coreUrl??SRC+'core.wasm',abort.signal).then(c=>{
   if(abort.signal.aborted)return;engine=c;if(short)begin();else try{
    const stored=JSON.parse(localStorage.getItem(SAVE)??'{}');
    if(Number.isInteger(stored.open)&&stored.open>=1&&stored.open<=ROOMS)open=stored.open;
    if(Number.isInteger(stored.best)&&stored.best>=0&&stored.best<=395)best=stored.best;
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
 view.frozen?'pause':view.phase===1?short?'trialwon':'won':view.phase===3?short?'time':'retryRoom':view.phase===2?short?'shortmiss':'miss':'act';
 const b=(k:number,name:string)=><button key={k} className={k===MENU?'arduboy-case-reset':'arduboy-control'} type="button" aria-label={name}
  data-trio-control={k} onPointerDown={k===LEFT?e=>{if(view.scene!=='field'||load!=='ready'||paused||hostTimedOut||e.button!==0)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);leftTouch.current.add(e.pointerId);prime();}:undefined}
  onPointerUp={k===LEFT?e=>leftTouch.current.delete(e.pointerId):undefined} onPointerCancel={k===LEFT?e=>leftTouch.current.delete(e.pointerId):undefined} onLostPointerCapture={k===LEFT?e=>leftTouch.current.delete(e.pointerId):undefined}
  onClick={e=>{if(k!==LEFT||view.scene!=='field'||!e.detail)enqueue(k);}} disabled={load!=='ready'||paused||hostTimedOut}>{k>=A?name:undefined}</button>;
 const slots:TrioDeviceSlots={lcd:<canvas width={128} height={64} ref={canvas} aria-label={t('lcd')}/>,
  directions:[b(UP,t('up')),b(LEFT,t('left')),b(DOWN,t('down')),b(RIGHT,t('right'))],
  actions:[b(A,'A'),b(B,'B')],menu:!embedded&&view.scene==='field'&&!view.phase?b(MENU,t('pause')):undefined,native:true,compact:embedded};
 function toggle(){const n=!loud;setLoud(n);try{localStorage.setItem(SOUND,n?'1':'0');}catch{}
  if(!n){sound.current?.close();sound.current=null;}
  else if(!short&&!paused&&!hostTimedOut){sound.current??=new TrioSound(scope);sound.current.prime();}
 }
 return <section ref={root} className="market-trio-conveyor arduboy-device" tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')}
  onKeyDown={key} onKeyUp={e=>{if(KEYS[e.key.length===1?e.key.toLowerCase():e.key]===LEFT)leftKey.current=false;}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)){inputs.current=[];stopBoost();}}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1><button type="button" onClick={toggle} aria-pressed={loud}>{t('sfx')}</button></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(caption)}</figcaption></figure>
  <div className="trio-reader" aria-live="polite">{t(caption)}{view.scene==='field'&&(' '+view.sent+' / '+view.count)}</div>
  {load==='failed'&&<button type="button" onClick={()=>tryAgain(x=>x+1)}>{t('retry')}</button>}
  {!embedded&&<footer>Glitsch3n · <a href={SRC+'COPYING.txt'} target="_blank" rel="noreferrer">MIT</a> · <a href={SRC+'SOURCE.txt'}>{t('source')}</a> · <a href={SRC+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default MarketTrioConveyor;
