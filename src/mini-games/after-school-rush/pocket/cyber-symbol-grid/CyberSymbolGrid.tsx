import {useEffect,useRef,useState,type ReactNode,type PointerEvent as Touch,type KeyboardEvent as Key} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {loadCyber,readCyber,fields,type CyberCore} from './cyberCore';
import {drawCyber,type CyberScene,type Palette} from './cyberDraw';
import './cyber-symbol-grid.css';
export type CyberDeviceSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:Palette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;
 getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(s:CyberDeviceSlots)=>ReactNode};
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64,LEVELS=10;
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU,p:MENU};
const SAVE='learning-rogue:cyber-symbol-grid:v1';
const assets=import.meta.env.BASE_URL+'arcade/cyber-symbol-grid/';
const copy={
 title:['サイバーコード・放課後の符号盤','CyberHack: Symbol Grid Workshop','サイバーコード・ほうかごの ふごうばん'],
 goal:['符号の目標2つを完成させよう。','Complete both symbol sequences.','ふごうの もくひょうを 2つ そろえよう。'],
 start:['Aで符号盤へ。','Press A to open the board.','Aで ふごうばんへ。'],
 levels:['十字で盤を選びAで開始。Bで戻る。','Choose a board with D-pad, A starts, B returns.','じゅうじで ばんを えらぶ。Aで はじめる。Bで もどる。'],
 guide:['横→縦→横の順に符号を選ぶ。Aで記録、Bで目標確認。使ったマスは再利用できない。','Alternate row and column. A adds a symbol, B reviews goals. A used cell cannot be picked again.','よこ、たて、よこの じゅんに えらぶ。Aで きろく、Bで もくひょう。つかった マスは つかえない。'],
 review:['目標の符号を確認中。上下で目標、Bで盤に戻る。','Review goal sequences with up/down. B returns to the board.','もくひょうを かくにん。じょうげで えらび、Bで ばんへ。'],
 win:['目標点に到達！ Aで次の盤へ、Bで一覧。','Target reached! A: next board; B: list.','もくひょう クリア！ Aで つぎの ばんへ、Bで いちらん。'],
 shortwin:['2つの符号の目標を完成！','Both symbol goals complete!','ふごうの もくひょう 2つ かんせい！'],
 lost:['空き枠がなくなりました。Aで再挑戦、Bで一覧。','No valid slots left. A retries; B returns to list.','あきが なくなった。Aで もういちど、Bで いちらん。'],
 shortlost:['目標の符号がそろわなかった。','The required sequences were not completed.','もくひょうの ふごうが そろわなかった。'],
 time:['時間切れ','Time up','じかんぎれ'],complete:['10盤すべて完成！','All ten boards complete!','10の ばんを ぜんぶ クリア！'],
 pause:['一時停止','Paused','いちじていし'],again:['再読み込み','Retry','もういちど'],wait:['符号盤を準備中','Preparing the grid','ふごうばんを じゅんびちゅう'],
 error:['符号盤を読み込めませんでした','The symbol grid could not be loaded','ふごうばんを よみこめなかった'],
 back:['戻る','Back','もどる'],left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],lcd:['符号盤の液晶','Symbol Grid LCD','ふごうばんの えきしょう'],
 source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],silent:['この符号盤は静かなパズルです。','This cabinet is a silent puzzle.','しずかな パズルです。'],
} as const;
type Stored={open:number;best:number;cleared:number};
function readSave():Stored{try{const z=JSON.parse(localStorage.getItem(SAVE)??'{}');return {open:Math.max(1,Math.min(LEVELS,Number.isInteger(z.open)?z.open:1)),best:Math.max(0,Math.min(2000,Number.isInteger(z.best)?z.best:0)),cleared:Number.isInteger(z.cleared)?z.cleared&1023:0};}catch{return {open:1,best:0,cleared:0};}}
const pad=()=>{const p=Array.from(navigator.getGamepads?.()??[]).find(g=>g?.connected);if(!p)return 0;const down=(i:number)=>p.buttons[i]?.pressed;return ((down(14)||(p.axes[0]??0)<-.55)?L:0)|((down(15)||(p.axes[0]??0)>.55)?R:0)|((down(12)||(p.axes[1]??0)<-.55)?U:0)|((down(13)||(p.axes[1]??0)>.55)?D:0)|(down(0)?A:0)|(down(1)?B:0)|(down(9)?MENU:0);};
export function CyberSymbolGrid({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,hostTimedOut=false,untimedTrial=false,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd,lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0;
 const t=(k:keyof typeof copy)=>copy[k][lang];
 const root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),act=useRef<(bit:number)=>void>(()=>{});
 const [status,setStatus]=useState<'loading'|'live'|'error'>('loading'),[attempt,retry]=useState(0);
 const [hud,setHud]=useState<{scene:CyberScene;stage:number;phase:number;review:boolean;pause:boolean}>({scene:short?'field':'title',stage:short?10:0,phase:0,review:false,pause:false});
 const options=useRef({paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,untimedTrial,onPlayable,onTrialEnd,onScore});
 options.current={paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,untimedTrial,onPlayable,onTrialEnd,onScore};
 useEffect(()=>{
  let core:CyberCore|undefined,scene:CyberScene=short?'field':'title',stage=short?10:0,save=short?{open:1,best:0,cleared:0}:readSave(),localPause=false,reported=false,cut=false;
  let dirty=true,raf=0,last=0,carry=0,padPrev=0,prev='',hudKey='';
  const controller=new AbortController();
  setStatus('loading');
  function begin(){if(!core)return;const o=options.current;core.sg_begin(stage,+short,+(short&&!o.hostOwnsDeadline&&!o.untimedTrial));scene='field';reported=false;cut=false;carry=0;localPause=false;dirty=true;sync();}
  function finish(phase:number){
   if(!core||!phase||reported)return;reported=true;const o=options.current;
   if(phase===1){const points=core.sg_get(9);
    if(short){o.onPlayable?.();o.onScore?.(points);}
    else {save={open:Math.max(save.open,Math.min(LEVELS,stage+2)),best:Math.max(save.best,points),cleared:save.cleared|(1<<stage)};try{localStorage.setItem(SAVE,JSON.stringify(save));}catch{}o.onScore?.(points);}
   }
   if(short&&!cut)o.onTrialEnd?.(phase===1);
  }
  function sync(){
   if(!core||!root.current)return;const v=scene==='field'?readCyber(core):undefined,o=options.current,r=root.current;
   const phase=v?.state.phase??0,review=!!v?.state.review;
   Object.assign(r.dataset,{cyberScene:scene,cyberStage:String(stage),cyberOpen:String(save.open),cyberCut:String(+cut),cyberUntimed:String(+o.untimedTrial),cyberPalette:o.palette,cyberLanguage:o.languageMode});
   if(v){for(const k of fields)r.setAttribute('data-cyber-'+k,String(v.state[k]));r.dataset.cyberGrid=v.grid.join('');r.dataset.cyberUsed=v.used.join(',');r.dataset.cyberBuffer=v.buffer.join('');r.dataset.cyberGoals=v.goals.map(g=>g.symbols.join('')).join('|');}
   else{r.dataset.cyberPhase='0';r.dataset.cyberReview='0';}
   const key=[scene,stage,phase,+review,+localPause].join(':');
   if(key!==hudKey){hudKey=key;setHud({scene,stage,phase,review,pause:localPause});}
   if(dirty&&lcd.current){const ctx=lcd.current.getContext('2d');if(ctx)drawCyber(ctx,{scene,stage,open:save.open,best:save.best,view:v,en:o.languageMode==='ENGLISH',palette:o.palette,pause:localPause});dirty=false;}
  }
  function input(bit:number){
   const o=options.current;if(!core||o.paused||document.hidden||(o.hostTimedOut&&!o.untimedTrial))return;
   if(scene==='title'){if(bit===A){stage=save.open-1;scene='levels';}}
   else if(scene==='levels'){if(bit===A)begin();else if(bit===B)scene='title';else if(bit===L||bit===U)stage=Math.max(0,stage-1);else if(bit===R||bit===D)stage=Math.min(save.open-1,stage+1);}
   else if(scene==='complete'){if(bit===A||bit===B){stage=save.open-1;scene='levels';}}
   else{
    const phase=core.sg_get(0);
    if(phase){if(!short){if(bit===B){stage=save.open-1;scene='levels';localPause=false;}else if(bit===A){if(phase===1&&stage===LEVELS-1)scene='complete';else{if(phase===1)stage++;begin();}}}}
    else if(bit===MENU&&!short){localPause=!localPause;carry=0;}
    else if(!localPause&&bit!==MENU){finish(core.sg_press(bit));}
   }
   dirty=true;sync();
  }
  act.current=input;
  function frame(now:number){
   raf=requestAnimationFrame(frame);if(!core)return;const o=options.current,blocked=o.paused||document.hidden||localPause;
   if(short&&o.hostTimedOut&&!o.untimedTrial&&!cut&&!core.sg_get(0)){cut=true;finish(core.sg_cut());dirty=true;}
   const buttons=pad(),edges=buttons&~padPrev;padPrev=buttons;
   if(!o.paused&&!document.hidden)for(const k of [L,R,U,D,A,B,MENU])if(edges&k)input(k);
   const delta=last?Math.min(100,Math.max(0,now-last)):0;last=now;
   if(!blocked&&scene==='field'&&!core.sg_get(0)){carry+=delta;while(carry>=1000/30){carry-=1000/30;const old=core.sg_get(15);finish(core.sg_clock());if(old>=0&&Math.ceil(old/30)!==Math.ceil(core.sg_get(15)/30)||core.sg_get(0))dirty=true;}}
   else carry=0;
   const signature=o.palette+':'+o.languageMode+':'+o.untimedTrial+':'+blocked;if(signature!==prev){prev=signature;dirty=true;}
   sync();
  }
  void loadCyber(coreUrl??assets+'core.wasm',controller.signal).then(c=>{if(controller.signal.aborted)return;core=c;if(short)begin();setStatus('live');dirty=true;sync();focusPocketCabinet(root.current);raf=requestAnimationFrame(frame);}).catch(()=>{if(!controller.signal.aborted)setStatus('error');});
  return ()=>{controller.abort();cancelAnimationFrame(raf);act.current=()=>{};};
 },[short,coreUrl,attempt,untimedTrial]);
 function key(e:Key<HTMLElement>){const bit=keys[e.key]??keys[e.key.toLowerCase()];if(!bit||e.repeat||e.altKey||e.metaKey||e.ctrlKey)return;const target=e.target as HTMLElement;
  if((e.key==='Enter'||e.key===' ')&&target.tagName==='BUTTON'&&!target.hasAttribute('data-cyber-control'))return;e.preventDefault();act.current(bit);}
 function touch(e:Touch<HTMLButtonElement>,bit:number){if(e.button!==0)return;e.preventDefault();root.current?.focus({preventScroll:true});act.current(bit);}
 function button(bit:number,label:string,ch:string){return <button type="button" key={bit} aria-label={label} data-cyber-control={bit} className={bit===MENU?'arduboy-case-reset':'arduboy-control'} disabled={status!=='live'||paused||(hostTimedOut&&!untimedTrial)}
 onPointerDown={e=>touch(e,bit)} onClick={e=>{if(e.detail===0&&!(typeof PointerEvent!=='undefined'&&e.nativeEvent instanceof PointerEvent&&e.nativeEvent.pointerType)){root.current?.focus();act.current(bit);}}}>{ch}</button>;}
 const slots:CyberDeviceSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t('lcd')}/>,directions:[button(U,t('up'),'▲'),button(L,t('left'),'◀'),button(D,t('down'),'▼'),button(R,t('right'),'▶')],
 actions:[button(B,'B','B'),button(A,'A','A')],menu:!short&&hud.scene==='field'&&!hud.phase?button(MENU,t('pause'),'MENU'):undefined,native:true,compact:short};
 const msg=hud.scene==='title'?'start':hud.scene==='levels'?'levels':hud.scene==='complete'?'complete':hud.phase===1?(short?'shortwin':'win'):hud.phase===2?(short?'shortlost':'lost'):hud.phase===3?'time':hud.pause?'pause':hud.review?'review':'guide';
 return <section className="cyber-symbol-grid arduboy-device" tabIndex={0} ref={root} lang={lang===1?'en':'ja'} aria-label={t('title')} onKeyDown={key}>
  {!embedded&&<header><h3>{t('title')}</h3>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}</header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption aria-live="polite">{status==='loading'?t('wait'):status==='error'?<>{t('error')} <button onClick={()=>retry(i=>i+1)}>{t('again')}</button></>:t(msg)}</figcaption></figure>
  {!embedded&&<footer>Cyberhack · Filmote / Press Play On Tape · <a href={assets+'COPYING.txt'} target="_blank" rel="noreferrer">BSD-3-Clause</a> · <a href={assets+'SOURCE.txt'} target="_blank" rel="noreferrer">{t('source')}</a> · <a href={assets+'BUILD.txt'} target="_blank" rel="noreferrer">{t('build')}</a><span> · {t('silent')}</span></footer>}
 </section>;
}
export const cyberSymbolGridGoal={ja:copy.goal[0],en:copy.goal[1],hiragana:copy.goal[2]} as const;
