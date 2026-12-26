import {useEffect,useRef,useState,type KeyboardEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {ff,paintFive,type FiveCore,type FivePalette,type FiveScene,type FiveRecords} from './fivePathDraw';
import './five-path-blockade.css';
export type FivePathDeviceSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean;};
type Props={embedded?:boolean;paused?:boolean;palette?:FivePalette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;
 getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(s:FivePathDeviceSlots)=>ReactNode;trialSeed?:number;};
const L=1,R=2,U=4,D=8,A=16,B=32,M=64,TICK=1000/30;
const keyMap:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,p:M};
const folder=import.meta.env.BASE_URL+'arcade/five-path-blockade/';
export const fiveSave='learning-rogue:five-path-blockade:v1';
const copy={
 title:['ポンハウキ 五つ路のふさぎ合い','PongHauKi: Five-Path Blockade','ポンハウキ いつつみちの ふさぎあい'],
 goal:['相手が動けなくなるように駒を動かそう。','Move your stones to block the opponent.','あいてが うごけなくなるように こまを うごかそう。'],
 start:['Aで対局を選ぼう。','A: Choose a game.','Aで たいきょくを えらぼう。'],
 choose:['十字で盤面を選択。Aで開始、Bで戻る。クリアで次の盤面が開く。','D-pad: choose a board. A starts, B returns. Win to unlock the next board.','じゅうじで ばんを えらぶ。Aで はじめる、Bで もどる。かつと つぎが ひらく。'],
 guide:['十字でしるしの付いた自分の駒へ。Aで選び、空いている点へAで動かす。Bで取消。','D-pad: a marked own stone. A selects; move to the vacancy and press A. B cancels.','じゅうじで しるしの ある こまへ。Aで えらび、あいた てんへ Aで うごかす。Bで とりけす。'],
 select:['空いている点にカーソルを合わせてA。Bで取り消し。','Move the cursor to the vacancy and press A. B cancels.','あいた てんへ うごかし A。Bで とりけす。'],
 invalid:['線で空席につながる自分の駒を選ぼう。','Choose an own stone connected by a line to the vacancy.','あきへ せんで つながる じぶんの こまを えらぼう。'],
 cpu:['相手が合法手を選んでいます。','The opponent is choosing a legal move.','あいてが てを かんがえています。'],
 local:['四角い駒の手番。線に沿って空席へ動こう。','Square stones turn. Slide along an edge to the vacancy.','しかくい こまの てばん。せんに そって あきへ。'],
 win:['勝ち！ 相手は動けない。','You blocked the opponent. Victory!','かち！ あいては うごけない。'],
 lose:['負け。動ける駒がなくなった。','Defeat: no own stone can move.','まけ。うごける こまが なくなった。'],
 localWin:['ひし形の駒が勝ち！','Diamond stones win!','ひしがたの こまが かち！'],
 localLose:['四角い駒が勝ち！','Square stones win!','しかくい こまが かち！'],
 repeat:['同じ盤面と手番が3回になり引き分け。','Draw: same position and turn for the third time.','おなじ ばんと てばんが さんかいで ひきわけ。'],
 limit:['64手に到達。引き分け。','Draw after 64 legal moves.','ろくじゅうよんてで ひきわけ。'],
 cut:['時間切れ。','Time over.','じかんぎれ。'],
 retry:['Aでもう一局（攻略勝利なら次の盤面）。Bで盤面選択。','A: play again (next board after a challenge win). B: board menu.','Aで もういっきょく。かっていれば つぎ。Bで ばんを えらぶ。'],
 pause:['一時停止。MENUでもどる。','Paused. MENU to resume.','いちじていし。MENUで もどる。'],
 load:['対局を準備中。','Preparing the board.','たいきょくを じゅんびちゅう。'],
 error:['盤面を読み込めなかった。','Could not load the board.','ばんを よみこめなかった。'],
 reload:['再読み込み','Reload','もういちど'],back:['戻る','Back','もどる'],
 up:['上','Up','うえ'],left:['左','Left','ひだり'],down:['下','Down','した'],right:['右','Right','みぎ'],
 action:['選択・移動 A','Select or slide A','えらぶ・うごかす A'],cancel:['取消・戻る B','Cancel or back B','とりけす・もどる B'],menu:['メニュー','Menu','メニュー'],
 source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],
} as const;
const empty=():FiveRecords=>({cleared:Array(8).fill(false),best:Array(8).fill(0),wins:Array(8).fill(0),losses:Array(8).fill(0),draws:Array(8).fill(0),classic:[0,0,0,0],active:null});
const count=(n:unknown,max=99999)=>typeof n==='number'&&Number.isSafeInteger(n)?Math.max(0,Math.min(max,n)):0;
function openCount(r:FiveRecords){let i=0;while(i<8&&r.cleared[i])i++;return Math.min(i+1,8);}
export function readFiveRecords():FiveRecords{
 try{const s=JSON.parse(localStorage.getItem(fiveSave)??'null');if(s?.v!==1)return empty();const r=empty();
  let valid=true;for(let i=0;i<8;i++){r.cleared[i]=valid&&s.cleared?.[i]===true;valid=r.cleared[i];}
  for(const key of ['wins','losses','draws','best'] as const)for(let i=0;i<8;i++)r[key][i]=count(s[key]?.[i],key==='best'?1000:99999);
  for(let i=0;i<4;i++)r.classic[i]=count(s.classic?.[i]);
  const a=s.active;if(a&&Number.isInteger(a.stage)&&a.stage>=0&&a.stage<openCount(r)&&a.seed===a.stage*97+191&&Array.isArray(a.moves)&&a.moves.length<64&&a.moves.every((v:unknown)=>Number.isInteger(v)&&Number(v)>=0&&Number(v)<5))r.active={stage:a.stage,seed:a.seed,moves:[...a.moves]};
  return r;
 }catch{return empty();}
}
function pad(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;const down=(n:number)=>p.buttons[n]?.pressed;
 return (down(14)||(p.axes[0]??0)<-.55?L:0)|(down(15)||(p.axes[0]??0)>.55?R:0)|(down(12)||(p.axes[1]??0)<-.55?U:0)|(down(13)||(p.axes[1]??0)>.55?D:0)|(down(0)?A:0)|(down(1)?B:0)|(down(9)?M:0);
}
type View={scene:FiveScene;choice:number;v:number[];pause:boolean;cut:boolean};
export function FivePathBlockade({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,hostTimedOut=false,untimedTrial=false,
 onBack,onPlayable,onTrialEnd,onScore,renderDevice,trialSeed=0}:Props){
 const short=embedded&&!!onTrialEnd;
 const root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),edges=useRef<number[]>([]);
 const [records,setRecords]=useState(readFiveRecords),saved=useRef(records);saved.current=records;
 const [status,setStatus]=useState<'pending'|'live'|'failed'>('pending'),[attempt,retry]=useState(0);
 const [view,setView]=useState<View>({scene:short?'field':'title',choice:0,v:Array(ff.count).fill(0),pause:false,cut:false});
 const cfg=useRef({paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,untimedTrial,onPlayable,onTrialEnd,onScore,trialSeed});
 cfg.current={paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,untimedTrial,onPlayable,onTrialEnd,onScore,trialSeed};
 const wipe=()=>{edges.current.length=0;};
 function press(k:number){if(status==='live'&&!cfg.current.paused&&!cfg.current.hostTimedOut&&!(short&&k===M)&&edges.current.length<8)edges.current.push(k);}
 function key(e:KeyboardEvent<HTMLElement>){
  const n=keyMap[e.key.length===1?e.key.toLowerCase():e.key];if(!n||e.ctrlKey||e.altKey||e.metaKey||status!=='live')return;
  if((e.key===' '||e.key==='Enter')&&e.target!==e.currentTarget&&(e.target as HTMLElement).tagName==='BUTTON')return;e.preventDefault();if(!e.repeat)press(n);
 }
 useEffect(()=>{const clear=()=>wipe();window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
  return()=>{window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);wipe();};},[]);
 useEffect(()=>{
  let alive=true,raf=0;const abort=new AbortController();setStatus('pending');wipe();
  void(async()=>{try{
   const r=await fetch(coreUrl??folder+'core.wasm',{signal:abort.signal});
   if(!r.ok||Number(r.headers.get('content-length')??0)>131072)throw Error('rule core unavailable');
   const bytes=await r.arrayBuffer();if(bytes.byteLength>131072)throw Error('rule core too large');
   const {instance}=await WebAssembly.instantiate(bytes);if(!alive)return;
   if(!['five_begin','five_step','five_end','five_restore','five_get'].every(n=>typeof instance.exports[n]==='function'))throw Error('rule ABI');
   const core=instance.exports as unknown as FiveCore;
   let scene:FiveScene=short?'field':'title',choice=saved.current.active?.stage??openCount(saved.current)-1,mode=short?0:1,localPause=false,cut=false,painted=false,reported=false,last=0,carry=0,padPrev=0,signature='',savedMoves=-1;
   const stageFor=(n:number)=>Math.min(7,n);
   function persist(next:FiveRecords){saved.current=next;setRecords(next);try{localStorage.setItem(fiveSave,JSON.stringify({v:1,...next}));}catch{/* storage is optional */}}
   function snapshot(){
    if(short||scene!=='field'||mode!==1||core.five_get(ff.phase))return;
    const n=core.five_get(ff.moves);if(n===savedMoves)return;savedMoves=n;
    const moves=Array.from({length:n},(_,i)=>core.five_get(ff.history+i));
    persist({...saved.current,active:{stage:core.five_get(ff.stage),seed:core.five_get(ff.seed),moves}});
   }
   function start(resume=true){
    mode=short?0:choice<8?1:choice===8?2:3;const selectedStage=stageFor(choice),seed=short?cfg.current.trialSeed:selectedStage*97+191;
    core.five_begin(mode,selectedStage,seed);
    const a=saved.current.active;
    if(!short&&mode===1&&resume&&a?.stage===selectedStage&&a.seed===seed){
     let valid=true;for(const from of a.moves){if(!core.five_restore(from)||core.five_get(ff.phase)){valid=false;break;}}
     if(!valid)core.five_begin(mode,selectedStage,seed);
    }
    scene='field';localPause=false;cut=false;reported=false;savedMoves=-1;wipe();snapshot();
   }
   core.five_begin(mode,stageFor(choice),short?cfg.current.trialSeed:stageFor(choice)*97+191);
   function tick(e:number){
    if(scene==='title'){if(e&A){scene='select';choice=saved.current.active?.stage??openCount(saved.current)-1;}return;}
    if(scene==='select'){
     if(e&L)choice=Math.max(0,choice-1);else if(e&R)choice=Math.min(9,choice+1);
     else if(e&U)choice=Math.max(0,choice-4);else if(e&D)choice=Math.min(9,choice+4);
     else if(e&B)scene='title';else if(e&A&&(choice>=8||choice<openCount(saved.current)))start();
     return;
    }
    const phase=core.five_get(ff.phase);
    if(phase){if(short)return;
     if(e&B){scene='select';return;}if(e&A){if(mode===1&&phase===1&&choice<7)choice++;start(false);}return;}
    if(!short&&e&M){localPause=!localPause;wipe();return;}if(localPause)return;
    core.five_step(e);
    if(short&&!cfg.current.hostOwnsDeadline&&!cfg.current.untimedTrial&&core.five_get(ff.age)>=720&&!core.five_get(ff.phase))core.five_end();
    snapshot();
   }
   function outcome(v:number[]){
    if(scene!=='field'||reported||!v[ff.phase])return;reported=true;const phase=v[ff.phase],win=phase===1;
    if(cut)return;if(win)cfg.current.onScore?.(v[ff.score]);
    if(short){cfg.current.onTrialEnd?.(win);return;}if(phase===4)return;
    const old=saved.current,next:FiveRecords={cleared:[...old.cleared],best:[...old.best],wins:[...old.wins],losses:[...old.losses],draws:[...old.draws],classic:[...old.classic],active:old.active};
    if(mode===1){next.active=null;const s=v[ff.stage];if(win){next.cleared[s]=true;next.wins[s]=count(next.wins[s]+1);next.best[s]=Math.max(next.best[s],v[ff.score]);}else if(phase===2)next.losses[s]=count(next.losses[s]+1);else next.draws[s]=count(next.draws[s]+1);}
    else{const idx=mode===3?3:phase-1;next.classic[idx]=count(next.classic[idx]+1);}
    persist(next);
   }
   function draw(t:number){
    if(!alive)return;const k=cfg.current,dt=last?Math.min(t-last,100):0;last=t;
    if(short&&k.hostTimedOut&&!cut&&scene==='field'&&!core.five_get(ff.phase)){cut=true;core.five_end();wipe();}
    if(!k.paused&&!cut&&!document.hidden){carry+=dt;const p=pad(),edge=p&~padPrev;padPrev=p;if(edge&&edges.current.length<8&&!(short&&(edge&M)))edges.current.push(edge);
     while(carry>=TICK){carry-=TICK;tick(edges.current.shift()??0);}}
    else{carry=0;padPrev=pad();wipe();}
    const v=Array.from({length:ff.count},(_,i)=>core.five_get(i));outcome(v);
    if(root.current){root.current.dataset.fiveAge=String(v[ff.age]);root.current.dataset.fiveCut=String(+cut);root.current.dataset.fiveLeft=short&&!k.untimedTrial&&!k.hostOwnsDeadline?String(Math.max(0,720-v[ff.age])):'-1';}
    const sig=[scene,choice,k.palette,k.languageMode,+localPause,+cut,v.slice(0,ff.history).map((n,i)=>i===ff.age||i===ff.wait?0:n),saved.current.cleared,saved.current.active?.stage??-1].join('/');
    const ctx=lcd.current?.getContext('2d');if(ctx&&sig!==signature){signature=sig;paintFive(ctx,scene,v,choice,saved.current,k.languageMode,k.palette,localPause);setView({scene,choice,v,pause:localPause,cut});if(!painted){painted=true;setStatus('live');k.onPlayable?.();focusPocketCabinet(root.current);}}
    raf=requestAnimationFrame(draw);
   }
   raf=requestAnimationFrame(draw);
  }catch{if(alive)setStatus('failed');}})();
  return()=>{alive=false;abort.abort();cancelAnimationFrame(raf);wipe();};
  // Live settings and callbacks are read through cfg; changing them never restarts a match.
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[coreUrl,attempt,short]);
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(k:keyof typeof copy)=>copy[k][lang];
 const v=view.v,phase=v[ff.phase],field=view.scene==='field',mode=v[ff.mode];
 function button(k:number,label:keyof typeof copy,ch:string){return <button type="button" key={k} aria-label={t(label)} className={k===M?'arduboy-case-reset':'arduboy-control'} disabled={status!=='live'} data-five-control={k}
  onPointerDown={e=>{if(e.button!==0||status!=='live')return;try{e.currentTarget.setPointerCapture(e.pointerId);}catch{/* click fallback */}press(k);}}
  onPointerCancel={wipe} onClick={e=>{root.current?.focus({preventScroll:true});if(e.detail===0)press(k);}}>{ch}</button>;}
 const slots:FivePathDeviceSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t('title')}/>,directions:[button(U,'up','▲'),button(L,'left','◀'),button(D,'down','▼'),button(R,'right','▶')],
  actions:<>{button(B,'cancel','B')}{button(A,'action','A')}</>,menu:field&&!phase&&!short?button(M,'menu','MENU'):undefined,native:true,compact:short};
 const msg:viewMsg=view.scene==='title'?'start':view.scene==='select'?'choose':phase===1?mode===3?'localWin':'win':phase===2?mode===3?'localLose':'lose':phase===3?v[ff.reason]===2?'repeat':'limit':phase===4?'cut':view.pause?'pause':v[ff.turn]===2&&mode!==3?'cpu':v[ff.cue]===2?'invalid':v[ff.selected]>=0?'select':mode===3&&v[ff.turn]===2?'local':'guide';
 return <section ref={root} className="five-path-blockade arduboy-device" tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')} onKeyDown={key} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))wipe();}}
  data-five-scene={status==='live'?view.scene:undefined} data-five-mode={mode} data-five-choice={view.choice} data-five-stage={v[ff.stage]} data-five-phase={phase} data-five-turn={v[ff.turn]}
  data-five-moves={v[ff.moves]} data-five-score={v[ff.score]} data-five-cursor={v[ff.cursor]} data-five-selected={v[ff.selected]} data-five-hole={v[ff.hole]} data-five-legal={v[ff.legal]} data-five-graph={v[ff.graph]}
  data-five-from={v[ff.from]} data-five-to={v[ff.to]} data-five-reason={v[ff.reason]} data-five-cue={v[ff.cue]} data-five-visit={v[ff.visit]} data-five-board={v.slice(ff.board,ff.board+5).join('')}
  data-five-open={openCount(records)} data-five-cleared={records.cleared.map(Number).join('')} data-five-pause={+view.pause} data-five-untimed={short&&untimedTrial?'1':'0'}>
  {!embedded&&<header><h1>{t('title')}</h1>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}</header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption aria-live="polite">{status==='pending'?t('load'):status==='failed'?<>{t('error')} <button type="button" onClick={()=>retry(n=>n+1)}>{t('reload')}</button></>:t(msg)}
   {!short&&status==='live'&&!!phase&&field&&' '+t('retry')}</figcaption></figure>
  {!embedded&&<footer><span>databhor · PongHauKi</span><a href={folder+'COPYING.txt'} target="_blank" rel="noreferrer">MIT</a><a href={folder+'SOURCE.txt'} target="_blank" rel="noreferrer">{t('source')}</a><a href={folder+'BUILD.txt'} target="_blank" rel="noreferrer">{t('build')}</a></footer>}
 </section>;
}
type viewMsg=keyof typeof copy;
export const fivePathBlockadeGoal={ja:copy.goal[0],en:copy.goal[1],hiragana:copy.goal[2]} as const;
