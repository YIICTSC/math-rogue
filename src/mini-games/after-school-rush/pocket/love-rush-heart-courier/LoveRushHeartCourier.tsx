import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {openHeart,readHeart,fields,type Palette,type Scene,type HeartCore} from './heartCore';
import {drawHeart} from './heartDraw';
import './love-rush-heart-courier.css';
export type HeartDeviceSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean;};
type Props={embedded?:boolean;paused?:boolean;palette?:Palette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;
 getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(p:HeartDeviceSlots)=>ReactNode;};
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64,COURSES=8;
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const assets=import.meta.env.BASE_URL+'arcade/love-rush-heart-courier/';
const SAVE='learning-rogue:love-rush-heart-courier:v1';
const copy={
 title:['ラブラッシュ・ハート便','LoveRush: Heart Courier','ラブラッシュ・ハートびん'],
 cover:['ハートを空の便で届けよう。','Deliver hearts through the clouds.','ハートを そらの びんで とどけよう。'],
 choose:['十字で便を選び、Aで出発','Choose a route, A to start.','じゅうじで びんを えらぶ。Aで しゅっぱつ'],
 guide:['十字で飛行・ハートを回収、Aで暗雲を浄化、Bで停止・再開。ハートに光を当てないで。','D-pad: fly and catch hearts. A: clear dark clouds. B: pause. Do not hit hearts.','じゅうじで とぶ。Aで くもを けす。ハートには あてないで。Bで とまる。'],
 win:['配達完了！ Aで次の便へ','Delivered! A: Next route.','はいたつ かんりょう！ Aで つぎの びんへ'],
 shortwin:['ハートと光を届けた！','Hearts and light delivered!','ハートと ひかりを とどけた！'],
 all:['すべてのハート便を届けた！','All deliveries completed!','ぜんぶの びんを とどけた！'],
 retryRoute:['Aで再挑戦、Bで便を選ぶ','A: Retry; B: Choose route.','Aでもういちど、Bで びんを えらぶ'],
 clash:['充電か盾が尽きた','Out of charge or shields.','でんちか まもりが なくなった'],
 time:['時間切れ','Time over','じかんぎれ'],
 pause:['一時停止。Bで再開','Paused. B: Resume.','いちじていし。Bで さいかい'],
 loading:['空路を準備中','Preparing the route','そらの みちを じゅんびちゅう'],
 failed:['空路を読み込めなかった','Could not load the route','そらの みちを よみこめなかった'],
 retry:['再読み込み','Reload','もういちど よみこむ'],back:['戻る','Back','もどる'],
 l:['左','Left','ひだり'],r:['右','Right','みぎ'],u:['上','Up','うえ'],d:['下','Down','した'],
 lcd:['ハート便の液晶','Heart Courier LCD','ハートびんの えきしょう'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],menu:['便へ','Routes','びんへ'],silent:['静音','Silent','しずか'],
}as const;
type View={scene:Scene;stage:number;phase:number;pause:boolean;};
function gamepad(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;
 const down=(i:number)=>p.buttons[i]?.pressed;
 return ((down(14)||(p.axes[0]??0)<-.55)?L:0)|((down(15)||(p.axes[0]??0)>.55)?R:0)|((down(12)||(p.axes[1]??0)<-.55)?U:0)
 |((down(13)||(p.axes[1]??0)>.55)?D:0)|(down(0)?A:0)|(down(1)?B:0)|(down(9)?MENU:0);
}
export function LoveRushHeartCourier({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,hostTimedOut=false,untimedTrial=false,
 onBack,onPlayable,onTrialEnd,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd;
 const root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),ready=useRef(false);
 const input=useRef({keys:new Map<string,number>(),touch:new Map<number,number>(),edges:[] as number[],at:-1000});
 const [load,setLoad]=useState<'wait'|'ok'|'error'>('wait'),[attempt,setAttempt]=useState(0);
 const [view,setView]=useState<View>({scene:short?'field':'title',stage:0,phase:0,pause:false});
 const current=useRef({paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,untimedTrial,onPlayable,onTrialEnd,onScore});
 current.current={paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,untimedTrial,onPlayable,onTrialEnd,onScore};
 function wipe(){const i=input.current;i.keys.clear();i.touch.clear();i.edges.length=0;}
 function queue(k:number){const e=input.current.edges;if(e.length<20)e.push(k);}
 function allowed(){const o=current.current;return ready.current&&!o.paused&&(!o.hostTimedOut||o.untimedTrial);}
 useEffect(()=>{
  const abort=new AbortController();
  let engine:HeartCore|undefined,scene:Scene=short?'field':'title',stage=0,open=1,best=0,ended=false;
  let frame=0,prev=0,blockPad=true,last=0,debt=0,delivered=0,lastView='',lastPaint='';
  ready.current=false;setLoad('wait');
  const clear=()=>{wipe();prev=delivered=0;blockPad=true;last=debt=0;};
  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
  function begin(){
   if(!engine)return;
   scene='field';delivered=prev=0;wipe();blockPad=true;
   engine.heart_begin(stage,+short,+(current.current.hostOwnsDeadline||current.current.untimedTrial));
  }
  function step(edge:number,held:number){
   const e=engine,o=current.current;if(!e)return;
   if(scene==='title'){if(edge&A){stage=open-1;scene='levels';}return;}
   if(scene==='levels'){
    if(edge&(L|U))stage=Math.max(0,stage-1);
    else if(edge&(R|D))stage=Math.min(open-1,stage+1);
    else if(edge&A)begin();
    else if(edge&B)scene='title';
    return;
   }
   if(scene==='complete'){if(edge&(A|B)){stage=open-1;scene='levels';}return;}
   const phase=e.heart_get(0);
   if(!short&&(edge&MENU)){scene='levels';wipe();return;}
   if(phase){
    if(!short&&(edge&B)){scene='levels';wipe();}
    else if(!short&&(edge&A)){if(phase===1&&stage===COURSES-1){scene='complete';wipe();}else{if(phase===1)stage++;begin();}}
    return;
   }
   const outcome=e.heart_tick((edge|held)&63);
   if(!outcome)return;
   const points=e.heart_get(4);
   if(short){
    ended=true;
    if(outcome===1){o.onPlayable?.();o.onScore?.(points);}
    o.onTrialEnd?.(outcome===1);return;
   }
   if(outcome===1){
    open=Math.max(open,Math.min(COURSES,stage+2));best=Math.max(best,points);
    try{localStorage.setItem(SAVE,JSON.stringify({open,best}));}catch{}
    o.onScore?.(points);
   }
  }
  function loop(now:number){
   if(abort.signal.aborted||!engine)return;
   const o=current.current,i=input.current,cut=short&&!o.untimedTrial&&o.hostTimedOut,blocked=document.hidden||o.paused||cut;
   if(blocked)clear();
   else if(!ended){
    if(last)debt+=Math.min(125,now-last);last=now;
    while(debt>=1000/30&&!ended){
     debt-=1000/30;
     const pad=gamepad();if(!pad)blockPad=false;
     const heldPad=blockPad?0:pad;
     const change=heldPad&~prev;prev=heldPad;
     const queued=i.edges[0];
     // One frame of release separates successive physical taps.
     const edge=queued===undefined?change:queued===delivered?0:i.edges.shift()!;
     // Directions sample discrete edges; holding A can repeat light pulses.
     const heldA=[...i.keys.values(),...i.touch.values()].some(k=>k===A)?A:0;
     step(edge,(heldPad&(A|L|R|U|D))|heldA);
     delivered=edge;
    }
   }
   const m=scene==='field'?readHeart(engine):undefined;
   const v:View={scene,stage,phase:cut?3:m?.phase??0,pause:!!m?.paused||o.paused};
   const vk=Object.values(v).join('/');if(vk!==lastView){lastView=vk;setView(v);}
   const shown=[vk,m?.age,m?.serial,m?.lane,m?.row,m?.points,m?.fuel,o.palette,o.languageMode,open,best,+cut].join('/');
   if(shown!==lastPaint){
    lastPaint=shown;const c=lcd.current?.getContext('2d');
    if(c)drawHeart(c,scene,m,short?8:stage,open,best,o.languageMode!=='ENGLISH',o.palette,v.pause,cut);
    const el=root.current;
    if(el){
     const samples:Record<string,string|number>={...(m?Object.fromEntries(fields.map(k=>[k,m[k]])):{}),scene,stage,open,best,phase:v.phase,cut:+cut,pause:+v.pause,untimed:+o.untimedTrial};
     // DOM data mirrors the native engine for regression checks; no mutable game state is exposed here.
     for(const k of fields)if(samples[k]===undefined)el.removeAttribute('data-heart-'+k);
     for(const [k,val] of Object.entries(samples))if(val!==undefined)el.setAttribute('data-heart-'+k,String(val));
     el.setAttribute('data-heart-drops',JSON.stringify(m?.drops??[]));el.setAttribute('data-heart-rays',JSON.stringify(m?.rays??[]));
    }
   }
   frame=requestAnimationFrame(loop);
  }
  void openHeart(coreUrl??assets+'core.wasm',abort.signal).then(c=>{
   if(abort.signal.aborted)return;engine=c;
   if(short)begin();
   else try{const s=JSON.parse(localStorage.getItem(SAVE)??'{}');if(Number.isInteger(s.open)&&s.open>=1&&s.open<=COURSES)open=s.open;if(Number.isInteger(s.best)&&s.best>=0&&s.best<=1000000)best=s.best;}catch{}
   ready.current=true;setLoad('ok');
   if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);
   frame=requestAnimationFrame(loop);
  }).catch(()=>{if(!abort.signal.aborted)setLoad('error');});
  return()=>{abort.abort();ready.current=false;clear();cancelAnimationFrame(frame);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);};
 },[coreUrl,short,attempt]);
 function key(e:KeyboardEvent<HTMLElement>,down:boolean){
  const k=keys[e.key.length===1?e.key.toLowerCase():e.key];
  if(!k||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||embedded&&k===MENU||((e.key===' '||e.key==='Enter')&&e.target instanceof HTMLButtonElement))return;
  e.preventDefault();const i=input.current;
  if(!down){i.keys.delete(e.code);return;}
  if(!allowed()||e.repeat||i.keys.has(e.code))return;i.keys.set(e.code,k);queue(k);
 }
 function press(e:ReactPointerEvent<HTMLButtonElement>,k:number){
  if(!allowed()||e.button!==0)return;
  e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
  const i=input.current;i.touch.set(e.pointerId,k);queue(k);i.at=performance.now();
 }
 function lift(e:ReactPointerEvent<HTMLButtonElement>,cancel=false){
  const i=input.current,k=i.touch.get(e.pointerId);i.touch.delete(e.pointerId);i.at=performance.now();
  if(cancel&&k!==undefined){const i0=i.edges.lastIndexOf(k);if(i0>=0)i.edges.splice(i0,1);}
 }
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(k:keyof typeof copy)=>copy[k][lang];
 const caption=load==='wait'?'loading':load==='error'?'failed':view.scene==='title'?'cover':view.scene==='levels'?'choose':view.scene==='complete'?'all':
  view.pause?'pause':view.phase===1?short?'shortwin':'win':view.phase===2?'clash':view.phase===3?'time':'guide';
 const message=t(caption)+(!short&&view.phase===2?' '+t('retryRoute'):'');
 const btn=(k:number,name:string)=><button key={k} type="button" className={k===MENU?'arduboy-case-reset':'arduboy-control'} data-heart-control={k}
  aria-label={name} disabled={load!=='ok'||paused||(hostTimedOut&&!untimedTrial)} onPointerDown={e=>press(e,k)} onPointerUp={e=>lift(e)}
  onPointerCancel={e=>lift(e,true)} onLostPointerCapture={e=>lift(e,true)}
  onClick={e=>{if(!e.detail&&!(e.nativeEvent instanceof PointerEvent&&e.nativeEvent.pointerType)&&allowed()&&performance.now()-input.current.at>360)queue(k);}}>{k>=A?name:undefined}</button>;
 const slots:HeartDeviceSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t('lcd')}/>,directions:[btn(U,t('u')),btn(L,t('l')),btn(D,t('d')),btn(R,t('r'))],
  actions:[btn(A,'A'),btn(B,'B')],menu:!embedded&&view.scene==='field'&&!view.phase?btn(MENU,t('menu')):undefined,native:true,compact:embedded};
 return <section className="love-rush-heart-courier arduboy-device" ref={root} tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')}
  onKeyDown={e=>key(e,true)} onKeyUp={e=>key(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))wipe();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1><small>{t('silent')}</small></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{message}</figcaption></figure>
  <div className="heart-reader" aria-live="polite">{message}</div>
  {load==='error'&&<button type="button" onClick={()=>setAttempt(i=>i+1)}>{t('retry')}</button>}
  {!embedded&&<footer>Stephane Cote (vampirics) · LoveRush · <a href={assets+'COPYING.txt'} target="_blank" rel="noreferrer">MIT</a> · <a href={assets+'SOURCE.txt'}>{t('source')}</a> · <a href={assets+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default LoveRushHeartCourier;
