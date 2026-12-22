import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent as ReactPointerEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {usePocketNativeAudio} from '../nativeAudio';
import {boardOf,openEscort,readEscort,type Palette,type Scene,type EscortCore} from './escortCore';
import {drawEscort} from './escortDraw';
import {EscortSound} from './escortSound';
import './star-lantern-escort.css';

export type EscortDeviceSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean;};
type Props={embedded?:boolean;paused?:boolean;palette?:Palette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;
 getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(p:EscortDeviceSlots)=>ReactNode;};
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64,COURSES=8;
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const assets=import.meta.env.BASE_URL+'arcade/star-lantern-escort/';
const SAVE='learning-rogue:star-lantern-escort:v1',SFX='learning-rogue:star-lantern-escort:sfx';
const copy={
 title:['星あかりの引率ノート','Star Lantern Escort Roll','ほしあかりの いんそつノート'],
 cover:['夜の観測会。迷子を見つけて、全員で観測マットへ','Night field trip: find the lost mascots and guide the entire line to the mat.','よるの かんそくかい。まいごと いっしょに マットへ'],
 choose:['十字で道を選ぶ、Aで開始','Choose a route with the pad; A to start','じゅうじで みち、Aで はじめる'],
 scale:['触れて仲間に。Aで早足、Bを押して待つ。みんなでマットへ','Meet by contact. Hold A to dash, B to wait together; get everyone onto the mat.','ふれて なかまに。Aで はやあし、Bで まつ。みんなで マットへ'],
 win:['全員到着！ Aで次、Bで道選び','All safe! A: Next; B: Routes.','みんな ついた！ Aで つぎ、Bで みち'],
 shortwin:['全員と観測マットに着いた！','Everyone reached the observation mat!','みんなで マットに ついた！'],
 all:['すべての観測会を引率できた！','You led every night trip!','ぜんぶの かんそくかいを みちびいた！'],
 hit:['列が3回離れた。Aで再挑戦、Bで道選び','The line broke 3 times. A: Retry; B: Routes.','れつが 3かい はなれた。Aで もういちど'],
 shorthit:['列が3回離れた','The line broke 3 times.','れつが 3かい はなれた'],
 time:['時間切れ','Time over','じかんぎれ'],pause:['一時停止','Paused','いちじていし'],
 loading:['観測路を読み込み中','Preparing the route','みちを よみこみちゅう'],
 failed:['観測路を読み込めなかった','Could not load the route','みちを よみこめなかった'],
 retry:['再読み込み','Reload','もういちど よみこむ'],back:['戻る','Back','もどる'],sound:['ゲームのおと','Game sound','ゲームのおと'],
 l:['左','Left','ひだり'],r:['右','Right','みぎ'],u:['上','Up','うえ'],d:['下','Down','した'],
 lcd:['星あかりの引率ノートの液晶','Star Lantern Escort LCD','ほしあかりの いんそつノートの えきしょう'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],
}as const;
type View={scene:Scene;stage:number;phase:number;pause:boolean;cargo:number};
function gamepad(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;
 const down=(i:number)=>p.buttons[i]?.pressed;
 return ((down(14)||(p.axes[0]??0)<-.55)?L:0)|((down(15)||(p.axes[0]??0)>.55)?R:0)|((down(12)||(p.axes[1]??0)<-.55)?U:0)
 |((down(13)||(p.axes[1]??0)>.55)?D:0)|(down(0)?A:0)|(down(1)?B:0)|(down(9)?MENU:0);
}
export function StarLanternEscort({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,hostTimedOut=false,
 getSfxLevel,onBack,onPlayable,onTrialEnd,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd,scope=usePocketNativeAudio();
 const root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),ready=useRef(false),audio=useRef<EscortSound|null>(null);
 const input=useRef({keys:new Map<string,number>(),touch:new Map<number,number>(),pulse:0,at:-1000});
 const [loud,setLoud]=useState(()=>{try{return localStorage.getItem(SFX)!=='0';}catch{return true;}});
 const [load,setLoad]=useState<'wait'|'ok'|'error'>('wait'),[attempt,setAttempt]=useState(0);
 const [view,setView]=useState<View>({scene:short?'field':'title',stage:0,phase:0,pause:false,cargo:0});
 const current=useRef({paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,getSfxLevel,onPlayable,onTrialEnd,onScore,loud});
 current.current={paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,getSfxLevel,onPlayable,onTrialEnd,onScore,loud};
 function wipe(){const i=input.current;i.keys.clear();i.touch.clear();i.pulse=0;}
 function prime(){
  const o=current.current;
  if(o.paused||o.hostTimedOut||!o.loud||!(o.getSfxLevel?.()??1))return;
  audio.current??=new EscortSound(scope);audio.current.prime();
 }
 function allowed(){const o=current.current;return ready.current&&!o.paused&&!o.hostTimedOut;}
 useEffect(()=>()=>{audio.current?.close();audio.current=null;},[scope]);
 useEffect(()=>{
  const abort=new AbortController();
  let engine:EscortCore|undefined,scene:Scene=short?'field':'title',stage=0,open=1,best=0,pause=false,ended=false;
  let frame=0,prev=0,blockPad=true,last=0,debt=0,serial=0,lastView='',lastPaint='',board:string[]=[];
  ready.current=false;setLoad('wait');
  const clear=()=>{wipe();prev=0;blockPad=true;last=debt=0;audio.current?.level(0);};
  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
  function begin(){
   if(!engine)return;
   scene='field';pause=false;serial=0;wipe();prev=0;blockPad=true;
   engine.escort_begin(stage,+short,+current.current.hostOwnsDeadline);board=boardOf(engine);
  }
  function step(edge:number,mask:number){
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
   const phase=Math.max(0,e.escort_get(0)-1);
   if(!short&&!phase&&(edge&MENU)){pause=!pause;wipe();return;}
   if(pause){if(edge&B){pause=false;wipe();}return;}
   if(phase){
    if(!short&&(edge&B)){scene='routes';wipe();}
    else if(!short&&(edge&A)){if(phase===1&&stage===COURSES-1){scene='complete';wipe();}else{if(phase===1)stage++;begin();}}
    return;
   }
   const outcome=Math.max(0,e.escort_tick(edge&63,mask&63)-1);
   if(e.escort_get(9)!==serial){serial=e.escort_get(9);audio.current?.play(e.escort_get(10));}
   if(!outcome)return;
   const points=e.escort_get(11);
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
   const level=(!blocked&&!pause&&o.loud&&scene==='field')?o.getSfxLevel?.()??1:0;
   audio.current?.level(scope&&level>0?1:level);
   if(blocked)clear();
   else if(!ended){
    if(last)debt+=Math.min(125,now-last);last=now;
    while(debt>=1000/30&&!ended){
     debt-=1000/30;
     const pad=gamepad();if(!pad)blockPad=false;
     const mask=[...i.keys.values(),...i.touch.values(),blockPad?0:pad,i.pulse].reduce((a,b)=>a|b,0);
     const edge=(mask&~prev)|i.pulse;prev=mask;i.pulse=0;
     step(edge,mask);
    }
   }
   const m=scene==='field'?readEscort(engine):undefined;
   const v:View={scene,stage,phase:cut?3:Math.max(0,(m?.phase??0)-1),pause,cargo:m?.done??0};
   const vk=Object.values(v).join('/');if(vk!==lastView){lastView=vk;setView(v);}
   const shown=[vk,m?.left,m?.serial,m?.ticks,m?.leader,m?.mat,m?.hold,m?.heard,m?.loss,o.palette,o.languageMode,open,best,+cut].join('/');
   if(shown!==lastPaint){
    lastPaint=shown;const c=lcd.current?.getContext('2d');
    if(c)drawEscort(c,scene,m,board,stage,open,best,o.languageMode!=='ENGLISH',o.palette,pause,cut);
    const d=root.current?.dataset;
    if(d){
     d.escortScene=scene;d.escortStage=String(stage);d.escortPhase=String(v.phase);d.escortOpen=String(open);d.escortCargo=String(v.cargo);
      d.escortTicks=String(m?.ticks??0);d.escortLeader=String(m?.leader??-1);d.escortSeen=String(m?.heard??0);
      d.escortLeft=String(m?.left??0);d.escortCount=String(m?.count??0);d.escortLoss=String(m?.loss??0);d.escortHold=String(m?.hold??0);
      d.escortMat=String(m?.mat??0);d.escortSteps=String(m?.steps??0);d.escortScore=String(m?.score??0);d.escortCut=String(+cut);d.escortPause=String(+pause);
      d.escortPups=(m?.pups??[]).map(p=>p.pos+'/'+p.status+'/'+p.cursor+'/'+p.order).join(',');
      d.escortBoard=board.join('');d.escortEvent=String(m?.event??0);
    }
   }
   frame=requestAnimationFrame(loop);
  }
  void openEscort(coreUrl??assets+'core.wasm',abort.signal).then(c=>{
   if(abort.signal.aborted)return;engine=c;
   if(short)begin();
   else try{const s=JSON.parse(localStorage.getItem(SAVE)??'{}');if(Number.isInteger(s.open)&&s.open>=1&&s.open<=COURSES)open=s.open;if(Number.isInteger(s.best)&&s.best>=0&&s.best<=405)best=s.best;}catch{}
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
 function release(e:ReactPointerEvent<HTMLButtonElement>,cancel=false){
  const i=input.current,k=i.touch.get(e.pointerId);i.touch.delete(e.pointerId);i.at=performance.now();
  if(cancel&&k!==undefined&&![...i.touch.values(),...i.keys.values()].includes(k))i.pulse&=~k;
 }
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(k:keyof typeof copy)=>copy[k][lang];
 const caption=load==='wait'?'loading':load==='error'?'failed':view.scene==='title'?'cover':view.scene==='routes'?'choose':view.scene==='complete'?'all':
  view.pause?'pause':view.phase===1?short?'shortwin':'win':view.phase===2?short?'shorthit':'hit':view.phase===3?'time':'scale';
 const btn=(k:number,name:string)=><button key={k} type="button" className={k===MENU?'arduboy-case-reset':'arduboy-control'} data-escort-control={k}
  aria-label={name} disabled={load!=='ok'||paused||hostTimedOut} onPointerDown={e=>press(e,k)} onPointerUp={e=>release(e)}
  onPointerCancel={e=>release(e,true)} onLostPointerCapture={e=>release(e,true)}
  onClick={e=>{if(!e.detail&&!(e.nativeEvent instanceof PointerEvent&&e.nativeEvent.pointerType)&&allowed()&&performance.now()-input.current.at>360){prime();input.current.pulse|=k;}}}>{k>=A?name:undefined}</button>;
 const slots:EscortDeviceSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t('lcd')}/>,directions:[btn(U,t('u')),btn(L,t('l')),btn(D,t('d')),btn(R,t('r'))],
  actions:[btn(A,'A'),btn(B,'B')],menu:!embedded&&view.scene==='field'&&!view.phase?btn(MENU,t('pause')):undefined,native:true,compact:embedded};
 function toggle(){
  const n=!loud;setLoud(n);try{localStorage.setItem(SFX,n?'1':'0');}catch{}
  if(!n){audio.current?.close();audio.current=null;}
  else if(!paused&&!hostTimedOut){audio.current??=new EscortSound(scope);audio.current.prime();}
 }
 return <section className="star-lantern-escort arduboy-device" data-escort-ready={load==='ok'?'true':undefined} ref={root} tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')}
  onKeyDown={e=>key(e,true)} onKeyUp={e=>key(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))wipe();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1><button type="button" aria-pressed={loud} onClick={toggle}>{t('sound')}</button></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(caption)}</figcaption></figure>
  <div className="escort-reader" aria-live="polite">{t(caption)}{view.scene==='field'&&(' '+view.cargo)}</div>
  {load==='error'&&<button type="button" onClick={()=>setAttempt(i=>i+1)}>{t('retry')}</button>}
  {!embedded&&<footer>TEAM a.r.g. · VIRUS LQP-79 · <a href={assets+'COPYING.txt'} target="_blank" rel="noreferrer">MIT</a> · <a href={assets+'SOURCE.txt'}>{t('source')}</a> · <a href={assets+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default StarLanternEscort;
