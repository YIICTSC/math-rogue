import {useEffect,useRef,useState,type KeyboardEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {usePocketNativeAudio} from '../nativeAudio';
import {boot,snapshot,type Engine,type Palette,type Scene} from './glazeCore';
import {drawGlaze} from './glazeDraw';
import {GlazeSound} from './glazeSound';
import './glaze-stamp-guild.css';

export type GlazeDeviceSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={
 embedded?:boolean;paused?:boolean;palette?:Palette;languageMode?:string;coreUrl?:string;
 hostOwnsDeadline?:boolean;hostTimedOut?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;
 onTrialEnd?:(success:boolean)=>void;onBack?:()=>void;onScore?:(score:number)=>void;
 renderDevice?:(slots:GlazeDeviceSlots)=>ReactNode;
};
const LEFT=1,RIGHT=2,UP=4,DOWN=8,A=16,B=32,MENU=64,ROOMS=8;
const KEYS:Record<string,number>={ArrowLeft:LEFT,ArrowRight:RIGHT,ArrowUp:UP,ArrowDown:DOWN,a:LEFT,d:RIGHT,w:UP,s:DOWN,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const SRC=import.meta.env.BASE_URL+'arcade/glaze-stamp-guild/';
const SAVE='learning-rogue:glaze-stamp-guild:v1',SOUND='learning-rogue:glaze-stamp-guild:sfx';
type View={scene:Scene;room:number;phase:number;frozen:boolean;stamps:number;pos:number;moves:number;guide:boolean;armed:boolean};
const strings={
 title:['いろつやの三連工房','Glaze Stamp Guild','いろつやの さんれんこうぼう'],
 cover:['色と形をそろえ、印を焼きつけよう。焼いたタイルは動かせないよ。','Line up matching pieces on the marked stamp. Fired pieces stay locked.','おなじかたちを ならべて、しるしを やこう。やいた かけらは うごかないよ'],
 choose:['十字キーで絵柄を選び、Aで始める','Choose a mural with the D-pad, then press A.','じゅうじキーで えがらを えらび、Aで はじめる'],
 act:['Bで選び、十字キーで隣と交換。印の場所・向き・形をそろえる。Aで見本','B select; D-pad swaps an adjacent piece. Match the marked place, direction, and shape. A: stencil.','Bで えらび、じゅうじキーで こうかん。しるしの ばしょ・むき・かたちを あわせる。Aで みほん'],
 armed:['十字キーで交換する。Bで取り消す','D-pad to swap. B to cancel.','じゅうじキーで こうかん。Bで けす'],
 guide:['見本を表示中。AかBで閉じる','Stencil preview. A or B: close.','みほんを ひょうじちゅう。Aか Bで とじる'],
 won:['絵付け完了！ Aで次、Bで絵柄選び','Mural complete! A: next. B: murals.','やけた！ Aで つぎ、Bで えがらえらび'],
 trialwon:['印が焼けた！','Stamps fired!','しるしが やけた！'],
 end:['全8枚の絵付けが完了！','All eight murals fired!','はちまいの えつけが できた！'],
 time:['ここまで','Firing ended','ここまで'],retryRoom:['ここまで。Aでやり直す、Bで絵柄選び','Firing ended. A: retry. B: murals.','ここまで。Aで やりなおす、Bで えがらえらび'],
 pause:['一時停止','Paused','いちじていし'],loading:['絵柄を読み込み中','Preparing murals','えがらを よみこみちゅう'],load:['絵柄を読み込めなかった','Could not load the murals','えがらを よみこめなかった'],
 retry:['再読み込み','Reload','もういちど よみこむ'],back:['戻る','Back','もどる'],sfx:['ゲームのおと','Game sound','ゲームのおと'],
 up:['上','Up','うえ'],down:['下','Down','した'],left:['左','Left','ひだり'],right:['右','Right','みぎ'],
 lcd:['絵付け工房の液晶','Glaze guild LCD','えつけこうぼうの えきしょう'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],
}as const;
function gamepad(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;
 const held=(i:number)=>p.buttons[i]?.pressed;
 return ((held(14)||p.axes[0]<-.5)?LEFT:0)|((held(15)||p.axes[0]>.5)?RIGHT:0)|((held(12)||p.axes[1]<-.5)?UP:0)|((held(13)||p.axes[1]>.5)?DOWN:0)
     |(held(0)?A:0)|(held(1)?B:0)|(held(9)?MENU:0);
}
export function GlazeStampGuild({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,
 hostTimedOut=false,getSfxLevel,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd,scope=usePocketNativeAudio(),root=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null);
 const ready=useRef(false),inputs=useRef<number[]>([]),sound=useRef<GlazeSound|null>(null);
 const [loud,setLoud]=useState(()=>{try{return localStorage.getItem(SOUND)!=='0';}catch{return true;}});
 const [load,setLoad]=useState<'waiting'|'ready'|'failed'>('waiting'),[tries,tryAgain]=useState(0);
 const [view,setView]=useState<View>({scene:short?'field':'title',room:0,phase:0,frozen:false,stamps:0,pos:0,moves:0,guide:false,armed:false});
 const props=useRef({paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,getSfxLevel,loud,onPlayable,onTrialEnd,onScore});
 props.current={paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,getSfxLevel,loud,onPlayable,onTrialEnd,onScore};
 useEffect(()=>()=>{sound.current?.close();sound.current=null;},[scope]);
 function prime(){
  const p=props.current;if(short||p.paused||p.hostTimedOut||!p.loud||!(p.getSfxLevel?.()??1))return;
  sound.current??=new GlazeSound(scope);sound.current.prime();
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
   engine?.glaze_begin(room,+short,+props.current.hostOwnsDeadline);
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
   const phase=e.glaze_get(0);
   if(!short&&(k&MENU)){frozen=!frozen;inputs.current=[];return;}
   if(frozen){if(k&B)frozen=false;return;}
   if(phase===1){
    if(k&B)scene='levels';
    else if(k&A){if(room===ROOMS-1)scene='complete';else{room++;begin();}}return;
   }
   if(phase===3&&!short){if(k&A)begin();else if(k&B)scene='levels';return;}
   const outcome=e.glaze_tick(k?((k&63)|128):0);
   const tickSerial=e.glaze_get(7);
   if(tickSerial!==serial){serial=tickSerial;sound.current?.play(e.glaze_get(6));}
   if(!outcome)return;
   if(short){
    complete=true;
    if(outcome===1){o.onPlayable?.();o.onScore?.(e.glaze_get(8));}
    o.onTrialEnd?.(outcome===1);return;
   }
   if(outcome===1){
    const points=e.glaze_get(8);best=Math.max(best,points);open=Math.max(open,Math.min(room+2,ROOMS));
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
   const next:View={scene,room,phase:cut?3:state?.phase??0,frozen,stamps:state?.stamps??0,pos:state?.pos??-1,moves:state?.moves??0,guide:!!state?.guide,armed:!!state?.armed};
   const v=Object.values(next).join('/');if(v!==viewKey){viewKey=v;setView(next);}
   const repaint=[v,state?.serial,Math.ceil((state?.ticks??0)/30),o.languageMode,o.palette,+cut,open,best].join(':');
   if(repaint!==drawKey){
    drawKey=repaint;
    const ctx=canvas.current?.getContext('2d');
    if(ctx)drawGlaze(ctx,scene,state,room,open,best,o.languageMode!=='ENGLISH',o.palette,frozen,cut);
   }
   const d=root.current?.dataset;if(d){
     d.glazeScene=scene;d.glazePhase=String(next.phase);d.glazeRoom=String(room);d.glazeOpen=String(open);
     d.glazePos=String(next.pos);d.glazeStamps=String(next.stamps);d.glazeMoves=String(next.moves);d.glazeGuide=String(+next.guide);d.glazeArmed=String(+next.armed);
     d.glazeLocks=String(state?.locks??0);d.glazeGlints=String(state?.glints??0);d.glazeTicks=String(state?.ticks??-1);d.glazeEvent=String(state?.event??0);
     d.glazeBoard=state?.ink.join('')??'';d.glazeScore=String(state?.score??0);d.glazeHostCut=String(+cut); d.glazeRecent=String(state?.recent??0);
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
 view.frozen?'pause':view.phase===1?short?'trialwon':'won':view.phase===3?short?'time':'retryRoom':view.guide?'guide':view.armed?'armed':'act';
 const b=(k:number,name:string)=><button key={k} className={k===MENU?'arduboy-case-reset':'arduboy-control'} type="button" aria-label={name}
  data-glaze-control={k} onClick={()=>enqueue(k)} disabled={load!=='ready'||paused||hostTimedOut}>{k>=A?name:undefined}</button>;
 const slots:GlazeDeviceSlots={lcd:<canvas width={128} height={64} ref={canvas} aria-label={t('lcd')}/>,
  directions:[b(UP,t('up')),b(LEFT,t('left')),b(DOWN,t('down')),b(RIGHT,t('right'))],
  actions:[b(A,'A'),b(B,'B')],menu:!embedded&&view.scene==='field'&&!view.phase?b(MENU,t('pause')):undefined,native:true,compact:embedded};
 function toggle(){const n=!loud;setLoud(n);try{localStorage.setItem(SOUND,n?'1':'0');}catch{}
  if(!n){sound.current?.close();sound.current=null;}
  else if(!short&&!paused&&!hostTimedOut){sound.current??=new GlazeSound(scope);sound.current.prime();}
 }
 return <section ref={root} className="glaze-stamp-guild arduboy-device" tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')}
  onKeyDown={key} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))inputs.current=[];}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h1>{t('title')}</h1><button type="button" onClick={toggle} aria-pressed={loud}>{t('sfx')}</button></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(caption)}</figcaption></figure>
  <div className="glaze-reader" aria-live="polite">{t(caption)}{view.scene==='field'&&(' '+view.stamps+' / '+view.moves)}</div>
  {load==='failed'&&<button type="button" onClick={()=>tryAgain(x=>x+1)}>{t('retry')}</button>}
  {!embedded&&<footer>TEAM a.r.g. · <a href={SRC+'COPYING.txt'} target="_blank" rel="noreferrer">MIT</a> · <a href={SRC+'SOURCE.txt'}>{t('source')}</a> · <a href={SRC+'BUILD.txt'}>{t('build')}</a></footer>}
 </section>;
}
export default GlazeStampGuild;
