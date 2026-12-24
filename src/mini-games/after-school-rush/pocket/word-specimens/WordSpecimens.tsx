import {useEffect,useRef,useState,type ReactNode,type PointerEvent as Touch} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {usePocketNativeAudio} from '../nativeAudio';
import {loadWordCore,readWordCore,type WordCore} from './wordCore';
import {paintWordRoom,type Palette,type Scene} from './wordDraw';
import {WordSound} from './wordSound';
// Localised presentation names only; gameplay racks and the checked dictionary stay in the WASM build source.
const deckTitles = [
  ["なつの くだもの","Stone collection"],
  ["まどの そら","Fruit basket"],
  ["おとの へや","Cloud notes"],
  ["こうえん","Garden notes"],
  ["ゆきの ひ","Flower bed"],
  ["はたけの めぐみ","Planet journal"],
  ["かたちの ノート","Branch case"],
  ["あめあがり","Cotton drawer"],
  ["はじめの ふだ","First tray"],
] as const;
import './word-specimens.css';

export type WordDeviceSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:Palette;languageMode?:string;coreUrl?:string;
 hostOwnsDeadline?:boolean;hostTimedOut?:boolean;untimedTrial?:boolean;getSfxLevel?:()=>number;
 onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;onScore?:(n:number)=>void;renderDevice?:(s:WordDeviceSlots)=>ReactNode};
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64;
const buttons:Readonly<Record<string,number>>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const assets=import.meta.env.BASE_URL+'arcade/word-specimens/';
const SAVE='learning-rogue:word-specimens:v1',MUTE='learning-rogue:word-specimens:sfx';
const copy={
 title:['ことば標本室・ならべ札','Word Specimen Room','ことば ひょうほんしつ・ならべふだ'],
 pick:['左右で標本を選び、Aで開始。','Choose a tray, then press A.','さゆうで ふだを えらび、Aで ひらく。'],
 guide:['左右で移動、↑で取る、↓で戻す。Aで提出、Bで全戻し（空なら札を回す）。下の数字と同じ文字数のことばを集めよう。','Left/right move, ↑ picks, ↓ returns. A submits; B clears or rotates empty tiles. Collect the word lengths shown.','さゆうで いどう、↑で とる、↓で もどす。Aで おくる。Bで ぜんぶ もどす。したの すうじと おなじ ながさの ことばを あつめよう。'],
 win:['集めた！ Aで次へ。','Tray complete! A: next.','あつめた！ Aで つぎへ。'],
 all:['すべての標本がそろった！','All eight trays complete!','ぜんぶの ふだが そろった！'],
 fail:['インク切れ。Aで再挑戦、Bで一覧。','Out of ink. A: retry; B: trays.','インクが ない。Aでもういちど、Bで いちらん。'],
 paused:['一時停止','Pause','いちじていし'],sound:['ゲームのおと','Game sound','ゲームのおと'],
 wait:['札を準備中','Preparing the trays','ふだを じゅんびちゅう'],error:['札を読み込めなかった','Could not load the trays','ふだを よみこめなかった'],
 again:['再読み込み','Retry','もういちど'],back:['戻る','Back','もどる'], lcd:['ならべ札の液晶','Letter Trays LCD','ならべふだの えきしょう'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['札を取る','Pick tile','ふだを とる'],down:['札を戻す','Return tile','ふだを もどす'],
 source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド']
} as const;
type Saves={open:number;best:number};
type Model={scene:Scene;stage:number;pause:boolean;phase:number;feedback:number;flashUntil:number;complete:boolean};
function loadSave(en:boolean):Saves{
 try{const v=JSON.parse(localStorage.getItem(SAVE+':'+(en?'en':'ja'))??'{}');
  return {open:Math.max(1,Math.min(8,Number.isInteger(v.open)?v.open:1)),best:Math.max(0,Number.isInteger(v.best)?v.best:0)};
 }catch{return {open:1,best:0};}
}
function pollPad(){
 const p=Array.from(navigator.getGamepads?.()??[]).find(pad=>pad?.connected);
 if(!p)return 0;
 const k=(n:number)=>!!p.buttons[n]?.pressed;
 return ((k(14)||(p.axes[0]??0)<-.55)?L:0)|((k(15)||(p.axes[0]??0)>.55)?R:0)|((k(12)||(p.axes[1]??0)<-.55)?U:0)|((k(13)||(p.axes[1]??0)>.55)?D:0)|(k(0)?A:0)|(k(1)?B:0)|(k(9)?MENU:0);
}
export function WordSpecimens({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostTimedOut=false,untimedTrial=false,getSfxLevel,onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const trial=embedded&&!!onTrialEnd,en=languageMode==='ENGLISH',locale=en?1:languageMode==='HIRAGANA'?2:0;
 const t=(key:keyof typeof copy)=>copy[key][locale],scope=usePocketNativeAudio();
 const root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),sound=useRef<WordSound|null>(null),press=useRef<(n:number)=>void>(()=>{});
 const [loud,setLoud]=useState(()=>{try{return localStorage.getItem(MUTE)!=='0';}catch{return true;}});
 const [load,loading]=useState<'wait'|'ok'|'error'>('wait'),[retry,retryLoad]=useState(0);
 const model=useRef<Model>({scene:trial?'field':'title',stage:trial?8:0,pause:false,phase:0,feedback:0,flashUntil:0,complete:false});
 const [hud,updateHud]=useState({...model.current});
 const opts=useRef({paused,palette,hostTimedOut,untimedTrial,getSfxLevel,onPlayable,onTrialEnd,onScore,loud});
 opts.current={paused,palette,hostTimedOut,untimedTrial,getSfxLevel,onPlayable,onTrialEnd,onScore,loud};
 const blocked=()=>opts.current.paused||(opts.current.hostTimedOut&&!opts.current.untimedTrial)||document.hidden;
 const volume=()=>opts.current.getSfxLevel?.()??1;
 const allowedSound=()=>!blocked()&&opts.current.loud&&volume()>0&&(!scope||scope.canPlayEffects());
 useEffect(()=>{
  sound.current=new WordSound(scope,allowedSound);
  return ()=>{sound.current?.close();sound.current=null;};
 },[scope]);
 useEffect(()=>{
  const ctrl=new AbortController();
  let raf=0,engine:WordCore|undefined,pad=0,saved=loadSave(en),reported=false,needsPaint=true;
  let prevPalette:Palette|undefined,prevBlocked=false,prevAudible=false;
  model.current={scene:trial?'field':'title',stage:trial?8:0,pause:false,phase:0,feedback:0,flashUntil:0,complete:false};
  const s=model.current;
  loading('wait');updateHud({...s});
  function touchHud(){needsPaint=true;updateHud({...s});}
  function level(stage:number){
    s.scene='field';s.stage=stage;s.pause=false;s.phase=0;s.feedback=0;s.complete=false;reported=false;
    engine?.words_begin(stage,Number(en),Number(trial&&opts.current.untimedTrial));touchHud();
  }
  function finish(result:number,points:number){
    if(s.phase===result)return;
    s.phase=result;
    if(result===1&&!trial){
      s.complete=s.stage===7;saved={open:Math.max(saved.open,Math.min(8,s.stage+2)),best:Math.max(saved.best,points)};
      try{localStorage.setItem(SAVE+':'+(en?'en':'ja'),JSON.stringify(saved));}catch{}
      opts.current.onScore?.(points);
    }
    touchHud();
    if(trial&&!reported&&(result===1||result===2)){
      reported=true;
      if(result===1){opts.current.onPlayable?.();opts.current.onScore?.(points);}
      opts.current.onTrialEnd?.(result===1);
    }
  }
  function action(bit:number){
    if(!engine||blocked())return;
    if(bit===MENU){
      if(!trial&&s.scene==='field'&&s.phase===0){s.pause=!s.pause;touchHud();}
      return;
    }
    if(s.pause){if(bit===A){s.pause=false;touchHud();}return;}
    if(s.scene==='title'){
      if(bit===A){s.scene='levels';s.stage=saved.open-1;touchHud();}return;
    }
    if(s.scene==='levels'){
      if(bit===A)level(s.stage);
      else if(bit===B){s.scene='title';touchHud();}
      else if(bit&(L|R|U|D)){s.stage=(s.stage+saved.open+(bit&(R|D)?1:-1))%saved.open;touchHud();}
      return;
    }
    if(s.phase){
      if(trial)return;
      if(bit===B||(s.complete&&bit===A)){s.scene='levels';touchHud();}
      else if(bit===A)level(s.phase===1?Math.min(7,s.stage+1):s.stage);
      return;
    }
    const p=engine.words_tick(bit,0),ev=engine.words_get(10);
    if(ev>=3){s.feedback=ev;s.flashUntil=performance.now()+1750;}
    if(ev>=2)sound.current?.play(ev,volume());
    if(p)finish(p,engine.words_get(7));
    needsPaint=true;
  }
  press.current=action;
  function tick(){
    raf=requestAnimationFrame(tick);
    if(!engine)return;
    const stopped=blocked(),next=pollPad(),audible=allowedSound();
    if(audible!==prevAudible){sound.current?.hush(!audible);prevAudible=audible;}
    const palette=opts.current.palette;
    if(palette!==prevPalette||stopped!==prevBlocked){prevBlocked=stopped;prevPalette=palette;needsPaint=true;}
    if(s.feedback&&performance.now()>=s.flashUntil){s.feedback=0;needsPaint=true;}
    const edges=next&~pad;pad=next;
    if(edges&&!stopped){sound.current?.prime();for(const b of [L,R,U,D,A,B,MENU])if(edges&b)action(b);}
    if(trial&&s.scene==='field'&&!s.phase&&opts.current.hostTimedOut&&!opts.current.untimedTrial)finish(engine.words_tick(0,1),0);
    const canvas=lcd.current,ctx=canvas?.getContext('2d');
    if(!needsPaint||!ctx)return;
    needsPaint=false;
    const view=s.scene==='field'?readWordCore(engine):undefined;
    paintWordRoom(ctx,{english:en,palette,scene:s.scene,stage:s.stage,open:saved.open,best:saved.best,
     pause:s.pause,feedback:s.feedback,deckTitle:deckTitles[s.stage][en?1:0],view});
    const d=root.current?.dataset;
    if(d){
      d.wordsScene=s.scene;d.wordsStage=String(s.stage);d.wordsOpen=String(saved.open);d.wordsLanguage=en?'en':'ja';d.wordsPalette=palette;
      if(view){
        for(const [key,val] of Object.entries(view.state))root.current?.setAttribute('data-words-'+key,String(val));
        d.wordsRack=view.rack.join('');d.wordsOrder=view.ordered.join('');d.wordsUsed=view.used.map(v=>+v).join('');
      }
    }
  }
  void loadWordCore(coreUrl??assets+'core.wasm',ctrl.signal).then(result=>{
    if(ctrl.signal.aborted)return;
    engine=result;if(trial)level(8);loading('ok');focusPocketCabinet(root.current);raf=requestAnimationFrame(tick);
  }).catch(()=>{if(!ctrl.signal.aborted)loading('error');});
  const keydown=(e:KeyboardEvent)=>{
    const bit=buttons[e.key]??buttons[e.key.toLowerCase()];
    if(!bit||!engine||!root.current?.contains(document.activeElement)||e.repeat||e.altKey||e.metaKey||e.ctrlKey)return;
    const target=e.target as HTMLElement;
    if((bit===A)&&(target?.tagName==='BUTTON')&&!target.hasAttribute('data-words-control'))return;
    e.preventDefault();sound.current?.prime();action(bit);
  };
  window.addEventListener('keydown',keydown);
  return ()=>{ctrl.abort();cancelAnimationFrame(raf);press.current=()=>{};window.removeEventListener('keydown',keydown);};
 },[trial,en,coreUrl,retry,untimedTrial]);
 function touch(e:Touch<HTMLButtonElement>,bit:number){
  if(e.button!==0)return;e.preventDefault();root.current?.focus({preventScroll:true});sound.current?.prime();press.current(bit);
 }
 const button=(bit:number,label:string)=><button key={bit} type="button" aria-label={label} data-words-control={bit}
  className={bit===MENU?'arduboy-case-reset':'arduboy-control'} disabled={load!=='ok'||paused||(hostTimedOut&&!untimedTrial)}
  onPointerDown={e=>touch(e,bit)} onClick={e=>{if(e.detail===0&&!(typeof PointerEvent!=='undefined'&&e.nativeEvent instanceof PointerEvent&&e.nativeEvent.pointerType)){sound.current?.prime();press.current(bit);}}}
 >{bit>=A?label:null}</button>;
 const slots:WordDeviceSlots={lcd:<canvas width={128} height={64} aria-label={t('lcd')} ref={lcd}/>,
  directions:[button(U,t('up')),button(L,t('left')),button(D,t('down')),button(R,t('right'))],
  actions:[button(A,'A'),button(B,'B')],menu:!embedded&&hud.scene==='field'&&!hud.phase?button(MENU,t('paused')):undefined,native:true,compact:embedded};
 const guide=hud.scene==='levels'?'pick':hud.phase===2?'fail':hud.phase===1&&!trial?(hud.complete?'all':'win'):'guide';
 return <section className="word-specimens arduboy-device" tabIndex={0} ref={root} lang={en?'en':'ja'} aria-label={t('title')}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h3>{t('title')}</h3>
   <button type="button" aria-pressed={loud} onClick={()=>{const next=!loud;setLoud(next);opts.current.loud=next;sound.current?.hush(!next);if(next)sound.current?.prime();try{localStorage.setItem(MUTE,next?'1':'0');}catch{}}}>{t('sound')}</button>
  </header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption aria-live="polite">{t(guide)}</figcaption></figure>
  {load!=='ok'&&<div className="word-loading" role={load==='error'?'alert':'status'}>{t(load==='wait'?'wait':'error')}{load==='error'&&<button type="button" onClick={()=>retryLoad(x=>x+1)}>{t('again')}</button>}</div>}
  {!embedded&&<footer>Term Twirl · Corruptio · <a href={assets+'COPYING.txt'} target="_blank" rel="noreferrer">MIT</a> · <a href={assets+'SOURCE.txt'} target="_blank" rel="noreferrer">{t('source')}</a> · <a href={assets+'BUILD.txt'} target="_blank" rel="noreferrer">{t('build')}</a></footer>}
 </section>;
}
