import {useEffect,useRef,useState,type KeyboardEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {usePocketNativeAudio} from '../nativeAudio';
import {openLantern,snapshot,type LanternCore,type Palette,type Phase} from './lanternCore';
import {drawLantern} from './lanternDraw';
import {LanternSound} from './lanternSfx';
import './lantern-bracket-lab.css';

export type LanternDeviceSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={
 embedded?:boolean;paused?:boolean;palette?:Palette;languageMode?:string;coreUrl?:string;
 hostOwnsDeadline?:boolean;hostTimedOut?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;
 onTrialEnd?:(success:boolean)=>void;onBack?:()=>void;onScore?:(score:number)=>void;
 renderDevice?:(slots:LanternDeviceSlots)=>ReactNode;
};
const LEFT=1,RIGHT=2,UP=4,DOWN=8,A=16,B=32,MENU=64,ROOMS=8;
const KEYS:Record<string,number>={ArrowLeft:LEFT,ArrowRight:RIGHT,ArrowUp:UP,ArrowDown:DOWN,a:LEFT,d:RIGHT,w:UP,s:DOWN,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const SRC=import.meta.env.BASE_URL+'arcade/lantern-bracket-lab/';
const SAVE='learning-rogue:lantern-bracket-lab:v1',SOUND='learning-rogue:lantern-bracket-lab:sfx';
type View={scene:Phase;room:number;phase:number;frozen:boolean;dark:number;cap:number;flips:number};
const strings={
 title:['放課後 ひかりのはさみ盤','Lantern Bracket Lab','ほうかご ひかりの はさみばん'],
 cover:['光ではさんで、印のあるガラスを灯そう','Bracket every marked pane between lanterns','ひかりで はさんで、しるしのある ガラスを ともそう'],
 choose:['十字キーで部屋を選んでAで始める','Choose a room, then press A','じゅうじで へやを えらび、Aで はじめる'],
 act:['十字キーで移動。Aで置く、Bで一手戻す','Move with the D-pad. A: Place; B: Undo.','じゅうじで いどう。Aで おく、Bで ひとて もどす'],
 won:['点灯！ Aで次の部屋、Bで部屋選び','Lit! A: Next; B: Rooms.','ひかった！ Aで つぎ、Bで へやえらび'],
 trialwon:['全部の印が光った！','Every mark is lit!','ぜんぶの しるしが ひかった！'],
 end:['全ての部屋が点灯した！','Every room is lit!','ぜんぶの へやが ひかった！'],
 fail:['置ける回数を使い切った。Bで戻す、Aでやり直す','No moves left. B: Undo; A: Retry.','おける かずを つかいきった。Bで もどす、Aで やりなおす'],
 shortfail:['置ける回数を使い切った','No moves left','おける かずを つかいきった'],
 time:['時間切れ','Time out','じかんぎれ'],pause:['一時停止','Paused','いちじていし'],
 loading:['部屋を読み込み中','Preparing room','へやを よみこみちゅう'],load:['部屋を読み込めなかった','Could not load room','へやを よみこめなかった'],
 retry:['再読み込み','Reload','もういちど よみこむ'],back:['戻る','Back','もどる'],sfx:['ゲームのおと','Game sound','ゲームのおと'],
 up:['上','Up','うえ'],down:['下','Down','した'],left:['左','Left','ひだり'],right:['右','Right','みぎ'],
 lcd:['はさみ盤の液晶','Lantern bracket LCD','はさみばんの えきしょう'],
 source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],
}as const;
function gamepad(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;
 const held=(i:number)=>p.buttons[i]?.pressed;
 return ((held(14)||p.axes[0]<-.5)?LEFT:0)|((held(15)||p.axes[0]>.5)?RIGHT:0)|((held(12)||p.axes[1]<-.5)?UP:0)|((held(13)||p.axes[1]>.5)?DOWN:0)
     |(held(0)?A:0)|(held(1)?B:0)|(held(9)?MENU:0);
}
export function LanternBracketLab({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,
 hostTimedOut=false,getSfxLevel,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd,scope=usePocketNativeAudio(),root=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null);
 const ready=useRef(false),inputs=useRef<number[]>([]),sound=useRef<LanternSound|null>(null);
 const [loud,setLoud]=useState(()=>{try{return localStorage.getItem(SOUND)!=='0';}catch{return true;}});
 const [load,setLoad]=useState<'waiting'|'ready'|'failed'>('waiting'),[tries,tryAgain]=useState(0);
 const [view,setView]=useState<View>({scene:short?'field':'title',room:0,phase:0,frozen:false,dark:0,cap:0,flips:0});
 const props=useRef({paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,getSfxLevel,loud,onPlayable,onTrialEnd,onScore});
 props.current={paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,getSfxLevel,loud,onPlayable,onTrialEnd,onScore};
 useEffect(()=>()=>{sound.current?.close();sound.current=null;},[scope]);
 function prime(){
  const p=props.current;if(short||p.paused||p.hostTimedOut||!p.loud||!(p.getSfxLevel?.()??1))return;
  sound.current??=new LanternSound(scope);sound.current.prime();
 }
 function enqueue(k:number){if(!ready.current||props.current.paused||props.current.hostTimedOut)return;prime();if(inputs.current.length<16)inputs.current.push(k);}
 function key(e:KeyboardEvent<HTMLElement>){
  const k=KEYS[e.key.length===1?e.key.toLowerCase():e.key];
  if(!k||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||short&&k===MENU||((e.key===' '||e.key==='Enter')&&e.target instanceof HTMLButtonElement))return;
  e.preventDefault();if(!e.repeat)enqueue(k);
 }
 useEffect(()=>{
  const abort=new AbortController();
  let engine:LanternCore|undefined,scene:Phase=short?'field':'title',room=0,open=1,best=0,frozen=false,complete=false;
  let last=0,elapsed=0,frame=0,padLock=true,oldPad=0,serial=0,drawKey='',viewKey='';
  ready.current=false;inputs.current=[];setLoad('waiting');
  const clear=()=>{inputs.current=[];last=elapsed=oldPad=0;padLock=true;sound.current?.level(0);};
  document.addEventListener('visibilitychange',clear);window.addEventListener('blur',clear);
  function begin(){
   scene='field';serial=0;frozen=false;inputs.current=[];
   engine?.lantern_begin(room,+short,+props.current.hostOwnsDeadline);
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
   const phase=e.lantern_get(0);
   if(!short&&(k&MENU)){frozen=!frozen;inputs.current=[];return;}
   if(frozen){if(k&B)frozen=false;return;}
   if(phase===1){
    if(k&B)scene='levels';
    else if(k&A){if(room===ROOMS-1)scene='complete';else{room++;begin();}}return;
   }
   if(phase===2&&!short&&(k&A)){begin();return;}
   const outcome=e.lantern_tick(k&63);
   const tickSerial=e.lantern_get(8);
   if(tickSerial!==serial){serial=tickSerial;sound.current?.play(e.lantern_get(7));}
   if(!outcome)return;
   if(short){
    complete=true;
    if(outcome===1){o.onPlayable?.();o.onScore?.(e.lantern_get(10));}
    o.onTrialEnd?.(outcome===1);return;
   }
   if(outcome===1){
    const points=e.lantern_get(10);best=Math.max(best,points);open=Math.max(open,Math.min(room+2,ROOMS));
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
   const next:View={scene,room,phase:cut?3:state?.phase??0,frozen,dark:state?.dark??0,cap:state?state.cap-state.moves:0,flips:state?.canFlip??0};
   const v=Object.values(next).join('/');if(v!==viewKey){viewKey=v;setView(next);}
   const repaint=[v,state?.cursor,state?.moves,state?.serial,state?.ticks,state?.cells.join(''),o.languageMode,o.palette,+cut,open,best].join(':');
   if(repaint!==drawKey){
    drawKey=repaint;
    const ctx=canvas.current?.getContext('2d');
    if(ctx)drawLantern(ctx,scene,state,room,open,best,o.languageMode!=='ENGLISH',o.palette,frozen,cut);
    const d=root.current?.dataset;if(d){
     d.lanternScene=scene;d.lanternPhase=String(next.phase);d.lanternRoom=String(room);d.lanternOpen=String(open);
     d.lanternDark=String(next.dark);d.lanternCursor=String(state?.cursor??-1);d.lanternMoves=String(state?.moves??0);
     d.lanternFlip=String(state?.flipped??0);d.lanternTicks=String(state?.ticks??-1);
     d.lanternScore=String(state?.score??0);d.lanternHostCut=String(+cut);
    }
   }
   frame=requestAnimationFrame(loop);
  }
  void openLantern(coreUrl??SRC+'core.wasm',abort.signal).then(c=>{
   if(abort.signal.aborted)return;engine=c;if(short)begin();else try{
    const stored=JSON.parse(localStorage.getItem(SAVE)??'{}');
    if(Number.isInteger(stored.open)&&stored.open>=1&&stored.open<=ROOMS)open=stored.open;
    if(Number.isInteger(stored.best)&&stored.best>=0&&stored.best<=630)best=stored.best;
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
 view.frozen?'pause':view.phase===1?short?'trialwon':'won':view.phase===2?short?'shortfail':'fail':view.phase===3?'time':'act';
 const b=(k:number,name:string)=><button key={k} className={k===MENU?'arduboy-case-reset':'arduboy-control'} type="button" aria-label={name}
  data-lantern-control={k} onClick={()=>enqueue(k)} disabled={load!=='ready'||paused||hostTimedOut}>{k>=A?name:undefined}</button>;
 const slots:LanternDeviceSlots={lcd:<canvas width={128} height={64} ref={canvas} aria-label={t('lcd')}/>,
  directions:[b(UP,t('up')),b(LEFT,t('left')),b(DOWN,t('down')),b(RIGHT,t('right'))],
  actions:[b(A,'A'),b(B,'B')],menu:!embedded&&view.scene==='field'&&!view.phase?b(MENU,t('pause')):undefined,native:true,compact:embedded};
 function toggle(){const n=!loud;setLoud(n);try{localStorage.setItem(SOUND,n?'1':'0');}catch{}
  if(!n){sound.current?.close();sound.current=null;}
  else if(!short&&!paused&&!hostTimedOut){sound.current??=new LanternSound(scope);sound.current.prime();}
 }
 return <section ref={root} className="lantern-bracket-lab arduboy-device" tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')}
  onKeyDown={key} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))inputs.current=[];}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1><button type="button" onClick={toggle} aria-pressed={loud}>{t('sfx')}</button></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(caption)}</figcaption></figure>
  <div className="lantern-reader" aria-live="polite">{t(caption)}{view.scene==='field'&&(' '+view.dark+' / '+view.cap+' / '+view.flips)}</div>
  {load==='failed'&&<button type="button" onClick={()=>tryAgain(x=>x+1)}>{t('retry')}</button>}
  {!embedded&&<footer>OBONO · <a href={SRC+'COPYING.txt'} target="_blank" rel="noreferrer">MIT</a> · <a href={SRC+'SOURCE.txt'}>{t('source')}</a> · <a href={SRC+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default LanternBracketLab;
