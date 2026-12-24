import {useEffect,useRef,useState,type ReactNode,type PointerEvent as Touch} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {loadSeedCore,readSeed,scalarFields,type SeedCore,type SeedView} from './seedCore';
import {drawSeed,words,type Palette,type Locale} from './seedDraw';
import './seed-train-observatory.css';
export type SeedDeviceSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:Palette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;trialVariant?:number;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(v:number)=>void;renderDevice?:(slots:SeedDeviceSlots)=>ReactNode};
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,' ':A,Enter:A,x:B,Escape:MENU};
const assets=import.meta.env.BASE_URL+'arcade/seed-train-observatory/',saveKey='learning-rogue:seed-train-observatory:v1';
const copy={
 title:['ミリピード 種子列の観測所','Millipe: Seed-Train Observatory','ミリピード しゅしれつの かんそくじょ'],
 menu:['左右で観測波を選び、Aで開始、Bで戻る。','Left/right: choose a wave. A enters; B returns.','さゆうで なみを えらぶ。Aで はじめる、Bで もどる。'],
 guide:['上下で左の観測器を移動、A長押しで光を送る。種を回収すると鉢になり、中間の回収で後ろの列が独立する。左端到達で耐久減、全種回収でクリア。','Up/down moves the left collector. Hold A to send light; each recovered seed leaves a pot and a middle recovery splits the train. Left arrivals cost durability; recover every seed.','じょうげで ひだりの かんそくき、Aながおしで ひかりを おくる。たねは はちに なり、まんなかで れつが わかれる。ぜんぶ あつめよう。'],
 trial:['上下で移動、Aで光パルス。種子列を分けながらすべての種を回収しよう。左端に到達されると耐久が減る。','Up/down moves, A sends light. Split the seed train and recover every seed; arrivals at the left cost durability.','じょうげで いどう、Aで ひかり。れつを わけて たねを ぜんぶ あつめよう。ひだりに こられると たいきゅうが へる。'],
 win:['全種回収！ Aで次の観測波へ。Bで一覧へ。','Every seed recovered! A: next wave; B: wave list.','たね ぜんぶ！ Aで つぎの なみ。Bで いちらん。'],
 all:['8波すべて回収完了！','All eight waves recovered!','8なみ ぜんぶ あつめた！'],
 fail:['耐久切れ。Aで再挑戦、Bで一覧。','Durability exhausted. A retries; B returns.','たいきゅう 0。Aで もういちど、Bで いちらん。'],
 timeout:['時間切れ。','Time over.','じかんぎれ。'],
 pause:['一時停止。MENUかAで再開。','Paused. MENU or A resumes.','おやすみ。MENUか Aで さいかい。'],
 wait:['種の観測器を準備中','Preparing the seed collector','たねの かんそくき じゅんびちゅう'],error:['観測所を読み込めませんでした','Could not load the observatory','かんそくじょを よみこめない'],retry:['再読み込み','Reload','もういちど よみこむ'],
 back:['戻る','Back','もどる'],left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],
 lcd:['種子列観測所の液晶','Seed Train Observatory LCD','たねの かんそくじょの えきしょう'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],license:['由来のライセンス','Upstream license record','もとの ライセンス']
} as const;
type Save={open:number;best:number[]};
type Hud={scene:'menu'|'field';pause:boolean;status:number;stage:number;reason:number;reader:string};
function readSave():Save{
 try{const s=JSON.parse(localStorage.getItem(saveKey)??'{}');return {open:Number.isSafeInteger(s.open)?Math.max(1,Math.min(s.open,8)):1,best:Array.from({length:8},(_,i)=>Number.isSafeInteger(s.best?.[i])?Math.max(0,Math.min(1440,s.best[i])):0)}}
 catch{return {open:1,best:Array(8).fill(0)}}
}
function pad(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;const b=(n:number)=>p.buttons[n]?.pressed;
 return ((b(14)||(p.axes[0]??0)<-.55)?L:0)|((b(15)||(p.axes[0]??0)>.55)?R:0)|((b(12)||(p.axes[1]??0)<-.55)?U:0)|((b(13)||(p.axes[1]??0)>.55)?D:0)|(b(0)?A:0)|(b(1)?B:0)|(b(9)?MENU:0);
}
export function SeedTrainObservatory({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostTimedOut=false,untimedTrial=false,trialVariant=0,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const trial=embedded&&!!onTrialEnd,locale:Locale=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(k:keyof typeof copy)=>copy[k][locale];
 const root=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null);
 const input=useRef({keys:new Map<string,number>(),touch:new Map<number,number>(),queued:0,action:(_bit:number)=>{}});
 const [load,setLoad]=useState<'wait'|'ok'|'error'>('wait'),[reload,setReload]=useState(0);
 const [hud,setHud]=useState<Hud>({scene:trial?'field':'menu',pause:false,status:0,stage:0,reason:0,reader:''});
 const live=useRef({paused,palette,locale,hostTimedOut,untimedTrial,onPlayable,onTrialEnd,onBack,onScore});
 live.current={paused,palette,locale,hostTimedOut,untimedTrial,onPlayable,onTrialEnd,onBack,onScore};
 useEffect(()=>{
  const abort=new AbortController(),ctl=input.current;ctl.keys.clear();ctl.touch.clear();ctl.queued=0;
  let core:SeedCore|undefined,save=readSave(),scene:Hud['scene']=trial?'field':'menu',idx=0,pause=false,status=0,reason=0,terminal=false,qualified=false,oldCollected=0,renderKey='';
  let raf=0,prior=0,acc=0,lastPad=0,ignorePad=false,blockedBefore=false;
  const blocked=()=>live.current.paused||(live.current.hostTimedOut&&!live.current.untimedTrial)||document.hidden;
  const persist=()=>{if(!trial)try{localStorage.setItem(saveKey,JSON.stringify(save))}catch{}};
  function clear(){ctl.queued=0;ctl.keys.clear();ctl.touch.clear();ignorePad=true;acc=0;}
  function publish(v?:SeedView){
   const w=words[live.current.locale],n=(k:number)=>v?.values[k]??0;
   const reader=v?w.remain+' '+n(5)+'/'+n(4)+' · '+w.split+' '+n(12)+' · '+w.best+' '+n(9)+' · '+n(8):'';
   const h={scene,pause,status,stage:idx,reason,reader},k=[...Object.values(h),live.current.locale,save.open,save.best[idx]].join('|');if(k!==renderKey){renderKey=k;setHud(h);}
  }
  function begin(){
   if(!core)return;core.seed_begin(Number(trial),trial?trialVariant&1:idx);scene='field';pause=terminal=qualified=false;status=reason=oldCollected=0;clear();publish(readSeed(core));
  }
  function action(bit:number){
   if(!core||blocked())return;
   if(scene==='menu'){
    if(bit===L||bit===U)idx=(idx+7)%8;if(bit===R||bit===D)idx=(idx+1)%8;
    if(bit===B||bit===MENU){live.current.onBack?.();return;}
    if(bit===A&&idx<save.open)begin();publish();return;
   }
   if(trial){ctl.queued|=bit&(U|D|A);return;}
   if(status){
    if(bit===B||bit===MENU){scene='menu';clear();publish();}
    else if(bit===A){if(status===1)idx=Math.min(7,idx+1);begin();}return;
   }
   if(bit===MENU){pause=!pause;clear();publish(readSeed(core));return;}
   if(pause){if(bit===A){pause=false;clear();publish(readSeed(core));}return;}
   ctl.queued|=bit&(U|D|A);
  }
  ctl.action=action;
  function tick(mask:number){
   if(!core||status)return;
   const o=live.current;status=core.seed_tick(mask&(U|D|A),0);const v=readSeed(core),n=(k:number)=>v.values[k];reason=n(19);
   if(trial&&!qualified&&n(3)){qualified=true;o.onPlayable?.();}
   if(n(6)!==oldCollected){oldCollected=n(6);if(!trial){save.best[idx]=Math.max(save.best[idx],n(9));persist();o.onScore?.(n(9));}}
   if(status&&!terminal){
    terminal=true;
    if(trial){if(!qualified){qualified=true;o.onPlayable?.();}if(status===1)o.onScore?.(n(9));o.onTrialEnd?.(status===1);}
    else{save.best[idx]=Math.max(save.best[idx],n(9));if(status===1)save.open=Math.max(save.open,Math.min(8,idx+2));persist();}
   }
   publish(v);
  }
  function loop(now:number){
   raf=requestAnimationFrame(loop);if(!core)return;
   const dt=prior?Math.min(100,Math.max(0,now-prior)):0;prior=now;
   const o=live.current,stop=blocked(),raw=pad();if(ignorePad&&!raw)ignorePad=false;
   const p=ignorePad?0:raw,edge=p&~lastPad;lastPad=p;
   if(stop&&!blockedBefore)clear();blockedBefore=stop;
   if(!stop)for(const bit of [L,R,U,D,A,B,MENU])if(edge&bit)action(bit);
   if(trial&&o.hostTimedOut&&!o.untimedTrial&&scene==='field'&&!status){
    status=core.seed_tick(0,1);reason=core.seed_get(19);terminal=true;publish(readSeed(core));
   }
   if(!stop&&scene==='field'&&!status&&!pause){
    let mask=p;for(const n of ctl.keys.values())mask|=n;for(const n of ctl.touch.values())mask|=n;
    acc+=dt;while(acc>=1000/60){const m=mask|ctl.queued;ctl.queued=0;acc-=1000/60;tick(m);if(status)break;}
   }else acc=0;
   const v=scene==='field'?readSeed(core):undefined;
   if(canvas.current){const c=canvas.current.getContext('2d');if(c)drawSeed(c,{scene,palette:o.palette,locale:o.locale,selected:idx,open:save.open,best:save.best[idx],pause,view:v});}
   publish(v);
   if(root.current){const el=root.current;el.dataset.seedScene=scene;el.dataset.seedSelected=String(idx);el.dataset.seedOpen=String(save.open);el.dataset.seedBest=String(save.best[idx]);el.dataset.seedPause=String(Number(pause));el.dataset.seedLanguage=['ja','en','kana'][o.locale];el.dataset.seedPalette=o.palette;
    if(v){el.dataset.seedState=JSON.stringify(v.values);scalarFields.forEach((k,i)=>el.setAttribute('data-seed-'+k,String(v.values[i])));}}
  }
  setLoad('wait');publish();
  void loadSeedCore(coreUrl??assets+'core.wasm',abort.signal).then(c=>{if(abort.signal.aborted)return;core=c;if(trial)begin();setLoad('ok');focusPocketCabinet(root.current);raf=requestAnimationFrame(loop)}).catch(()=>{if(!abort.signal.aborted)setLoad('error')});
  const keydown=(e:KeyboardEvent)=>{const bit=keys[e.key]??keys[e.key.toLowerCase()];
   if(!bit||!core||!root.current?.contains(document.activeElement)||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||trial&&bit===MENU)return;
   if((e.key==='Enter'||e.key===' ')&&e.target instanceof HTMLButtonElement&&!e.target.hasAttribute('data-seed-control'))return;
   e.preventDefault();if(blocked())return;ctl.keys.set(e.key,bit);action(bit);
  };
  const keyup=(e:KeyboardEvent)=>{if(ctl.keys.delete(e.key))e.preventDefault()};
  const blur=()=>clear();window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',blur);
  return()=>{abort.abort();cancelAnimationFrame(raf);clear();ctl.action=()=>{};window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',blur)};
 },[trial,trialVariant,coreUrl,reload]);
 function down(e:Touch<HTMLButtonElement>,bit:number){if(e.button!==0)return;e.preventDefault();root.current?.focus({preventScroll:true});e.currentTarget.setPointerCapture(e.pointerId);input.current.touch.set(e.pointerId,bit);input.current.action(bit)}
 function up(e:Touch<HTMLButtonElement>){input.current.touch.delete(e.pointerId)}
 function cancel(e:Touch<HTMLButtonElement>){if(input.current.touch.delete(e.pointerId))input.current.queued=0}
 const btn=(bit:number,label:string)=><button key={bit} type="button" aria-label={label} className={bit===MENU?'arduboy-case-reset':'arduboy-control'} data-seed-control={bit}
 disabled={load!=='ok'||paused||hostTimedOut&&!untimedTrial} onPointerDown={e=>down(e,bit)} onPointerUp={up} onPointerCancel={cancel} onLostPointerCapture={cancel}
 onClick={e=>{if(e.detail===0&&!(typeof PointerEvent!=='undefined'&&e.nativeEvent instanceof PointerEvent&&e.nativeEvent.pointerType))input.current.action(bit)}}>{bit===MENU?'MENU':bit>=A?label:null}</button>;
 const slots:SeedDeviceSlots={lcd:<canvas width={128} height={64} aria-label={t('lcd')} ref={canvas}/>,directions:[btn(U,t('up')),btn(L,t('left')),btn(D,t('down')),btn(R,t('right'))],actions:[btn(A,'A'),btn(B,'B')],menu:!embedded&&hud.scene==='field'&&!hud.status?btn(MENU,'MENU'):undefined,native:true,compact:embedded};
 const guide=hud.scene==='menu'?'menu':hud.pause?'pause':hud.status===2?(hud.reason===2?'timeout':'fail'):hud.status===1&&!trial?(hud.stage===7?'all':'win'):trial?'trial':'guide';
 return <section className="seed-train-observatory arduboy-device" ref={root} tabIndex={0} lang={locale===1?'en':'ja'} aria-label={t('title')}>
 {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h3>{t('title')}</h3></header>}
 <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(guide)}</figcaption></figure>
 {load!=='ok'&&<div className="seed-load" role={load==='error'?'alert':'status'}>{t(load==='wait'?'wait':'error')}{load==='error'&&<button type="button" onClick={()=>setReload(v=>v+1)}>{t('retry')}</button>}</div>}
 {!embedded&&<footer>Millipe (Arduboy) · Thomas Buckland (Dreamer2345) · <a href={assets+'COPYING.txt'} target="_blank" rel="noreferrer">{t('license')}</a> · <a href={assets+'SOURCE.txt'} target="_blank" rel="noreferrer">{t('source')}</a> · <a href={assets+'BUILD.txt'} target="_blank" rel="noreferrer">{t('build')}</a></footer>}
 <span className="seed-reader" aria-live="polite">{hud.reader}</span>
 </section>;
}
