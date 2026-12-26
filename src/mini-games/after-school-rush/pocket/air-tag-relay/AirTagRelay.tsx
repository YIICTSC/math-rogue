import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {openTag,readTag,fields,type TagCore,type Palette,type Scene} from './tagCore';
import {drawTag} from './tagDraw';
import './air-tag-relay.css';
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const SAVE='learning-rogue:air-tag-relay:v1',base=import.meta.env.BASE_URL+'arcade/air-tag-relay/';
const T={
 title:['紙風球の高さ比べ','Air Tag Relay','かみふうきゅうの たかさくらべ'],
 cover:['風球の上から触れて、落ちた二つの印を拾おう。','Win high tags and bring back both ribbons.','たかさで まけずに しるしを ふたつ あつめよう。'],
 select:['十字で試験場を選び、Aで開始。','Choose a course and press A.','じゅうじで しけんじょうを えらび A。'],
 guide:['左右で移動。Aを一回ずつ押して浮き、Bで降りる。相手より高い位置で触れると印が落ち、地面で回収できる。放置した印は相手に戻る。同じ高さ・下から触れると機会が減る。風と機会を残して2つ集めよう。準備中B長押しで確認。','Left/right steers. Tap A repeatedly to rise; holding A does not repeat. B descends. Touch a rival from above to release a ribbon, then collect it on the ground before it returns. Equal or lower contact costs a chance. Collect both with wind and chances left. Hold B during preparation to inspect.','ひだり みぎで うごく。Aを いっかいずつ おして うく。Bで おりる。あいてより うえで ふれると しるしが おちる。じめんで ひろう。ほうちすると もどる。おなじ たかさや したから ふれると きかいが へる。ふたつ あつめよう。じゅんびちゅう Bで かくにん。'],
 win:['二つ回収成功！ Aで次、Bで一覧。','Both ribbons collected! A: next; B: list.','ふたつ あつめた！ Aで つぎ、Bで えらぶ。'],
 shortwin:['二つの印を回収した！','Both ribbons collected!','ふたつの しるしを あつめた！'],
 lose:['機会がなくなった。Aで再挑戦、Bで一覧。','No chances left. A: retry; B: list.','きかいが ない。Aで もういちど、Bで えらぶ。'],
 fuel:['風がなくなった。Aで再挑戦、Bで一覧。','Out of wind. A: retry; B: list.','かぜが ない。Aで もういちど、Bで えらぶ。'],
 all:['全8試験達成！','All eight courses cleared!','はちつの しけん クリア！'],
 pause:['一時停止。Aで再開、Bで一覧。','Paused. A: resume; B: list.','おやすみ。Aで つづける、Bで えらぶ。'],
 cut:['時間切れ','Time over','じかんぎれ'],
 wait:['風球試験の準備中…','Preparing the relay…','じゅんびちゅう…'],
 error:['風球試験を読み込めなかった','Could not load the relay','よみこめなかった'],
 reload:['再読み込み','Reload','もういちど よむ'],back:['戻る','Back','もどる'],l:['左','Left','ひだり'],r:['右','Right','みぎ'],u:['上','Up','うえ'],d:['下','Down','した'],
 lcd:['紙風球の高さ比べ液晶','Air Tag Relay LCD','かみふうきゅうの がめん'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド']
} as const;
export type AirTagRelaySlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:Palette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(p:AirTagRelaySlots)=>ReactNode};
type View={scene:Scene;stage:number;phase:number;pause:boolean;reason:number};
const gamepad=()=>{const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;const q=(i:number)=>p.buttons[i]?.pressed;
 return ((q(14)||(p.axes[0]??0)<-.55)?L:0)|((q(15)||(p.axes[0]??0)>.55)?R:0)|((q(12)||(p.axes[1]??0)<-.55)?U:0)|((q(13)||(p.axes[1]??0)>.55)?D:0)|(q(0)?A:0)|(q(1)?B:0)|(q(9)?MENU:0);
};
export function AirTagRelay({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,hostTimedOut=false,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd,root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),ready=useRef(false);
 const input=useRef({keys:new Map<string,number>(),touch:new Map<number,number>(),edges:[] as number[],at:-1000,cancel:false});
 const [status,setStatus]=useState<'wait'|'ok'|'error'>('wait'),[attempt,setAttempt]=useState(0);
 const [view,setView]=useState<View>({scene:short?'field':'title',stage:0,phase:0,pause:false,reason:0});
 const current=useRef({paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,onPlayable,onTrialEnd,onScore});
 current.current={paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,onPlayable,onTrialEnd,onScore};
 function wipe(){const i=input.current;i.keys.clear();i.touch.clear();i.edges.length=0;i.cancel=false;}
 function queue(k:number){const e=input.current.edges;const last=e[e.length-1];// Distinct simultaneous keys share one physical 20 Hz frame. Repeated A edges remain separate.
 if(last!==undefined&&!(last&k)){e[e.length-1]=last|k;return;}if(e.length<20)e.push(k);}
 const allowed=()=>ready.current&&!current.current.paused&&!current.current.hostTimedOut&&!document.hidden;
 useEffect(()=>{
  const abort=new AbortController();let e:TagCore|undefined,scene:Scene=short?'field':'title',stage=0,open=1,best=0,pause=false,ended=false,discovered=false;
  const ticks=Array<number>(8).fill(0),scores=Array<number>(8).fill(0),ribbons=Array<number>(8).fill(0);
  let frame=0,prev=0,blockPad=true,last=0,debt=0,lastView='',lastPaint='';
  ready.current=false;setStatus('wait');
  function clear(){wipe();prev=0;blockPad=true;last=debt=0;e?.tag_tick(0,64);}
  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
  function begin(){if(!e)return;scene='field';pause=false;ended=false;clear();e.tag_begin(stage,+short,+current.current.hostOwnsDeadline);}
  function save(){try{localStorage.setItem(SAVE,JSON.stringify({open,best,ticks,scores,ribbons}));}catch{}}
  function step(edge:number,held:number){
   if(!e)return;const o=current.current;
   if(scene==='title'){if(edge&A){stage=open-1;scene='levels';}return;}
   if(scene==='levels'){if(edge&(L|U))stage=Math.max(0,stage-1);else if(edge&(R|D))stage=Math.min(open-1,stage+1);else if(edge&A)begin();else if(edge&B)scene='title';return;}
   if(scene==='complete'){if(edge&(A|B)){stage=open-1;scene='levels';}return;}
   const phase=e.tag_get(0);
   if(!short&&!phase&&(edge&MENU)){pause=!pause;clear();return;}
   if(pause){if(edge&A){pause=false;clear();}else if(edge&B){scene='levels';pause=false;clear();}return;}
   if(phase){if(!short&&(edge&B)){scene='levels';clear();}else if(!short&&(edge&A)){if(phase===1&&stage===7){scene='complete';clear();}else{if(phase===1)stage++;begin();}}return;}
   const result=e.tag_tick((held|edge)&63,edge&63);
   if(short&&!discovered&&e.tag_get(12)>0){discovered=true;o.onPlayable?.();}
   if(!result)return;clear();
   const points=e.tag_get(20);
   if(short){ended=true;if(result===1)o.onScore?.(points);o.onTrialEnd?.(result===1);return;}
   if(result===1){const used=e.tag_get(2);open=Math.max(open,Math.min(8,stage+2));best=Math.max(best,points);ticks[stage]=ticks[stage]?Math.min(ticks[stage],used):used;scores[stage]=Math.max(scores[stage],points);ribbons[stage]=Math.max(ribbons[stage],e.tag_get(11));save();o.onScore?.(points);}
  }
  function loop(now:number){
   if(abort.signal.aborted||!e)return;const o=current.current,i=input.current,cut=short&&o.hostTimedOut,blocked=document.hidden||o.paused||cut;
   if(blocked)clear();
   else if(!ended){
    if(i.cancel){i.cancel=false;e.tag_tick(0,64);}
    if(last)debt+=Math.min(125,now-last);last=now;
    while(debt>=1000/20&&!ended){
     debt-=1000/20;const pad=gamepad();if(!pad)blockPad=false;
     const g=blockPad?0:pad,change=g&~prev;prev=g;
     const held=[...i.keys.values(),...i.touch.values()].reduce((m,k)=>m|k,g);
     step((i.edges.shift()??0)|change,held);
    }
   }
   const s=scene==='field'?readTag(e):undefined;
   const v:View={scene,stage,phase:cut?3:s?.phase??0,pause,reason:s?.reason??0},vk=Object.values(v).join('/');
   if(vk!==lastView){lastView=vk;setView(v);}
   const pk=[vk,...fields.map(k=>s?.[k]),o.palette,o.languageMode,open,best,+cut].join('/');
   if(pk!==lastPaint){
    lastPaint=pk;const c=lcd.current?.getContext('2d'),lang=o.languageMode==='ENGLISH'?1:o.languageMode==='HIRAGANA'?2:0;
    if(c){drawTag(c,scene,s,stage,open,best,scores[stage]??0,lang,o.palette,pause,cut);}
    const el=root.current;if(el){
     const data:Record<string,string|number|undefined>={scene,stage:short?8:stage,open,best,phase:v.phase,pause:+pause,cut:+cut};
     for(const k of fields)if(k!=='phase'&&k!=='stage')data[k]=s?.[k];
     for(const [k,val] of Object.entries(data)){const attr='data-air-tag-'+k.replace(/[A-Z]/g,x=>'-'+x.toLowerCase());if(val===undefined)el.removeAttribute(attr);else if(el.getAttribute(attr)!==String(val))el.setAttribute(attr,String(val));}
    }
   }
   frame=requestAnimationFrame(loop);
  }
  void openTag(coreUrl??base+'core.wasm',abort.signal).then(core=>{
   if(abort.signal.aborted)return;e=core;
   if(short)begin();else try{const r=JSON.parse(localStorage.getItem(SAVE)??'{}');if(Number.isInteger(r.open)&&r.open>=1&&r.open<=8)open=r.open;if(Number.isInteger(r.best)&&r.best>=0&&r.best<10000)best=r.best;for(let n=0;n<8;n++){if(Number.isInteger(r.ticks?.[n])&&r.ticks[n]>0&&r.ticks[n]<=200000)ticks[n]=r.ticks[n];if(Number.isInteger(r.scores?.[n])&&r.scores[n]>=0&&r.scores[n]<10000)scores[n]=r.scores[n];if(Number.isInteger(r.ribbons?.[n])&&r.ribbons[n]>=0&&r.ribbons[n]<=2)ribbons[n]=r.ribbons[n];}}catch{}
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
 function lift(e:ReactPointerEvent<HTMLButtonElement>,cancel=false){const i=input.current,k=i.touch.get(e.pointerId);i.touch.delete(e.pointerId);i.at=performance.now();if(cancel&&k!==undefined){let p=i.edges.length-1;while(p>=0&&!(i.edges[p]&k))p--;if(p>=0){i.edges[p]&=~k;if(!i.edges[p])i.edges.splice(p,1);}if(k===A||k===B)i.cancel=true;}}
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(k:keyof typeof T)=>T[k][lang];
 const caption=status==='wait'?'wait':status==='error'?'error':view.scene==='title'?'cover':view.scene==='levels'?'select':view.scene==='complete'?'all':view.phase===3?'cut':view.phase===2?(view.reason===4?'cut':view.reason===2?'fuel':'lose'):view.phase===1?short?'shortwin':'win':view.pause?'pause':'guide';
 const btn=(k:number,name:string)=><button key={k} type="button" className={k===MENU?'arduboy-case-reset':'arduboy-control'} data-air-tag-control={k} aria-label={name} disabled={status!=='ok'||paused||hostTimedOut} onPointerDown={e=>press(e,k)} onPointerUp={e=>lift(e)} onPointerCancel={e=>lift(e,true)} onLostPointerCapture={e=>lift(e,true)} onClick={e=>{if(!e.detail&&!(e.nativeEvent instanceof PointerEvent&&e.nativeEvent.pointerType)&&allowed()&&performance.now()-input.current.at>350)queue(k);}}>{k>=A?name:undefined}</button>;
 const slots:AirTagRelaySlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t('lcd')} data-air-tag-lang={lang}/>,directions:[btn(U,t('u')),btn(L,t('l')),btn(D,t('d')),btn(R,t('r'))],actions:[btn(A,'A'),btn(B,'B')],menu:!embedded&&view.scene==='field'&&!view.phase?btn(MENU,'MENU'):undefined,native:true,compact:embedded};
 return <section className="air-tag-relay arduboy-device" ref={root} tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')} onKeyDown={e=>key(e,true)} onKeyUp={e=>key(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)){wipe();input.current.cancel=true;}}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(caption)}</figcaption></figure>
  <span className="tag-reader" aria-live="polite">{t(caption)}</span>
  {status==='error'&&<button type="button" onClick={()=>setAttempt(n=>n+1)}>{t('reload')}</button>}
  {!embedded&&<footer>wuuff · Joustish (rule reference only) · <a href={base+'SOURCE.txt'}>{t('source')}</a> · <a href={base+'COPYING.txt'}>GPLv3 (reference)</a> · <a href={base+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default AirTagRelay;
