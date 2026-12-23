import {useEffect,useRef,useState,type KeyboardEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {nativeDestination,usePocketNativeAudio} from '../nativeAudio';
import {fields,paintArtSupplyLot,type LotCore,type LotPalette,type LotScreen} from './lotDraw';
import './art-supply-lot.css';

export type ArtSupplyLotDeviceSlots={lcd:ReactNode;directions:readonly [ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:LotPalette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(s:ArtSupplyLotDeviceSlots)=>ReactNode;};
const L=1,R=2,U=4,D=8,A=16,B=32,M=64;
const keys:Record<string,number>={a:L,d:R,w:U,s:D,ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,z:A,x:B,Enter:A,' ':A,p:M};
const asset=import.meta.env.BASE_URL+'arcade/art-supply-lot/';
const saveKey='learning-rogue:art-supply-lot:v1', muteKey=saveKey+':mute';
const txt={
 title:['図工便の予算ロット','Art Supply Lot','ずこうびんの よさんロット'],
 goal:['注文どおりに材料を詰めよう。','Pack the exact materials!','ちゅうもんどおりに ざいりょうを つめよう。'],
 help:['上下で材料、左右で束（個数／トークン）を選ぶ。Aで入れ、Bで戻す。そろえたら「けってい」でA。','Up/Down selects a material. Left/Right picks a pack (units/tokens). A adds it, B returns it. Press A on Seal to submit.','じょうげで ざいりょう、さゆうで たば（こすう／トークン）。Aで いれる、Bで もどす。そろえたら「けってい」で A。'],
 route:['左右で開放済みの注文を選び、Aで始める。','Choose an unlocked order with Left/Right, and press A.','さゆうで ちゅうもんを えらび、Aで はじめる。'],
 start:['Aで注文一覧へ。','Press A for the order list.','Aで ちゅうもんを みる。'],
 success:['注文どおりに詰められた！','The order is packed!','ちゅうもんどおりに つめられた！'],
 done:['全9件の注文を達成！','All nine orders completed!','9つの ちゅうもんを クリア！'],
 next:['Aで次の注文、Bで一覧へ。','A: Next order. B: Orders.','Aで つぎの ちゅうもん、Bで いちらん。'],
 bad:['3回、違う内容で箱を閉じた。','Three incorrect seals.','3かい、ちがう はこを とじた。'],
 time:['時間切れ。','Time over.','じかんぎれ。'],
 retry:['Aでもう一度、Bで一覧へ。','A: Retry. B: Orders.','Aで もういちど、Bで いちらん。'],
 pause:['一時停止中。メニューでもどる。','Paused. Press Menu to resume.','おやすみちゅう。メニューで もどる。'],
 loading:['図工便を準備中…','Preparing the order bench…','ずこうびんの じゅんびちゅう…'],
 error:['図工便を読み込めませんでした。','The order bench could not load.','ずこうびんを よみこめませんでした。'],
 reload:['再読み込み','Reload','もういちど よみこむ'],
 back:['戻る','Back','もどる'],
 sound:['ゲームのおと','Game sounds','ゲームのおと'],
 menu:['メニュー','Menu','メニュー'],
 up:['上','Up','うえ'],left:['左','Left','ひだり'],down:['下','Down','した'],right:['右','Right','みぎ'],
 add:['A：入れる','A: Add / confirm','A：いれる'],remove:['B：戻す','B: Return','B：もどす'],
 source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],
} as const;
type Save={unlocked:number;scores:number[];complete:number};
function loadSave():Save{
 const init={unlocked:1,scores:Array(9).fill(0) as number[],complete:0};
 try{
  const v=JSON.parse(localStorage.getItem(saveKey)??'null'),open=v?.open??v?.unlocked;
  if(!Number.isInteger(open)||open<1||open>9||!Array.isArray(v?.scores))return init;
  return {unlocked:open,complete:Number.isInteger(v.complete)?v.complete&511:0,scores:init.scores.map((_,i)=>Number.isInteger(v.scores[i])&&v.scores[i]>0?Math.min(5000,v.scores[i]):0)};
 }catch{return init;}
}
const caseText=(scene:LotScreen,v:number[])=>scene==='title'?'start':scene==='route'?'route':v[fields.phase]===1?'success':v[fields.phase]===2?'time':v[fields.phase]===3?'bad':v[fields.paused]?'pause':'help';
const gamepad=()=>{
 const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);
 if(!p)return 0;
 const h=(n:number)=>p.buttons[n]?.pressed;
 return ((h(14)||(p.axes[0]??0)<-.55)?L:0)|((h(15)||(p.axes[0]??0)>.55)?R:0)|((h(12)||(p.axes[1]??0)<-.55)?U:0)|((h(13)||(p.axes[1]??0)>.55)?D:0)|(h(0)?A:0)|(h(1)?B:0)|(h(9)?M:0);
};
export function ArtSupplyLot({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,hostTimedOut=false,untimedTrial=false,getSfxLevel,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd,scope=usePocketNativeAudio();
 const root=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null);
 const queue=useRef<number[]>([]),audio=useRef<AudioContext|null>(null),effectGain=useRef<GainNode|null>(null);
 const [save,S]=useState(loadSave),[loud,setLoud]=useState(()=>{try{return localStorage.getItem(muteKey)!=='on';}catch{return true;}});
 const sref=useRef(save);sref.current=save;
 const [attempt,retry]=useState(0),[status,mark]=useState<'wait'|'ok'|'error'>('wait');
 const [view,setView]=useState<{scene:LotScreen;stage:number;v:number[]}>({scene:short?'board':'title',stage:short?0:1,v:Array(25).fill(0)});
 const cfg=useRef({paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,untimedTrial,loud,scope,getSfxLevel,onPlayable,onTrialEnd,onScore});
 cfg.current={paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,untimedTrial,loud,scope,getSfxLevel,onPlayable,onTrialEnd,onScore};
 function usable(){const c=cfg.current;return status==='ok'&&!c.paused&&!c.hostTimedOut;}
 function allowedAudio(){const c=cfg.current;return !c.paused&&!c.hostTimedOut&&c.loud&&(!c.scope||c.scope.canPlayEffects())&&(c.getSfxLevel?.()??1)>0;}
 function unlockAudio(){
  if(!allowedAudio())return;
  const C=window.AudioContext??(window as typeof window&{webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
  if(!C)return;
  try{
   audio.current??=new C();
   if(!effectGain.current){effectGain.current=audio.current.createGain();effectGain.current.connect(nativeDestination(cfg.current.scope,audio.current));}
   effectGain.current.gain.value=1;
   if(audio.current.state==='suspended')void audio.current.resume().catch(()=>undefined);
  }catch{/* audio optional */}
 }
 function enqueue(k:number){if(!usable())return;unlockAudio();if(queue.current.length<12)queue.current.push(k);}
 function key(e:KeyboardEvent<HTMLElement>){
  if(e.target!==e.currentTarget&&(e.target as HTMLElement).tagName==='BUTTON'&&(e.key===' '||e.key==='Enter'))return;
  const k=keys[e.key.length===1?e.key.toLowerCase():e.key];if(!k||e.altKey||e.ctrlKey||e.metaKey)return;
  e.preventDefault();if(!e.repeat)enqueue(k);
 }
 useEffect(()=>{if(effectGain.current)effectGain.current.gain.value=loud&&!paused&&!hostTimedOut?1:0;},[loud,paused,hostTimedOut]);
 useEffect(()=>()=>{effectGain.current?.disconnect();effectGain.current=null;void audio.current?.close().catch(()=>undefined);audio.current=null;},[]);
 useEffect(()=>{
  const ctrl=new AbortController();let alive=true,frame=0;
  mark('wait');queue.current.length=0;
  void(async()=>{
   try{
    const response=await fetch(coreUrl??asset+'core.wasm',{signal:ctrl.signal});
    if(!response.ok||Number(response.headers.get('content-length')??0)>128000)throw new Error('Lot core missing or too large');
    const raw=await response.arrayBuffer();
    if(raw.byteLength>128000)throw new Error('Lot core exceeds cabinet limit');
    const {instance}=await WebAssembly.instantiate(raw);
    if(!alive)return;
    const core=instance.exports as unknown as LotCore;
    if(!['lot_begin','lot_tick','lot_get','lot_timeout'].every(k=>typeof instance.exports[k]==='function'))throw new Error('Lot core ABI');
    let scene:LotScreen=short?'board':'title',chosen=short?0:1,painted=false,notified=false,previousPad=0,last=0,elapsed=0,stamp=0,signature='',lifecycleCut=false,cue=0,visualUntil=0;
    function begin(){
     const c=cfg.current;
     core.lot_begin(chosen,short&&!c.untimedTrial&&!c.hostOwnsDeadline?26*30:0);
     notified=false;lifecycleCut=false;scene='board';elapsed=0;cue=0;visualUntil=0;
    }
    if(short)begin();else core.lot_begin(1,0);
    function sfx(code:number){
     const ctx=audio.current,c=cfg.current,out=effectGain.current;
     if(!ctx||!out||ctx.state!=='running'||!allowedAudio())return;
     const f=[0,540,370,154,650,215,107,280,420][code];if(!f)return;
     const level=c.scope?1:Math.min(1,c.getSfxLevel?.()??1);
     const play=(pitch:number,delta:number)=>{
      const o=ctx.createOscillator(),g=ctx.createGain(),now=ctx.currentTime+delta;
      o.type=code>=3&&code<=6&&code!==4?'triangle':'square';
      o.frequency.value=pitch;g.gain.setValueAtTime(.045*level,now);g.gain.exponentialRampToValueAtTime(.0001,now+.075);
      o.connect(g).connect(out);o.start(now);o.stop(now+.082);
      o.onended=()=>{o.disconnect();g.disconnect();};
     };
     play(f,0);if(code===4){play(820,.085);play(1050,.17);}
    }
    function tick(button:number){
     if(scene==='title'){if(button&A)scene='route';return;}
     if(scene==='route'){
      if(button&(L|U))chosen=Math.max(1,chosen-1);
      if(button&(R|D))chosen=Math.min(sref.current.unlocked,chosen+1);
      if(button&B)scene='title';
      if(button&A)begin();
      return;
     }
     const previous=core.lot_get(fields.phase);
     if(previous){
      if(short)return;
      if(button&B){scene='route';return;}
      if(button&A){if(previous===1)chosen=chosen<9?chosen+1:1;begin();}
      return;
     }
     const current=core.lot_tick(short&&cfg.current.hostOwnsDeadline?button&~M:button);
     if(current){cue=current;visualUntil=core.lot_get(fields.age)+Math.round(.62*30);sfx(current);}
    }
    function finish(v:number[]){
     const phase=v[fields.phase];
     if(notified||!phase)return;
     notified=true;
     if(phase===1){
      cfg.current.onScore?.(v[fields.score]);
      if(!short&&!lifecycleCut){
       const old=sref.current,i=chosen-1,next={unlocked:Math.max(old.unlocked,Math.min(9,chosen+1)),complete:old.complete|(1<<i),scores:old.scores.map((score,k)=>k===i?Math.max(score,v[fields.score]):score)};
       sref.current=next;S(next);
       try{localStorage.setItem(saveKey,JSON.stringify({open:next.unlocked,best:Math.max(...next.scores),...next}));}catch{/* optional storage */}
      }
     }
     if(short&&!lifecycleCut)cfg.current.onTrialEnd?.(phase===1);
    }
    function render(t:number){
     if(!alive)return;
     const c=cfg.current,elapsedFrame=last?Math.min(100,t-last):0;last=t;
     if(c.hostTimedOut&&!lifecycleCut&&scene==='board'&&!core.lot_get(fields.phase)){
      queue.current.length=0;lifecycleCut=true;core.lot_timeout();
     }
     if(!c.paused&&!lifecycleCut&&!document.hidden){
      elapsed+=elapsedFrame;
      const pad=gamepad(),edge=pad&~previousPad;previousPad=pad;
      if(edge&&queue.current.length<12){unlockAudio();queue.current.push(edge);}
      while(elapsed>=1000/30){elapsed-=1000/30;tick(queue.current.shift()??0);}
     }else{queue.current.length=0;previousPad=gamepad();elapsed=0;}
     const v=Array.from({length:25},(_,i)=>core.lot_get(i));
     finish(v);
     const en=c.languageMode==='ENGLISH',viewSignature=[scene,chosen,c.palette,en,+c.paused,+c.hostTimedOut,Math.ceil(v[8]/30),v[0],v[2],v[3],v[4],v[5],v[7],v[10],v[12],v.slice(13,25),cue,v[9]<visualUntil].join('/');
     const ctx=canvas.current?.getContext('2d');
     if(root.current){root.current.dataset.lotAge=String(v[9]);root.current.dataset.lotTicks=String(v[8]);root.current.dataset.lotCut=String(+lifecycleCut);}
     if(ctx&&(viewSignature!==signature||!stamp)){
      signature=viewSignature;stamp=t||1;
      paintArtSupplyLot(ctx,{screen:scene,stage:chosen,best:sref.current.scores[chosen-1]??0,en,palette:c.palette,core,cueAt:visualUntil,cue});
      setView({scene,stage:chosen,v});
      if(!painted){painted=true;mark('ok');c.onPlayable?.();focusPocketCabinet(root.current);}
     }
     frame=requestAnimationFrame(render);
    }
    frame=requestAnimationFrame(render);
   }catch{if(alive)mark('error');}
  })();
  return()=>{alive=false;ctrl.abort();cancelAnimationFrame(frame);queue.current.length=0;};
  // Lifecycle is keyed to the binary, attempt and trial type. Other props are read through cfg.
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[coreUrl,attempt,short]);
 const language=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0;
 const t=(k:keyof typeof txt)=>txt[k][language];
 const active=status==='ok';
 const controls=(k:number,label:keyof typeof txt,c:string)=><button type="button" key={k} className={k===M?'arduboy-case-reset':'arduboy-control'} disabled={!active} data-lot-control={k} aria-label={t(label)}
  onClick={()=>{root.current?.focus({preventScroll:true});enqueue(k);}}>{c}</button>;
 const slots:ArtSupplyLotDeviceSlots={lcd:<canvas ref={canvas} width={128} height={64} aria-label={t('title')}/>,directions:[controls(U,'up','▲'),controls(L,'left','◀'),controls(D,'down','▼'),controls(R,'right','▶')],actions:<>{controls(B,'remove','B')}{controls(A,'add','A')}</>,menu:short&&hostOwnsDeadline?undefined:controls(M,'menu','MENU'),native:true,compact:short};
 const v=view.v,ending=v[fields.phase],state=caseText(view.scene,v);
 return <section className="art-supply-lot arduboy-device" ref={root} tabIndex={0} onKeyDown={key} lang={language===1?'en':'ja'} aria-label={t('title')}
  data-lot-scene={active?view.scene:undefined} data-lot-stage={view.stage} data-lot-phase={ending} data-lot-mistakes={v[7]} data-lot-boxes={v[5]} data-lot-paused={v[10]} data-lot-units={v.slice(13,16).join(',')} data-lot-unlocked={save.unlocked} data-lot-open={save.unlocked} data-lot-score={v[fields.score]}
  data-lot-row={v[fields.row]} data-lot-option={v[fields.opt]} data-lot-tokens={v[fields.tokens]}
  data-lot-goal={v.slice(16,19).join(',')} data-lot-untimed={short&&untimedTrial?'1':'0'}>
  {!embedded&&<header><h1>{t('title')}</h1>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}</header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}
   <figcaption aria-live="polite">
    {status==='wait'?t('loading'):status==='error'?<>{t('error')} <button type="button" onClick={()=>retry(x=>x+1)}>{t('reload')}</button></>:t(!short&&ending===1&&save.complete===511?'done':state)}
    {!short&&active&&view.scene==='board'&&!!ending&&' '+t(ending===1?'next':'retry')}
   </figcaption>
  </figure>
  {!embedded&&<footer>
   <button type="button" aria-pressed={loud} onClick={()=>{const next=!loud;if(!next&&effectGain.current)effectGain.current.gain.value=0;setLoud(next);try{localStorage.setItem(muteKey,next?'off':'on');}catch{/* optional */}}}>{t('sound')}</button>
   <span>Benjamin Martin · Arduboy Stonk Simulator</span>
   <a href={asset+'COPYING.txt'} target="_blank" rel="noreferrer">MIT</a>
   <a href={asset+'SOURCE.txt'} target="_blank" rel="noreferrer">{t('source')}</a>
   <a href={asset+'BUILD.txt'} target="_blank" rel="noreferrer">{t('build')}</a>
  </footer>}
 </section>;
}
export default ArtSupplyLot;
export const artSupplyLotGoal={ja:txt.goal[0],en:txt.goal[1],hiragana:txt.goal[2]} as const;
