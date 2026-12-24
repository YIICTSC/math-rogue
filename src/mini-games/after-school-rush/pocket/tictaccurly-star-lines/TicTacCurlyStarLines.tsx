import {useEffect,useRef,useState,type ReactNode,type PointerEvent as Touch} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {loadCurlyCore,readCurlyCore,type CurlyCore,type CurlyView} from './curlyCore';
import {drawCurly,type Palette,type Scene} from './curlyDraw';
import './tictaccurly-star-lines.css';
export type CurlyDeviceSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:Palette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;trialVariant?:number;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(n:number)=>void;onBack?:()=>void;renderDevice?:(slots:CurlyDeviceSlots)=>ReactNode};
const L=1,R=2,U=4,D=8,A=16,B=32,SAVE='learning-rogue:tictaccurly-star-lines:v1';
const assets=import.meta.env.BASE_URL+'arcade/tictaccurly-star-lines/';
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:B};
const copy={
 title:['チックタックカーリー 放課後の星ならべ','TicTacCurly: After-school Star Lines','チックタックカーリー ほうかごの ほしならべ'],
 guide:['十字で場所を選び、Aで印を置く。相手より先に縦・横・ななめに3つ。引き分けもある。Bで一時停止。','D-pad selects; A places a mark. Make three in a row, column or diagonal before the rival. Draws are possible. B pauses.','じゅうじで ばしょを えらび、Aで しるしを おく。あいてより さきに たて・よこ・ななめに 3つ。Bで とめる。'],
 trial:['十字で場所を選び、Aで星を置く。月より先に縦・横・ななめに3つをそろえよう。','D-pad selects; A places a star. Make three in a row, column or diagonal before the moons.','じゅうじで ばしょを えらび、Aで ほしを おく。つきより さきに たて・よこ・ななめに 3つ。'],
 start:['Aで対局選択へ。Bで戻る。','A: Select a match. B: Back.','Aで たいきょくを えらぶ。Bで もどる。'],
 setup:['上下で難易度またはふたり対戦を選び、Aで決定。','Up/down chooses a difficulty or local 2 players. A starts.','うえ・したで むずかしさ、ふたり たいせんを えらぶ。Aで けってい。'],
 result:['Aでもう一局。負けた側が次の先手。引き分けなら交代。Bで選択。','A: Play again. The losing side starts next; on a draw the starter alternates. B: Match modes.','Aで もういちど。まけた ほうが せんて。ひきわけは こうたい。Bで えらぶ。'],
 pause:['一時停止。AかBで再開。','Paused. A or B resumes.','いちじていし。AかBで さいかい。'],
 star:['星の番','Star turn','ほしの ばん'],moon:['月の番','Moon turn','つきの ばん'],cpu:['相手の番','CPU turn','あいての ばん'],
 win:['星の勝ち','Star wins','ほしの かち'],loss:['月の勝ち','Moon wins','つきの かち'],draw:['引き分け','Draw','ひきわけ'],time:['時間切れ','Time over','じかんぎれ'],
 up:['上','Up','うえ'],down:['下','Down','した'],left:['左','Left','ひだり'],right:['右','Right','みぎ'],back:['戻る','Back','もどる'],
 lcd:['放課後の星ならべの液晶','After-school Star Lines LCD','ほうかごの ほしならべの えきしょう'],
 wait:['盤面を準備中','Preparing the board','ばんめんを じゅんびちゅう'],error:['盤面を読み込めなかった','Could not load the board','ばんめんを よみこめなかった'],retry:['再読み込み','Reload','もういちど'],
 source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],
} as const;
type Row=[number,number,number,number];type Save={mode:number;rounds:number;streak:number;bestStreak:number;records:Row[]};
const blank=():Save=>({mode:1,rounds:0,streak:0,bestStreak:0,records:Array.from({length:4},()=>[0,0,0,1] as Row)});
function readSave():Save{
 try{const q=JSON.parse(localStorage.getItem(SAVE)??'null');if(!q||!Array.isArray(q.records))return blank();
  const n=(v:unknown,max=999999)=>typeof v==='number'&&Number.isSafeInteger(v)?Math.min(max,Math.max(0,v)):0;
  return {mode:n(q.mode,3),rounds:n(q.rounds),streak:n(q.streak),bestStreak:n(q.bestStreak),
   records:Array.from({length:4},(_,i)=>{const v=q.records[i];return Array.isArray(v)?[n(v[0]),n(v[1]),n(v[2]),v[3]===2?2:1] as Row:[0,0,0,1] as Row;})};
 }catch{return blank();}
}
function gamepad(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;
 const down=(i:number)=>p.buttons[i]?.pressed,ax=p.axes[0]??0,ay=p.axes[1]??0;
 return ((down(14)||ax<-.55)?L:0)|((down(15)||ax>.55)?R:0)|((down(12)||ay<-.55)?U:0)|((down(13)||ay>.55)?D:0)|(down(0)?A:0)|((down(1)||down(9))?B:0);
}
type Hud={scene:Scene;mode:number;pause:boolean;status:number;reader:string};
export function TicTacCurlyStarLines({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostTimedOut=false,
 untimedTrial=false,trialVariant=0,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const trial=embedded&&!!onTrialEnd,locale=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0;
 const root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),invoke=useRef((_bit:number)=>{});
 const [load,setLoad]=useState<'wait'|'ok'|'error'>('wait'),[retry,tryAgain]=useState(0);
 const [hud,setHud]=useState<Hud>({scene:trial?'field':'title',mode:trial?1:readSave().mode,pause:false,status:0,reader:''});
 const live=useRef({paused,palette,locale,hostTimedOut,untimedTrial,onPlayable,onTrialEnd,onBack,onScore});live.current={paused,palette,locale,hostTimedOut,untimedTrial,onPlayable,onTrialEnd,onBack,onScore};
 const t=(k:keyof typeof copy)=>copy[k][locale];
 useEffect(()=>{
  const abort=new AbortController();let core:CurlyCore|undefined,raf=0,last=0,carry=0,padOld=0,announced=false,ended=false,hudKey='';
  let saved=readSave(),scene:Scene=trial?'field':'title',mode=trial?1:saved.mode,pause=false;
  const stop=()=>live.current.paused||(live.current.hostTimedOut&&!live.current.untimedTrial)||document.hidden;
  const write=()=>{try{localStorage.setItem(SAVE,JSON.stringify(saved));}catch{}};
  const changed=(v?:CurlyView)=>{
   const o=live.current,k=v?.status??0;
   const word=k===1?'win':k===2?'loss':k===3?'draw':k===4?'time':v?.turn===1?'star':v?.mode===3?'moon':'cpu';
   const reader=v?copy[word][o.locale]+' · '+v.board.map(z=>z===1?'★':z===2?'☾':'·').join(' '):'';
   const key=[scene,mode,pause,k,reader,o.locale].join('|');if(key!==hudKey){hudKey=key;setHud({scene,mode,pause,status:k,reader});}
  };
  function begin(){
   if(!core)return;announced=ended=pause=false;carry=0;scene='field';
   const seed=trial?trialVariant:saved.rounds;core.curly_begin(Number(trial),seed,mode,saved.records[mode][3]);changed(readCurlyCore(core));
  }
  function result(v:CurlyView){
    const o=live.current;
    if(trial&&!announced&&v.humanMoves>0){announced=true;o.onPlayable?.();}
    if(v.status===0||ended)return;
    ended=true;
    if(v.status===4)return;
    if(trial){if(v.status===1)o.onScore?.(150);o.onTrialEnd?.(v.status===1);return;}
    const newRecords=saved.records.map(row=>[...row] as Row),row=newRecords[mode];row[v.status-1]=Math.min(999999,row[v.status-1]+1);row[3]=v.nextStarter;
    const streak=mode===3?saved.streak:v.status===1?Math.min(999999,saved.streak+1):0;
    saved={mode,records:newRecords,rounds:Math.min(999999,saved.rounds+1),streak,bestStreak:Math.max(saved.bestStreak,streak)};write();
    if(v.status===1)o.onScore?.(150);
  }
  function action(bit:number){
   if(!core||stop())return;
   if(scene==='title'){if(bit===A){scene='setup';changed();}else if(bit===B)live.current.onBack?.();return;}
   if(scene==='setup'){
    if(bit===U||bit===L){mode=(mode+3)%4;changed();}else if(bit===D||bit===R){mode=(mode+1)%4;changed();}
    else if(bit===A){saved={...saved,mode};write();begin();}else if(bit===B){scene='title';changed();}
    return;
   }
   const v=readCurlyCore(core);
   if(v.status){if(trial)return;if(bit===A)begin();else if(bit===B){scene='setup';pause=false;changed();}return;}
   if(bit===B){if(!trial){pause=!pause;carry=0;changed(v);}return;}
   if(pause){if(bit===A){pause=false;carry=0;changed(v);}return;}
   if(core.curly_key(bit)){const x=readCurlyCore(core);result(x);changed(x);}
  }
  invoke.current=action;
  function loop(now:number){
   raf=requestAnimationFrame(loop);if(!core)return;
   const dt=last?Math.min(100,Math.max(0,now-last)):0;last=now;const o=live.current,mask=gamepad(),edge=mask&~padOld;padOld=mask;
   if(!stop())for(const bit of [L,R,U,D,A,B])if(edge&bit)action(bit);
   if(trial&&scene==='field'&&o.hostTimedOut&&!o.untimedTrial&&!core.curly_get(0)){core.curly_tick(1);ended=true;}
   if(scene==='field'&&!pause&&!stop()&&!core.curly_get(0)){
    carry+=dt;while(carry>=1000/60){carry-=1000/60;core.curly_tick(0);const x=readCurlyCore(core);result(x);if(x.status)break;}
   }else carry=0;
   const view=scene==='field'?readCurlyCore(core):undefined;changed(view);
   const ctx=lcd.current?.getContext('2d');if(ctx)drawCurly(ctx,{scene,palette:o.palette,locale:o.locale,pause,trial,mode,counts:saved.records[mode],view});
   if(root.current){
    const el=root.current;el.dataset.curlyScene=scene;el.dataset.curlyPause=String(Number(pause));el.dataset.curlyMode=String(mode);el.dataset.curlyLanguage=['ja','en','kana'][o.locale];el.dataset.curlyPalette=o.palette;el.dataset.curlyUntimed=String(+o.untimedTrial);el.dataset.curlyLeft='-1';el.dataset.curlyCut=String(+(o.hostTimedOut&&!o.untimedTrial));
    el.dataset.curlyRounds=String(saved.rounds);el.dataset.curlyBeststreak=String(saved.bestStreak);el.dataset.curlyRecords=JSON.stringify(saved.records);
    if(view)for(const [k,value] of Object.entries(view))el.setAttribute('data-curly-'+k.toLowerCase(),Array.isArray(value)?value.join(''):String(value));
   }
  }
  setLoad('wait');changed();
  void loadCurlyCore(coreUrl??assets+'core.wasm',abort.signal).then(c=>{
   if(abort.signal.aborted)return;core=c;if(trial)begin();setLoad('ok');focusPocketCabinet(root.current);raf=requestAnimationFrame(loop);
  }).catch(()=>{if(!abort.signal.aborted)setLoad('error');});
  const keydown=(e:KeyboardEvent)=>{
   const bit=keys[e.key]??keys[e.key.toLowerCase()];if(!bit||!core||!root.current?.contains(document.activeElement)||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
   if(bit===A&&(e.target as HTMLElement)?.tagName==='BUTTON'&&!(e.target as HTMLElement).hasAttribute('data-curly-control'))return;
   e.preventDefault();action(bit);
  };
  window.addEventListener('keydown',keydown);return()=>{abort.abort();cancelAnimationFrame(raf);invoke.current=()=>{};window.removeEventListener('keydown',keydown);};
 },[trial,trialVariant,coreUrl,retry,untimedTrial]);
 function down(e:Touch<HTMLButtonElement>,bit:number){
  if(e.button!==0)return;e.preventDefault();root.current?.focus({preventScroll:true});try{e.currentTarget.setPointerCapture(e.pointerId);}catch{}invoke.current(bit);
 }
 const button=(bit:number,label:string)=><button key={bit} type="button" aria-label={label} data-curly-control={bit} className="arduboy-control" disabled={load!=='ok'||paused||(hostTimedOut&&!untimedTrial)} onPointerDown={e=>down(e,bit)} onClick={e=>{if(e.detail===0&&!(typeof PointerEvent!=='undefined'&&e.nativeEvent instanceof PointerEvent&&e.nativeEvent.pointerType))invoke.current(bit);}}>{bit>=A?label:null}</button>;
 const slots:CurlyDeviceSlots={lcd:<canvas width={128} height={64} aria-label={t('lcd')} ref={lcd}/>,directions:[button(U,t('up')),button(L,t('left')),button(D,t('down')),button(R,t('right'))],actions:[button(A,'A'),button(B,'B')],native:true,compact:embedded};
 const guide=hud.scene==='title'?'start':hud.scene==='setup'?'setup':hud.pause?'pause':!trial&&hud.status?'result':trial?'trial':'guide';
 return <section className="tictaccurly-star-lines arduboy-device" tabIndex={0} ref={root} lang={locale===1?'en':'ja'} aria-label={t('title')}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h3>{t('title')}</h3></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>{t(guide)}</figcaption></figure>
  {load!=='ok'&&<div className="curly-load" role={load==='error'?'alert':'status'}>{t(load==='wait'?'wait':'error')}{load==='error'&&<button type="button" onClick={()=>tryAgain(n=>n+1)}>{t('retry')}</button>}</div>}
  {!embedded&&<footer>TicTacCurly · Curly (curlyc) · <a href={assets+'COPYING.txt'} target="_blank" rel="noreferrer">MIT</a> · <a href={assets+'SOURCE.txt'} target="_blank" rel="noreferrer">{t('source')}</a> · <a href={assets+'BUILD.txt'} target="_blank" rel="noreferrer">{t('build')}</a></footer>}
  <span className="curly-reader" aria-live="polite">{hud.reader}</span>
 </section>;
}
