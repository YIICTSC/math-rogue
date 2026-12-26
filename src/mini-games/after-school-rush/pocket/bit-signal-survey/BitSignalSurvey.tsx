import {useEffect,useRef,useState,type KeyboardEvent,type ReactNode} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {bf,paintBit,type BitCore,type BitScene,type BitActive,type BitRecords,type BitPalette} from './bitDraw';
import './bit-signal-survey.css';
export type BitSignalDeviceSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean;};
type Props={embedded?:boolean;paused?:boolean;palette?:BitPalette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;
 getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(s:BitSignalDeviceSlots)=>ReactNode;trialSeed?:number;};
const L=1,R=2,U=4,D=8,A=16,B=32,M=64,TICK=1000/30,DEAD=540;
const keys:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,p:M};
const assets=import.meta.env.BASE_URL+'arcade/bit-signal-survey/';
export const bitSignalSave='learning-rogue:bit-signal-survey:v1';
const copy={
 title:['ビット信号の観測室','Bit Signal Survey','ビットしんごうの かんそくしつ'],
 goal:['動く0と1を読み、論理式を完成させよう。','Read moving bits and finish the logic equation.','うごく 0と1を よみ、ろんりしきを かんせいさせよう。'],
 start:['Aで観測室を選ぼう。','A: Choose a lab.','Aで かんそくしつを えらぼう。'],
 choose:['十字で観測室を選択。Aで開始、Bで戻る。成功で次が開く。','D-pad: choose a lab. A starts; B returns. Clear to unlock the next lab.','じゅうじで かんそくしつを えらぶ。Aで はじめる、Bで もどる。せいこうで つぎが ひらく。'],
 guide:['式の答えを右の桁から。十字で0・1の列を選び、印が読取枠に入ったときA。Bでヒント。','Read the answer right to left. D-pad selects a row; press A when its bit is in the window. B shows a hint.','こたえは みぎの けたから。じゅうじで 0・1の れつを えらび、わくに はいったら A。Bで ヒント。'],
 hintAnd:['AND：同じ桁の両方が1なら答えは1。','AND: both input bits must be 1 to produce 1.','AND：おなじ けたの りょうほうが 1なら こたえは 1。'],
 hintOr:['OR：同じ桁のどちらか（両方でも）が1なら答えは1。','OR: either or both input bits are 1.','OR：おなじ けたの どちらか、または りょうほうが 1なら 1。'],
 hintXor:['XOR：同じ桁の片方だけが1なら答えは1。','XOR: exactly one input bit is 1.','XOR：おなじ けたの かたほうだけが 1なら 1。'],
 hintLeft:['左シフト：右の数の分だけ左にずらす。空いた桁は0、5桁をこえた分は消える。','Left shift: move left by the right number, fill with 0; discard bits beyond five places.','ひだりシフト：みぎの かずだけ ひだりへ。あいた けたは 0、5けたを こえると きえる。'],
 hintRight:['右シフト：右の数の分だけ右にずらす。左の空いた桁は0。','Right shift: move right by the right number and fill from the left with 0.','みぎシフト：みぎの かずだけ みぎへ。ひだりの あいた けたは 0。'],
 empty:['空振り！ 3回の空振りで失敗。印が枠に入るまで待とう。','Empty read! Three misses end the trial. Wait for a tag to enter the window.','からぶり！ さんかいで しっぱい。しるしが わくに はいるまで まとう。'],
 done:['1つ目の式を完成！ 次の式を読もう。','First equation complete! Read the next one.','ひとつめの しき かんせい！ つぎの しきを よもう。'],
 win:['観測成功！すべての式を完成した。','Success! All equations completed.','かんそく せいこう！ ぜんぶの しきが できた。'],
 wrong:['読み違い。正しい答えを確かめよう。','Incorrect bit. Check the correct answer.','よみちがい。ただしい こたえを たしかめよう。'],
 lose:['空振りで読取回数がなくなった。','Defeat: no reads left.','からぶりで よみとり かいすうが なくなった。'],
 cut:['時間切れ。','Time over.','じかんぎれ。'],
 retry:['Aで再挑戦（成功なら次の観測室）、Bで選択画面。','A: retry (next lab after a clear); B: select lab.','Aで もういちど（せいこうなら つぎ）、Bで えらぶ。'],
 pause:['一時停止。MENUで再開。','Paused. MENU resumes.','いちじていし。MENUで さいかい。'],
 load:['観測機を準備中。','Preparing the reader.','かんそくきを じゅんびちゅう。'],error:['観測機を読み込めなかった。','Could not load the reader.','かんそくきを よみこめなかった。'],
 reload:['再読み込み','Reload','もういちど'],back:['戻る','Back','もどる'],up:['上','Up','うえ'],left:['左','Left','ひだり'],down:['下','Down','した'],right:['右','Right','みぎ'],
 backB:['戻る B','Back B','もどる B'],confirm:['決定 A','Confirm A','けってい A'],again:['再挑戦 A','Retry A','もういちど A'],action:['読取 A','Read A','よむ A'],hint:['ヒント B','Hint B','ヒント B'],menu:['メニュー','Menu','メニュー'],source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド']
} as const;
const empty=():BitRecords=>({cleared:Array(8).fill(false),best:Array(8).fill(0),wins:Array(8).fill(0),losses:Array(8).fill(0),active:null});
const count=(n:unknown,max=99999)=>typeof n==='number'&&Number.isSafeInteger(n)?Math.max(0,Math.min(max,n)):0;
const openCount=(r:BitRecords)=>{let n=0;while(n<8&&r.cleared[n])n++;return Math.min(8,n+1);};
const fields=['round','pos','answer','lane','energy','age','used','hint'] as const;
export function readBitRecords():BitRecords{
 try{const s=JSON.parse(localStorage.getItem(bitSignalSave)??'null');if(s?.v!==1)return empty();const r=empty();
  let valid=true;for(let i=0;i<8;i++){r.cleared[i]=valid&&s.cleared?.[i]===true;valid=r.cleared[i];}
  for(const k of ['best','wins','losses'] as const)for(let i=0;i<8;i++)r[k][i]=count(s[k]?.[i],k==='best'?100:99999);
  const a=s.active;if(a&&Number.isInteger(a.stage)&&a.stage>=0&&a.stage<openCount(r)&&fields.every(k=>Number.isSafeInteger(a[k]))&&a.round>=0&&a.round<2&&a.pos>=0&&a.pos<5&&a.answer>=0&&a.answer<32&&a.lane>=0&&a.lane<=1&&a.energy>=1&&a.energy<=3&&a.age>=0&&a.age<=1000000000&&a.used>=-1&&a.used<=a.age&&a.hint>=0&&a.hint<=1)r.active={stage:a.stage,round:a.round,pos:a.pos,answer:a.answer,lane:a.lane,energy:a.energy,age:a.age,used:a.used,hint:a.hint};
  return r;
 }catch{return empty();}
}
function pad(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;const down=(i:number)=>p.buttons[i]?.pressed;
 return ((down(14)||(p.axes[0]??0)<-.55)?L:0)|((down(15)||(p.axes[0]??0)>.55)?R:0)|((down(12)||(p.axes[1]??0)<-.55)?U:0)|((down(13)||(p.axes[1]??0)>.55)?D:0)|(down(0)?A:0)|(down(1)?B:0)|(down(9)?M:0);
}
type View={scene:BitScene;choice:number;v:number[];pause:boolean;cut:boolean};
export function BitSignalSurvey({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostOwnsDeadline=false,hostTimedOut=false,untimedTrial=false,onBack,onPlayable,onTrialEnd,onScore,renderDevice,trialSeed=0}:Props){
 const short=embedded&&!!onTrialEnd;
 const root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),edges=useRef<number[]>([]);
 const [records,setRecords]=useState(readBitRecords),saved=useRef(records);
 const [status,setStatus]=useState<'pending'|'live'|'failed'>('pending'),[attempt,retry]=useState(0);
 const [view,setView]=useState<View>({scene:short?'field':'title',choice:0,v:Array(bf.count).fill(0),pause:false,cut:false});
 const cfg=useRef({paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,untimedTrial,onPlayable,onTrialEnd,onScore,trialSeed});
 cfg.current={paused,palette,languageMode,hostOwnsDeadline,hostTimedOut,untimedTrial,onPlayable,onTrialEnd,onScore,trialSeed};
 const wipe=()=>{edges.current.length=0;};
 function press(k:number){if(status==='live'&&!cfg.current.paused&&!cfg.current.hostTimedOut&&!(short&&k===M)&&edges.current.length<8)edges.current.push(k);}
 function key(e:KeyboardEvent<HTMLElement>){
  const k=keys[e.key.length===1?e.key.toLowerCase():e.key];if(!k||e.ctrlKey||e.altKey||e.metaKey||status!=='live')return;
  if((e.key===' '||e.key==='Enter')&&e.target!==e.currentTarget&&(e.target as HTMLElement).tagName==='BUTTON')return;
  e.preventDefault();if(!e.repeat)press(k);
 }
 useEffect(()=>{const clear=()=>wipe();window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);return()=>{window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);wipe();};},[]);
 useEffect(()=>{
  let alive=true,raf=0;const abort=new AbortController();setStatus('pending');wipe();
  let checkpoint:()=>void=()=>{};
  void(async()=>{try{
   const r=await fetch(coreUrl??assets+'core.wasm',{signal:abort.signal});if(!r.ok||Number(r.headers.get('content-length')??0)>131072)throw Error('rule core unavailable');
   const bytes=await r.arrayBuffer();if(bytes.byteLength>131072)throw Error('rule core too large');
   const {instance}=await WebAssembly.instantiate(bytes);if(!alive)return;
   if(!['bit_begin','bit_step','bit_end','bit_restore','bit_get'].every(n=>typeof instance.exports[n]==='function'))throw Error('rule ABI');
   const core=instance.exports as unknown as BitCore;
   let scene:BitScene=short?'field':'title',choice=saved.current.active?.stage??openCount(saved.current)-1,localPause=false,cut=false,painted=false,reported=false,last=0,carry=0,padPrev=0,signature='',savedStamp='';
   const val=(k:keyof typeof bf)=>core.bit_get(bf[k]);
   function persist(next:BitRecords,notify=false){saved.current=next;if(notify)setRecords(next);try{localStorage.setItem(bitSignalSave,JSON.stringify({v:1,...next}));}catch{/* optional storage */}}
   function snapshot(force=false){
    if(short||scene!=='field'||val('phase'))return;
    const a:BitActive={stage:val('stage'),round:val('round'),pos:val('pos'),answer:val('answer'),lane:val('lane'),energy:val('energy'),age:val('age'),used:val('used'),hint:val('hint')};
    const stamp=[a.stage,a.round,a.pos,a.answer,a.lane,a.energy,Math.floor(a.age/15),a.used,a.hint].join('/');
    if(force||stamp!==savedStamp){savedStamp=stamp;persist({...saved.current,active:a});}
   }
   checkpoint=()=>snapshot(true);
   function start(resume=true){
    core.bit_begin(short?0:1,choice,short?cfg.current.trialSeed:choice*67+194);
    const a=saved.current.active;
    if(!short&&resume&&a?.stage===choice&&!core.bit_restore(...fields.map(k=>a[k])))core.bit_begin(1,choice,choice*67+194);
    scene='field';localPause=false;cut=false;reported=false;savedStamp='';wipe();snapshot(true);
   }
   core.bit_begin(short?0:1,choice,short?cfg.current.trialSeed:choice*67+194);
   function tick(e:number){
    if(scene==='title'){if(e&A){scene='select';choice=saved.current.active?.stage??openCount(saved.current)-1;}return;}
    if(scene==='select'){
     if(e&L)choice=Math.max(0,choice-1);else if(e&R)choice=Math.min(7,choice+1);
     else if(e&U)choice=Math.max(0,choice-4);else if(e&D)choice=Math.min(7,choice+4);
     else if(e&B)scene='title';else if(e&A&&choice<openCount(saved.current))start();return;
    }
    const phase=val('phase');
    if(phase){if(short||!reported)return;if(e&B){scene='select';return;}if(e&A){if(phase===1&&choice<7)choice++;start(false);}return;}
    if(!short&&e&M){localPause=!localPause;wipe();snapshot(true);return;}if(localPause)return;
    core.bit_step(e);
    if(short&&!cfg.current.hostOwnsDeadline&&!cfg.current.untimedTrial&&val('age')>=DEAD&&!val('phase'))core.bit_end();
    snapshot();
   }
   function outcome(v:number[]){
    if(scene!=='field'||reported||!v[bf.phase])return;reported=true;const phase=v[bf.phase],win=phase===1;
    if(cut)return;if(win)cfg.current.onScore?.(v[bf.score]);
    if(short){cfg.current.onTrialEnd?.(win);return;}if(phase===3)return;
    const old=saved.current,next:BitRecords={cleared:[...old.cleared],best:[...old.best],wins:[...old.wins],losses:[...old.losses],active:null},i=v[bf.stage];
    if(win){next.cleared[i]=true;next.wins[i]=count(next.wins[i]+1);next.best[i]=Math.max(next.best[i],v[bf.score]);}else next.losses[i]=count(next.losses[i]+1);
    persist(next,true);
   }
   function draw(t:number){
    if(!alive)return;const k=cfg.current,dt=last?Math.min(t-last,100):0;last=t;
    if(short&&k.hostTimedOut&&!cut&&scene==='field'&&!val('phase')){cut=true;core.bit_end();wipe();}
    if(!k.paused&&!cut&&!document.hidden){carry+=dt;const p=pad(),edge=p&~padPrev;padPrev=p;if(edge&&edges.current.length<8&&!(short&&(edge&M)))edges.current.push(edge);
     while(carry>=TICK){carry-=TICK;tick(edges.current.shift()??0);}}
    else{carry=0;padPrev=pad();wipe();}
    const v=Array.from({length:bf.count},(_,i)=>core.bit_get(i));outcome(v);
    if(root.current){root.current.dataset.bitAge=String(v[bf.age]);root.current.dataset.bitCut=String(+cut);root.current.dataset.bitLeft=short&&!k.untimedTrial&&!k.hostOwnsDeadline?String(Math.max(0,DEAD-v[bf.age])):'-1';}
    const sig=[scene,choice,k.palette,k.languageMode,+localPause,+cut,v.map((n,i)=>i===bf.age?0:n),saved.current.cleared].join('/');
    const ctx=lcd.current?.getContext('2d');if(ctx&&sig!==signature){
     signature=sig;paintBit(ctx,scene,v,choice,saved.current,k.languageMode,k.palette,localPause);setView({scene,choice,v,pause:localPause,cut});
     if(!painted){painted=true;setStatus('live');k.onPlayable?.();focusPocketCabinet(root.current);}
    }
    raf=requestAnimationFrame(draw);
   }
   raf=requestAnimationFrame(draw);
  }catch{if(alive)setStatus('failed');}})();
  return()=>{checkpoint();alive=false;abort.abort();cancelAnimationFrame(raf);wipe();};
  // Settings and callbacks are live refs, not game restart triggers.
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[coreUrl,attempt,short]);
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0,t=(k:keyof typeof copy)=>copy[k][lang];
 const v=view.v,phase=v[bf.phase],field=view.scene==='field';
 function button(k:number,label:keyof typeof copy,ch:string){return <button type="button" key={k} aria-label={t(label)} className={k===M?'arduboy-case-reset':'arduboy-control'} disabled={status!=='live'} data-bit-control={k}
  onPointerDown={e=>{if(e.button!==0||status!=='live')return;try{e.currentTarget.setPointerCapture(e.pointerId);}catch{/* click fallback */}press(k);}}
  onPointerCancel={wipe} onClick={e=>{root.current?.focus({preventScroll:true});if(e.detail===0)press(k);}}>{ch}</button>;}
 const slots:BitSignalDeviceSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={t('title')}/>,directions:[button(U,'up','▲'),button(L,'left','◀'),button(D,'down','▼'),button(R,'right','▶')],actions:<>{button(B,field&&!phase?'hint':'backB','B')}{button(A,field?(phase?'again':'action'):'confirm','A')}</>,menu:field&&!phase&&!short?button(M,'menu','MENU'):undefined,native:true,compact:short};
 const msg:keyof typeof copy=view.scene==='title'?'start':view.scene==='select'?'choose':phase===1?'win':phase===2?v[bf.reason]===1?'wrong':'lose':phase===3?'cut':view.pause?'pause':v[bf.cue]===2?'empty':v[bf.hint]?(['hintAnd','hintOr','hintXor','hintLeft','hintRight'] as const)[v[bf.op]]:v[bf.cue]===4?'done':'guide';
 return <section ref={root} className="bit-signal-survey arduboy-device" tabIndex={0} lang={lang===1?'en':'ja'} aria-label={t('title')} onKeyDown={key} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))wipe();}}
 data-bit-scene={status==='live'?view.scene:undefined} data-bit-mode={v[bf.mode]} data-bit-choice={view.choice} data-bit-stage={v[bf.stage]} data-bit-phase={phase} data-bit-reason={v[bf.reason]}
 data-bit-round={v[bf.round]} data-bit-op={v[bf.op]} data-bit-lhs={v[bf.lhs]} data-bit-rhs={v[bf.rhs]} data-bit-pos={v[bf.pos]} data-bit-answer={v[bf.answer]} data-bit-lane={v[bf.lane]}
 data-bit-energy={v[bf.energy]} data-bit-score={v[bf.score]} data-bit-reads={v[bf.reads]} data-bit-misses={v[bf.misses]} data-bit-cycle={v[bf.cycle]} data-bit-x={v[bf.x]}
 data-bit-top={v[bf.top]} data-bit-bottom={v[bf.bottom]} data-bit-ready={v[bf.ready]} data-bit-window={v[bf.window]} data-bit-used={v[bf.used]} data-bit-cue={v[bf.cue]} data-bit-hint={v[bf.hint]} data-bit-total={v[bf.total]} data-bit-period={v[bf.period]}
 data-bit-open={openCount(records)} data-bit-cleared={records.cleared.map(Number).join('')} data-bit-pause={+view.pause} data-bit-untimed={short&&untimedTrial?'1':'0'}>
 {!embedded&&<header><h1>{t('title')}</h1>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}</header>}
 <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption aria-live="polite">{status==='pending'?t('load'):status==='failed'?<>{t('error')} <button type="button" onClick={()=>retry(n=>n+1)}>{t('reload')}</button></>:t(msg)}
 {!short&&status==='live'&&!!phase&&field&&' '+t('retry')}</figcaption></figure>
 {!embedded&&<footer><span>Zachariah Falgout (RetrobitCoder) · BitWars</span><a href={assets+'COPYING.txt'} target="_blank" rel="noreferrer">MIT</a><a href={assets+'SOURCE.txt'} target="_blank" rel="noreferrer">{t('source')}</a><a href={assets+'BUILD.txt'} target="_blank" rel="noreferrer">{t('build')}</a></footer>}
 </section>;
}
export const bitSignalSurveyGoal={ja:copy.goal[0],en:copy.goal[1],hiragana:copy.goal[2]} as const;
