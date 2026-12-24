import {useEffect,useRef,useState,type PointerEvent as Touch,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {loadBounceCore,readBounce,type BounceCore,type BounceView} from './bounceCore';
import {drawBounce,type Palette,type Locale,lcdCopy} from './bounceDraw';
import './bounce-gravity-observatory.css';
export type BounceDeviceSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:Palette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;trialVariant?:number;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(slots:BounceDeviceSlots)=>ReactNode};
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
const keyMap:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,' ':A,Enter:A,x:B,Escape:MENU};
const assets=import.meta.env.BASE_URL+'arcade/bounce-gravity-observatory/', saveKey='learning-rogue:bounce-gravity-observatory:v1';
const captions={
 title:['バウンス反重力観測室','Bounce Gravity Observatory','バウンス はんじゅうりょく かんそくしつ'],
 menu:['左右で観測路を選び、Aで開始。Bで戻る。','Left/right: choose a route; A starts, B goes back.','さゆうで みちを えらぶ。Aで はじめる。Bで もどる。'],
 field:['左右で加速。Bでブレーキ、壁や床・天井に当たった後にAでジャンプ。光る印に着地すると重力が逆になる。交互に印と出口へ！','Left/right accelerate; B brakes. A jumps after a wall or surface rebound. Land on the lit seal to reverse gravity; alternate and reach the exit!','さゆうで かそく、Bで ブレーキ。かべや ゆかに はねたら Aで ジャンプ。ひかる しるしで じゅうりょく ぎゃく。しるしと でぐちへ！'],
 trial:['左右で加速、Bで制動。壁・床に当たった後Aでジャンプ。床・天井の印を2つ踏んで出口へ。','Left/right accelerate, B brakes; A jumps after rebounds. Land on two alternating seals and the exit!','さゆうで かそく、Bで ブレーキ。はねたら Aで ジャンプ。しるし 2つ と でぐちへ！'],
 win:['観測成功！ Aで次の観測路へ、Bで一覧。','Route complete! A: next route; B: route list.','クリア！ Aで つぎの みち、Bで いちらん。'],
 all:['全8観測路クリア！ Aで最終路を再挑戦。Bで一覧。','All 8 routes complete! A replays; B: route list.','8つ ぜんぶクリア！ Aで もういちど。Bで いちらん。'],
 fail:['危険帯に3回接触。Aで再挑戦、Bで観測路一覧。','Three heat-band contacts. A: retry; B: route list.','きけんに 3かい さわった。Aで もういちど、Bで いちらん。'],
 timeout:['時間切れ。','Time over.','じかんぎれ。'],
 pause:['一時停止。MENUかAで再開。','Paused. MENU or A resumes.','おやすみ。MENUかAで さいかい。'],
 load:['観測球を準備中','Preparing the observatory','かんそくきゅうを じゅんびちゅう'],
 error:['観測室を読み込めなかった','Could not load the observatory','かんそくしつを よみこめなかった'],
 retry:['再読み込み','Reload','もういちど よみこむ'],
 back:['戻る','Back','もどる'],left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],
 lcd:['反重力観測室の液晶','Gravity Observatory LCD','はんじゅうりょく かんそくしつの えきしょう'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],license:['由来のライセンス','Upstream license record','もとの ライセンス']
} as const;
type Save={open:number;best:number[]};
function readSave():Save{
 try{const d=JSON.parse(localStorage.getItem(saveKey)??'{}');const open=Number.isSafeInteger(d.open)?Math.max(1,Math.min(8,d.open)):1;
 return {open,best:Array.from({length:8},(_,i)=>Number.isSafeInteger(d.best?.[i])?Math.max(0,Math.min(540,d.best[i])):0)}}
 catch{return {open:1,best:Array(8).fill(0)}}
}
function gamepad(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(v=>v?.connected);if(!p)return 0;
 const b=(n:number)=>p.buttons[n]?.pressed;
 return ((b(14)||(p.axes[0]??0)<-.55)?L:0)|((b(15)||(p.axes[0]??0)>.55)?R:0)|((b(12)||(p.axes[1]??0)<-.55)?U:0)|((b(13)||(p.axes[1]??0)>.55)?D:0)|(b(0)?A:0)|(b(1)?B:0)|(b(9)?MENU:0);
}
type Hud={scene:'menu'|'board';pause:boolean;status:number;stage:number;reason:number;reader:string};
export function BounceGravityObservatory({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostTimedOut=false,untimedTrial=false,trialVariant=0,onPlayable,onTrialEnd,onScore,onBack,renderDevice}:Props){
 const trial=embedded&&!!onTrialEnd,locale:Locale=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0;
 const t=(k:keyof typeof captions)=>captions[k][locale];
 const root=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null);
 const input=useRef({keys:new Map<string,number>(),touch:new Map<number,number>(),edges:0,act:(_n:number)=>{}});
 const [load,setLoad]=useState<'wait'|'ok'|'error'>('wait'),[reload,setReload]=useState(0);
 const [hud,setHud]=useState<Hud>({scene:trial?'board':'menu',pause:false,status:0,stage:0,reason:0,reader:''});
 const live=useRef({paused,palette,locale,hostTimedOut,untimedTrial,onPlayable,onTrialEnd,onScore,onBack});
 live.current={paused,palette,locale,hostTimedOut,untimedTrial,onPlayable,onTrialEnd,onScore,onBack};
 useEffect(()=>{
  const abort=new AbortController();let core:BounceCore|undefined,raf=0,prior=0,acc=0,lastPad=0,blockedBefore=false,ignorePad=false,terminal=false,qualified=false;
  const ctl=input.current;ctl.keys.clear();ctl.touch.clear();ctl.edges=0;
  let save=readSave(),idx=0,scene:Hud['scene']=trial?'board':'menu',pause=false,status=0,reason=0,priorPhase=0,renderKey='';
  const persist=()=>{if(!trial){try{localStorage.setItem(saveKey,JSON.stringify(save))}catch{}}};
  const blocked=()=>live.current.paused||(live.current.hostTimedOut&&!live.current.untimedTrial)||document.hidden;
  function clearInputs(){ctl.edges=0;ctl.keys.clear();ctl.touch.clear();ignorePad=true;acc=0;}
  function publish(v?:BounceView){
   const w=lcdCopy[live.current.locale],reader=v?(w.goal+' '+v.phase+'/'+v.targetCount+' · '+w.record+' '+v.score+' · '+v.lives+' · '+w.gravity+' '+(v.gravity>0?'↓':'↑')):'';
   const h={scene,pause,status,stage:idx,reason,reader};const key=[...Object.values(h),live.current.locale,save.open,save.best[idx]].join('|');
   if(key!==renderKey){setHud(h);renderKey=key;}
  }
  function begin(){
   if(!core)return;
   core.bounce_begin(Number(trial),trial?trialVariant&1:idx);scene='board';status=reason=0;priorPhase=0;pause=terminal=qualified=false;
   clearInputs();publish(readBounce(core));
  }
  function act(bit:number){
   if(!core||blocked())return;
   if(scene==='menu'){
    if(bit===L||bit===U)idx=(idx+7)%8;
    if(bit===R||bit===D)idx=(idx+1)%8;
    if(bit===B||bit===MENU){live.current.onBack?.();return;}
    if(bit===A&&idx<save.open)begin();
    publish();return;
   }
   if(trial){ctl.edges|=bit&63;return;}
   if(status){
    if(bit===B||bit===MENU){scene='menu';clearInputs();publish();}
    else if(bit===A){if(status===1)idx=Math.min(7,idx+1);begin();}
    return;
   }
   if(bit===MENU){pause=!pause;clearInputs();publish(readBounce(core));return;}
   if(pause){if(bit===A){pause=false;clearInputs();publish(readBounce(core));}return;}
   ctl.edges|=bit&63;
  }
  ctl.act=act;
  function tick(mask:number){
   if(!core||status)return;
   const o=live.current;status=core.bounce_tick(mask,0);let v=readBounce(core);reason=v.reason;
   if(trial&&!qualified&&(mask!==0||v.phase!==0)){qualified=true;o.onPlayable?.();}
   if(v.phase!==priorPhase){priorPhase=v.phase;if(!trial){save.best[idx]=Math.max(save.best[idx],v.score);persist();o.onScore?.(v.score)}}
   if(v.status&&!terminal){
    terminal=true;
    if(trial){if(!qualified){qualified=true;o.onPlayable?.();}if(v.status===1)o.onScore?.(v.score);o.onTrialEnd?.(v.status===1);}
    else{save.best[idx]=Math.max(save.best[idx],v.score);if(v.status===1)save.open=Math.max(save.open,Math.min(8,idx+2));persist();}
   }
   publish(v);
  }
  function loop(now:number){
   raf=requestAnimationFrame(loop);if(!core)return;
   const dt=prior?Math.min(100,Math.max(0,now-prior)):0;prior=now;
   const o=live.current,stop=blocked(),padRaw=gamepad();
   if(ignorePad&&!padRaw)ignorePad=false;
   const pad=ignorePad?0:padRaw,edge=pad&~lastPad;lastPad=pad;
   if(stop&&!blockedBefore)clearInputs();blockedBefore=stop;
   if(!stop)for(const bit of [L,R,U,D,A,B,MENU])if(edge&bit)act(bit);
   if(trial&&o.hostTimedOut&&!o.untimedTrial&&scene==='board'&&!status){
    status=core.bounce_tick(0,1);reason=core.bounce_get(20);terminal=true;publish(readBounce(core));
   }
   if(!stop&&scene==='board'&&!status&&!pause){
    let held=pad;for(const v of ctl.keys.values())held|=v;for(const v of ctl.touch.values())held|=v;
    acc+=dt;while(acc>=1000/60){const mask=(held|ctl.edges)&63;ctl.edges=0;acc-=1000/60;tick(mask);if(status)break;}
   }else acc=0;
   const v=scene==='board'?readBounce(core):undefined;
   if(canvas.current){const c=canvas.current.getContext('2d');if(c)drawBounce(c,{scene,palette:o.palette,locale:o.locale,index:idx,open:save.open,best:save.best[idx],pause,view:v});}
   publish(v);
   if(root.current){
    const el=root.current;el.dataset.bounceScene=scene;el.dataset.bounceSelected=String(idx);el.dataset.bounceOpen=String(save.open);el.dataset.bounceBest=String(save.best[idx]);el.dataset.bouncePause=String(Number(pause));el.dataset.bounceLanguage=['ja','en','kana'][o.locale];el.dataset.bouncePalette=o.palette;
    if(v)for(const [k,n] of Object.entries(v))el.setAttribute('data-bounce-'+k.toLowerCase(),String(n));
   }
  }
  setLoad('wait');publish();
  void loadBounceCore(coreUrl??assets+'core.wasm',abort.signal).then(c=>{if(abort.signal.aborted)return;core=c;if(trial)begin();setLoad('ok');focusPocketCabinet(root.current);raf=requestAnimationFrame(loop);}).catch(()=>{if(!abort.signal.aborted)setLoad('error')});
  const keydown=(e:KeyboardEvent)=>{
   const bit=keyMap[e.key]??keyMap[e.key.toLowerCase()];
   if(!core||!bit||!root.current?.contains(document.activeElement)||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||trial&&bit===MENU)return;
   if((e.key==='Enter'||e.key===' ')&&e.target instanceof HTMLButtonElement&&!e.target.hasAttribute('data-bounce-control'))return;
   e.preventDefault();if(blocked())return;ctl.keys.set(e.key,bit);act(bit);
  };
  const keyup=(e:KeyboardEvent)=>{if(ctl.keys.delete(e.key))e.preventDefault()};
  const blur=()=>clearInputs();
  window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',blur);
  return()=>{abort.abort();cancelAnimationFrame(raf);clearInputs();ctl.act=()=>{};window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',blur)};
 },[trial,trialVariant,coreUrl,reload]);
 function down(e:Touch<HTMLButtonElement>,bit:number){if(e.button!==0)return;e.preventDefault();root.current?.focus({preventScroll:true});e.currentTarget.setPointerCapture(e.pointerId);input.current.touch.set(e.pointerId,bit);input.current.act(bit)}
 function up(e:Touch<HTMLButtonElement>){input.current.touch.delete(e.pointerId);}
 function cancel(e:Touch<HTMLButtonElement>){if(input.current.touch.delete(e.pointerId))input.current.edges=0}
 const btn=(bit:number,label:string)=><button key={bit} type="button" aria-label={label} data-bounce-control={bit} className={bit===MENU?'arduboy-case-reset':'arduboy-control'}
  disabled={load!=='ok'||paused||hostTimedOut&&!untimedTrial} onPointerDown={e=>down(e,bit)} onPointerUp={up} onLostPointerCapture={cancel} onPointerCancel={cancel}
  onClick={e=>{if(e.detail===0&&!(typeof PointerEvent!=='undefined'&&e.nativeEvent instanceof PointerEvent&&e.nativeEvent.pointerType))input.current.act(bit)}}>{bit===MENU?'MENU':bit>=A?label:null}</button>;
 const slots:BounceDeviceSlots={lcd:<canvas width={128} height={64} aria-label={t('lcd')} ref={canvas}/>,directions:[btn(U,t('up')),btn(L,t('left')),btn(D,t('down')),btn(R,t('right'))],actions:[btn(A,'A'),btn(B,'B')],menu:!embedded&&hud.scene==='board'&&!hud.status?btn(MENU,'MENU'):undefined,native:true,compact:embedded};
 const guide=hud.scene==='menu'?'menu':hud.pause?'pause':hud.status===2?(hud.reason===2?'timeout':'fail'):hud.status===1&&!trial?(hud.stage===7?'all':'win'):trial?'trial':'field';
 return <section className="bounce-gravity-observatory arduboy-device" ref={root} tabIndex={0} lang={locale===1?'en':'ja'} aria-label={t('title')}>
 {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h3>{t('title')}</h3></header>}
 <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(guide)}</figcaption></figure>
 {load!=='ok'&&<div className="bounce-load" role={load==='error'?'alert':'status'}>{t(load==='wait'?'load':'error')}{load==='error'&&<button type="button" onClick={()=>setReload(v=>v+1)}>{t('retry')}</button>}</div>}
 {!embedded&&<footer>The Bounce (Arduboy) · Joshimuz · <a href={assets+'COPYING.txt'} target="_blank" rel="noreferrer">{t('license')}</a> · <a href={assets+'SOURCE.txt'} target="_blank" rel="noreferrer">{t('source')}</a> · <a href={assets+'BUILD.txt'} target="_blank" rel="noreferrer">{t('build')}</a></footer>}
 <span aria-live="polite" className="bounce-reader">{hud.reader}</span>
 </section>;
}
