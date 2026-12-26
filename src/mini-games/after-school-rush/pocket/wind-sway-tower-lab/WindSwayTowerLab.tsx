import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {openWind,readWind,fields,type WindCore,type Palette,type Scene} from './windCore';
import {drawWind} from './windDraw';
import './wind-sway-tower-lab.css';
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const SAVE='learning-rogue:wind-sway-tower-lab:v1',base=import.meta.env.BASE_URL+'arcade/wind-sway-tower-lab/';
const T={
 "title": [
  "風揺れの積み木工房",
  "Wind-Sway Tower Lab",
  "かぜゆれの つみきこうぼう"
 ],
 "cover": [
  "揺れを読み、積み木の観測塔を完成させよう。",
  "Build a stable observation tower.",
  "ゆれを よみ、つみきの とうを つくろう。"
 ],
 "select": [
  "十字で工房を選び、Aで出発。",
  "Choose a workshop, press A.",
  "じゅうじで こうぼうを えらび A。"
 ],
 "guide": [
  "移動する部材をAで落とす。高さと風、揺れる塔の中央を見て着地。B長押しで残量分だけ減速。ずれ過ぎると崩れ、品質不足も失敗。",
  "A: drop the moving block. Read wind, height and the tower’s swaying centre. Hold B to brake on a limited reserve. Build to the load target; unstable or low-quality towers fail.",
  "Aで きを おとす。かぜと ゆれを よみ、まんなかに おこう。Bを おして ゆっくり。かたむきや てんすうに きをつけよう。"
 ],
 "roll": [
  "塔の中央へ部材を落とし、品質の目標を達成しよう。",
  "Drop blocks onto the tower’s centre. Meet its load target.",
  "まんなかに きを おとして、もくひょうを たっせいしよう。"
 ],
 "win": [
  "完成！ Aで次の工房、Bで一覧。",
  "Complete! A: next; B: list.",
  "できた！ Aで つぎ、Bで えらぶ。"
 ],
 "shortwin": [
  "観測塔が安全に完成した！",
  "Observation towers completed!",
  "かんそくとうが できた！"
 ],
 "lose": [
  "工房の実験終了。Aで再挑戦、Bで一覧。",
  "Workshop ended. A: retry; B: list.",
  "おわり。Aで もういちど、Bで えらぶ。"
 ],
 "all": [
  "全8工房を完成した！",
  "All eight workshops completed!",
  "はちつの こうぼう クリア！"
 ],
 "pause": [
  "一時停止。Aで再開、Bで一覧。",
  "Paused. A: resume; B: list.",
  "おやすみ。Aで つづける、Bで えらぶ。"
 ],
 "cut": [
  "時間切れ",
  "Time over",
  "じかんぎれ"
 ],
 "wait": [
  "観測工房を準備中…",
  "Preparing the workshop…",
  "こうぼうを じゅんびちゅう…"
 ],
 "error": [
  "観測工房を読み込めなかった",
  "Could not load the workshop",
  "こうぼうを よみこめなかった"
 ],
 "reload": [
  "再読み込み",
  "Reload",
  "もういちど よむ"
 ],
 "back": [
  "戻る",
  "Back",
  "もどる"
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
  "風揺れの積み木工房液晶",
  "Wind-Sway Tower Lab LCD",
  "つみきこうぼうの がめん"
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
export type WindSwayTowerLabSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:Palette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(p:WindSwayTowerLabSlots)=>ReactNode};
type View={scene:Scene;stage:number;phase:number;pause:boolean;mode:number};
const gamepad=()=>{const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;const q=(i:number)=>p.buttons[i]?.pressed;
 return ((q(14)||(p.axes[0]??0)<-.55)?L:0)|((q(15)||(p.axes[0]??0)>.55)?R:0)|((q(12)||(p.axes[1]??0)<-.55)?U:0)|((q(13)||(p.axes[1]??0)>.55)?D:0)|(q(0)?A:0)|(q(1)?B:0)|(q(9)?MENU:0);
};
export function WindSwayTowerLab({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,hostTimedOut=false,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd,root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),ready=useRef(false);
 const input=useRef({keys:new Map<string,number>(),touch:new Map<number,number>(),edges:[] as number[],at:-1000,cancel:false});
 const [status,setStatus]=useState<'wait'|'ok'|'error'>('wait'),[attempt,setAttempt]=useState(0);
 const [view,setView]=useState<View>({scene:short?'field':'title',stage:0,phase:0,pause:false,mode:0});
 const current=useRef({paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,onPlayable,onTrialEnd,onScore});
 current.current={paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,onPlayable,onTrialEnd,onScore};
 function wipe(){const i=input.current;i.keys.clear();i.touch.clear();i.edges.length=0;i.cancel=false;}
 function queue(k:number){const e=input.current.edges;if(e.length<20)e.push(k);}
 const allowed=()=>ready.current&&!current.current.paused&&!current.current.hostTimedOut&&!document.hidden;
 useEffect(()=>{
  const abort=new AbortController();let e:WindCore|undefined,scene:Scene=short?'field':'title',stage=0,open=1,best=0,pause=false,ended=false,discovered=false;
  const moves=Array<number>(8).fill(0),scores=Array<number>(8).fill(0);
  let frame=0,prev=0,blockPad=true,last=0,debt=0,lastView='',lastPaint='';
  ready.current=false;setStatus('wait');
  function clear(){wipe();prev=0;blockPad=true;last=debt=0;e?.wind_tick(0,64);}
  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
  function begin(){if(!e)return;scene='field';pause=false;ended=false;clear();e.wind_begin(stage,+short,+current.current.hostOwnsDeadline);}
  function save(){try{localStorage.setItem(SAVE,JSON.stringify({open,best,moves,scores}));}catch{}}
  function step(edge:number,held:number){
   if(!e)return;const o=current.current;
   if(scene==='title'){if(edge&A){stage=open-1;scene='levels';}return;}
   if(scene==='levels'){if(edge&(L|U))stage=Math.max(0,stage-1);else if(edge&(R|D))stage=Math.min(open-1,stage+1);else if(edge&A)begin();else if(edge&B)scene='title';return;}
   if(scene==='complete'){if(edge&(A|B)){stage=open-1;scene='levels';}return;}
   const phase=e.wind_get(0);
   if(!short&&!phase&&(edge&MENU)){pause=!pause;clear();return;}
   if(pause){if(edge&A){pause=false;clear();}else if(edge&B){scene='levels';pause=false;clear();}return;}
   if(phase){if(!short&&(edge&B)){scene='levels';clear();}else if(!short&&(edge&A)){if(phase===1&&stage===7){scene='complete';clear();}else{if(phase===1)stage++;begin();}}return;}
   const result=e.wind_tick((held|edge)&63,edge&63);
   if(!result)return;clear();
   const points=e.wind_get(22);
   if(short){ended=true;if(result===1)o.onScore?.(points);o.onTrialEnd?.(result===1);return;}
   if(result===1){const used=e.wind_get(6);open=Math.max(open,Math.min(8,stage+2));best=Math.max(best,points);moves[stage]=moves[stage]?Math.min(moves[stage],used):used;scores[stage]=Math.max(scores[stage],points);save();o.onScore?.(points);}
  }
  function loop(now:number){
   if(abort.signal.aborted||!e)return;const o=current.current,i=input.current,cut=short&&o.hostTimedOut,blocked=document.hidden||o.paused||cut;
   if(blocked)clear();
   else if(!ended){
    if(i.cancel){i.cancel=false;e.wind_tick(0,64);}
    if(last)debt+=Math.min(125,now-last);last=now;
    while(debt>=1000/30&&!ended){
     debt-=1000/30;const pad=gamepad();if(!pad)blockPad=false;
     const g=blockPad?0:pad,change=g&~prev;prev=g;
     const held=[...i.keys.values(),...i.touch.values()].reduce((m,k)=>m|k,g);
     step((i.edges.shift()??0)|change,held);
    }
   }
   const s=scene==='field'?readWind(e):undefined;
   const v:View={scene,stage,phase:cut?3:s?.phase??0,pause,mode:s?.fall??0},vk=Object.values(v).join('/');
   if(vk!==lastView){lastView=vk;setView(v);}
   const pk=[vk,...fields.map(k=>s?.[k]),o.palette,o.languageMode,open,best,+cut].join('/');
   if(pk!==lastPaint){
    lastPaint=pk;const c=lcd.current?.getContext('2d'),lang=o.languageMode==='ENGLISH'?1:o.languageMode==='HIRAGANA'?2:0;
    if(c){drawWind(c,scene,s,stage,open,best,lang,o.palette,pause,cut);if(short&&s&&!cut&&!discovered){discovered=true;o.onPlayable?.();}}
    const el=root.current;if(el){
     const data:Record<string,string|number|undefined>={scene,stage:short?8:stage,open,best,phase:v.phase,pause:+pause,cut:+cut};
     for(const k of fields)if(k!=='phase'&&k!=='stage')data[k]=s?.[k];
     for(const [k,val] of Object.entries(data)){const attr='data-wind-'+k.replace(/[A-Z]/g,x=>'-'+x.toLowerCase());if(val===undefined)el.removeAttribute(attr);else if(el.getAttribute(attr)!==String(val))el.setAttribute(attr,String(val));}
    }
   }
   frame=requestAnimationFrame(loop);
  }
  void openWind(coreUrl??base+'core.wasm',abort.signal).then(core=>{
   if(abort.signal.aborted)return;e=core;
   if(short)begin();else try{const r=JSON.parse(localStorage.getItem(SAVE)??'{}');if(Number.isInteger(r.open)&&r.open>=1&&r.open<=8)open=r.open;if(Number.isInteger(r.best)&&r.best>=0&&r.best<10000)best=r.best;for(let n=0;n<8;n++){if(Number.isInteger(r.moves?.[n])&&r.moves[n]>0&&r.moves[n]<=100)moves[n]=r.moves[n];if(Number.isInteger(r.scores?.[n])&&r.scores[n]>=0&&r.scores[n]<10000)scores[n]=r.scores[n];}}catch{}
   ready.current=true;setStatus('ok');if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);frame=requestAnimationFrame(loop);
  }).catch(()=>{if(!abort.signal.aborted)setStatus('error');});
  return()=>{abort.abort();ready.current=false;clear();cancelAnimationFrame(frame);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);};
 },[coreUrl,attempt,short]);
 function key(e:KeyboardEvent<HTMLElement>,down:boolean){
  const k=keys[e.key.length===1?e.key.toLowerCase():e.key];
  if(!k||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||embedded&&k===MENU||((e.key===' '||e.key==='Enter')&&e.target instanceof HTMLButtonElement))return;
  e.preventDefault();const i=input.current;
  if(!down){i.keys.delete(e.code);return;}if(!allowed()||e.repeat||i.keys.has(e.code))return;
  i.keys.set(e.code,k);queue(k);
 }
 function press(e:ReactPointerEvent<HTMLButtonElement>,k:number){if(!allowed()||e.button!==0)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);input.current.touch.set(e.pointerId,k);queue(k);input.current.at=performance.now();root.current?.focus({preventScroll:true});}
 function lift(e:ReactPointerEvent<HTMLButtonElement>,cancel=false){const i=input.current,k=i.touch.get(e.pointerId);i.touch.delete(e.pointerId);i.at=performance.now();if(cancel&&k!==undefined){const p=i.edges.lastIndexOf(k);if(p>=0)i.edges.splice(p,1);if(k===A)i.cancel=true;}}
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(k:keyof typeof T)=>T[k][lang];
 const caption=status==='wait'?'wait':status==='error'?'error':view.scene==='title'?'cover':view.scene==='levels'?'select':view.scene==='complete'?'all':view.phase===3?'cut':view.phase===2?'lose':view.phase===1?short?'shortwin':'win':view.pause?'pause':view.mode===1?'roll':'guide';
 const btn=(k:number,name:string)=><button key={k} type="button" className={k===MENU?'arduboy-case-reset':'arduboy-control'} data-wind-control={k} aria-label={name} disabled={status!=='ok'||paused||hostTimedOut} onPointerDown={e=>press(e,k)} onPointerUp={e=>lift(e)} onPointerCancel={e=>lift(e,true)} onLostPointerCapture={e=>lift(e,true)} onClick={e=>{if(!e.detail&&!(e.nativeEvent instanceof PointerEvent&&e.nativeEvent.pointerType)&&allowed()&&performance.now()-input.current.at>350)queue(k);}}>{k>=A?name:undefined}</button>;
 const slots:WindSwayTowerLabSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t('lcd')} data-wind-lang={lang}/>,directions:[btn(U,t('u')),btn(L,t('l')),btn(D,t('d')),btn(R,t('r'))],actions:[btn(A,'A'),btn(B,'B')],menu:!embedded&&view.scene==='field'&&!view.phase?btn(MENU,'MENU'):undefined,native:true,compact:embedded};
 return <section className="wind-sway-tower-lab arduboy-device" ref={root} tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')} onKeyDown={e=>key(e,true)} onKeyUp={e=>key(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)){wipe();input.current.cancel=true;}}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(caption)}</figcaption></figure>
  <span className="wind-reader" aria-live="polite">{t(caption)}</span>
  {status==='error'&&<button type="button" onClick={()=>setAttempt(n=>n+1)}>{t('reload')}</button>}
  {!embedded&&<footer>NoobGeek · ARDUBLOXX (rule reference) · <a href={base+'SOURCE.txt'}>{t('source')}</a> · <a href={base+'COPYING.txt'}>Apache-2.0</a> · <a href={base+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default WindSwayTowerLab;
