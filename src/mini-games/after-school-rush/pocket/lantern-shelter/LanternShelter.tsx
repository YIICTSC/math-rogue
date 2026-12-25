import {useEffect,useRef,useState,type ReactNode,type PointerEvent as Touch} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {loadLanternCore,readLantern,scalarFields,type LanternCore,type LanternView} from './lanternCore';
import {drawLantern,words,type Locale,type Palette} from './lanternDraw';
import './lantern-shelter.css';
export type LanternShelterSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:Palette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;trialVariant?:number;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(slots:LanternShelterSlots)=>ReactNode};
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,' ':A,Enter:A,x:B,Escape:MENU};
const assets=import.meta.env.BASE_URL+'arcade/lantern-shelter/',saveKey='learning-rogue:lantern-shelter:v1';
const copy={
 title:['ナイトレイド 雨灯の温室','Night Raid: Lantern Shelter','ナイトレイド あめあかりの おんしつ'],
 menu:['左右で観測波か無限を選んでA。無限はいつでも遊べる。Bで戻る。','Choose a wave or Endless with left/right. A enters; B goes back. Endless is always available.','さゆうで なみか むげんを えらんで A。むげんは いつでも あそべる。Bで もどる。'],
 guide:['十字で光の位置を動かし、Aで浄化光を灯す。開いている温室の数だけ同時発動でき、消えると枠が戻る。全温室が閉じると終了。','Move the light marker with the D-pad, press A to glow. Open shelters determine concurrent lights; each slot returns when its glow fades. The run ends if every shelter closes.','じゅうじで ひかりの いち、Aで ひかりを ともす。あいている おんしつの かずだけ ひかる。きえると また ともせる。ぜんぶ とじると おわり。'],
 trial:['十字で位置、Aで浄化光。開いている温室の数だけ同時発動できる。花粉が降り終わるまで温室を1つ以上守ろう。','D-pad positions the light; A lights a glow. Open shelters set the available lights. Keep at least one open until all pollen settles.','じゅうじで いち、Aで ひかり。あいている おんしつの かずだけ ともせる。かふんが おわるまで 1つは まもろう。'],
 win:['温室を守った！ Aで次の波、Bで一覧。','Shelters preserved! A: next wave; B: list.','おんしつを まもった！ Aで つぎ、Bで いちらん。'],
 all:['全8波を守った！ Aで無限、Bで一覧。','All 8 waves protected! A: Endless; B: list.','8なみ まもった！ Aで むげん、Bで いちらん。'],
 lose:['すべての温室が閉じた。Aで再挑戦、Bで一覧。','Every shelter closed. A retries; B returns.','ぜんぶの おんしつが とじた。Aで もういちど、Bで いちらん。'],
 timeout:['時間切れ。','Time over.','じかんぎれ。'],
 pause:['一時停止。MENUかAで再開。','Paused. MENU or A resumes.','おやすみ。MENUか Aで さいかい。'],
 load:['温室を準備中','Preparing lanterns','おんしつを じゅんびちゅう'],error:['温室を読み込めませんでした','Could not load the shelter','おんしつを よみこめなかった'],retry:['再読み込み','Reload','もういちど よみこむ'],
 back:['戻る','Back','もどる'],left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],
 lcd:['雨灯の温室の液晶','Lantern Shelter LCD','あめあかりの おんしつの えきしょう'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],license:['由来のライセンス','Upstream license record','もとの ライセンス']
} as const;
type Save={open:number;best:number[]};
type Hud={scene:'menu'|'field';pause:boolean;status:number;stage:number;reason:number;reader:string};
function readSave():Save{
 try{const d=JSON.parse(localStorage.getItem(saveKey)??'{}');return {open:Number.isSafeInteger(d.open)?Math.max(1,Math.min(d.open,8)):1,best:Array.from({length:9},(_,i)=>Number.isSafeInteger(d.best?.[i])?Math.max(0,Math.min(2000000000,d.best[i])):0)}}
 catch{return {open:1,best:Array(9).fill(0)}}
}
function gamepad(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;const b=(n:number)=>p.buttons[n]?.pressed;
 return ((b(14)||(p.axes[0]??0)<-.55)?L:0)|((b(15)||(p.axes[0]??0)>.55)?R:0)|((b(12)||(p.axes[1]??0)<-.55)?U:0)|((b(13)||(p.axes[1]??0)>.55)?D:0)|(b(0)?A:0)|(b(1)?B:0)|(b(9)?MENU:0);
}
export function LanternShelter({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostTimedOut=false,untimedTrial=false,trialVariant=0,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const trial=embedded&&!!onTrialEnd,locale:Locale=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(k:keyof typeof copy)=>copy[k][locale];
 const root=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null);
 const input=useRef({keys:new Map<string,number>(),touch:new Map<number,number>(),queued:0,action:(_bit:number)=>{}});
 const [load,setLoad]=useState<'wait'|'ok'|'error'>('wait'),[reload,setReload]=useState(0);
 const [hud,setHud]=useState<Hud>({scene:trial?'field':'menu',pause:false,status:0,stage:0,reason:0,reader:''});
 const live=useRef({paused,palette,locale,hostTimedOut,untimedTrial,onPlayable,onTrialEnd,onBack,onScore});
 live.current={paused,palette,locale,hostTimedOut,untimedTrial,onPlayable,onTrialEnd,onBack,onScore};
 useEffect(()=>{
  const abort=new AbortController(),ctl=input.current;ctl.keys.clear();ctl.touch.clear();ctl.queued=0;
  let core:LanternCore|undefined,save=readSave(),scene:Hud['scene']=trial?'field':'menu',idx=0,pause=false,status=0,reason=0,terminal=false,qualified=false,oldScore=0,renderKey='';
  let raf=0,prior=0,acc=0,oldPad=0,ignorePad=false,blockedBefore=false;
  const blocked=()=>live.current.paused||(live.current.hostTimedOut&&!live.current.untimedTrial)||document.hidden;
  const persist=()=>{if(!trial)try{localStorage.setItem(saveKey,JSON.stringify(save))}catch{}};
  function clear(){ctl.queued=0;ctl.keys.clear();ctl.touch.clear();ignorePad=true;acc=0}
  function publish(v?:LanternView){
   const w=words[live.current.locale],n=(k:number)=>v?.values[k]??0;
   const reader=v?w.shelter+' '+n(12)+'/'+n(29)+' · '+w.light+' '+n(15)+'/'+n(12)+' · '+w.best+' '+n(18)+' · '+(n(3)?w.endless:w.remain+' '+(n(7)-n(9))):'';
   const h={scene,pause,status,stage:idx,reason,reader},k=[...Object.values(h),live.current.locale,save.open,save.best[idx]].join('|');
   if(k!==renderKey){renderKey=k;setHud(h);}
  }
  function begin(){
   if(!core)return;core.lantern_begin(Number(trial),trial?trialVariant&1:idx);scene='field';status=reason=oldScore=0;pause=terminal=qualified=false;clear();publish(readLantern(core));
  }
  function action(bit:number){
   if(!core||blocked())return;
   if(scene==='menu'){
    if(bit===L||bit===U)idx=(idx+8)%9;if(bit===R||bit===D)idx=(idx+1)%9;
    if(bit===B||bit===MENU){live.current.onBack?.();return;}
    if(bit===A&&(idx<save.open||idx===8))begin();publish();return;
   }
   if(trial){ctl.queued|=bit&31;return;}
   if(status){
    if(bit===B||bit===MENU){scene='menu';clear();publish();}
    else if(bit===A){if(status===1)idx=Math.min(8,idx+1);begin();}return;
   }
   if(bit===MENU){pause=!pause;clear();publish(readLantern(core));return;}
   if(pause){if(bit===A){pause=false;clear();publish(readLantern(core));}return;}
   ctl.queued|=bit&31;
  }
  ctl.action=action;
  function tick(mask:number){
   if(!core||status)return;const o=live.current;status=core.lantern_tick(mask&31,0);const v=readLantern(core),n=(k:number)=>v.values[k];reason=n(20);
   if(trial&&!qualified&&n(4)){qualified=true;o.onPlayable?.();}
   if(n(18)!==oldScore){oldScore=n(18);if(!trial){save.best[idx]=Math.max(save.best[idx],n(18));persist();o.onScore?.(n(18));}}
   if(status&&!terminal){
    terminal=true;
    if(trial){if(!qualified){qualified=true;o.onPlayable?.();}if(status===1)o.onScore?.(n(18));o.onTrialEnd?.(status===1);}
    else{save.best[idx]=Math.max(save.best[idx],n(18));if(status===1)save.open=Math.max(save.open,Math.min(8,idx+2));persist();}
   }
   publish(v);
  }
  function loop(now:number){
   raf=requestAnimationFrame(loop);if(!core)return;
   const dt=prior?Math.min(100,Math.max(0,now-prior)):0;prior=now;const o=live.current,stop=blocked(),raw=gamepad();if(ignorePad&&!raw)ignorePad=false;
   const p=ignorePad?0:raw,edge=p&~oldPad;oldPad=p;
   if(stop&&!blockedBefore)clear();blockedBefore=stop;
   if(!stop)for(const bit of [L,R,U,D,A,B,MENU])if(edge&bit)action(bit);
   if(trial&&o.hostTimedOut&&!o.untimedTrial&&scene==='field'&&!status){status=core.lantern_tick(0,1);reason=core.lantern_get(20);terminal=true;publish(readLantern(core));}
   if(!stop&&scene==='field'&&!status&&!pause){
    let mask=p;for(const v of ctl.keys.values())mask|=v;for(const v of ctl.touch.values())mask|=v;
    acc+=dt;while(acc>=1000/60){const m=mask|ctl.queued;ctl.queued=0;acc-=1000/60;tick(m);if(status)break;}
   }else acc=0;
   const v=scene==='field'?readLantern(core):undefined;
   if(canvas.current){const ctx=canvas.current.getContext('2d');if(ctx)drawLantern(ctx,{scene,palette:o.palette,locale:o.locale,selected:idx,open:save.open,best:save.best[idx],pause,view:v});}
   publish(v);
   if(root.current){const el=root.current;el.dataset.lanternScene=scene;el.dataset.lanternSelected=String(idx);el.dataset.lanternOpen=String(save.open);el.dataset.lanternBest=String(save.best[idx]);el.dataset.lanternPause=String(Number(pause));el.dataset.lanternLanguage=['ja','en','kana'][o.locale];el.dataset.lanternPalette=o.palette;
    if(v){el.dataset.lanternState=JSON.stringify(v.values);scalarFields.forEach((k,i)=>el.setAttribute('data-lantern-'+k,String(v.values[i])));el.dataset.lanternPollen=String(v.values[155]);}}
  }
  setLoad('wait');publish();
  void loadLanternCore(coreUrl??assets+'core.wasm',abort.signal).then(c=>{if(abort.signal.aborted)return;core=c;if(trial)begin();setLoad('ok');focusPocketCabinet(root.current);raf=requestAnimationFrame(loop);}).catch(()=>{if(!abort.signal.aborted)setLoad('error')});
  const keydown=(e:KeyboardEvent)=>{const bit=keys[e.key]??keys[e.key.toLowerCase()];
   if(!bit||!core||!root.current?.contains(document.activeElement)||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||trial&&bit===MENU)return;
   if((e.key==='Enter'||e.key===' ')&&e.target instanceof HTMLButtonElement&&!e.target.hasAttribute('data-lantern-control'))return;
   e.preventDefault();if(blocked())return;ctl.keys.set(e.key,bit);action(bit);
  };
  const keyup=(e:KeyboardEvent)=>{if(ctl.keys.delete(e.key))e.preventDefault()};
  const blur=()=>clear();window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',blur);
  return()=>{abort.abort();cancelAnimationFrame(raf);clear();ctl.action=()=>{};window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',blur);};
 },[trial,trialVariant,coreUrl,reload]);
 function down(e:Touch<HTMLButtonElement>,bit:number){if(e.button!==0)return;e.preventDefault();root.current?.focus({preventScroll:true});e.currentTarget.setPointerCapture(e.pointerId);input.current.touch.set(e.pointerId,bit);input.current.action(bit);}
 function up(e:Touch<HTMLButtonElement>){input.current.touch.delete(e.pointerId)}
 function cancel(e:Touch<HTMLButtonElement>){if(input.current.touch.delete(e.pointerId))input.current.queued=0}
 const btn=(bit:number,label:string)=><button key={bit} type="button" aria-label={label} className={bit===MENU?'arduboy-case-reset':'arduboy-control'} data-lantern-control={bit} disabled={load!=='ok'||paused||hostTimedOut&&!untimedTrial}
 onPointerDown={e=>down(e,bit)} onPointerUp={up} onPointerCancel={cancel} onLostPointerCapture={cancel}
 onClick={e=>{if(e.detail===0&&!(typeof PointerEvent!=='undefined'&&e.nativeEvent instanceof PointerEvent&&e.nativeEvent.pointerType))input.current.action(bit)}}>{bit===MENU?'MENU':bit>=A?label:null}</button>;
 const slots:LanternShelterSlots={lcd:<canvas width={128} height={64} aria-label={t('lcd')} ref={canvas}/>,directions:[btn(U,t('up')),btn(L,t('left')),btn(D,t('down')),btn(R,t('right'))],actions:[btn(A,'A'),btn(B,'B')],menu:!embedded&&hud.scene==='field'&&!hud.status?btn(MENU,'MENU'):undefined,native:true,compact:embedded};
 const guide=hud.scene==='menu'?'menu':hud.pause?'pause':hud.status===2?(hud.reason===2?'timeout':'lose'):hud.status===1&&!trial?(hud.stage===7?'all':'win'):trial?'trial':'guide';
 return <section className="lantern-shelter arduboy-device" tabIndex={0} ref={root} lang={locale===1?'en':'ja'} aria-label={t('title')}>
 {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h3>{t('title')}</h3></header>}
 <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(guide)}</figcaption></figure>
 {load!=='ok'&&<div className="lantern-load" role={load==='error'?'alert':'status'}>{t(load==='wait'?'load':'error')}{load==='error'&&<button type="button" onClick={()=>setReload(v=>v+1)}>{t('retry')}</button>}</div>}
 {!embedded&&<footer>Night Raid (Arduboy) · Evan Barger · <a href={assets+'COPYING.txt'} target="_blank" rel="noreferrer">{t('license')}</a> · <a href={assets+'SOURCE.txt'} target="_blank" rel="noreferrer">{t('source')}</a> · <a href={assets+'BUILD.txt'} target="_blank" rel="noreferrer">{t('build')}</a></footer>}
 <span className="lantern-reader" aria-live="polite">{hud.reader}</span>
 </section>;
}
