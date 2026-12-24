import {useEffect,useRef,useState,type KeyboardEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {cf,paintCrown,type CrownCore,type CrownPalette,type CrownScene,type CrownRecords} from './crownDraw';
import './microcheckers-crown-path.css';

export type CrownSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:CrownPalette;languageMode?:string;coreUrl?:string;
 hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;
 onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(s:CrownSlots)=>ReactNode;trialSeed?:number};
const L=1,R=2,U=4,D=8,A=16,B=32,M=64;
const keyMap:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,p:M};
const files=import.meta.env.BASE_URL+'arcade/microcheckers-crown-path/';
const SAVE='learning-rogue:microcheckers-crown-path:v1';
const copy={
 title:['マイクロチェッカー・王冠の小径','MicroCheckers: Crown Path','マイクロチェッカー・おうかんの こみち'],
 goal:['相手の駒を取り、勝利しよう。','Capture your opponent’s pieces and win.','あいての こまを とって、かとう。'],
 start:['Aで対戦モードを選ぼう。','A: Choose an opponent.','Aで たいせんを えらぼう。'],
 choose:['上下でCPU初級／上級／2人。Aで開始、Bで戻る。','Up/down: beginner CPU, reply-aware CPU or 2 players. A starts, B goes back.','じょうげで CPU 1・2、ふたり。Aで はじめる、Bで もどる。'],
 guide:['十字でカーソル。Bで駒と行き先、Aで解除。飛び越せる相手がいるときは必ず取ろう。','D-pad: move cursor. B selects piece and destination; A cancels. Captures are mandatory.','じゅうじで えらぶ。Bで こまと いきさき、Aで とりけし。とれる こまは かならず とろう。'],
 capture:['今は取りが必要。印のついた行き先へ。','A capture is required. Choose a marked landing square.','いまは とる ばん。しるしの マスへ。'],
 chain:['続けて同じ駒で取ろう。取り消しはできないよ。','Keep capturing with this piece; a capture chain cannot be cancelled.','おなじ こまで つづけて とろう。とりけしは できないよ。'],
 cpu:['相手が手を考えています。','The opponent is choosing a legal move.','あいてが てを かんがえています。'],
 crown:['王冠の駒になった！ 次の手から後ろへも動けるよ。','Crowned! From its next turn, this piece can move backward.','おうかんの こまに なった！ つぎの てから うしろにも うごけるよ。'],
 blackWin:['黒の勝ち！','Black wins!','くろの かち！'],
 whiteWin:['白の勝ち！','White wins!','しろの かち！'],
 draw:['引き分け。もう一度挑戦しよう。','Draw. Try another match.','ひきわけ。もう いちど ちょうせんしよう。'],
 cut:['対局終了。','Match ended.','たいきょく しゅうりょう。'],
 retry:['Aでもう一度。Bで対戦モードに戻る。','A: rematch. B: opponent menu.','Aで もう いちど。Bで たいせんメニューへ。'],
 pause:['一時停止。MENUでもどる。','Paused. Press MENU to resume.','いちじていし。MENUで もどる。'],
 load:['対局を準備中。','Preparing the board.','たいきょくを じゅんびちゅう。'],
 error:['盤面を読み込めなかった。','Could not load the board.','ばんめんを よみこめなかった。'],
 reload:['再読み込み','Reload','もういちど'],
 back:['戻る','Back','もどる'],
 up:['上','Up','うえ'],left:['左','Left','ひだり'],down:['下','Down','した'],right:['右','Right','みぎ'],
 select:['選択・決定 B','Select or confirm B','えらぶ B'],cancel:['開始・取消 A','Start or cancel A','はじめる・とりけす A'],
 menu:['メニュー','Menu','メニュー'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],
} as const;
const empty=():CrownRecords=>({wins:[0,0],losses:[0,0],draws:[0,0],best:[0,0],local:0});
function number(v:unknown,limit=99999){return typeof v==='number'&&Number.isInteger(v)?Math.max(0,Math.min(limit,v)):0;}
function readRecords():CrownRecords{
 try{const s=JSON.parse(localStorage.getItem(SAVE)??'null');if(s?.v!==1)return empty();
  const arr=(key:'wins'|'losses'|'draws'|'best')=>[number(s?.[key]?.[0]),number(s?.[key]?.[1])];
  return {wins:arr('wins'),losses:arr('losses'),draws:arr('draws'),best:arr('best'),local:number(s.local)};
 }catch{return empty();}
}
function gamepad(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;
 const h=(n:number)=>p.buttons[n]?.pressed;
 return (h(14)||(p.axes[0]??0)<-.55?L:0)|(h(15)||(p.axes[0]??0)>.55?R:0)|(h(12)||(p.axes[1]??0)<-.55?U:0)|(h(13)||(p.axes[1]??0)>.55?D:0)|(h(0)?A:0)|(h(1)?B:0)|(h(9)?M:0);
}
export function MicroCheckersCrownPath({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,hostTimedOut=false,untimedTrial=false,onBack,onPlayable,onTrialEnd,onScore,renderDevice,trialSeed=0}:Props){
 const short=embedded&&!!onTrialEnd,root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null);
 const input=useRef<number[]>([]);
 const [records,setRecords]=useState(readRecords),saved=useRef(records);saved.current=records;
 const [status,setStatus]=useState<'pending'|'live'|'failed'>('pending'),[attempt,retry]=useState(0);
 const [view,setView]=useState<{scene:CrownScene;mode:number;v:number[];pause:boolean}>({scene:short?'field':'title',mode:short?0:1,v:Array(cf.count).fill(0),pause:false});
 const cfg=useRef({paused,palette,languageMode,hostTimedOut,onPlayable,onTrialEnd,onScore,trialSeed});cfg.current={paused,palette,languageMode,hostTimedOut,onPlayable,onTrialEnd,onScore,trialSeed};
 function wipe(){input.current.length=0;}
 function press(k:number){if(status!=='live'||cfg.current.paused||cfg.current.hostTimedOut||(short&&k===M))return;if(input.current.length<12)input.current.push(k);}
 function keyboard(e:KeyboardEvent<HTMLElement>,down:boolean){
  const k=keyMap[e.key.length===1?e.key.toLowerCase():e.key];if(!k||!down)return;
  if((e.key===' '||e.key==='Enter')&&e.target!==e.currentTarget&&(e.target as HTMLElement).tagName==='BUTTON')return;
  if(e.altKey||e.ctrlKey||e.metaKey||status!=='live')return;e.preventDefault();if(!e.repeat)press(k);
 }
 useEffect(()=>{const clear=()=>wipe();window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);return()=>{window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);wipe();};},[]);
 useEffect(()=>{
  let alive=true,raf=0;const abort=new AbortController();setStatus('pending');wipe();
  void(async()=>{
   try{
    const r=await fetch(coreUrl??files+'core.wasm',{signal:abort.signal});
    if(!r.ok||Number(r.headers.get('content-length')??0)>131072)throw Error('crown core unavailable');
    const bytes=await r.arrayBuffer();if(bytes.byteLength>131072)throw Error('crown core too large');
    const {instance}=await WebAssembly.instantiate(bytes);if(!alive)return;
    if(!['crown_begin','crown_step','crown_end','crown_get'].every(k=>typeof instance.exports[k]==='function'))throw Error('crown ABI');
    const core=instance.exports as unknown as CrownCore;
    let scene:CrownScene=short?'field':'title',mode=short?0:1,localPause=false,painted=false,terminal=false,cut=false,last=0,carry=0,padPrev=0,previous='';
    function start(){core.crown_begin(mode,short?cfg.current.trialSeed:0);scene='field';terminal=false;cut=false;localPause=false;wipe();}
    core.crown_begin(mode,short?cfg.current.trialSeed:0);
    function tick(edge:number){
     if(scene==='title'){if(edge&A)scene='mode';return;}
     if(scene==='mode'){
      if(edge&(L|U))mode=Math.max(1,mode-1);else if(edge&(R|D))mode=Math.min(3,mode+1);
      else if(edge&B)scene='title';else if(edge&A)start();
      return;
     }
     const phase=core.crown_get(cf.phase);
     if(phase){if(short)return;if(edge&B)scene='mode';else if(edge&A)start();return;}
     if(!short&&(edge&M)){localPause=!localPause;wipe();return;}
     if(localPause)return;
     core.crown_step(edge);
    }
    function outcome(v:number[]){
     if(scene!=='field'||terminal||!v[cf.phase])return;terminal=true;
     const phase=v[cf.phase],win=phase===1;
     if(cut||phase===4)return;
     if(win)cfg.current.onScore?.(v[cf.score]);
     if(short){cfg.current.onTrialEnd?.(win);return;}
     const old=saved.current,next={wins:[...old.wins],losses:[...old.losses],draws:[...old.draws],best:[...old.best],local:old.local};
     if(mode===3)next.local=number(next.local+1);
     else{
      const i=mode-1;
      if(win){next.wins[i]=number(next.wins[i]+1);next.best[i]=Math.max(next.best[i],v[cf.score]);}
      else if(phase===2)next.losses[i]=number(next.losses[i]+1);
      else next.draws[i]=number(next.draws[i]+1);
     }
     saved.current=next;setRecords(next);try{localStorage.setItem(SAVE,JSON.stringify({v:1,...next}));}catch{/* optional storage */}
    }
    function draw(t:number){
     if(!alive)return;
     const k=cfg.current,dt=last?Math.min(100,t-last):0;last=t;
     if(k.hostTimedOut&&!cut&&scene==='field'&&!core.crown_get(cf.phase)){cut=true;core.crown_end();wipe();}
     if(!k.paused&&!cut&&!document.hidden){
      carry+=dt;const p=gamepad(),edge=p&~padPrev;padPrev=p;if(edge&&input.current.length<12&&!(short&&(edge&M)))input.current.push(edge);
      while(carry>=1000/30){carry-=1000/30;tick(input.current.shift()??0);}
     }else{carry=0;padPrev=gamepad();wipe();}
     const v=Array.from({length:cf.count},(_,i)=>core.crown_get(i));outcome(v);
     if(root.current){root.current.dataset.crownAge=String(v[cf.age]);root.current.dataset.crownCut=String(+cut);}
     const signature=[scene,mode,k.palette,k.languageMode,+localPause,+cut,v.filter((_,i)=>i!==cf.age&&i!==cf.aiWait)].join('/');
     const ctx=lcd.current?.getContext('2d');if(ctx&&signature!==previous){
      previous=signature;paintCrown(ctx,scene,v,mode,saved.current,k.languageMode,k.palette,localPause);setView({scene,mode,v,pause:localPause});
      if(!painted){painted=true;setStatus('live');k.onPlayable?.();focusPocketCabinet(root.current);}
     }
     raf=requestAnimationFrame(draw);
    }
    raf=requestAnimationFrame(draw);
   }catch{if(alive)setStatus('failed');}
  })();
  return()=>{alive=false;abort.abort();cancelAnimationFrame(raf);wipe();};
  // Settings and callbacks are read live; changing them must not reset the board.
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[coreUrl,attempt,short]);
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(key:keyof typeof copy)=>copy[key][lang];
 const v=view.v,phase=v[cf.phase],field=view.scene==='field';
 function control(k:number,label:keyof typeof copy,ch:string){
  return <button type="button" key={k} aria-label={t(label)} className={k===M?'arduboy-case-reset':'arduboy-control'} disabled={status!=='live'} data-crown-control={k}
   onPointerDown={e=>{if(e.button!==0||status!=='live')return;try{e.currentTarget.setPointerCapture(e.pointerId);}catch{/* click fallback */}press(k);}}
   onPointerCancel={wipe}
   onClick={e=>{root.current?.focus({preventScroll:true});if(e.detail===0)press(k);}}>{ch}</button>;
 }
 const slots:CrownSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t('title')}/>,
  directions:[control(U,'up','▲'),control(L,'left','◀'),control(D,'down','▼'),control(R,'right','▶')],
  actions:<>{control(B,'select','B')}{control(A,'cancel','A')}</>,
  menu:field&&!phase&&!short?control(M,'menu','MENU'):undefined,native:true,compact:short};
 const msg=view.scene==='title'?'start':view.scene==='mode'?'choose':phase===1?'blackWin':phase===2?'whiteWin':phase===3?'draw':phase===4?'cut':view.pause?'pause':
  view.mode!==3&&v[cf.turn]===0?'cpu':v[cf.chain]?'chain':v[cf.crown]?'crown':v[cf.mustJump]?'capture':'guide';
 return <section ref={root} className="microcheckers-crown-path arduboy-device" tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')}
  onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))wipe();}}
  data-crown-scene={status==='live'?view.scene:undefined} data-crown-mode={view.mode} data-crown-phase={phase}
  data-crown-cursor={v[cf.cursor]} data-crown-selected={v[cf.selected]} data-crown-chain={v[cf.chain]} data-crown-mustjump={v[cf.mustJump]}
  data-crown-turn={v[cf.turn]} data-crown-turns={v[cf.turns]} data-crown-black={v[cf.black]} data-crown-white={v[cf.white]}
  data-crown-blackkings={v[cf.blackKings]} data-crown-whitekings={v[cf.whiteKings]} data-crown-capture={v[cf.capture]} data-crown-crowned={v[cf.crown]}
  data-crown-from={v[cf.from]} data-crown-to={v[cf.to]} data-crown-score={v[cf.score]} data-crown-hops={v[cf.hops]}
  data-crown-reason={v[cf.reason]} data-crown-cue={v[cf.cue]} data-crown-pause={+view.pause}
  data-crown-board={v.slice(cf.board,cf.legal).join('')} data-crown-legal={v.slice(cf.legal,cf.count).join('')}
  data-crown-wins={records.wins.join(',')} data-crown-left="-1" data-crown-untimed={short&&untimedTrial?'1':'0'}>
  {!embedded&&<header><h1>{t('title')}</h1>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}</header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}
   <figcaption aria-live="polite">{status==='pending'?t('load'):status==='failed'?<>{t('error')} <button type="button" onClick={()=>retry(n=>n+1)}>{t('reload')}</button></>:t(msg)}
    {!short&&status==='live'&&field&&!!phase&&' '+t('retry')}</figcaption>
  </figure>
  {!embedded&&<footer><span>Jez Swanson · MicroCheckers</span>
   <a href={files+'COPYING.txt'} target="_blank" rel="noreferrer">MIT</a><a href={files+'SOURCE.txt'} target="_blank" rel="noreferrer">{t('source')}</a><a href={files+'BUILD.txt'} target="_blank" rel="noreferrer">{t('build')}</a></footer>}
 </section>;
}
export const microcheckersCrownPathGoal={ja:copy.goal[0],en:copy.goal[1],hiragana:copy.goal[2]} as const;
