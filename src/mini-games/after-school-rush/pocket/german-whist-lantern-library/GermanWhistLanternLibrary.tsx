import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {usePocketNativeAudio} from '../nativeAudio';
import {openWhist,tables,whistFrame,cardNumber,cardSuit,type WhistCore} from './whistCore';
import {drawWhist,type WhistPalette,type WhistScene} from './whistVisual';
import {WhistSound} from './whistSound';
import './lantern-library.css';

const T={
 title:['ジャーマンホイスト','German Whist','ジャーマンホイスト'],
 edition:['学ロ・灯りの書庫','Learning Rogue: Lantern Library','がくロ・あかりの しょこ'],
 cover:['放課後の書庫で札の読み合い。Aで卓を選びます。','Play a careful turn of cards in the Lantern Library. A chooses a table.','ほうかごの しょこで、ふだの よみあい。Aで たくを えらぶ。'],
 choose:['左右で卓を選び、Aで開始。Bでタイトルへ。','Choose a table with Left/Right, begin with A or go back with B.','ひだり・みぎで たくを えらび、Aで はじめる。Bで もどる。'],
 draft:['札集め。勝つと表向きの札、負けると伏せ札が手に入ります。この間は得点に入りません。','Draft: the winner takes the visible card, the other takes the hidden card. No points yet.','ふだあつめ。かつと おもての ふだ、まけると うらの ふだ。まだ てんは はいらない。'],
 score:['得点戦。ここから取った手が得点になり、過半数で勝ちです。','Scoring: a trick now counts for one point. Win a majority.','てんとり。ここから とった てが てんに なる。はんぶんより おおいと かち。'],
 honor:['同じ印の札があれば出します。なければ自由。違う印なら切り札、どちらも切り札でなければ先手の勝ち。同じ印なら大きい数字が勝ちで、Aが最も強い札です。','Follow the lead suit if you can. A trump beats a different suit; otherwise the lead suit wins. Higher rank wins within a suit, with ace high.','おなじ しるしが あれば だす。なければ じゆう。ちがう しるしは きりふだが かち。どちらも きりふだで なければ さきて。おなじ しるしなら おおきい ふだが かち。Aが いちばん つよい。'],
 illegal:['場と同じ印の札があるため、その札は出せません。','You still have a card matching the lead suit.','おなじ しるしの ふだが あるので、その ふだは だせない。'],
 pick:['左右で選ぶ、上下で4枚移動、Aで出す、Bでルール。','Left/Right selects, Up/Down jumps four cards, A plays, B shows the rules.','ひだり・みぎで えらぶ、うえ・したで 4まい いどう、Aで だす、Bで ルール。'],
 reveal:['Aで次の手へ。勝った側が次の先手です。','A advances. Whoever won leads next.','Aで つぎの て。かちがわが つぎの さきて。'],
 win:['勝ちました！ Aで卓一覧。次の卓も選べます。','You won! A returns to the tables; the next one is unlocked.','かち！ Aで たくの いちらん。つぎの たくも えらべる。'],
 lose:['今回は届きませんでした。Aで卓一覧、Bで同じ卓に再挑戦。','Not quite. A returns to the table list, B retries this table.','まけ。Aで たくを えらぶ、Bで おなじ たくに さいちょうせん。'],
 shortWin:['札の勝負に勝ちました！','You won the card challenge!','ふだの しょうぶに かった！'],shortLose:['今回は届きませんでした。','Not quite this time.','こんかいは とどかなかった。'],
 paused:['一時停止中。MENUかEscで再開できます。','Paused. MENU or Esc resumes.','やすみ。MENUか Escで さいかい。'],
 wait:['札を準備しています。','Preparing the cards.','ふだを じゅんびしている。'],
 error:['札を読み込めませんでした。','Could not load the cards.','ふだを よみこめなかった。'],
 retry:['読み直す','Retry','よみなおす'], back:['戻る','Back','もどる'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],menu:['メニュー','Menu','メニュー'],
 source:['出典','Source notice','しゅってん'], rules:['原作コード','Original rules','げんさく コード'], build:['ビルド手順','Build instructions','ビルドてじゅん'],
 you:['あなた','You','あなた'], rival:['相手','Rival','あいて'], outstanding:['枚の手札','cards','まいの てふだ'],
 book:['札の図柄','Card suits','ふだの しるし'],
} as const;
const SUITS=[
 ['若葉','Leaf','わかば'],['花','Bloom','はな'],['しずく','Dew','しずく'],['星','Star','ほし']
] as const;
const TABLES=[
 ['窓辺のしおり','Window Bookmark','まどべの しおり'],['雨音の棚','Rain Shelf','あまおとの たな'],
 ['星窓の机','Star Window','ほしまどの つくえ'],['木漏れ日の奥','Dappled Alcove','こもれびの おく'],['灯守の大卓','Lamplighter’s Desk','ひもりの おおだく']
] as const;
const U=4,D=8,L=1,R=2,A=16,B=32,MENU=64;
const KEYS:Record<string,number>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,Escape:MENU,p:MENU};
const SAVE='learning-rogue:german-whist-lantern-library:v1';
const PATH='arcade/german-whist-lantern-library/';
const source='https://github.com/Press-Play-On-Tape/GermanWhist/blob/b4651f281c1523ab5e8950f602e9c1e264599412/Whist/src/states/PlayGameState_Utils.cpp#L76-L126';
const asset=(name:string)=>new URL(PATH+name,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
export type WhistSlots={lcd:ReactNode;directions:readonly [ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;compact:boolean;native:true;};
type Props={languageMode?:LanguageMode;palette?:WhistPalette;coreUrl?:string;embedded?:boolean;paused?:boolean;renderDevice?:(slots:WhistSlots)=>ReactNode;
 getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void;onBack?:()=>void;onNativePause?:()=>void;};
type FrameHeader={scene:WhistScene;stage:number;phase:number;help:boolean;stop:boolean;drafting:boolean;illegal:boolean;player:number;rival:number;cards:number;focus:number;trump:number;valid:boolean;};
const TITLE:FrameHeader={scene:'cover',stage:0,phase:0,help:false,stop:false,drafting:false,illegal:false,player:0,rival:0,cards:0,focus:-1,trump:-1,valid:false};
function padBits(){
 try{
  const g=Array.from(navigator.getGamepads?.()??[]).find(item=>item?.connected);if(!g)return 0;
  const [x=0,y=0]=g.axes;
  return (g.buttons[14]?.pressed||x<-.4?L:0)|(g.buttons[15]?.pressed||x>.4?R:0)|(g.buttons[12]?.pressed||y<-.4?U:0)|(g.buttons[13]?.pressed||y>.4?D:0)|
   (g.buttons[0]?.pressed?A:0)|(g.buttons[1]?.pressed?B:0)|(g.buttons[9]?.pressed?MENU:0);
 }catch{return 0;}
}
export function GermanWhistLanternLibrary({
 languageMode='JAPANESE',palette='pocket',coreUrl,embedded=false,paused=false,renderDevice,getSfxLevel,onBack,onPlayable,onTrialEnd,onScore,onNativePause,
}:Props){
 const trial=embedded&&Boolean(onTrialEnd),root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null);
 const current=useRef({languageMode,palette,paused,getSfxLevel,onPlayable,onTrialEnd,onScore,onNativePause});current.current={languageMode,palette,paused,getSfxLevel,onPlayable,onTrialEnd,onScore,onNativePause};
 const input=useRef({keys:new Map<string,number>(),touch:new Map<number,number>(),pulse:0});const active=useRef(false);
 const lastPointer=useRef(-500);const audioScope=usePocketNativeAudio(),sound=useRef<WhistSound|undefined>(undefined);
 const wake=()=>{const level=current.current.getSfxLevel?.()??1;if(level>0){sound.current??=new WhistSound(audioScope);sound.current.wake();}};
 const clearInput=()=>{input.current.keys.clear();input.current.touch.clear();input.current.pulse=0;};
 const [view,setView]=useState<FrameHeader>(TITLE),[load,setLoad]=useState(true),[error,setError]=useState(false),[redo,setRedo]=useState(0);
 useEffect(()=>()=>{sound.current?.dispose();sound.current=undefined;},[audioScope]);
 useEffect(()=>{
  const stop=new AbortController();
  let scene:WhistScene=trial?'table':'cover',stage=0,unlocked=1,completed=false,seen=false,noted=0,help=false,pause=false,last=0,noPad=true;
  let frame=0,time0=0,budget=0,stamp='',lastOutput='';
  const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  active.current=false;clearInput();setView(TITLE);setLoad(true);setError(false);
  const reset=()=>{clearInput();last=time0=budget=0;noPad=true;};
  window.addEventListener('blur',reset);document.addEventListener('visibilitychange',reset);
  function play(board:WhistCore){
   board.gw_begin(stage,Number(trial));scene='table';help=pause=completed=seen=false;noted=0;clearInput();
  }
  function command(w:WhistCore,fresh:number){
   if(!fresh)return;
   if(scene==='cover'){if(fresh&A)scene='select';return;}
   if(scene==='select'){
    if(fresh&(L|U))stage=Math.max(0,stage-1);else if(fresh&(R|D))stage=Math.min(unlocked-1,stage+1);
    else if(fresh&A)play(w);else if(fresh&B)scene='cover';
    return;
   }
   if(fresh&MENU){if(embedded){current.current.onNativePause?.();}else if(w.gw_get(0)<2){pause=!pause;}return;}
   if(pause)return;
   const phase=w.gw_get(0);
   if(phase>=2){
    if(!trial&&fresh&A){scene='select';return;}
    if(!trial&&fresh&B&&phase===3){play(w);return;}
    return;
   }
   if(fresh&B){help=!help;return;}
   if(help)return;
   if(phase===1){if(fresh&A)w.gw_next();return;}
   if(fresh&(L|R|U|D))w.gw_move(fresh&L?-1:fresh&R?1:fresh&U?-4:4);
   else if(fresh&A)w.gw_commit();
  }
  function tick(w:WhistCore,ms:number){
   if(stop.signal.aborted)return;
   const opts=current.current,d=input.current;
   if(document.hidden||opts.paused)reset();
   else{
    if(time0)budget+=Math.min(125,ms-time0);time0=ms;
    while(budget>=1000/30){
     budget-=1000/30;
     const pad=padBits();if(!pad)noPad=false;
     const mask=[...d.keys.values(),...d.touch.values(),d.pulse,noPad?0:pad].reduce((a,b)=>a|b,0);
     const fresh=(mask&~last)|d.pulse;
     d.pulse=0;last=mask;
     if(!trial||!completed)command(w,fresh);
    }
   }
   const s=whistFrame(w);
   if(scene==='table'){
    if(s.event!==noted){noted=s.event;sound.current?.note(s.note,opts.getSfxLevel?.()??1);}
    if(s.qualified&&!seen){seen=true;opts.onPlayable?.();}
    if(s.phase>=2&&!completed){
     completed=true;const won=s.phase===2;
     if(won){
      opts.onScore?.(s.player*100+s.committed);
      if(!trial){unlocked=Math.min(tables,Math.max(unlocked,stage+2));try{localStorage.setItem(SAVE,JSON.stringify({unlocked}));}catch{/* session only */}}
     }
     if(trial)opts.onTrialEnd?.(won);
    }
   }
   const head:FrameHeader={scene,stage,phase:s.phase,help,stop:pause,drafting:s.trick<s.draft,illegal:s.phase===0&&s.note===5&&!s.valid[s.cursor],player:s.player,rival:s.rival,cards:s.cards,focus:s.hand[s.cursor]??-1,trump:s.trump,valid:Boolean(s.valid[s.cursor])};
   const sig=JSON.stringify(head);
   if(sig!==stamp){stamp=sig;setView(head);}
   const beat=reduceMotion||pause||opts.paused?0:Math.floor(ms/350);
   const hash=[sig,scene==='table'?JSON.stringify(s):unlocked,opts.languageMode,opts.palette,beat].join('/');
   if(hash!==lastOutput){
    lastOutput=hash;
    const ctx=lcd.current?.getContext('2d');
    if(ctx)drawWhist(ctx,scene,s,stage,unlocked,pause,help,opts.palette,opts.languageMode!=='ENGLISH',beat);
    const attributes={...head,valid:s.valid.map(x=>x?1:0).join(''),hand:s.hand.join(','),cursor:s.cursor,stock:s.stock,trick:s.trick,trump:s.trump,lead:s.leader,reply:s.rivalLead,
      unlocked,committed:s.committed,qualified:s.qualified,shown:s.shownPrize,gained:s.gained,own:s.chosen,other:s.other,winner:s.winner,note:s.note};
    for(const [k,value] of Object.entries(attributes)){
     const name='data-whist-'+k.toLowerCase();
     if(root.current?.getAttribute(name)!==String(value))root.current?.setAttribute(name,String(value));
    }
   }
   frame=requestAnimationFrame(ms=>tick(w,ms));
  }
  void openWhist(coreUrl??asset('core.wasm'),stop.signal).then(w=>{
   if(stop.signal.aborted)return;
   if(trial)play(w);
   else{
    w.gw_begin(0,0);
    try{const v=JSON.parse(localStorage.getItem(SAVE)??'{}').unlocked;if(Number.isInteger(v)&&v>=1&&v<=tables)unlocked=v;}catch{/* first play */}
   }
   active.current=true;setLoad(false);focusPocketCabinet(root.current);
   frame=requestAnimationFrame(ms=>tick(w,ms));
  }).catch(()=>{if(!stop.signal.aborted){setLoad(false);setError(true);}});
  return()=>{stop.abort();active.current=false;cancelAnimationFrame(frame);reset();window.removeEventListener('blur',reset);document.removeEventListener('visibilitychange',reset);};
 },[coreUrl,embedded,redo,trial]);
 const t=(copy:readonly [string,string,string])=>copy[languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0];
 function keyboard(e:KeyboardEvent<HTMLElement>,down:boolean){
  const mask=KEYS[e.key.length===1?e.key.toLowerCase():e.key];
  if(!mask||e.metaKey||e.altKey||e.ctrlKey||(e.key==='Enter'&&e.target instanceof HTMLButtonElement))return;
  e.preventDefault();
  if(!down){input.current.keys.delete(e.code);return;}
  if(!active.current||paused||e.repeat)return;
  wake();input.current.keys.set(e.code,mask);input.current.pulse|=mask;
 }
 function pointer(e:PointerEvent<HTMLButtonElement>,value:number){
  if(!active.current||paused||e.button!==0)return;
  e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
  lastPointer.current=performance.now();wake();input.current.touch.set(e.pointerId,value);input.current.pulse|=value;
 }
 const endPointer=(e:PointerEvent<HTMLButtonElement>)=>input.current.touch.delete(e.pointerId);
 const button=(value:number,label:string)=><button type="button" key={value} className={value===MENU?'arduboy-case-reset':'arduboy-control'}
   data-whist-control={value} aria-label={label} disabled={load||error||paused}
   onPointerDown={e=>pointer(e,value)} onPointerUp={endPointer} onPointerCancel={endPointer} onLostPointerCapture={endPointer}
   onClick={e=>{if(!e.detail&&!paused&&active.current&&performance.now()-lastPointer.current>375){wake();input.current.pulse|=value;}}}>{value>=A?label:null}</button>;
 const caption=error?T.error:load?T.wait:view.scene==='cover'?T.cover:view.scene==='select'?T.choose:
   view.stop?T.paused:view.phase===2?(trial?T.shortWin:T.win):view.phase===3?(trial?T.shortLose:T.lose):view.help?T.honor:view.illegal?T.illegal:view.phase===1?T.reveal:view.drafting?T.draft:T.score;
 const card=view.focus<0?'':t(SUITS[cardSuit(view.focus)])+' '+cardNumber(view.focus);
 const say=view.scene==='table'&&!load&&!error&&view.trump>=0?
  t(T.you)+' '+view.player+' · '+t(T.rival)+' '+view.rival+' · '+view.cards+' '+t(T.outstanding)+' · '+card : t(T.book);
 const slots:WhistSlots={lcd:<canvas ref={lcd} width={128} height={64} aria-label={say}/>,
   directions:[button(U,t(T.up)),button(L,t(T.left)),button(D,t(T.down)),button(R,t(T.right))],actions:[button(A,'A'),button(B,'B')],
   menu:!embedded&&view.scene==='table'&&view.phase<2?button(MENU,t(T.menu)):undefined,native:true,compact:embedded};
 return <section className="german-whist-lantern-library arduboy-device" ref={root} tabIndex={0} lang={languageMode==='ENGLISH'?'en':'ja'}
   aria-label={t(T.title)} data-whist-ready={!load&&!error} onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clearInput();}}>
   {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t(T.back)}</button>}<h1>{t(T.title)}<small>{t(T.edition)}</small></h1></header>}
   <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption>
    {view.scene==='select'&&!load&&!error&&<strong>{t(TABLES[view.stage])} · </strong>}{t(caption)}
    {view.scene==='table'&&view.phase===0&&!view.help&&!view.stop&&!error&&!load&&<small>{t(T.pick)}</small>}
    </figcaption></figure>
   {error&&<button type="button" onClick={()=>setRedo(x=>x+1)}>{t(T.retry)}</button>}
   {!embedded&&<footer>German Whist © Press Play On Tape · Filmote / Vampirics · <a href={asset('COPYING.txt')} target="_blank" rel="noreferrer">BSD-3-Clause</a>{' · '}
    <a href={asset('SOURCE.txt')} target="_blank" rel="noreferrer">{t(T.source)}</a>{' · '}<a href={source} target="_blank" rel="noreferrer">{t(T.rules)}</a>{' · '}
    <a href={asset('BUILD.txt')} target="_blank" rel="noreferrer">{t(T.build)}</a></footer>}
  </section>;
}
export default GermanWhistLanternLibrary;
