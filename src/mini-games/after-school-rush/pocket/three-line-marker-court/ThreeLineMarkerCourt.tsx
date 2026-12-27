import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {openCourt,readCourt,fields,type CourtCore,type Palette,type Scene} from './courtCore';
import {drawCourt} from './courtDraw';
import './three-line-marker-court.css';
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const SAVE='learning-rogue:three-line-marker-court:v1',base=import.meta.env.BASE_URL+'arcade/three-line-marker-court/';
const T={
 title:['三連札の配置競技','Three-line Marker Court','さんれんふだの はいちきょうぎ'],
 cover:['三連札を完成し、相手の札を減らして勝とう。','Form lines and retire opposing markers to win.','さんれんを つくり、あいての ふだを へらそう。'],
 select:['十字で対局を選びA。前の続きがあれば復帰。','Choose a court with the D-pad; A starts or resumes.','じゅうじで えらび A。つづきが あれば さいかい。'],
 guide:['十字で点、Aで置く／自分の札を選ぶ／空点へ移動。手札が尽きたら線でつながる空点へ、残り3枚ならどの空点へも飛べる。新しく三連を作ったら相手の札を1枚回収。Bで選択取消。','D-pad moves the cursor. A places or selects and moves your marker. When reserve is empty, slide along a line; with exactly three, fly to any empty point. A newly completed triple lets you retire one opposing marker. B cancels selection.','じゅうじで てん、Aで おく／えらぶ／うごかす。てもちが なくなると せんを たどる。のこり3まいなら とべる。あたらしい さんれんで あいての ふだ1まいを とる。Bで とりけし。'],
 between:['三連完成！相手の三連に含まれない札をAで1枚回収。全て三連ならどれでも。','New triple! Retire one opposing marker outside complete triples, or any if all are protected.','さんれん できた！ あいての さんれん いがいを Aで1まい。ぜんぶ さんれんなら どれでも。'],
 win:['勝利！ Aで次、Bで一覧。','Court won! A: next; B: list.','かった！ Aで つぎ、Bで もどる。'],
 shortwin:['対局勝利！','Court won!','かった！'],
 lose:['相手の勝ち。Aで再挑戦、Bで一覧。','Opponent won. A: retry; B: list.','あいての かち。Aで もういちど、Bで えらぶ。'],
 fuel:['同じ局面の反復・進展なしで引き分け。','Draw: repeated position or no progress.','ひきわけ。おなじ ばめんか すすまない。'],
 all:['全8対局達成！','All eight courts cleared!','はちつの たいきょく クリア！'],
 pause:['一時停止。Aで再開、Bで一覧。','Paused. A: resume; B: list.','おやすみ。Aで つづける、Bで えらぶ。'],
 cut:['時間切れ','Time over','じかんぎれ'],
 wait:['対局を準備中…','Preparing the court…','じゅんびちゅう…'],
 error:['対局を読み込めなかった','Could not load the court','よみこめなかった'],
 reload:['再読み込み','Reload','もういちど よむ'],back:['戻る','Back','もどる'],l:['左','Left','ひだり'],r:['右','Right','みぎ'],u:['上','Up','うえ'],d:['下','Down','した'],
 lcd:['三連札の配置競技液晶','Three-line Marker Court LCD','さんれんふだの がめん'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド']
} as const;
export type ThreeLineMarkerCourtSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:Palette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(p:ThreeLineMarkerCourtSlots)=>ReactNode};
type View={scene:Scene;stage:number;phase:number;pause:boolean;reason:number;mode:number};
const gamepad=()=>{const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;const q=(i:number)=>p.buttons[i]?.pressed;
 return ((q(14)||(p.axes[0]??0)<-.55)?L:0)|((q(15)||(p.axes[0]??0)>.55)?R:0)|((q(12)||(p.axes[1]??0)<-.55)?U:0)|((q(13)||(p.axes[1]??0)>.55)?D:0)|(q(0)?A:0)|(q(1)?B:0)|(q(9)?MENU:0);
};
export function ThreeLineMarkerCourt({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,hostTimedOut=false,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd,root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),ready=useRef(false);
 const input=useRef({keys:new Map<string,number>(),touch:new Map<number,number>(),edges:[] as number[],at:-1000,cancel:false});
 const [status,setStatus]=useState<'wait'|'ok'|'error'>('wait'),[attempt,setAttempt]=useState(0);
 const [view,setView]=useState<View>({scene:short?'field':'title',stage:0,phase:0,pause:false,reason:0,mode:0});
 const current=useRef({paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,onPlayable,onTrialEnd,onScore});
 current.current={paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,onPlayable,onTrialEnd,onScore};
 function wipe(){const i=input.current;i.keys.clear();i.touch.clear();i.edges.length=0;i.cancel=false;}
 function queue(k:number){const e=input.current.edges;const last=e[e.length-1];// Distinct simultaneous keys share one physical 20 Hz frame. Repeated A edges remain separate.
 if(last!==undefined&&!(last&k)){e[e.length-1]=last|k;return;}if(e.length<20)e.push(k);}
 const allowed=()=>ready.current&&!current.current.paused&&!current.current.hostTimedOut&&!document.hidden;
 useEffect(()=>{
  const abort=new AbortController();let e:CourtCore|undefined,scene:Scene=short?'field':'title',stage=0,open=1,best=0,pause=false,ended=false,discovered=false;
  const ticks=Array<number>(8).fill(0),scores=Array<number>(8).fill(0);let active:{stage:number;age:number;moves:number[];selected:number}|null=null;
  let frame=0,prev=0,blockPad=true,last=0,debt=0,lastView='',lastPaint='';
  ready.current=false;setStatus('wait');
  function clear(){wipe();prev=0;blockPad=true;last=debt=0;e?.court_tick(0,64);}
  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
  function begin(resume=true){if(!e)return;scene='field';pause=false;ended=false;clear();if(e.court_begin(stage,+short,+current.current.hostOwnsDeadline)!==0){setStatus('error');return;}if(!short&&resume&&active?.stage===stage){let ok=true;for(const n of active.moves)if(e.court_replay(n)!==1){ok=false;break;}if(ok&&active.selected>=0)ok=e.court_replay(active.selected)===1;if(!ok||e.court_get(0)||e.court_restore_age(active.age)!==1){e.court_begin(stage,0,+current.current.hostOwnsDeadline);active=null;}}}
  function save(){try{localStorage.setItem(SAVE,JSON.stringify({open,best,ticks,scores,active}));}catch{}}
  function step(edge:number,held:number){
   if(!e)return;const o=current.current;
   if(scene==='title'){if(edge&A){stage=active?.stage??open-1;scene='levels';}return;}
   if(scene==='levels'){if(edge&(L|U))stage=Math.max(0,stage-1);else if(edge&(R|D))stage=Math.min(open-1,stage+1);else if(edge&A)begin();else if(edge&B)scene='title';return;}
   if(scene==='complete'){if(edge&(A|B)){stage=active?.stage??open-1;scene='levels';}return;}
   const phase=e.court_get(0);
   if(!short&&!phase&&(edge&MENU)){pause=!pause;clear();return;}
   if(pause){if(edge&A){pause=false;clear();}else if(edge&B){scene='levels';pause=false;clear();}return;}
   if(phase){if(!short&&(edge&B)){scene='levels';clear();}else if(!short&&(edge&A)){if(phase===1&&stage===7){scene='complete';clear();}else{if(phase===1)stage++;begin(false);}}return;}
   const before=e.court_get(29),selectedBefore=e.court_get(7);
   const result=e.court_tick((held|edge)&63,edge&63);
   if(short&&!discovered&&e.court_get(12)>0){discovered=true;o.onPlayable?.();}
   if(!short&&(e.court_get(29)!==before||e.court_get(7)!==selectedBefore)&&!result){active={stage,age:e.court_get(2),selected:e.court_get(7),moves:Array.from({length:e.court_get(29)},(_,i)=>e!.court_record(i))};save();}
   if(!result)return;clear();
   const points=e.court_get(30);
   if(short){ended=true;if(result===1)o.onScore?.(points);o.onTrialEnd?.(result===1);return;}
   active=null;
   if(result===1){const used=e.court_get(2);open=Math.max(open,Math.min(8,stage+2));best=Math.max(best,points);ticks[stage]=ticks[stage]?Math.min(ticks[stage],used):used;scores[stage]=Math.max(scores[stage],points);o.onScore?.(points);}
   save();
  }
  function loop(now:number){
   if(abort.signal.aborted||!e)return;const o=current.current,i=input.current,cut=short&&o.hostTimedOut,blocked=document.hidden||o.paused||cut;
   if(blocked)clear();
   else if(!ended){
    if(i.cancel){i.cancel=false;e.court_tick(0,64);}
    if(last)debt+=Math.min(125,now-last);last=now;
    while(debt>=1000/20&&!ended){
     debt-=1000/20;const pad=gamepad();if(!pad)blockPad=false;
     const g=blockPad?0:pad,change=g&~prev;prev=g;
     const held=[...i.keys.values(),...i.touch.values()].reduce((m,k)=>m|k,g);
     step((i.edges.shift()??0)|change,held);
    }
   }
   const s=scene==='field'?readCourt(e):undefined;
   const v:View={scene,stage,phase:cut?3:s?.phase===3?2:s?.phase??0,pause,reason:s?.reason??0,mode:s?.pending??0},vk=Object.values(v).join('/');
   if(vk!==lastView){lastView=vk;setView(v);}
   const pk=[vk,...fields.map(k=>s?.[k]),o.palette,o.languageMode,open,best,+cut].join('/');
   if(pk!==lastPaint){
    lastPaint=pk;const c=lcd.current?.getContext('2d'),lang=o.languageMode==='ENGLISH'?1:o.languageMode==='HIRAGANA'?2:0;
    if(c){drawCourt(c,e,scene,s,stage,open,best,scores[stage]??0,lang,o.palette,pause,cut,active?.stage===stage);}
    const el=root.current;if(el){
     const data:Record<string,string|number|undefined>={scene,stage:short?8:stage,open,best,phase:v.phase,outcome:s?.phase,pause:+pause,cut:+cut};
     for(const k of fields)if(k!=='phase'&&k!=='stage')data[k]=s?.[k];
     for(const [k,val] of Object.entries(data)){const attr='data-court-'+k.replace(/[A-Z]/g,x=>'-'+x.toLowerCase());if(val===undefined)el.removeAttribute(attr);else if(el.getAttribute(attr)!==String(val))el.setAttribute(attr,String(val));}
    }
   }
   frame=requestAnimationFrame(loop);
  }
  void openCourt(coreUrl??base+'core.wasm',abort.signal).then(core=>{
   if(abort.signal.aborted)return;e=core;
   if(short)begin();else try{const r=JSON.parse(localStorage.getItem(SAVE)??'{}');if(Number.isInteger(r.open)&&r.open>=1&&r.open<=8)open=r.open;if(Number.isInteger(r.best)&&r.best>=0&&r.best<10000)best=r.best;for(let n=0;n<8;n++){if(Number.isInteger(r.ticks?.[n])&&r.ticks[n]>0&&r.ticks[n]<=200000)ticks[n]=r.ticks[n];if(Number.isInteger(r.scores?.[n])&&r.scores[n]>=0&&r.scores[n]<10000)scores[n]=r.scores[n];}
    const v=r.active;if(v&&Number.isInteger(v.stage)&&v.stage>=0&&v.stage<open&&Number.isInteger(v.age)&&v.age>=0&&v.age<=200000&&Array.isArray(v.moves)&&v.moves.length<=320&&v.moves.every((x:unknown)=>typeof x==='number'&&Number.isInteger(x)&&x>=-1&&x<18))active={stage:v.stage,age:v.age,moves:v.moves,selected:Number.isInteger(v.selected)&&v.selected>=-1&&v.selected<18?v.selected:-1};
   }catch{}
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
 const caption=status==='wait'?'wait':status==='error'?'error':view.scene==='title'?'cover':view.scene==='levels'?'select':view.scene==='complete'?'all':view.phase===3?'cut':view.phase===2?(view.reason===5?'cut':view.reason===3||view.reason===4?'fuel':'lose'):view.phase===1?short?'shortwin':'win':view.pause?'pause':view.mode?'between':'guide';
 const btn=(k:number,name:string)=><button key={k} type="button" className={k===MENU?'arduboy-case-reset':'arduboy-control'} data-court-control={k} aria-label={name} disabled={status!=='ok'||paused||hostTimedOut} onPointerDown={e=>press(e,k)} onPointerUp={e=>lift(e)} onPointerCancel={e=>lift(e,true)} onLostPointerCapture={e=>lift(e,true)} onClick={e=>{if(!e.detail&&!(e.nativeEvent instanceof PointerEvent&&e.nativeEvent.pointerType)&&allowed()&&performance.now()-input.current.at>350)queue(k);}}>{k>=A?name:undefined}</button>;
 const slots:ThreeLineMarkerCourtSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t('lcd')} data-court-lang={lang}/>,directions:[btn(U,t('u')),btn(L,t('l')),btn(D,t('d')),btn(R,t('r'))],actions:[btn(A,'A'),btn(B,'B')],menu:!embedded&&view.scene==='field'&&!view.phase?btn(MENU,'MENU'):undefined,native:true,compact:embedded};
 return <section className="three-line-marker-court arduboy-device" ref={root} tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')} onKeyDown={e=>key(e,true)} onKeyUp={e=>key(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)){wipe();input.current.cancel=true;}}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(caption)}</figcaption></figure>
  <span className="court-reader" aria-live="polite">{t(caption)}</span>
  {status==='error'&&<button type="button" onClick={()=>setAttempt(n=>n+1)}>{t('reload')}</button>}
  {!embedded&&<footer>Jujuyeh · All Men's Morris (rule reference only) · <a href={base+'SOURCE.txt'}>{t('source')}</a> · <a href={base+'COPYING.txt'}>GPLv3+ (reference)</a> · <a href={base+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default ThreeLineMarkerCourt;
