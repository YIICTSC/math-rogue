import {useEffect,useRef,useState,type ReactNode,type PointerEvent as Touch,type KeyboardEvent as Key} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {loadLeword,readLeword,fields,type LewordCore} from './lewordCore';
import {drawLeword,type LewordScene,type Palette} from './lewordDraw';
import './leword-vocabulary.css';
export type LewordDeviceSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:Palette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;trialSeed?:number;
 getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(s:LewordDeviceSlots)=>ReactNode};
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU,p:MENU};
const saveKey='learning-rogue:leword-vocabulary:v1',assets=import.meta.env.BASE_URL+'arcade/leword-vocabulary/';
const copy={
 title:['ルワード・ことばの観測室','LeWord: Vocabulary Lab','ルワード・ことばの かんそくしつ'],
 goal:['文字の手がかりから隠れた言葉を当てよう。','Discover the hidden word from its letter clues.','もじの てがかりから かくれた ことばを あてよう。'],
 start:['Aでことばの課題へ。','A: select a word bank.','Aで ことばの かだいへ。'],
 levels:['十字で課題を選びAで開始。Bで戻る。','Choose a bank with D-pad. A starts, B returns.','じゅうじで かだいを えらぶ。Aで はじめる。Bで もどる。'],
 guide:['十字で文字を選びAで追加。5文字になったらAで提出。Bで消去、空欄でBは候補一覧。緑＝位置も一致、黄＝別の位置、灰＝含まれない。','D-pad selects a letter; A adds it. A submits five letters. B erases, B on empty opens the bank. Green: exact; gold: elsewhere; gray: absent.','じゅうじで もじを えらびAで いれる。5もじでA。Bで けす、からでBは こうほ。みどり＝あたり、きいろ＝べつの ばしょ、はいいろ＝なし。'],
 help:['この課題で使える6つの言葉。AまたはBで閉じる。','Six valid words for this bank. A or B closes.','つかえる 6つの ことば。AかBで とじる。'],
 win:['正解！ Aで次の課題、Bで一覧。','Correct! A: next bank. B: select.','せいかい！ Aで つぎ、Bで いちらん。'],
 shortwin:['かくれた言葉を当てた！','You found the word!','かくれた ことばを あてた！'],
 lost:['回数がなくなりました。Aで再挑戦、Bで一覧。','No attempts left. A retries, B selects.','もう かいすうが ない。Aで もういちど、Bで いちらん。'],
 shortlost:['回数がなくなりました。','No attempts left.','もう かいすうが ない。'],
 complete:['全8課題をクリア！ Aで一覧。','All eight word banks clear! A: select.','8つの かだい クリア！ Aで いちらん。'],
 invalid:['候補にない言葉です。Bで消して作り直そう。試行回数は減りません。','Not a bank word. Erase with B and try again; no attempt is lost.','こうほに ない ことば。Bで けして なおそう。かいすうは へらない。'],
 time:['時間切れ','Time up','じかんぎれ'],pause:['一時停止','Paused','いちじていし'],
 loading:['ことばを準備中','Preparing word bank','ことばを じゅんびちゅう'],error:['読み込みに失敗しました','Could not load the words','よみこめなかった'],retry:['再読み込み','Retry','もういちど'],
 back:['戻る','Back','もどる'],left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],
 lcd:['ことばの観測室の液晶','Vocabulary Lab LCD','ことばの かんそくしつの えきしょう'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],silent:['静かなことばパズルです。','This is a silent word puzzle.','しずかな ことば パズルです。']
} as const;
type Save={open:number;best:number;cleared:number;plays:number};
const blank=():Save=>({open:1,best:0,cleared:0,plays:0});
function readSave():Save{try{const v=JSON.parse(localStorage.getItem(saveKey)??'{}'),n=(x:unknown,m:number)=>typeof x==='number'&&Number.isInteger(x)?Math.max(0,Math.min(m,x)):0;return{open:Math.max(1,n(v.open,8)),best:n(v.best,999999),cleared:n(v.cleared,255),plays:n(v.plays,999999)};}catch{return blank();}}
const pad=()=>{const p=Array.from(navigator.getGamepads?.()??[]).find(g=>g?.connected);if(!p)return 0;const down=(i:number)=>p.buttons[i]?.pressed;return ((down(14)||(p.axes[0]??0)<-.55)?L:0)|((down(15)||(p.axes[0]??0)>.55)?R:0)|((down(12)||(p.axes[1]??0)<-.55)?U:0)|((down(13)||(p.axes[1]??0)>.55)?D:0)|(down(0)?A:0)|(down(1)?B:0)|(down(9)?MENU:0);};
export function LewordVocabulary({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostTimedOut=false,untimedTrial=false,trialSeed=1,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const short=embedded&&!!onTrialEnd,lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(k:keyof typeof copy)=>copy[k][lang];
 const root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),act=useRef<(bit:number)=>void>(()=>{});
 const [status,setStatus]=useState<'loading'|'live'|'error'>('loading'),[attempt,retry]=useState(0);
 const [hud,setHud]=useState({scene:(short?'field':'title') as LewordScene,phase:0,help:false,invalid:false,pause:false});
 const opt=useRef({paused,palette,languageMode,hostTimedOut,untimedTrial,onPlayable,onTrialEnd,onScore,trialSeed});
 opt.current={paused,palette,languageMode,hostTimedOut,untimedTrial,onPlayable,onTrialEnd,onScore,trialSeed};
 useEffect(()=>{
  let core:LewordCore|undefined,scene:LewordScene=short?'field':'title',stage=short?8:0,save=short?blank():readSave(),localPause=false,reported=false,qual=false,cut=false;
  let dirty=true,raf=0,padPrev=0,prev='',hudKey='';
  const abort=new AbortController();setStatus('loading');
  function commit(){try{localStorage.setItem(saveKey,JSON.stringify(save));}catch{}}
  function sync(){if(!core||!root.current)return;const v=scene==='field'?readLeword(core):undefined,o=opt.current,r=root.current,phase=v?.state.phase??0;
   const help=!!v?.state.help,invalid=!!v?.state.invalid;
   Object.assign(r.dataset,{lewordScene:scene,lewordStage:String(stage),lewordOpen:String(save.open),lewordCut:String(+cut),lewordUntimed:String(+o.untimedTrial),lewordLeft:'-1',lewordPalette:o.palette,lewordLanguage:o.languageMode,lewordPause:String(+localPause),lewordBest:String(save.best)});
   if(v){for(const k of fields)r.setAttribute('data-leword-'+k,String(v.state[k]));r.dataset.lewordKeys=v.keys.join(',');r.dataset.lewordHistory=v.history.join(',');r.dataset.lewordMarks=v.marks.join(',');r.dataset.lewordCurrent=v.current.join(',');}
   else{r.dataset.lewordPhase='0';r.dataset.lewordHelp='0';}
   const hk=[scene,stage,phase,+help,+invalid,+localPause].join(':');if(hk!==hudKey){hudKey=hk;setHud({scene,phase,help,invalid,pause:localPause});}
   if(dirty&&lcd.current){const ctx=lcd.current.getContext('2d');if(ctx)drawLeword(ctx,{scene,stage,open:save.open,best:save.best,cleared:save.cleared,view:v,lang:o.languageMode==='ENGLISH'?1:o.languageMode==='HIRAGANA'?2:0,palette:o.palette,pause:localPause});dirty=false;}
  }
  function begin(){if(!core)return;const o=opt.current;core.leword_begin(stage,+(o.languageMode==='ENGLISH'),short?o.trialSeed:1+save.plays,+short);scene='field';reported=false;qual=false;cut=false;localPause=false;dirty=true;sync();}
  function finish(){if(!core)return;const o=opt.current,phase=core.leword_get(8),points=core.leword_get(10);
   if(short&&!qual&&core.leword_get(12)>0){qual=true;o.onPlayable?.();}
   if(!phase||reported)return;reported=true;
   if(short){if(phase===1)o.onScore?.(points);if(!cut)o.onTrialEnd?.(phase===1);return;}
   if(phase===1){save={open:Math.max(save.open,Math.min(8,stage+2)),best:Math.max(save.best,points),cleared:save.cleared|(1<<stage),plays:save.plays+1};commit();o.onScore?.(points);}
   else if(phase===2){save={...save,plays:save.plays+1};commit();}
  }
  function input(bit:number){const o=opt.current;if(!core||o.paused||document.hidden||(o.hostTimedOut&&!o.untimedTrial))return;
   if(scene==='title'){if(bit===A){stage=save.open-1;scene='levels';}}
   else if(scene==='levels'){if(bit===A)begin();else if(bit===B)scene='title';else if([L,R,U,D].includes(bit))stage=(stage+save.open+(bit===R||bit===D?1:-1))%save.open;}
   else if(scene==='complete'){if(bit===A||bit===B){stage=save.open-1;scene='levels';}}
   else{const phase=core.leword_get(8);if(phase){if(!short){if(bit===B)scene='levels';else if(bit===A){if(phase===1&&stage===7)scene='complete';else{if(phase===1)stage++;begin();}}}}
    else if(bit===MENU&&!short)localPause=!localPause;else if(!localPause&&bit!==MENU){core.leword_tick(bit);dirty=true;sync();finish();}}
   dirty=true;sync();
  }
  act.current=input;
  function frame(){raf=requestAnimationFrame(frame);if(!core)return;const o=opt.current;
   if(short&&o.hostTimedOut&&!o.untimedTrial&&!cut&&scene==='field'&&!core.leword_get(8)){cut=true;core.leword_cut();dirty=true;sync();finish();}
   const mask=pad(),edges=mask&~padPrev;padPrev=mask;if(!o.paused&&!document.hidden)for(const k of [L,R,U,D,A,B,MENU])if(edges&k)input(k);
   const signature=o.palette+':'+o.languageMode+':'+o.untimedTrial+':'+o.paused;if(signature!==prev){prev=signature;dirty=true;sync();}
  }
  void loadLeword(coreUrl??assets+'core.wasm',abort.signal).then(c=>{if(abort.signal.aborted)return;core=c;if(short)begin();setStatus('live');dirty=true;sync();focusPocketCabinet(root.current);raf=requestAnimationFrame(frame);}).catch(()=>{if(!abort.signal.aborted)setStatus('error');});
  return ()=>{abort.abort();cancelAnimationFrame(raf);act.current=()=>{};};
 },[short,coreUrl,attempt]);
 function key(e:Key<HTMLElement>){const bit=keys[e.key]??keys[e.key.toLowerCase()];if(!bit||e.repeat||e.altKey||e.metaKey||e.ctrlKey)return;const target=e.target as HTMLElement;
  if((e.key==='Enter'||e.key===' ')&&target.tagName==='BUTTON'&&!target.hasAttribute('data-leword-control'))return;e.preventDefault();act.current(bit);}
 function tap(e:Touch<HTMLButtonElement>,bit:number){if(e.button!==0)return;e.preventDefault();root.current?.focus({preventScroll:true});act.current(bit);}
 function button(bit:number,label:string,ch:string){return <button type="button" key={bit} aria-label={label} data-leword-control={bit} className={bit===MENU?'arduboy-case-reset':'arduboy-control'} disabled={status!=='live'||paused||(hostTimedOut&&!untimedTrial)}
 onPointerDown={e=>tap(e,bit)} onClick={e=>{if(e.detail===0&&!(typeof PointerEvent!=='undefined'&&e.nativeEvent instanceof PointerEvent&&e.nativeEvent.pointerType)){root.current?.focus();act.current(bit);}}}>{ch}</button>;}
 const slots:LewordDeviceSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t('lcd')}/>,directions:[button(U,t('up'),'▲'),button(L,t('left'),'◀'),button(D,t('down'),'▼'),button(R,t('right'),'▶')],actions:[button(B,'B','B'),button(A,'A','A')],menu:!short&&hud.scene==='field'&&!hud.phase?button(MENU,t('pause'),'MENU'):undefined,native:true,compact:short};
 const msg=hud.scene==='title'?'start':hud.scene==='levels'?'levels':hud.scene==='complete'?'complete':hud.phase===1?(short?'shortwin':'win'):hud.phase===2?(short?'shortlost':'lost'):hud.phase===3?'time':hud.pause?'pause':hud.help?'help':hud.invalid?'invalid':'guide';
 return <section className="leword-vocabulary arduboy-device" ref={root} tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')} onKeyDown={key}>
  {!embedded&&<header><h3>{t('title')}</h3>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}</header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption aria-live="polite">{status==='loading'?t('loading'):status==='error'?<>{t('error')} <button onClick={()=>retry(i=>i+1)}>{t('retry')}</button></>:t(msg)}</figcaption></figure>
  {!embedded&&<footer>LeWord · Press Play On Tape · <a href={assets+'COPYING.txt'} target="_blank" rel="noreferrer">BSD-3-Clause</a> · <a href={assets+'SOURCE.txt'} target="_blank" rel="noreferrer">{t('source')}</a> · <a href={assets+'BUILD.txt'} target="_blank" rel="noreferrer">{t('build')}</a> · {t('silent')}</footer>}
 </section>;
}
export const lewordGoal={ja:copy.goal[0],en:copy.goal[1],hiragana:copy.goal[2]} as const;
