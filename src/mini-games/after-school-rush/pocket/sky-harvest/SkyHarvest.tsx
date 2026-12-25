import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {openHarvest,readHarvest,fields,type HarvestCore,type HarvestPalette,type HarvestScene} from './harvestCore';
import {drawHarvest} from './harvestDraw';
import './sky-harvest.css';
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const SAVE='learning-rogue:sky-harvest:v1',base=import.meta.env.BASE_URL+'arcade/sky-harvest/';
const T={
 title:['スカイハーベスト 落ち葉採集隊','Sky Harvest: Falling Canopies','スカイハーベスト おちば さいしゅうたい'],
 cover:['伸びる採集器で落ち葉を高く捕ろう。','Catch falling leaves high with the extending claw.','のびる さいしゅうきで おちばを たかく とろう。'],
 select:['十字で区画を選び、Aで開始。','Choose a bay, then A.','じゅうじで くかくを えらび、Aで はじめる。'],
 guide:['左右で移動。A長押しで左、Bで右へ伸ばす。離すと縮む。高得点は高い採集！ 落下で床が崩れる。','Move left/right. Hold A: claw left, B: right; release to retract. Catch high. Misses break floor panels.','ひだりみぎで うごく。Aで ひだり、Bで みぎに のびる。はなすと ちぢむ。たかく とる。おとすと ゆかが くずれる。'],
 shortwin:['落ち葉を3つ採集した！','Three leaves collected!','おちばを 3つ とった！'],
 win:['採集完了！ Aで次の区画、Bで一覧。','Collected! A: next bay, B: choose.','とれた！ Aで つぎの くかく、Bで えらぶ。'],
 impact:['ロボットの足元の床が崩れた。','The floor under the robot collapsed.','ロボットの あしもとの ゆかが くずれた。'],
 isolated:['床が崩れて移動できなくなった。','The robot is trapped on one panel.','ゆかが くずれて うごけなくなった。'],
 again:['Aで再挑戦、Bで一覧。','A: retry; B: choose.','Aで やりなおす、Bで えらぶ。'],
 all:['全8区画を採集した！','All eight bays collected!','8くかく ぜんぶ とった！'],
 pause:['一時停止。Aで再開、Bで一覧。','Paused. A: resume, B: choose.','おやすみ。Aで つづける、Bで えらぶ。'],
 cut:['時間切れ','Time over','じかんぎれ'],wait:['採集器を準備中…','Preparing the collector…','さいしゅうきを じゅんびちゅう…'],
 error:['採集器を読み込めなかった','Could not load the collector','さいしゅうきを よみこめなかった'],
 reload:['再読み込み','Reload','もういちど よむ'],back:['戻る','Back','もどる'],
 l:['左','Left','ひだり'],r:['右','Right','みぎ'],u:['上','Up','うえ'],d:['下','Down','した'],
 lcd:['落ち葉採集隊の液晶','Sky Harvest LCD','おちば さいしゅうたいの がめん'],
 source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド']
} as const;
export type SkyHarvestSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:HarvestPalette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(p:SkyHarvestSlots)=>ReactNode};
type View={scene:HarvestScene;stage:number;phase:number;pause:boolean;reason:number};
function gamepad(){const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;
 const q=(i:number)=>p.buttons[i]?.pressed;return ((q(14)||(p.axes[0]??0)<-.55)?L:0)|((q(15)||(p.axes[0]??0)>.55)?R:0)|((q(12)||(p.axes[1]??0)<-.55)?U:0)|((q(13)||(p.axes[1]??0)>.55)?D:0)|(q(0)?A:0)|(q(1)?B:0)|(q(9)?MENU:0);
}
export function SkyHarvest({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,hostTimedOut=false,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd,root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),ready=useRef(false);
 const input=useRef({keys:new Map<string,number>(),touch:new Map<number,number>(),edges:[] as number[],at:-1000});
 const [status,setStatus]=useState<'wait'|'ok'|'error'>('wait'),[attempt,setAttempt]=useState(0);
 const [view,setView]=useState<View>({scene:short?'field':'title',stage:0,phase:0,pause:false,reason:0});
 const current=useRef({paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,onPlayable,onTrialEnd,onScore});
 current.current={paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,onPlayable,onTrialEnd,onScore};
 function wipe(){const i=input.current;i.keys.clear();i.touch.clear();i.edges.length=0;}
 function queue(k:number){const e=input.current.edges;if(e.length<20)e.push(k);}
 const allowed=()=>ready.current&&!current.current.paused&&!current.current.hostTimedOut&&!document.hidden;
 useEffect(()=>{
  const abort=new AbortController();let e:HarvestCore|undefined,scene:HarvestScene=short?'field':'title',stage=0,open=1,best=0,pause=false,ended=false,discovered=false;
  let frame=0,prev=0,blockPad=true,last=0,debt=0,lastView='',lastPaint='';
  ready.current=false;setStatus('wait');
  function clear(){wipe();prev=0;blockPad=true;last=debt=0;}
  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
  function begin(){if(!e)return;scene='field';pause=false;ended=false;wipe();prev=0;blockPad=true;e.harvest_begin(stage,+short,+current.current.hostOwnsDeadline);}
  function step(edge:number,held:number){
   if(!e)return;const o=current.current;
   if(scene==='title'){if(edge&A){stage=open-1;scene='levels';}return;}
   if(scene==='levels'){if(edge&(L|U))stage=Math.max(0,stage-1);else if(edge&(R|D))stage=Math.min(open-1,stage+1);else if(edge&A)begin();else if(edge&B)scene='title';return;}
   if(scene==='complete'){if(edge&(A|B)){stage=open-1;scene='levels';}return;}
   const phase=e.harvest_get(0);
   if(!short&&!phase&&(edge&MENU)){pause=!pause;wipe();return;}
   if(pause){if(edge&A){pause=false;wipe();}else if(edge&B){scene='levels';pause=false;wipe();}return;}
   if(phase){if(!short&&(edge&B)){scene='levels';wipe();}else if(!short&&(edge&A)){if(phase===1&&stage===7){scene='complete';wipe();}else{if(phase===1)stage++;begin();}}return;}
   const result=e.harvest_tick((held|edge)&63,edge&63);
   if(!result)return;wipe();
   const points=e.harvest_get(9);
   if(short){ended=true;if(result===1)o.onScore?.(points);o.onTrialEnd?.(result===1);return;}
   if(result===1){open=Math.max(open,Math.min(8,stage+2));best=Math.max(best,points);try{localStorage.setItem(SAVE,JSON.stringify({open,best}));}catch{}o.onScore?.(points);}
  }
  function loop(now:number){
   if(abort.signal.aborted||!e)return;const o=current.current,i=input.current,cut=short&&o.hostTimedOut,blocked=document.hidden||o.paused||cut;
   if(blocked)clear();
   else if(!ended){
    if(last)debt+=Math.min(125,now-last);last=now;
    while(debt>=1000/30&&!ended){
     debt-=1000/30;const pad=gamepad();if(!pad)blockPad=false;
     const g=blockPad?0:pad,change=g&~prev;prev=g;
     const held=[...i.keys.values(),...i.touch.values()].reduce((m,k)=>m|k,g);
     step(i.edges.splice(0).reduce((m,k)=>m|k,change),held);
    }
   }
   const s=scene==='field'?readHarvest(e):undefined;
   const v:View={scene,stage,phase:cut?3:s?.phase??0,pause,reason:s?.reason??0},vk=Object.values(v).join('/');
   if(vk!==lastView){lastView=vk;setView(v);}
   const pk=[vk,s?.age,s?.col,s?.arm,s?.caught,s?.panelMask,s?.score,o.palette,o.languageMode,open,best,+cut].join('/');
   if(pk!==lastPaint){
    lastPaint=pk;const c=lcd.current?.getContext('2d'),lang=o.languageMode==='ENGLISH'?1:o.languageMode==='HIRAGANA'?2:0;
    if(c){drawHarvest(c,scene,s,short?8:stage,open,best,lang,o.palette,pause,cut);if(short&&s&&!cut&&!discovered){discovered=true;o.onPlayable?.();}}
    const el=root.current;if(el){
     const data:Record<string,string|number|undefined>={scene,stage:short?8:stage,open,best,phase:v.phase,pause:+pause,cut:+cut,leaves:s?.leaves.map(q=>q.join(',')).join(';')};
     for(const k of fields)if(k!=='phase')data[k]=s?.[k];
     for(const [k,val] of Object.entries(data)){const attr='data-harvest-'+k;if(val===undefined)el.removeAttribute(attr);else if(el.getAttribute(attr)!==String(val))el.setAttribute(attr,String(val));}
    }
   }
   frame=requestAnimationFrame(loop);
  }
  void openHarvest(coreUrl??base+'core.wasm',abort.signal).then(core=>{
   if(abort.signal.aborted)return;e=core;
   if(short)begin();else try{const r=JSON.parse(localStorage.getItem(SAVE)??'{}');if(Number.isInteger(r.open)&&r.open>=1&&r.open<=8)open=r.open;if(Number.isInteger(r.best)&&r.best>=0&&r.best<=2000)best=r.best;}catch{}
   ready.current=true;setStatus('ok');if(!root.current?.contains(document.activeElement))focusPocketCabinet(root.current);frame=requestAnimationFrame(loop);
  }).catch(()=>{if(!abort.signal.aborted)setStatus('error');});
  return()=>{abort.abort();ready.current=false;clear();cancelAnimationFrame(frame);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);};
 },[coreUrl,attempt,short]);
 function key(e:KeyboardEvent<HTMLElement>,down:boolean){
  let k=keys[e.key.length===1?e.key.toLowerCase():e.key];
  if(!k||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||embedded&&k===MENU||((e.key===' '||e.key==='Enter')&&e.target instanceof HTMLButtonElement))return;
  e.preventDefault();const i=input.current;
  if(!down){i.keys.delete(e.code);return;}if(!allowed()||e.repeat||i.keys.has(e.code))return;
  i.keys.set(e.code,k);queue(k);
 }
 function press(e:ReactPointerEvent<HTMLButtonElement>,k:number){if(!allowed()||e.button!==0)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);input.current.touch.set(e.pointerId,k);queue(k);input.current.at=performance.now();root.current?.focus({preventScroll:true});}
 function lift(e:ReactPointerEvent<HTMLButtonElement>,cancel=false){const i=input.current,k=i.touch.get(e.pointerId);i.touch.delete(e.pointerId);i.at=performance.now();if(cancel&&k!==undefined){const p=i.edges.lastIndexOf(k);if(p>=0)i.edges.splice(p,1);}}
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(k:keyof typeof T)=>T[k][lang];
 const caption=status==='wait'?'wait':status==='error'?'error':view.scene==='title'?'cover':view.scene==='levels'?'select':view.scene==='complete'?'all':view.phase===3?'cut':view.phase===2?(view.reason===2?'isolated':'impact'):view.phase===1?short?'shortwin':'win':view.pause?'pause':'guide';
 const btn=(k:number,name:string)=><button key={k} type="button" className={k===MENU?'arduboy-case-reset':'arduboy-control'} data-harvest-control={k} aria-label={name} disabled={status!=='ok'||paused||hostTimedOut} onPointerDown={e=>press(e,k)} onPointerUp={e=>lift(e)} onPointerCancel={e=>lift(e,true)} onLostPointerCapture={e=>lift(e,true)} onClick={e=>{if(!e.detail&&!(e.nativeEvent instanceof PointerEvent&&e.nativeEvent.pointerType)&&allowed()&&performance.now()-input.current.at>350)queue(k);}}>{k>=A?name:undefined}</button>;
 const slots:SkyHarvestSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t('lcd')} data-harvest-lang={lang}/>,directions:[btn(U,t('u')),btn(L,t('l')),btn(D,t('d')),btn(R,t('r'))],actions:[btn(A,'A'),btn(B,'B')],menu:!embedded&&view.scene==='field'&&!view.phase?btn(MENU,'MENU'):undefined,native:true,compact:embedded};
 return <section className="sky-harvest arduboy-device" ref={root} tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')} onKeyDown={e=>key(e,true)} onKeyUp={e=>key(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))wipe();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(caption)}{!short&&view.phase===2?' '+t('again'):''}</figcaption></figure>
  <span className="harvest-reader" aria-live="polite">{t(caption)}</span>
  {status==='error'&&<button type="button" onClick={()=>setAttempt(n=>n+1)}>{t('reload')}</button>}
  {!embedded&&<footer>Rules reference: Thesola10 · Pyoro · <a href={base+'SOURCE.txt'}>{t('source')}</a> · <a href={base+'COPYING.txt'}>GPLv3 (upstream)</a> · <a href={base+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default SkyHarvest;
