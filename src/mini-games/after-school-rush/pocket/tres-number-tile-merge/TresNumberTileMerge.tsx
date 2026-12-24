import {useEffect,useRef,useState,type ReactNode,type PointerEvent as Touch,type KeyboardEvent as Key} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {loadTres,readTres,fields,type TresCore} from './tresCore';
import {drawTres,type TresScene,type Palette} from './tresDraw';
import './tres-number-tile-merge.css';
export type TresDeviceSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:Palette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;
 getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(s:TresDeviceSlots)=>ReactNode};
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64,CHALLENGES=8,ENDLESS=8;
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU,p:MENU};
const SAVE='learning-rogue:tres-number-tile-merge:v1';
const assets=import.meta.env.BASE_URL+'arcade/tres-number-tile-merge/';
const copy={
 title:['トレス・数札の合体工房','Tres: Number Tile Merge','トレス・すうふだの がったいこうぼう'],
 goal:['数札を合わせて12を作ろう。','Merge tiles to make 12.','すうふだを あわせて 12を つくろう。'],
 start:['Aで数札の課題を選ぼう。','Press A to select a tile challenge.','Aで すうふだの かだいへ。'],
 levels:['十字で課題か無限モードを選びAで開始。Bで戻る。','Choose a challenge or Endless with D-pad; A starts, B returns.','じゅうじで かだいか むげんを えらぶ。Aで はじめる。Bで もどる。'],
 guide:['十字で全札を1マス移動。1と2、または同じ3以上が合体。動いた列の端に次の札。Aでルール、Bで閉じる。','D-pad: slide one square. Merge 1+2 or equal 3+. Next tile enters a moved lane. A: rules; B: close.','じゅうじで ふだを 1マス ずらす。1と2、3いじょうの おなじ かずを あわせる。うごいた れつに つぎの ふだ。Aで ルール、Bで とじる。'],
 help:['1＋2＝3、3＋3＝6。大きい同じ数も足せる。Bで閉じる。','1 + 2 = 3, 3 + 3 = 6. Equal numbers above 3 merge. B closes.','1＋2＝3、3＋3＝6。おおきい おなじ かずも たせる。Bで とじる。'],
 win:['目標の数札ができた！ Aで次の課題、Bで一覧。','Target tile made! A: next challenge; B: select.','もくひょうの ふだが できた！ Aで つぎへ、Bで いちらん。'],
 shortwin:['12の数札を作った！','You made a 12 tile!','12の ふだが できた！'],
 lost:['動かせる札がありません。Aで再挑戦、Bで一覧。','No moves remain. A retries; B selects.','うごける ふだが ない。Aで もういちど、Bで いちらん。'],
 shortlost:['もう札を動かせない。','No moves remain.','もう ふだを うごかせない。'],
 endlessEnd:['無限モードの記録を保存。Aで新しい盤、Bで一覧。','Endless score saved. A: new board; B: select.','むげんの きろくを ほぞん。Aで あたらしい ばん、Bで いちらん。'],
 time:['時間切れ','Time up','じかんぎれ'],complete:['8つの課題をクリア！ 無限モードにも挑戦しよう。','All eight challenges clear! Try Endless.','8つの かだいを クリア！ むげんにも ちょうせん。'],
 pause:['一時停止','Paused','いちじていし'],again:['再読み込み','Retry','もういちど'],wait:['数札を準備中','Preparing the tiles','すうふだを じゅんびちゅう'],
 error:['数札を読み込めませんでした','The tiles could not be loaded','すうふだを よみこめなかった'],
 back:['戻る','Back','もどる'],left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],lcd:['数札の工房の液晶','Number Tile Merge LCD','すうふだの こうぼうの えきしょう'],
 source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],silent:['静かな数札パズルです。','This is a silent number puzzle.','しずかな すうふだ パズルです。'],
} as const;
type Stored={open:number;best:number;cleared:number;endlessBest:number;endlessRuns:number};
const blank=():Stored=>({open:1,best:0,cleared:0,endlessBest:0,endlessRuns:0});
function readSave():Stored{try{const s=JSON.parse(localStorage.getItem(SAVE)??'{}'),bounded=(v:unknown,max:number)=>typeof v==='number'&&Number.isInteger(v)?Math.max(0,Math.min(max,v)):0;
 return {open:Math.max(1,bounded(s.open,CHALLENGES)),best:bounded(s.best,9999999),cleared:bounded(s.cleared,255),endlessBest:bounded(s.endlessBest,9999999),endlessRuns:bounded(s.endlessRuns,9999999)};}catch{return blank();}}
const pad=()=>{const p=Array.from(navigator.getGamepads?.()??[]).find(g=>g?.connected);if(!p)return 0;const down=(i:number)=>p.buttons[i]?.pressed;return ((down(14)||(p.axes[0]??0)<-.55)?L:0)|((down(15)||(p.axes[0]??0)>.55)?R:0)|((down(12)||(p.axes[1]??0)<-.55)?U:0)|((down(13)||(p.axes[1]??0)>.55)?D:0)|(down(0)?A:0)|(down(1)?B:0)|(down(9)?MENU:0);};
export function TresNumberTileMerge({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,hostTimedOut=false,untimedTrial=false,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd,lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(k:keyof typeof copy)=>copy[k][lang];
 const root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),act=useRef<(bit:number)=>void>(()=>{});
 const [status,setStatus]=useState<'loading'|'live'|'error'>('loading'),[attempt,retry]=useState(0);
 const [hud,setHud]=useState<{scene:TresScene;stage:number;phase:number;help:boolean;pause:boolean}>({scene:short?'field':'title',stage:short?9:0,phase:0,help:false,pause:false});
 const options=useRef({paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,untimedTrial,onPlayable,onTrialEnd,onScore});
 options.current={paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,untimedTrial,onPlayable,onTrialEnd,onScore};
 useEffect(()=>{
  let core:TresCore|undefined,scene:TresScene=short?'field':'title',stage=short?9:0,save=short?blank():readSave(),localPause=false,reported=false,cut=false;
  let dirty=true,raf=0,last=0,carry=0,padPrev=0,prev='',hudKey='';
  const controller=new AbortController();setStatus('loading');
  function begin(){if(!core)return;const o=options.current;core.tm_begin(stage,+short,+(short&&!o.hostOwnsDeadline&&!o.untimedTrial),1502027+save.endlessRuns);scene='field';reported=false;cut=false;carry=0;localPause=false;dirty=true;sync();}
  function commit(){try{localStorage.setItem(SAVE,JSON.stringify(save));}catch{/* play without storage */}}
  function finish(phase:number){
   if(!core||!phase||reported)return;reported=true;const o=options.current,points=core.tm_get(6);
   if(short){if(phase===1){o.onPlayable?.();o.onScore?.(points);}if(!cut)o.onTrialEnd?.(phase===1);return;}
   if(phase===1&&stage<CHALLENGES){save={...save,open:Math.max(save.open,Math.min(CHALLENGES,stage+2)),best:Math.max(save.best,points),cleared:save.cleared|(1<<stage)};commit();o.onScore?.(points);}
   else if(phase===2&&stage===ENDLESS){save={...save,endlessBest:Math.max(save.endlessBest,points),best:Math.max(save.best,points),endlessRuns:Math.min(9999999,save.endlessRuns+1)};commit();o.onScore?.(points);}
  }
  function sync(){
   if(!core||!root.current)return;const v=scene==='field'?readTres(core):undefined,o=options.current,r=root.current;
   const phase=v?.state.phase??0,help=!!v?.state.help;
   Object.assign(r.dataset,{tresScene:scene,tresStage:String(stage),tresOpen:String(save.open),tresCut:String(+cut),tresUntimed:String(+o.untimedTrial),tresPalette:o.palette,tresLanguage:o.languageMode,tresPause:String(+localPause),tresEndlessbest:String(save.endlessBest)});
   if(v){for(const k of fields)r.setAttribute('data-tres-'+k,String(v.state[k]));r.dataset.tresBoard=v.board.join(',');}
   else{r.dataset.tresPhase='0';r.dataset.tresHelp='0';}
   const key=[scene,stage,phase,+help,+localPause].join(':');if(key!==hudKey){hudKey=key;setHud({scene,stage,phase,help,pause:localPause});}
   if(dirty&&lcd.current){const ctx=lcd.current.getContext('2d');if(ctx)drawTres(ctx,{scene,stage,open:save.open,best:save.best,endlessBest:save.endlessBest,cleared:save.cleared,view:v,lang:o.languageMode==='ENGLISH'?1:o.languageMode==='HIRAGANA'?2:0,palette:o.palette,pause:localPause});dirty=false;}
  }
  function input(bit:number){
   const o=options.current;if(!core||o.paused||document.hidden||(o.hostTimedOut&&!o.untimedTrial))return;
   if(scene==='title'){if(bit===A){stage=save.open-1;scene='levels';}}
   else if(scene==='levels'){if(bit===A)begin();else if(bit===B)scene='title';else if([L,R,U,D].includes(bit)){const choices=[...Array.from({length:save.open},(_,i)=>i),ENDLESS];const i=choices.indexOf(stage);stage=choices[(i+choices.length+(bit===R||bit===D?1:-1))%choices.length];}}
   else if(scene==='complete'){if(bit===A||bit===B){stage=ENDLESS;scene='levels';}}
   else{
    const phase=core.tm_get(0);
    if(phase){if(!short){if(bit===B){scene='levels';localPause=false;}else if(bit===A){if(phase===1&&stage===CHALLENGES-1)scene='complete';else{if(phase===1)stage++;begin();}}}}
    else if(bit===MENU&&!short){localPause=!localPause;carry=0;}
    else if(!localPause&&bit!==MENU){finish(core.tm_press(bit));}
   }
   dirty=true;sync();
  }
  act.current=input;
  function frame(now:number){
   raf=requestAnimationFrame(frame);if(!core)return;const o=options.current,blocked=o.paused||document.hidden||localPause;
   if(short&&o.hostTimedOut&&!o.untimedTrial&&!cut&&!core.tm_get(0)){cut=true;finish(core.tm_cut());dirty=true;}
   const buttons=pad(),edges=buttons&~padPrev;padPrev=buttons;
   if(!o.paused&&!document.hidden)for(const k of [L,R,U,D,A,B,MENU])if(edges&k)input(k);
   const delta=last?Math.min(100,Math.max(0,now-last)):0;last=now;
   if(!blocked&&scene==='field'&&!core.tm_get(0)){carry+=delta;while(carry>=1000/30){carry-=1000/30;const old=core.tm_get(12);finish(core.tm_clock());if(old>=0&&Math.ceil(old/30)!==Math.ceil(core.tm_get(12)/30)||core.tm_get(0))dirty=true;}}
   else carry=0;
   const signature=o.palette+':'+o.languageMode+':'+o.untimedTrial+':'+blocked;if(signature!==prev){prev=signature;dirty=true;}sync();
  }
  void loadTres(coreUrl??assets+'core.wasm',controller.signal).then(c=>{if(controller.signal.aborted)return;core=c;if(short)begin();setStatus('live');dirty=true;sync();focusPocketCabinet(root.current);raf=requestAnimationFrame(frame);}).catch(()=>{if(!controller.signal.aborted)setStatus('error');});
  return ()=>{controller.abort();cancelAnimationFrame(raf);act.current=()=>{};};
 },[short,coreUrl,attempt,untimedTrial]);
 function key(e:Key<HTMLElement>){const bit=keys[e.key]??keys[e.key.toLowerCase()];if(!bit||e.repeat||e.altKey||e.metaKey||e.ctrlKey)return;const target=e.target as HTMLElement;
  if((e.key==='Enter'||e.key===' ')&&target.tagName==='BUTTON'&&!target.hasAttribute('data-tres-control'))return;e.preventDefault();act.current(bit);}
 function touch(e:Touch<HTMLButtonElement>,bit:number){if(e.button!==0)return;e.preventDefault();root.current?.focus({preventScroll:true});act.current(bit);}
 function button(bit:number,label:string,ch:string){return <button type="button" key={bit} aria-label={label} data-tres-control={bit} className={bit===MENU?'arduboy-case-reset':'arduboy-control'} disabled={status!=='live'||paused||(hostTimedOut&&!untimedTrial)}
 onPointerDown={e=>touch(e,bit)} onClick={e=>{if(e.detail===0&&!(typeof PointerEvent!=='undefined'&&e.nativeEvent instanceof PointerEvent&&e.nativeEvent.pointerType)){root.current?.focus();act.current(bit);}}}>{ch}</button>;}
 const slots:TresDeviceSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t('lcd')}/>,directions:[button(U,t('up'),'▲'),button(L,t('left'),'◀'),button(D,t('down'),'▼'),button(R,t('right'),'▶')],
 actions:[button(B,'B','B'),button(A,'A','A')],menu:!short&&hud.scene==='field'&&!hud.phase?button(MENU,t('pause'),'MENU'):undefined,native:true,compact:short};
 const msg=hud.scene==='title'?'start':hud.scene==='levels'?'levels':hud.scene==='complete'?'complete':hud.phase===1?(short?'shortwin':'win'):hud.phase===2?(short?'shortlost':hud.stage===ENDLESS?'endlessEnd':'lost'):hud.phase===3?'time':hud.pause?'pause':hud.help?'help':'guide';
 return <section className="tres-number-tile-merge arduboy-device" tabIndex={0} ref={root} lang={lang===1?'en':'ja'} aria-label={t('title')} onKeyDown={key}>
  {!embedded&&<header><h3>{t('title')}</h3>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}</header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption aria-live="polite">{status==='loading'?t('wait'):status==='error'?<>{t('error')} <button onClick={()=>retry(i=>i+1)}>{t('again')}</button></>:t(msg)}</figcaption></figure>
  {!embedded&&<footer>Tres · Casey Gold (cajogold) · <a href={assets+'COPYING.txt'} target="_blank" rel="noreferrer">MIT</a> · <a href={assets+'SOURCE.txt'} target="_blank" rel="noreferrer">{t('source')}</a> · <a href={assets+'BUILD.txt'} target="_blank" rel="noreferrer">{t('build')}</a><span> · {t('silent')}</span></footer>}
 </section>;
}
export const tresNumberTileGoal={ja:copy.goal[0],en:copy.goal[1],hiragana:copy.goal[2]} as const;
