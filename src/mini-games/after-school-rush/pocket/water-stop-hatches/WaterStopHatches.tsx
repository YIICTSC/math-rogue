import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {usePocketNativeAudio} from '../nativeAudio';
import {openWaterHatch,readWaterHatch,fields,type Palette,type Scene,type WaterHatchCore} from './hatchCore';
import {drawWaterHatch} from './hatchDraw';
import {WaterHatchSound} from './hatchSound';
import './water-stop-hatches.css';

export type WaterHatchDeviceSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean;};
type Props={embedded?:boolean;paused?:boolean;palette?:Palette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;
 getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(p:WaterHatchDeviceSlots)=>ReactNode;};
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64,COURSES=8;
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const assets=import.meta.env.BASE_URL+'arcade/water-stop-hatches/';
const SAVE='learning-rogue:water-stop-hatches:v1',SFX='learning-rogue:water-stop-hatches:sfx';
const copy={
 "title": [
  "給水便の停車ハッチ",
  "Water Stop Hatches",
  "きゅうすいびんの ていしゃハッチ"
 ],
 "cover": [
  "給水車を停めて、ふたつのタンクに水を届けよう。",
  "Park the cart and fill both tanks at each stop.",
  "くるまを とめて、ふたつの タンクに みずを とどけよう。"
 ],
 "choose": [
  "十字で給水路を選び、Aで出発。",
  "Pick a route and press A.",
  "じゅうじで みちを えらぶ。Aで しゅっぱつ。"
 ],
 "guide": [
  "十字で点滅する停車マスへ。Aで停車、Bで給水。2つのメーターが満杯になるまで動かさないで。",
  "D-pad: reach the flashing bay. A: park. B: pump. Stay parked until both bars are full.",
  "じゅうじで ひかる マスへ。Aで とめる。Bで きゅうすい。ふたつの メーターが いっぱいまで まとう。"
 ],
 "win": [
  "配達完了！ Aで次の給水路へ。",
  "Route clear! Press A for the next stop.",
  "はいだつ クリア！ Aで つぎの みちへ。"
 ],
 "shortwin": [
  "ふたつの停車場へ水を届けた！",
  "Two stops supplied!",
  "ふたつの ていしゃばに みずを とどけた！"
 ],
 "all": [
  "すべての給水路に水を届けた！",
  "All eight routes supplied!",
  "ぜんぶの みちに みずを とどけた！"
 ],
 "hit": [
  "Aでもう一度、Bで給水路を選ぶ。",
  "A: Try again; B: Route list.",
  "Aで もういちど、Bで みちを えらびなおす。"
 ],
 "clash": [
  "水を3回こぼしてしまった。",
  "The cart spilled three loads.",
  "みずを 3かい こぼした。"
 ],
 "time": [
  "時間切れ",
  "Time over",
  "じかんぎれ"
 ],
 "pause": [
  "一時停止",
  "Paused",
  "いちじていし"
 ],
 "loading": [
  "給水車を準備中",
  "Preparing the water cart",
  "きゅうすいしゃを じゅんびちゅう"
 ],
 "failed": [
  "給水車を読み込めなかった",
  "Could not load the water cart",
  "きゅうすいしゃを よみこめなかった"
 ],
 "retry": [
  "再読み込み",
  "Reload",
  "もういちど よみこむ"
 ],
 "back": [
  "戻る",
  "Back",
  "もどる"
 ],
 "sound": [
  "ゲームのおと",
  "Game sound",
  "ゲームのおと"
 ],
 "l": [
  "左",
  "Left",
  "ひだり"
 ],
 "r": [
  "右",
  "Right",
  "みぎ"
 ],
 "u": [
  "上",
  "Up",
  "うえ"
 ],
 "d": [
  "下",
  "Down",
  "した"
 ],
 "lcd": [
  "給水便の停車ハッチの液晶",
  "Water Stop Hatches LCD",
  "きゅうすいびんの ていしゃハッチの えきしょう"
 ],
 "source": [
  "出典",
  "Source",
  "しゅってん"
 ],
 "build": [
  "ビルド",
  "Build",
  "ビルド"
 ]
} as const;
type View={scene:Scene;stage:number;phase:number;pause:boolean};
function gamepad(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;
 const down=(i:number)=>p.buttons[i]?.pressed;
 return ((down(14)||(p.axes[0]??0)<-.55)?L:0)|((down(15)||(p.axes[0]??0)>.55)?R:0)|((down(12)||(p.axes[1]??0)<-.55)?U:0)
 |((down(13)||(p.axes[1]??0)>.55)?D:0)|(down(0)?A:0)|(down(1)?B:0)|(down(9)?MENU:0);
}
export function WaterStopHatches({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,hostTimedOut=false,
 getSfxLevel,onBack,onPlayable,onTrialEnd,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd,scope=usePocketNativeAudio();
 const root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),ready=useRef(false),audio=useRef<WaterHatchSound|null>(null);
 const input=useRef({keys:new Map<string,number>(),touch:new Map<number,number>(),edges:[] as number[],at:-1000});
 const [loud,setLoud]=useState(()=>{try{return localStorage.getItem(SFX)!=='0';}catch{return true;}});
 const [load,setLoad]=useState<'wait'|'ok'|'error'>('wait'),[attempt,setAttempt]=useState(0);
 const [view,setView]=useState<View>({scene:short?'field':'title',stage:0,phase:0,pause:false});
 const current=useRef({paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,getSfxLevel,onPlayable,onTrialEnd,onScore,loud});
 current.current={paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,getSfxLevel,onPlayable,onTrialEnd,onScore,loud};
 function wipe(){const i=input.current;i.keys.clear();i.touch.clear();i.edges.length=0;}
 function queue(k:number){const e=input.current.edges;if(e.length<20)e.push(k);}
 function prime(){
  const o=current.current;
  if(o.paused||o.hostTimedOut||!o.loud||!(o.getSfxLevel?.()??1))return;
  audio.current??=new WaterHatchSound(scope);audio.current.prime();
 }
 function allowed(){const o=current.current;return ready.current&&!o.paused&&!o.hostTimedOut;}
 useEffect(()=>()=>{audio.current?.close();audio.current=null;},[scope]);
 useEffect(()=>{
  const abort=new AbortController();
  let engine:WaterHatchCore|undefined,scene:Scene=short?'field':'title',stage=0,open=1,best=0,pause=false,ended=false;
  let frame=0,prev=0,blockPad=true,last=0,debt=0,serial=0,lastView='',lastPaint='';
  ready.current=false;setLoad('wait');
  const clear=()=>{wipe();prev=0;blockPad=true;last=debt=0;audio.current?.level(0);};
  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
  function begin(){
   if(!engine)return;
   scene='field';pause=false;serial=0;wipe();prev=0;blockPad=true;
   engine.hatch_begin(stage,+short,+current.current.hostOwnsDeadline);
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
   const phase=e.hatch_get(0);
   if(!short&&!phase&&(edge&MENU)){pause=!pause;wipe();return;}
   if(pause){if(edge&B){pause=false;wipe();}return;}
   if(phase){
    if(!short&&(edge&B)){scene='levels';wipe();}
    else if(!short&&(edge&A)){if(phase===1&&stage===COURSES-1){scene='complete';wipe();}else{if(phase===1)stage++;begin();}}
    return;
   }
   const outcome=e.hatch_tick(edge&63,held&15);
   if(e.hatch_get(15)!==serial){serial=e.hatch_get(15);audio.current?.play(e.hatch_get(14));}
   if(!outcome)return;
   const points=e.hatch_get(13);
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
   const o=current.current,i=input.current,cut=short&&o.hostTimedOut,blocked=document.hidden||o.paused||cut;
   const level=(!blocked&&!pause&&o.loud)?o.getSfxLevel?.()??1:0;
   audio.current?.level(scope&&level>0?1:level);
   if(blocked)clear();
   else if(!ended){
    if(last)debt+=Math.min(125,now-last);last=now;
    while(debt>=1000/30&&!ended){
     debt-=1000/30;
     const pad=gamepad();if(!pad)blockPad=false;
     const held=blockPad?0:pad;
     const change=held&~prev;prev=held;
     const localHeld=[...i.keys.values(),...i.touch.values()].reduce((mask,k)=>mask|k,0);
     step((i.edges.shift()??0)|change,held|localHeld);
    }
   }
   const m=scene==='field'?readWaterHatch(engine):undefined;
   const v:View={scene,stage,phase:cut?3:m?.phase??0,pause};
   const vk=Object.values(v).join('/');if(vk!==lastView){lastView=vk;setView(v);}
   const shown=[vk,m?.age,m?.x,m?.y,m?.serial,o.palette,o.languageMode,open,best,+cut].join('/');
   if(shown!==lastPaint){
    lastPaint=shown;const c=lcd.current?.getContext('2d');
    if(c)drawWaterHatch(c,scene,m,short?8:stage,open,best,o.languageMode!=='ENGLISH',o.palette,pause,cut);
    const el=root.current;
    if(el){
     const samples={...m,scene,stage,open,phase:v.phase,cut:+cut,pause:+pause};
     for(const k of fields)if(samples[k]===undefined)el.removeAttribute('data-hatch-'+k);
     for(const [k,val] of Object.entries(samples))if(val!==undefined)el.setAttribute('data-hatch-'+k,String(val));
    }
   }
   frame=requestAnimationFrame(loop);
  }
  void openWaterHatch(coreUrl??assets+'core.wasm',abort.signal).then(c=>{
   if(abort.signal.aborted)return;engine=c;
   if(short)begin();
   else try{const s=JSON.parse(localStorage.getItem(SAVE)??'{}');if(Number.isInteger(s.open)&&s.open>=1&&s.open<=COURSES)open=s.open;if(Number.isInteger(s.best)&&s.best>=0&&s.best<=500)best=s.best;}catch{}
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
  if(!allowed()||e.repeat||i.keys.has(e.code))return;prime();i.keys.set(e.code,k);queue(k);
 }
 function press(e:ReactPointerEvent<HTMLButtonElement>,k:number){
  if(!allowed()||e.button!==0)return;
  e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
  prime();const i=input.current;i.touch.set(e.pointerId,k);queue(k);i.at=performance.now();
 }
 function lift(e:ReactPointerEvent<HTMLButtonElement>,cancel=false){
  const i=input.current,k=i.touch.get(e.pointerId);i.touch.delete(e.pointerId);i.at=performance.now();
  if(cancel&&k!==undefined){const i0=i.edges.lastIndexOf(k);if(i0>=0)i.edges.splice(i0,1);}
 }
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(k:keyof typeof copy)=>copy[k][lang];
 const caption=load==='wait'?'loading':load==='error'?'failed':view.scene==='title'?'cover':view.scene==='levels'?'choose':view.scene==='complete'?'all':
  view.pause?'pause':view.phase===1?short?'shortwin':'win':view.phase===2?'clash':view.phase===3?'time':'guide';
 const btn=(k:number,name:string)=><button key={k} type="button" className={k===MENU?'arduboy-case-reset':'arduboy-control'} data-hatch-control={k}
  aria-label={name} disabled={load!=='ok'||paused||hostTimedOut} onPointerDown={e=>press(e,k)} onPointerUp={e=>lift(e)}
  onPointerCancel={e=>lift(e,true)} onLostPointerCapture={e=>lift(e,true)}
  onClick={e=>{if(!e.detail&&!(e.nativeEvent instanceof PointerEvent&&e.nativeEvent.pointerType)&&allowed()&&performance.now()-input.current.at>360){prime();queue(k);}}}>{k>=A?name:undefined}</button>;
 const slots:WaterHatchDeviceSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t('lcd')}/>,directions:[btn(U,t('u')),btn(L,t('l')),btn(D,t('d')),btn(R,t('r'))],
  actions:[btn(A,'A'),btn(B,'B')],menu:!embedded&&view.scene==='field'&&!view.phase?btn(MENU,t('pause')):undefined,native:true,compact:embedded};
 function toggle(){
  const n=!loud;setLoud(n);try{localStorage.setItem(SFX,n?'1':'0');}catch{}
  if(!n){audio.current?.close();audio.current=null;}
  else if(!paused&&!hostTimedOut){audio.current??=new WaterHatchSound(scope);audio.current.prime();}
 }
 return <section className="water-stop-hatches arduboy-device" ref={root} tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')}
  onKeyDown={e=>key(e,true)} onKeyUp={e=>key(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))wipe();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1><button type="button" aria-pressed={loud} onClick={toggle}>{t('sound')}</button></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(caption)}{!short&&view.phase===2&&(' '+t('hit'))}</figcaption></figure>
  <div className="hatch-reader" aria-live="polite">{t(caption)}{view.scene==='field'&&(!short&&view.phase===2?' '+t('hit'):'')}</div>
  {load==='error'&&<button type="button" onClick={()=>setAttempt(i=>i+1)}>{t('retry')}</button>}
  {!embedded&&<footer>Vampirics / filmote · Space Cab · <a href={assets+'COPYING.txt'} target="_blank" rel="noreferrer">BSD-3-Clause</a> · <a href={assets+'SOURCE.txt'}>{t('source')}</a> · <a href={assets+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default WaterStopHatches;
