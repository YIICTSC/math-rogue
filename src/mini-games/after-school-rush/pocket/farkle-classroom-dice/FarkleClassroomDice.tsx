import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {usePocketNativeAudio} from '../nativeAudio';
import {DICE_LEVELS,diceFrame,loadDice,P,type DiceCore} from './diceCore';
import {drawDice,type DicePalette,type DiceScene} from './diceVisual';
import {DiceSound} from './diceSound';
import './farkle-classroom-dice.css';

type Lines=readonly [string,string,string];
const text={
 title:['ファークル','Farkle','ファークル'],
 edition:['学ロ・放課後のサイコロノート','Learning Rogue: Classroom Dice Notebook','がくロ・ほうかごの サイコロノート'],
 cover:['算数クラブのサイコロ帳。出た目の組み合わせで点数を記録しよう。Aではじめる。','Fill the math club notebook by making dice combinations. A starts.','さんすうクラブの サイコロちょう。でた めの くみあわせで てんすうを きろくしよう。Aで はじめる。'],
 select:['左右で課題を選ぶ。Aで開始、Bで表紙へ。','Left/Right selects a challenge. A starts; B returns to the cover.','ひだり・みぎで かだいを えらぶ。Aで はじめる。Bで ひょうしへ。'],
 play:['十字キーで移動、Aで目を選ぶ。「ふる」か「きろく」もA。Bで得点表。','D-pad moves, A keeps a die or confirms Roll/Note. B opens the score table.','じゅうじキーで うごく。Aで めを えらぶ。「ふる」「きろく」も A。Bで とくてんひょう。'],
 help:['単独の1は100点、5は50点。同じ出目3つは目×100点（1は1000点）。同じ目が増えるたび2倍。1〜6の並びは1500点、ペア3組は750点。「きろく」は100点から。','A single 1 is 100 and a 5 is 50. Three alike score face × 100 (three ones: 1000), doubled for each extra. 1–6: 1500; three pairs: 750. Note needs 100.','1は100てん、5は50てん。おなじ めが 3つで め×100てん（1は1000てん）。ふえるごとに2ばい。1〜6は1500てん、ペア3くみは750てん。きろくは100てんから。'],
 helpUntimed:['Bで得点表を閉じる。','B closes the score table.','Bで とくてんひょうを とじる。'],
 helpTrial:['Bで得点表を閉じる。時計は止まりません。','B closes the score table. The timer stays active.','Bで とくてんひょうを とじる。とけいは とまらない。'],
 pause:['一時停止中。MENUかEscで再開。','Paused. MENU or Esc resumes.','やすみ。MENUか Escで さいかい。'],
 roll:['サイコロを振っています。','Rolling the dice.','サイコロを ふっている。'],
 banked:['点数を記録しました。','Score recorded.','てんすうを きろくした。'],
 blank:['役がなかったので次へ。この回の分だけ0点です。','No combination. Continue. Only this turn scores zero.','やくが ないので つぎへ。このかいの ぶんだけ 0てん。'],
 clear:['クリア！Aで次の課題、Bで課題一覧。','Clear! A opens the next challenge, B returns to the list.','クリア！Aで つぎの かだい、Bで いちらん。'],
 miss:['あと少し。Aで再挑戦、Bで課題一覧。','So close. A retries, B returns to the list.','あとすこし。Aで さいちょうせん、Bで いちらん。'],
 shortClear:['めあてにとどきました！','Challenge complete!','めあてに とどいた！'],
 shortMiss:['この回はここまで。','End of this turn.','このかいは ここまで。'],
 end:['すべての課題を達成しました！','You completed all six challenges!','ぜんぶの かだい クリア！'],
 load:['サイコロを準備中…','Preparing the dice…','サイコロを じゅんびちゅう…'],
 error:['サイコロを読み込めませんでした。','Could not load the dice.','サイコロを よみこめなかった。'],
 retry:['読み直す','Retry','よみなおす'], back:['戻る','Back','もどる'], credit:['出典','Source notice','しゅってん'],
 upstream:['原作の得点表','Original scoring rules','げんさくの とくてんひょう'], build:['ビルド手順','Build instructions','ビルドてじゅん'],
 soundOn:['効果音オン','Sound on','おと あり'], soundOff:['効果音オフ','Sound off','おと なし'],
 l:['左','Left','ひだり'],r:['右','Right','みぎ'],u:['上','Up','うえ'],d:['下','Down','した'],menu:['メニュー','Menu','メニュー'],
 image:['放課後のサイコロノートのゲーム画面','Classroom dice game display','サイコロノートの ゲームがめん'],
 current:['得点','Score','とくてん'],selected:['選んだ目','Selected dice','えらんだ め'],invalid:['この組み合わせは得点になりません','These dice do not form a valid set','この くみあわせは てんに ならない'],
} as const;
const courses:readonly Lines[]=[
 ['算数クラブ','Math Club','さんすうクラブ'],['図書当番','Library Crew','としょとうばん'],['放送委員','Broadcast Crew','ほうそういいん'],
 ['理科準備室','Science Prep','りかじゅんびしつ'],['工作自由帳','Craft Notebook','こうさくじゆうちょう'],['お楽しみ会','Class Festival','おたのしみかい'],
];
const keys:Readonly<Record<string,number>>={ArrowLeft:1,ArrowRight:2,ArrowUp:4,ArrowDown:8,a:1,d:2,w:4,s:8,z:16,x:32,Enter:16,Escape:64,p:64};
const FILES='arcade/farkle-classroom-dice/';
const ORIGINAL='https://github.com/Press-Play-On-Tape/Farkle/blob/ac18d138f76db7f2228b54ada6ed9bf1139991a4/Farkle/src/states/PlayGameState.cpp#L664-L835';
const asset=(name:string)=>new URL(FILES+name,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
export const DICE_SAVE='learning-rogue:farkle-classroom-dice:v1';
const DICE_SOUND='learning-rogue:farkle-classroom-dice:sound';
type Slots={lcd:ReactNode;directions:readonly [ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={languageMode?:LanguageMode;palette?:DicePalette;embedded?:boolean;paused?:boolean;coreUrl?:string;hostOwnsDeadline?:boolean;untimedTrial?:boolean;renderDevice?:(slots:Slots)=>ReactNode;
 getSfxLevel?:()=>number;onBack?:()=>void;onScore?:(n:number)=>void;onPlayable?:()=>void;onTrialEnd?:(success:boolean)=>void;onNativePause?:()=>void;};
type Header={scene:DiceScene;level:number;phase:number;help:boolean;localPause:boolean;clearedAll:boolean;cursor:number;score:number;goal:number;held:number;preview:number};
const INITIAL:Header={scene:'cover',level:0,phase:0,help:false,localPause:false,clearedAll:false,cursor:0,score:0,goal:0,held:0,preview:0};
function padBits(){
 try{
  const g=Array.from(navigator.getGamepads?.()??[]).find(i=>i?.connected);if(!g)return 0;
  const [x=0,y=0]=g.axes;
  return (g.buttons[14]?.pressed||x<-.4?1:0)|(g.buttons[15]?.pressed||x>.4?2:0)|(g.buttons[12]?.pressed||y<-.4?4:0)|(g.buttons[13]?.pressed||y>.4?8:0)|
   (g.buttons[0]?.pressed?16:0)|(g.buttons[1]?.pressed?32:0)|(g.buttons[9]?.pressed?64:0);
 }catch{return 0;}
}
function readMute(){try{return localStorage.getItem(DICE_SOUND)==='off';}catch{return false;}}
export function FarkleClassroomDice({languageMode='JAPANESE',palette='pocket',embedded=false,paused=false,coreUrl,hostOwnsDeadline=false,untimedTrial=false,renderDevice,
 getSfxLevel,onBack,onScore,onPlayable,onTrialEnd,onNativePause}:Props){
 const brief=embedded&&Boolean(onTrialEnd),host=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null);
 const [screen,setScreen]=useState(INITIAL),[mute,setMute]=useState(readMute),[pending,setPending]=useState(true),[error,setError]=useState(false),[retry,setRetry]=useState(0);
 const sound=useRef<DiceSound|undefined>(undefined),scope=usePocketNativeAudio(),ready=useRef(false),lastPointer=useRef(-500);
 const input=useRef({keys:new Map<string,number>(),touch:new Map<number,number>(),edge:0});
 const opts=useRef({languageMode,palette,paused,mute,getSfxLevel,onScore,onPlayable,onTrialEnd,onNativePause});
 opts.current={languageMode,palette,paused,mute,getSfxLevel,onScore,onPlayable,onTrialEnd,onNativePause};
 const quiet=()=>sound.current?.quiet();
 const clear=()=>{input.current.keys.clear();input.current.touch.clear();input.current.edge=0;};
 const levelSound=()=>opts.current.mute?0:opts.current.getSfxLevel?.()??1;
 const wake=()=>{if(levelSound()>0){sound.current??=new DiceSound(scope);sound.current.wake();}};
 useEffect(()=>()=>{sound.current?.close();sound.current=undefined;},[scope]);
 useEffect(()=>{if(paused||mute){quiet();clear();}},[paused,mute]);
 useEffect(()=>{
  const abort=new AbortController();let scene:DiceScene=brief?'board':'cover',level=0,unlocked=1,best=0,nextFrame=0;
  let last=0,clock=0,previous=0,blockPad=true,registered=false,finished=false,help=false,localPause=false,clearedAll=false,events=-1,stamp='',visual='';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reset=()=>{clear();last=clock=previous=0;blockPad=true;quiet();};
  window.addEventListener('blur',reset);document.addEventListener('visibilitychange',reset);
  ready.current=false;clear();setPending(true);setError(false);setScreen(INITIAL);
  function begin(core:DiceCore){core.dk_begin(level,brief&&untimedTrial?2:Number(brief));scene='board';help=localPause=registered=finished=clearedAll=false;events=-1;clear();}
  function step(core:DiceCore,edge:number){
   if(scene==='cover'){if(edge&16)scene='select';return;}
   if(scene==='select'){
    if(edge&(1|4))level=Math.max(0,level-1);
    else if(edge&(2|8))level=Math.min(unlocked-1,level+1);
    else if(edge&16)begin(core);
    else if(edge&32)scene='cover';
    return;
   }
   const p=core.dk_get(0);
   if(p>=P.Clear){
    if(brief)return;
    if(edge&32||clearedAll&&edge&16){clearedAll=false;scene='select';return;}
    if(edge&16){
     if(p===P.Clear&&level===DICE_LEVELS-1){clearedAll=true;return;}
     if(p===P.Clear)level=Math.min(DICE_LEVELS-1,level+1);
     begin(core);
    }
    return;
   }
   if(edge&64){
    if(embedded)opts.current.onNativePause?.();else localPause=!localPause;
    if(localPause)quiet();
    return;
   }
   if(localPause)return;
   if(edge&32){help=!help;if(help)quiet();}
   if(!help)core.dk_tick(edge&31);
   else if(brief)core.dk_tick(0);
  }
  function tick(core:DiceCore,now:number){
   if(abort.signal.aborted)return;
   const o=opts.current,buttons=input.current;
   if(document.hidden||o.paused)reset();
   else{
    if(last)clock+=Math.min(120,now-last);last=now;
    while(clock>=1000/60){
     clock-=1000/60;
     const pad=padBits();if(!pad)blockPad=false;
     let mask=blockPad?0:pad;for(const v of buttons.keys.values())mask|=v;for(const v of buttons.touch.values())mask|=v;
     const edge=(mask&~previous)|buttons.edge;buttons.edge=0;previous=mask;
     if(!brief||!finished)step(core,edge);
    }
   }
   const f=diceFrame(core);
   if(scene==='board'){
    if(f.event!==events){events=f.event;sound.current?.play(f.cue,levelSound(),!o.paused&&!localPause&&!help&&!document.hidden);}
    if(f.qualified&&!registered){registered=true;o.onPlayable?.();}
    if(f.phase>=P.Clear&&!finished){
     finished=true;help=false;const win=f.phase===P.Clear;
     if(win)o.onScore?.(f.score);
     if(!brief){
      if(win)unlocked=Math.min(DICE_LEVELS,Math.max(unlocked,level+2));
      best=Math.max(best,f.score);try{localStorage.setItem(DICE_SAVE,JSON.stringify({unlocked,best}));}catch{/* session only */}
     }
     if(brief&&(!hostOwnsDeadline||untimedTrial||f.age<f.limit||win))o.onTrialEnd?.(win);
    }
   }
   const next={scene,level,phase:f.phase,help,localPause,clearedAll,cursor:f.cursor,score:f.score,goal:f.goal,held:f.held,preview:f.preview};
   const key=JSON.stringify(next);if(key!==stamp){stamp=key;setScreen(next);}
   const version=[key,unlocked,best,scene==='board'?f.age:0,o.palette,o.languageMode].join('|');
   if(version!==visual){
    visual=version;const ctx=canvas.current?.getContext('2d');
    if(ctx)drawDice(ctx,scene,hostOwnsDeadline&&brief?{...f,limit:0}:f,level,unlocked,best,help,localPause,o.palette,o.languageMode!=='ENGLISH',reduced);
    const fields={...f,scene,level,unlocked,best,help:+help,localPause:+localPause,hostPause:+o.paused,
     faces:Array.from({length:6},(_,i)=>(f.bits>>(i*4))&15).join(',')};
    for(const [name,value] of Object.entries(fields)){host.current?.setAttribute('data-dice-'+name.toLowerCase(),String(value));}
   }
   nextFrame=requestAnimationFrame(now=>tick(core,now));
  }
  void loadDice(coreUrl??asset('core.wasm'),abort.signal).then(core=>{
   if(abort.signal.aborted)return;
   if(brief)begin(core);else{
    core.dk_begin(0,0);
    try{const existing=JSON.parse(localStorage.getItem(DICE_SAVE)??'{}');
     if(Number.isInteger(existing.unlocked)&&existing.unlocked>0&&existing.unlocked<=DICE_LEVELS)unlocked=existing.unlocked;
     if(Number.isSafeInteger(existing.best)&&existing.best>=0)best=existing.best;
    }catch{/* session only */}
   }
   ready.current=true;setPending(false);focusPocketCabinet(host.current);
   nextFrame=requestAnimationFrame(now=>tick(core,now));
  }).catch(()=>{if(!abort.signal.aborted){setPending(false);setError(true);}});
  return()=>{abort.abort();cancelAnimationFrame(nextFrame);ready.current=false;reset();window.removeEventListener('blur',reset);document.removeEventListener('visibilitychange',reset);};
 },[brief,embedded,coreUrl,hostOwnsDeadline,untimedTrial,retry]);
 const t=(lines:Lines)=>lines[languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0];
 const keyboard=(e:KeyboardEvent<HTMLElement>,down:boolean)=>{
  const k=keys[e.key.length===1?e.key.toLowerCase():e.key];
  if(!k||e.metaKey||e.ctrlKey||e.altKey||(e.key==='Enter'&&e.target instanceof HTMLButtonElement))return;
  e.preventDefault();const b=input.current;
  if(!down){b.keys.delete(e.code);return;}if(!ready.current||paused||e.repeat)return;
  wake();b.keys.set(e.code,k);b.edge|=k;
 };
 const release=(e:PointerEvent<HTMLButtonElement>)=>input.current.touch.delete(e.pointerId);
 function toggle(){
  const next=!opts.current.mute;setMute(next);opts.current.mute=next;
  if(next)quiet();else wake();
  try{localStorage.setItem(DICE_SOUND,next?'off':'on');}catch{/* session only */}
 }
 function button(bit:number,label:string){return <button type="button" key={bit} className={bit===64?'arduboy-case-reset':'arduboy-control'} data-dice-control={bit}
  aria-label={label} disabled={pending||error||paused}
  onPointerDown={e=>{if(e.button!==0||!ready.current||paused)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
   lastPointer.current=performance.now();wake();input.current.touch.set(e.pointerId,bit);input.current.edge|=bit;}}
  onPointerUp={release} onLostPointerCapture={release} onPointerCancel={release}
  onClick={e=>{if(!e.detail&&!paused&&ready.current&&performance.now()-lastPointer.current>375){wake();input.current.edge|=bit;}}}>{bit>=16?label:null}</button>;}
 const {scene,level,phase,localPause,help,clearedAll,goal,score,held,preview}=screen;
 const page=error?text.error:pending?text.load:scene==='cover'?text.cover:scene==='select'?text.select:localPause?text.pause:help?text.help:clearedAll?text.end:
  phase===P.Clear?(brief?text.shortClear:text.clear):phase===P.Miss?(brief?text.shortMiss:text.miss):phase===P.Blank?text.blank:
  phase===P.Banked?text.banked:phase===P.Roll?text.roll:text.play;
 const label=t(text.image)+(scene==='board'?' · '+t(text.current)+' '+score+' / '+goal: '');
 const slots:Slots={lcd:<canvas ref={canvas} width={128} height={64} aria-label={label}/>,
  directions:[button(4,t(text.u)),button(1,t(text.l)),button(8,t(text.d)),button(2,t(text.r))],actions:[button(16,'A'),button(32,'B')],
  menu:!embedded&&scene==='board'&&phase<P.Clear?button(64,t(text.menu)):undefined,native:true,compact:embedded};
 return <section ref={host} className="farkle-classroom-dice arduboy-device" lang={languageMode==='ENGLISH'?'en':'ja'} aria-label={t(text.title)}
  data-dice-ready={!pending&&!error} tabIndex={0} onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)}
  onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clear();}}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t(text.back)}</button>}<h1>{t(text.title)}<small>{t(text.edition)}</small></h1>
    <button type="button" aria-pressed={!mute} data-dice-mute onClick={toggle}>{t(mute?text.soundOff:text.soundOn)}</button></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>
   {!error&&!pending&&scene==='select'&&<strong>{t(courses[level])} · </strong>}{t(page)}
   {help&&brief&&<> {t(untimedTrial?text.helpUntimed:text.helpTrial)}</>}
   {scene==='board'&&phase===P.Pick&&held>0&&!help&&<span className="dice-sr" aria-live="polite">
    {preview>0?t(text.selected)+' +'+preview:t(text.invalid)}</span>}
  </figcaption></figure>
  {error&&<button type="button" onClick={()=>setRetry(r=>r+1)}>{t(text.retry)}</button>}
  {!embedded&&<footer><span>Farkle · Press Play On Tape</span>{' · '}
   <a href={asset('COPYING.txt')} rel="noreferrer" target="_blank">Apache-2.0</a>{' · '}
   <a href={asset('SOURCE.txt')} rel="noreferrer" target="_blank">{t(text.credit)}</a>{' · '}
   <a href={ORIGINAL} rel="noreferrer" target="_blank">{t(text.upstream)}</a>{' · '}
   <a href={asset('BUILD.txt')} rel="noreferrer" target="_blank">{t(text.build)}</a></footer>}
 </section>;
}
export default FarkleClassroomDice;
