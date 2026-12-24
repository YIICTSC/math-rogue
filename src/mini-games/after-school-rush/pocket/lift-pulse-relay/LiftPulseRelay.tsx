import {useEffect,useRef,useState,type ReactNode,type PointerEvent as Touch} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {loadRelayCore,readRelay,type RelayCore,type RelayView} from './relayCore';
import {drawRelay,words,type Palette,type Locale} from './relayDraw';
import './lift-pulse-relay.css';
export type RelaySlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:Palette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;trialVariant?:number;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(n:number)=>void;onBack?:()=>void;renderDevice?:(slots:RelaySlots)=>ReactNode};
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,' ':A,Enter:A,x:B,Escape:MENU};
const assets=import.meta.env.BASE_URL+'arcade/lift-pulse-relay/',saveKey='learning-rogue:lift-pulse-relay:v1';
const copy={
 title:['浮力パルス往復リレー','Lift Pulse Relay','ふりょくパルス おうふくリレー'],
 menu:['左右でコースを選び、Aで開始。Bで戻る。','Left/right: choose a course. A enters; B goes back.','さゆうで コースを えらぶ。Aで はじめる。Bで もどる。'],
 guide:['Aで発進、Aを押すたび浮上。自動で動く左右の受け台へ交互に当てよう。外れたり上下端に当たると失敗。','A launches, each A press lifts. Hit the moving rails alternately. Missing a rail or touching the floor/ceiling ends the run.','Aで しゅっぱつ。Aを おすたび うかぶ。じどうで うごく ひだり・みぎの だいに あてよう。はずれると しっぱい。'],
 trial:['Aだけで浮上。左右に動く受け台に4回連続で当てよう。','Use only A to lift. Hit the automatically moving left/right rails four times.','Aだけで うかぶ。うごく ひだり・みぎの だいに 4かい あてよう。'],
 win:['リレー成功！ Aで次のコース、Bで一覧へ。','Relay clear! A: next course. B: course list.','クリア！ Aで つぎの コース、Bで いちらん。'],
 all:['全8コースクリア！ Aで最終コースを再挑戦。','All eight courses clear! A replays the final course.','8コース ぜんぶクリア！ Aで もういちど。'],
 fail:['Aで再挑戦、Bでコース一覧。','A retries; B returns to the course list.','Aで もういちど、Bで コースいちらん。'],
 pause:['一時停止。MENUかAで再開。','Paused. MENU or A resumes.','おやすみ。MENUか Aで さいかい。'],
 back:['戻る','Back','もどる'],left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],
 load:['リレー実験を準備中','Preparing the relay','リレーじっけんを じゅんびちゅう'],error:['読み込めませんでした','Could not load the relay','よみこめなかった'],retry:['再読み込み','Reload','もういちど よみこむ'],
 lcd:['浮力パルス往復リレーの液晶','Lift Pulse Relay LCD','ふりょくパルス リレーの えきしょう'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],license:['由来のライセンス','Upstream license record','もとの ライセンス']
} as const;
type Save={open:number;best:number[]};
type Hud={scene:'menu'|'field';pause:boolean;status:number;stage:number;started:boolean;reader:string};
function readSave():Save{
 try{const s=JSON.parse(localStorage.getItem(saveKey)??'{}');return {open:Number.isSafeInteger(s.open)?Math.max(1,Math.min(s.open,8)):1,best:Array.from({length:8},(_,i)=>Number.isSafeInteger(s.best?.[i])?Math.max(0,Math.min(1440,s.best[i])):0)}}
 catch{return {open:1,best:Array(8).fill(0)}}
}
function pad(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;const b=(n:number)=>p.buttons[n]?.pressed;
 return ((b(14)||(p.axes[0]??0)<-.55)?L:0)|((b(15)||(p.axes[0]??0)>.55)?R:0)|((b(12)||(p.axes[1]??0)<-.55)?U:0)|((b(13)||(p.axes[1]??0)>.55)?D:0)|(b(0)?A:0)|(b(1)?B:0)|(b(9)?MENU:0);
}
export function LiftPulseRelay({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostTimedOut=false,untimedTrial=false,trialVariant=0,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const trial=embedded&&!!onTrialEnd,locale:Locale=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(k:keyof typeof copy)=>copy[k][locale];
 const root=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null);
 const input=useRef({keys:new Map<string,number>(),touch:new Map<number,number>(),queued:false,action:(_bit:number)=>{}});
 const [load,setLoad]=useState<'wait'|'ok'|'error'>('wait'),[reload,setReload]=useState(0);
 const [hud,setHud]=useState<Hud>({scene:trial?'field':'menu',pause:false,status:0,stage:0,started:false,reader:''});
 const live=useRef({paused,palette,locale,hostTimedOut,untimedTrial,onPlayable,onTrialEnd,onBack,onScore});
 live.current={paused,palette,locale,hostTimedOut,untimedTrial,onPlayable,onTrialEnd,onBack,onScore};
 useEffect(()=>{
  const abort=new AbortController(),ctl=input.current;ctl.keys.clear();ctl.touch.clear();ctl.queued=false;
  let core:RelayCore|undefined,save=readSave(),scene:Hud['scene']=trial?'field':'menu',idx=0,pause=false,status=0,started=false,terminal=false,qualified=false,priorContacts=0,key='';
  let raf=0,prior=0,acc=0,lastPad=0,ignorePad=false,blockedBefore=false;
  const blocked=()=>live.current.paused||(live.current.hostTimedOut&&!live.current.untimedTrial)||document.hidden;
  const persist=()=>{if(!trial)try{localStorage.setItem(saveKey,JSON.stringify(save))}catch{}};
  function clear(){ctl.queued=false;ctl.keys.clear();ctl.touch.clear();ignorePad=true;acc=0}
  function publish(v?:RelayView){
   const w=words[live.current.locale];let reader=v?w.hit+' '+v.contacts+'/'+v.goal+' · '+w.best+' '+v.score+' · '+(v.started?w.jump:w.launch):'';
   if(v?.status===2)reader+=' · '+[w.miss,w.miss,w.ceil,w.floor,w.time][v.reason];
   const h={scene,pause,status,stage:idx,started,reader};const k=[...Object.values(h),live.current.locale,save.open,save.best[idx]].join('|');if(k!==key){key=k;setHud(h)}
  }
  function begin(){
   if(!core)return;core.relay_begin(Number(trial),trial?trialVariant&1:idx);scene='field';pause=started=terminal=qualified=false;status=priorContacts=0;clear();publish(readRelay(core));
  }
  function action(bit:number){
   if(!core||blocked())return;
   if(scene==='menu'){
    if(bit===L||bit===U)idx=(idx+7)%8;
    if(bit===R||bit===D)idx=(idx+1)%8;
    if(bit===B||bit===MENU){live.current.onBack?.();return}
    if(bit===A&&idx<save.open)begin();publish();return;
   }
   if(trial){if(bit===A)ctl.queued=true;return;}
   if(status){
    if(bit===B||bit===MENU){scene='menu';clear();publish();}
    else if(bit===A){if(status===1)idx=Math.min(7,idx+1);begin()}return;
   }
   if(bit===MENU){pause=!pause;clear();publish(readRelay(core));return;}
   if(pause){if(bit===A){pause=false;clear();publish(readRelay(core))}return;}
   // A is deliberately the only gameplay control: no horizontal control, no
   // moving either rail, and B does not jump or slow the sphere.
   if(bit===A)ctl.queued=true;
  }
  ctl.action=action;
  function tick(mask:number){
   if(!core||status)return;
   const o=live.current;status=core.relay_tick(mask&A,0);const v=readRelay(core);started=!!v.started;
   if(trial&&!qualified&&started){qualified=true;o.onPlayable?.()}
   if(v.contacts!==priorContacts){priorContacts=v.contacts;if(!trial){save.best[idx]=Math.max(save.best[idx],v.score);persist();o.onScore?.(v.score)}}
   if(status&&!terminal){
    terminal=true;
    if(trial){if(!qualified){qualified=true;o.onPlayable?.()}if(status===1)o.onScore?.(v.score);o.onTrialEnd?.(status===1)}
    else{save.best[idx]=Math.max(save.best[idx],v.score);if(status===1)save.open=Math.max(save.open,Math.min(8,idx+2));persist()}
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
    status=core.relay_tick(0,1);terminal=true;publish(readRelay(core));
   }
   if(!stop&&scene==='field'&&!status&&!pause){
    let mask=p&A;for(const n of ctl.keys.values())mask|=n&A;for(const n of ctl.touch.values())mask|=n&A;
    acc+=dt;while(acc>=1000/60){const actual=mask|(ctl.queued?A:0);ctl.queued=false;acc-=1000/60;tick(actual);if(status)break}
   }else acc=0;
   const v=scene==='field'?readRelay(core):undefined;if(v)started=!!v.started;
   if(canvas.current){const c=canvas.current.getContext('2d');if(c)drawRelay(c,{scene,palette:o.palette,locale:o.locale,selected:idx,open:save.open,best:save.best[idx],pause,view:v})}
   publish(v);
   if(root.current){const el=root.current;el.dataset.relayScene=scene;el.dataset.relaySelected=String(idx);el.dataset.relayOpen=String(save.open);el.dataset.relayBest=String(save.best[idx]);el.dataset.relayPause=String(Number(pause));el.dataset.relayLanguage=['ja','en','kana'][o.locale];el.dataset.relayPalette=o.palette;
    if(v)for(const [k,n]of Object.entries(v))el.setAttribute('data-relay-'+k.toLowerCase(),String(n));}
  }
  setLoad('wait');publish();
  void loadRelayCore(coreUrl??assets+'core.wasm',abort.signal).then(c=>{if(abort.signal.aborted)return;core=c;if(trial)begin();setLoad('ok');focusPocketCabinet(root.current);raf=requestAnimationFrame(loop)}).catch(()=>{if(!abort.signal.aborted)setLoad('error')});
  const keydown=(e:KeyboardEvent)=>{const bit=keys[e.key]??keys[e.key.toLowerCase()];if(!bit||!core||!root.current?.contains(document.activeElement)||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||trial&&bit===MENU)return;
   if((e.key==='Enter'||e.key===' ')&&e.target instanceof HTMLButtonElement&&!e.target.hasAttribute('data-relay-control'))return;
   e.preventDefault();if(blocked())return;ctl.keys.set(e.key,bit);action(bit);
  };
  const keyup=(e:KeyboardEvent)=>{if(ctl.keys.delete(e.key))e.preventDefault()};
  const blur=()=>clear();window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',blur);
  return()=>{abort.abort();cancelAnimationFrame(raf);clear();ctl.action=()=>{};window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',blur)};
 },[trial,trialVariant,coreUrl,reload]);
 function down(e:Touch<HTMLButtonElement>,bit:number){if(e.button!==0)return;e.preventDefault();root.current?.focus({preventScroll:true});e.currentTarget.setPointerCapture(e.pointerId);input.current.touch.set(e.pointerId,bit);input.current.action(bit)}
 function up(e:Touch<HTMLButtonElement>){input.current.touch.delete(e.pointerId)}
 function cancel(e:Touch<HTMLButtonElement>){if(input.current.touch.delete(e.pointerId))input.current.queued=false}
 const btn=(bit:number,label:string)=><button key={bit} type="button" aria-label={label} className={bit===MENU?'arduboy-case-reset':'arduboy-control'} data-relay-control={bit}
 disabled={load!=='ok'||paused||hostTimedOut&&!untimedTrial} onPointerDown={e=>down(e,bit)} onPointerUp={up} onPointerCancel={cancel} onLostPointerCapture={cancel}
 onClick={e=>{if(e.detail===0&&!(typeof PointerEvent!=='undefined'&&e.nativeEvent instanceof PointerEvent&&e.nativeEvent.pointerType))input.current.action(bit)}}>{bit===MENU?'MENU':bit>=A?label:null}</button>;
 const slots:RelaySlots={lcd:<canvas width={128} height={64} aria-label={t('lcd')} ref={canvas}/>,directions:[btn(U,t('up')),btn(L,t('left')),btn(D,t('down')),btn(R,t('right'))],actions:[btn(A,'A'),btn(B,'B')],menu:!embedded&&hud.scene==='field'&&!hud.status?btn(MENU,'MENU'):undefined,native:true,compact:embedded};
 const guide=hud.scene==='menu'?'menu':hud.pause?'pause':hud.status===2?'fail':hud.status===1&&!trial?(hud.stage===7?'all':'win'):trial?'trial':'guide';
 return <section className="lift-pulse-relay arduboy-device" tabIndex={0} ref={root} aria-label={t('title')} lang={locale===1?'en':'ja'}>
 {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h3>{t('title')}</h3></header>}
 <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(guide)}</figcaption></figure>
 {load!=='ok'&&<div className="relay-load" role={load==='error'?'alert':'status'}>{t(load==='wait'?'load':'error')}{load==='error'&&<button type="button" onClick={()=>setReload(v=>v+1)}>{t('retry')}</button>}</div>}
 {!embedded&&<footer>Almost Pong (Thomas Palef / Lessmilk) · Arduboy arrangement reference: jaguile6 · <a href={assets+'COPYING.txt'} target="_blank" rel="noreferrer">{t('license')}</a> · <a href={assets+'SOURCE.txt'} target="_blank" rel="noreferrer">{t('source')}</a> · <a href={assets+'BUILD.txt'} target="_blank" rel="noreferrer">{t('build')}</a></footer>}
 <span aria-live="polite" className="relay-reader">{hud.reader}</span>
 </section>;
}
