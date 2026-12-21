import {useEffect,useRef,useState,type KeyboardEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {usePocketNativeAudio} from '../nativeAudio';
import {boot,snapshot,type Engine,type Palette,type Scene} from './marbleCore';
import {drawMarble} from './marbleDraw';
import {MarbleSound} from './marbleSound';
import './sunbeam-marble-works.css';

export type MarbleDeviceSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={
 embedded?:boolean;paused?:boolean;palette?:Palette;languageMode?:string;coreUrl?:string;
 hostOwnsDeadline?:boolean;hostTimedOut?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;
 onTrialEnd?:(success:boolean)=>void;onBack?:()=>void;onScore?:(score:number)=>void;
 renderDevice?:(slots:MarbleDeviceSlots)=>ReactNode;
};
const LEFT=1,RIGHT=2,UP=4,DOWN=8,A=16,B=32,MENU=64,ROOMS=8;
const KEYS:Record<string,number>={ArrowLeft:LEFT,ArrowRight:RIGHT,ArrowUp:UP,ArrowDown:DOWN,a:LEFT,d:RIGHT,w:UP,s:DOWN,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const SRC=import.meta.env.BASE_URL+'arcade/sunbeam-marble-works/';
const SAVE='learning-rogue:sunbeam-marble-works:v1',SOUND='learning-rogue:sunbeam-marble-works:sfx';
type View={scene:Scene;room:number;phase:number;frozen:boolean;placed:number;balls:number;flying:boolean;cup:number};
const strings={
 title:['木もれ日のビー玉工房','Sunbeam Marble Works','こもれびの ビーだまこうぼう'],
 cover:['曲がるばねを調整し、ビー玉を形の合う受け皿へ','Set a spring, then send each marble to its matching cup.','ばねを かえて、ビーだまを おなじかたちの うけざらへ'],
 choose:['十字キーで台を選び、Aで始める','Choose a board with the D-pad, then press A.','じゅうじキーで だいを えらび、Aで はじめる'],
 act:['十字：投入口／ばねへ移動　B：ばねを反転　A：落とす','D-pad: find chute/spring. B: flip spring. A: release.','じゅうじ：いりぐち・ばねへ　B：ひっくりかえす　A：おとす'],
 flying:['転がっている間は、ばねを動かせません','Springs stay fixed during a roll.','ころがっている あいだは うごかせないよ'],
 won:['受け皿にそろった！ Aで次、Bで台選び','All cups matched! A: next. B: boards.','うけざらに そろった！ Aで つぎ、Bで だいを えらぶ'],
 trialwon:['ふたつそろった！','Both marbles matched!','ふたつ そろった！'],
 end:['全8台のビー玉がそろった！','All eight boards solved!','はちだいの ビーだまが そろった！'],
 time:['ここまで','Workshop closed','ここまで'],retryRoom:['ここまで。Aでやり直す、Bで台選び','Workshop closed. A: retry. B: boards.','ここまで。Aで やりなおす、Bで だいを えらぶ'],
 pause:['一時停止','Paused','いちじていし'],loading:['台を読み込み中','Preparing boards','だいを よみこみちゅう'],load:['台を読み込めなかった','Could not load the boards','だいを よみこめなかった'],
 retry:['再読み込み','Reload','もういちど よみこむ'],back:['戻る','Back','もどる'],sfx:['ゲームのおと','Game sound','ゲームのおと'],
 up:['上','Up','うえ'],down:['下','Down','した'],left:['左','Left','ひだり'],right:['右','Right','みぎ'],
 lcd:['ビー玉工房の液晶','Marble works LCD','ビーだまこうぼうの えきしょう'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],
}as const;
function gamepad(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;
 const held=(i:number)=>p.buttons[i]?.pressed;
 return ((held(14)||p.axes[0]<-.5)?LEFT:0)|((held(15)||p.axes[0]>.5)?RIGHT:0)|((held(12)||p.axes[1]<-.5)?UP:0)|((held(13)||p.axes[1]>.5)?DOWN:0)
     |(held(0)?A:0)|(held(1)?B:0)|(held(9)?MENU:0);
}
export function SunbeamMarbleWorks({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,
 hostTimedOut=false,getSfxLevel,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd,scope=usePocketNativeAudio(),root=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null);
 const ready=useRef(false),inputs=useRef<number[]>([]),sound=useRef<MarbleSound|null>(null);
 const [loud,setLoud]=useState(()=>{try{return localStorage.getItem(SOUND)!=='0';}catch{return true;}});
 const [load,setLoad]=useState<'waiting'|'ready'|'failed'>('waiting'),[tries,tryAgain]=useState(0);
 const [view,setView]=useState<View>({scene:short?'field':'title',room:0,phase:0,frozen:false,placed:0,balls:0,flying:false,cup:-1});
 const props=useRef({paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,getSfxLevel,loud,onPlayable,onTrialEnd,onScore});
 props.current={paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,getSfxLevel,loud,onPlayable,onTrialEnd,onScore};
 useEffect(()=>()=>{sound.current?.close();sound.current=null;},[scope]);
 function prime(){
  const p=props.current;if(short||p.paused||p.hostTimedOut||!p.loud||!(p.getSfxLevel?.()??1))return;
  sound.current??=new MarbleSound(scope);sound.current.prime();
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
   engine?.marble_begin(room,+short,+props.current.hostOwnsDeadline);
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
   const phase=e.marble_get(0);
   if(!short&&(k&MENU)){frozen=!frozen;inputs.current=[];return;}
   if(frozen){if(k&B)frozen=false;return;}
   if(phase===1){
    if(k&B)scene='levels';
    else if(k&A){if(room===ROOMS-1)scene='complete';else{room++;begin();}}return;
   }
   if(phase===3&&!short){if(k&A)begin();else if(k&B)scene='levels';return;}
   const outcome=e.marble_tick(k?((k&63)|128):0);
   const tickSerial=e.marble_get(7);
   if(tickSerial!==serial){serial=tickSerial;sound.current?.play(e.marble_get(6));}
   if(!outcome)return;
   if(short){
    complete=true;
    if(outcome===1){o.onPlayable?.();o.onScore?.(e.marble_get(8));}
    o.onTrialEnd?.(outcome===1);return;
   }
   if(outcome===1){
    const points=e.marble_get(8);best=Math.max(best,points);open=Math.max(open,Math.min(room+2,ROOMS));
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
   const next:View={scene,room,phase:cut?3:state?.phase??0,frozen,placed:state?.placed??0,balls:state?.balls??0,flying:!!state?.flying,cup:state?.cup??-1};
   const v=Object.values(next).join('/');if(v!==viewKey){viewKey=v;setView(next);}
   const repaint=[v,state?.entry,state?.row,state?.col,state?.serial,state?.sub,state?.y,Math.ceil((state?.ticks??0)/30),o.languageMode,o.palette,+cut,open,best].join(':');
   if(repaint!==drawKey){
    drawKey=repaint;
    const ctx=canvas.current?.getContext('2d');
    if(ctx)drawMarble(ctx,scene,state,room,open,best,o.languageMode!=='ENGLISH',o.palette,frozen,cut);
   }
   const d=root.current?.dataset;if(d){
     d.marbleScene=scene;d.marblePhase=String(next.phase);d.marbleRoom=String(room);d.marbleOpen=String(open);
     d.marblePlaced=String(next.placed);d.marbleBalls=String(next.balls);d.marbleFlying=String(+next.flying);d.marbleCup=String(next.cup);
     d.marbleEntry=String(state?.entry??-1);d.marbleRow=String(state?.row??-1);d.marbleCol=String(state?.col??-1);d.marbleTicks=String(state?.ticks??-1);d.marbleEvent=String(state?.event??0);
     d.marblePegs=state?.pegs.join('')??'';d.marbleScore=String(state?.score??0);d.marbleHostCut=String(+cut);d.marbleStep=String(state?.y??-1);
     d.marbleVia=String(state?.via??0);d.marbleStrikes=String(state?.strikes??0);d.marbleTurns=String(state?.turns??0);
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
 view.frozen?'pause':view.phase===1?short?'trialwon':'won':view.phase===3?short?'time':'retryRoom':view.flying?'flying':'act';
 const b=(k:number,name:string)=><button key={k} className={k===MENU?'arduboy-case-reset':'arduboy-control'} type="button" aria-label={name}
  data-marble-control={k} onClick={()=>enqueue(k)} disabled={load!=='ready'||paused||hostTimedOut}>{k>=A?name:undefined}</button>;
 const slots:MarbleDeviceSlots={lcd:<canvas width={128} height={64} ref={canvas} aria-label={t('lcd')}/>,
  directions:[b(UP,t('up')),b(LEFT,t('left')),b(DOWN,t('down')),b(RIGHT,t('right'))],
  actions:[b(A,'A'),b(B,'B')],menu:!embedded&&view.scene==='field'&&!view.phase?b(MENU,t('pause')):undefined,native:true,compact:embedded};
 function toggle(){const n=!loud;setLoud(n);try{localStorage.setItem(SOUND,n?'1':'0');}catch{}
  if(!n){sound.current?.close();sound.current=null;}
  else if(!short&&!paused&&!hostTimedOut){sound.current??=new MarbleSound(scope);sound.current.prime();}
 }
 return <section ref={root} className="sunbeam-marble-works arduboy-device" tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')}
  onKeyDown={key} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))inputs.current=[];}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1><button type="button" onClick={toggle} aria-pressed={loud}>{t('sfx')}</button></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(caption)}</figcaption></figure>
  <div className="marble-reader" aria-live="polite">{t(caption)}{view.scene==='field'&&(' '+view.placed+' / '+view.balls)}</div>
  {load==='failed'&&<button type="button" onClick={()=>tryAgain(x=>x+1)}>{t('retry')}</button>}
  {!embedded&&<footer>jaychugstein · <a href={SRC+'COPYING.txt'} target="_blank" rel="noreferrer">MIT</a> · <a href={SRC+'SOURCE.txt'}>{t('source')}</a> · <a href={SRC+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default SunbeamMarbleWorks;
