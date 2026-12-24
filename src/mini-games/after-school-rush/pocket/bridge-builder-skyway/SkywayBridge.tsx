import {useEffect,useRef,useState,type ReactNode,type PointerEvent as Touch} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {loadBridgeCore,readBridgeCore,type BridgeCore,type BridgeView} from './bridgeCore';
import {drawBridge,type Palette} from './bridgeDraw';
import './skyway-bridge.css';
export type SkywayBridgeSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:Palette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;
 hostTimedOut?:boolean;untimedTrial?:boolean;trialVariant?:number;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;
 onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(slots:SkywayBridgeSlots)=>ReactNode};
const A=16,B=32,L=1,R=2,U=4,D=8,CANCEL=256;
const keys:Readonly<Record<string,number>>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,Enter:A,' ':A,x:B,Escape:B};
const assets=import.meta.env.BASE_URL+'arcade/bridge-builder-skyway/',SAVE='learning-rogue:bridge-builder-skyway:v1';
const copy={
 title:['ブリッジビルダー 放課後の連絡橋','Bridge Builder: After-school Skyway','ブリッジビルダー ほうかごの れんらくきょう'],
 guide:['Aを長押しで橋を伸ばし、離して架ける。先端を対岸に合わせて自動で渡ろう。中央でボーナス。Bで一時停止。','Hold A to extend, release to lay the bridge. Land its tip on the next ledge to cross automatically. Center gives bonus. B pauses.','Aを ながおしで はしを のばし、はなして かける。さきを むこうに あわせよう。まんなかで ボーナス。Bで とめる。'],
 guideTrial:['Aを長押しして橋を伸ばし、離して架ける。先端を対岸に合わせて自動で渡ろう。2回連続で渡ればクリア。','Hold A to extend, release to lay the bridge. Land its tip on the next ledge to cross automatically. Cross twice in a row.','Aを ながおしして はしを のばし、はなして かける。さきを むこうに あわせよう。2かい つづけて わたれば クリア。'],
 win:['8つの橋を連続で渡った！ Aで再挑戦。','All eight bridges crossed! A to try again.','8つの はしを わたった！ Aで もういちど。'],
 fail:['Aでもう一度、Bでタイトル。','A to try again; B to title.','Aで もういちど、Bで タイトル。'],
 start:['Aで開始。Bで戻る。','A to start; B to go back.','Aで はじめる。Bで もどる。'],
 pause:['一時停止。AかBで再開。','Paused. A or B to resume.','いちじていし。AかBで さいかい。'],
 short:['橋が短すぎた。','Bridge too short.','はしが みじかすぎた。'],
 long:['橋が長すぎた。','Bridge too long.','はしが ながすぎた。'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],back:['戻る','Back','もどる'],
 lcd:['放課後の連絡橋の液晶','After-school Skyway LCD','れんらくきょうの えきしょう'],
 wait:['橋を準備中','Preparing the bridge','はしを じゅんびちゅう'],error:['橋を読み込めなかった','Could not load the bridge','はしを よみこめなかった'],
 retry:['再読み込み','Reload','もういちど'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],
 progress:['渡った橋','Bridges crossed','わたった はし'],center:['中央ボーナス','Center bonuses','まんなか ボーナス'],points:['得点','Points','とくてん'],
} as const;
type Save={best:number;crosses:number;perfect:number;tries:number};
type Hud={scene:'title'|'field';pause:boolean;phase:number;status:number;reason:number;reader:string};
function readSave():Save{
 try{const v=JSON.parse(localStorage.getItem(SAVE)??'{}');const n=(k:string,max:number)=>Number.isSafeInteger(v[k])?Math.max(0,Math.min(max,v[k])):0;
 return {best:n('best',1200),crosses:n('crosses',8),perfect:n('perfect',8),tries:n('tries',2147483646)};
 }catch{return {best:0,crosses:0,perfect:0,tries:0}}
}
function padMask(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;
 return (p.buttons[0]?.pressed?A:0)|(p.buttons[1]?.pressed||p.buttons[9]?.pressed?B:0);
}
export function SkywayBridge({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostTimedOut=false,
 untimedTrial=false,trialVariant=0,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const trial=embedded&&!!onTrialEnd,locale=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0;
 const t=(k:keyof typeof copy)=>copy[k][locale],root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null);
 const input=useRef({keys:new Map<string,number>(),touch:new Map<number,number>(),queued:false,cancel:false,action:(_bit:number)=>{}});
 const [load,setLoad]=useState<'wait'|'ok'|'error'>('wait'),[retry,loadAgain]=useState(0);
 const initial:Hud={scene:trial?'field':'title',pause:false,phase:0,status:0,reason:0,reader:''};
 const [hud,setHud]=useState(initial),live=useRef({paused,palette,locale,hostTimedOut,untimedTrial,onPlayable,onTrialEnd,onBack,onScore});
 live.current={paused,palette,locale,hostTimedOut,untimedTrial,onPlayable,onTrialEnd,onBack,onScore};
 useEffect(()=>{
 const abort=new AbortController();let core:BridgeCore|undefined,raf=0,oldPad=0,previousBlocked=false,arm=true,finished=false,qualified=false,lastCrossed=0,previous=0,acc=0;
 let s:Hud={...initial},saved=readSave(),hudKey='';
 const controls=input.current;controls.keys.clear();controls.touch.clear();controls.queued=controls.cancel=false;
 const persist=()=>{try{localStorage.setItem(SAVE,JSON.stringify(saved))}catch{}};
 const blocked=()=>live.current.paused||(live.current.hostTimedOut&&!live.current.untimedTrial)||document.hidden;
 function begin(){
  if(!core)return;
  const seed=trial?trialVariant:(saved.tries%8);
  if(!trial){saved={...saved,tries:Math.min(2147483646,saved.tries+1)};persist()}
  core.bridge_begin(Number(trial),seed);s={scene:'field',pause:false,phase:0,status:0,reason:0,reader:''};lastCrossed=0;finished=qualified=false;acc=0;arm=trial;controls.queued=false;controls.cancel=false;hudKey='';
 }
 function update(view?:BridgeView){
  const o=live.current,l=o.locale;
  if(view){
    s.phase=view.phase;s.status=view.status;s.reason=view.reason;
    s.reader=copy.progress[l]+' '+view.crossed+'/'+view.target+' · '+copy.points[l]+' '+view.score+' · '+copy.center[l]+' '+view.perfect+(view.status===2?' · '+copy[view.reason===1?'short':'long'][l]:'');
  }else s.reader='';
  const key=[s.scene,s.pause,s.phase,s.status,s.reason,s.reader,l].join('|');if(key!==hudKey){hudKey=key;setHud({...s})}
 }
 function action(bit:number){
  if(!core||blocked())return;
  if(bit===B){
    if(trial)return;
    if(s.scene==='title'){live.current.onBack?.();return;}
    if(s.status){s.scene='title';s.pause=false;controls.queued=false;update();return;}
    if(!s.pause&&core.bridge_get(3)===1){core.bridge_tick(CANCEL,0);controls.queued=false;}
    s.pause=!s.pause;arm=false;acc=0;update(readBridgeCore(core));return;
  }
  if(bit!==A)return;
  if(s.scene==='title'){begin();return;}
  if(s.pause){s.pause=false;arm=false;controls.queued=false;update(readBridgeCore(core));return;}
  if(s.status){if(!trial)begin();return;}
  if(arm)controls.queued=true;
 }
 controls.action=action;
 function step(mask:number){
  if(!core||s.scene!=='field'||s.status||s.pause)return;
  const o=live.current;let status=core.bridge_tick(mask,0),v=readBridgeCore(core);
  if(v.crossed!==lastCrossed){
    lastCrossed=v.crossed;
    if(trial&&!qualified&&v.crossed>0){qualified=true;o.onPlayable?.();}
    if(!trial){saved={...saved,best:Math.max(saved.best,v.score),crosses:Math.max(saved.crosses,v.crossed),perfect:Math.max(saved.perfect,v.perfect)};persist();o.onScore?.(v.score);}
  }
  if(status&&!finished){
    finished=true;if(trial&&(status===1||status===2)){if(status===1){if(!qualified){qualified=true;o.onPlayable?.()}o.onScore?.(v.score)}o.onTrialEnd?.(status===1);}
  }
  update(v);
 }
 function loop(now:number){
  raf=requestAnimationFrame(loop);if(!core)return;
  const dt=previous?Math.min(100,Math.max(0,now-previous)):0;previous=now;
  const o=live.current,stop=blocked(),pad=padMask(),edge=pad&~oldPad;oldPad=pad;
  if(!stop){if(edge&B)action(B);if(edge&A&&s.scene==='title')action(A);else if(edge&A&&(s.pause||s.status))action(A);}
  const held=Boolean((pad&A)||[...controls.keys.values(),...controls.touch.values()].some(x=>x===A));
  if(!held&&!controls.queued)arm=true;
  if(stop&&!previousBlocked){if(s.scene==='field'&&!s.status&&core.bridge_get(3)===1)core.bridge_tick(CANCEL,0);controls.queued=false;arm=false;}
  previousBlocked=stop;
  if(trial&&o.hostTimedOut&&!o.untimedTrial&&s.scene==='field'&&!s.status){core.bridge_tick(0,1);finished=true;update(readBridgeCore(core));}
  if(s.scene==='field'&&!s.status&&!s.pause&&!stop){
    if(controls.cancel){core.bridge_tick(CANCEL,0);controls.cancel=false;controls.queued=false;}
    acc+=dt;
    while(acc>=1000/60){
      const mask=arm&&(held||controls.queued)?A:0;controls.queued=false;acc-=1000/60;step(mask);if(s.status)break;
    }
  }else{acc=0;controls.cancel=false;}
  const view=s.scene==='field'?readBridgeCore(core):undefined;update(view);
  if(lcd.current){const ctx=lcd.current.getContext('2d');if(ctx)drawBridge(ctx,{scene:s.scene,palette:o.palette,locale:o.locale,pause:s.pause,best:saved.best,bestCross:saved.crosses,view});}
  if(root.current){
   const el=root.current;el.dataset.bridgeScene=s.scene;el.dataset.bridgePause=String(Number(s.pause));el.dataset.bridgeBest=String(saved.best);el.dataset.bridgeBestcross=String(saved.crosses);
   el.dataset.bridgeLanguage=['ja','en','kana'][o.locale];el.dataset.bridgePalette=o.palette;
   if(view)for(const [k,v] of Object.entries(view))el.setAttribute('data-bridge-'+k.toLowerCase(),String(v));
  }
 }
 setLoad('wait');setHud({...s});
 void loadBridgeCore(coreUrl??assets+'core.wasm',abort.signal).then(c=>{
   if(abort.signal.aborted)return;core=c;if(trial)begin();setLoad('ok');focusPocketCabinet(root.current);raf=requestAnimationFrame(loop);
 }).catch(()=>{if(!abort.signal.aborted)setLoad('error')});
 const keydown=(e:KeyboardEvent)=>{
   const bit=keys[e.key]??keys[e.key.toLowerCase()];
   if(!bit||!core||!root.current?.contains(document.activeElement)||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
   if(bit===A&&(e.target as HTMLElement)?.tagName==='BUTTON'&&!(e.target as HTMLElement).hasAttribute('data-bridge-control'))return;
   e.preventDefault();if(blocked())return;controls.keys.set(e.key,bit);action(bit);
 };
 const keyup=(e:KeyboardEvent)=>{if(controls.keys.has(e.key)){controls.keys.delete(e.key);e.preventDefault()}};
 const blur=()=>{controls.keys.clear();controls.touch.clear();controls.queued=false;controls.cancel=true;arm=false;};
 window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',blur);
 return()=>{abort.abort();cancelAnimationFrame(raf);controls.keys.clear();controls.touch.clear();controls.action=()=>{};window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',blur)};
 },[trial,trialVariant,coreUrl,retry,untimedTrial]);
 function down(e:Touch<HTMLButtonElement>,bit:number){if(e.button!==0)return;e.preventDefault();root.current?.focus({preventScroll:true});
   e.currentTarget.setPointerCapture(e.pointerId);input.current.touch.set(e.pointerId,bit);input.current.action(bit);}
 function up(e:Touch<HTMLButtonElement>){input.current.touch.delete(e.pointerId);}
 function cancel(e:Touch<HTMLButtonElement>){if(input.current.touch.has(e.pointerId)){if(input.current.touch.get(e.pointerId)===A)input.current.cancel=true;input.current.touch.delete(e.pointerId);input.current.queued=false;}}
 const button=(bit:number,label:string)=><button key={bit} type="button" aria-label={label} data-bridge-control={bit} className="arduboy-control"
 disabled={load!=='ok'||paused||(hostTimedOut&&!untimedTrial)}
 onPointerDown={e=>down(e,bit)} onPointerUp={up} onPointerCancel={cancel} onLostPointerCapture={cancel}
 onClick={e=>{if(e.detail===0&&!(typeof PointerEvent!=='undefined'&&e.nativeEvent instanceof PointerEvent&&e.nativeEvent.pointerType))input.current.action(bit)}}>{bit>=A?label:null}</button>;
 const slots:SkywayBridgeSlots={lcd:<canvas width={128} height={64} aria-label={t('lcd')} ref={lcd}/>,
 directions:[button(U,t('up')),button(L,t('left')),button(D,t('down')),button(R,t('right'))],actions:[button(A,'A'),button(B,'B')],native:true,compact:embedded};
 const guide=hud.scene==='title'?'start':hud.pause?'pause':!trial&&hud.status===1?'win':!trial&&hud.status===2?'fail':trial?'guideTrial':'guide';
 return <section className="skyway-bridge arduboy-device" tabIndex={0} ref={root} lang={locale===1?'en':'ja'} aria-label={t('title')}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h3>{t('title')}</h3></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(guide)}</figcaption></figure>
  {load!=='ok'&&<div className="bridge-load" role={load==='error'?'alert':'status'}>{t(load==='wait'?'wait':'error')}{load==='error'&&<button type="button" onClick={()=>loadAgain(n=>n+1)}>{t('retry')}</button>}</div>}
  {!embedded&&<footer> LATE: Bridge Builder · Владимир Борисов (core1024) · <a href={assets+'COPYING.txt'} target="_blank" rel="noreferrer">MIT</a> · <a href={assets+'SOURCE.txt'} target="_blank" rel="noreferrer">{t('source')}</a> · <a href={assets+'BUILD.txt'} target="_blank" rel="noreferrer">{t('build')}</a></footer>}
  <span className="bridge-reader" aria-live="polite">{hud.reader}</span>
 </section>
}
