import {useEffect,useRef,useState,type ReactNode,type PointerEvent as Touch} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {focusPocketCabinet} from '../focusPocketCabinet';
import {loadStarCore,readStarCore,type StarCore} from './starCore';
import {drawStar,type Palette,type Scene} from './starDraw';
import './starcard-court.css';

export type StarcardSlots={lcd:ReactNode;directions:readonly[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={embedded?:boolean;paused?:boolean;palette?:Palette;languageMode?:string;coreUrl?:string;hostOwnsDeadline?:boolean;
 hostTimedOut?:boolean;untimedTrial?:boolean;getSfxLevel?:()=>number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onBack?:()=>void;
 onScore?:(n:number)=>void;renderDevice?:(slots:StarcardSlots)=>ReactNode};
const L=1,R=2,U=4,D=8,A=16,B=32,MENU=64,AI=128;
const keys:Readonly<Record<string,number>>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A,' ':A,Escape:MENU};
const assets=import.meta.env.BASE_URL+'arcade/single-ennead-starcard/';
const SAVE='learning-rogue:single-ennead-starcard:v1';
const copy={
 title:['シングル・エネアド 星札の盤','Single Ennead: Starcard Court','シングル・エネアド ほしふだの ばん'],
 guide:['札を十字キーで選び、Aで決定。空きマスへ移動してA。向かい合う辺の数が強ければ札を獲得。手札込みの多数で勝利。Bで札選択へ。','Choose a card using the D-pad, press A, then move and place it in an empty space. Compare touching edges to capture cards. Most cards, including hand, wins. B backs up.','ふだを えらびA、あきマスに うごかして A。むかいあう へんの かずが つよいと ふだを とる。てふだも ふくめ おおいほうの かち。Bで もどる。'],
 pick:['十字キーで対局を選び、Aで開始。','Choose a match, then press A.','たいきょくを えらんで A。'],
 win:['勝った！ Aで次の対局へ。','Victory! A: next match.','かった！ Aで つぎへ。'],
 all:['全8対局制覇！ Aで一覧。','All eight matches won! A: list.','ぜんぶの たいきょくクリア！ Aで いちらん。'],
 fail:['引き分け・敗北。Aで再戦、Bで対局一覧。','Draw or defeat. A: retry, B: match list.','ひきわけ・まけ。Aでもういちど、Bで いちらん。'],
 left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],menu:['MENU','MENU','MENU'],
 back:['戻る','Back','もどる'],lcd:['星札の盤の液晶','Starcard Court LCD','ほしふだの ばんの えきしょう'],
 wait:['星札を準備中','Preparing cards','ほしふだを じゅんびちゅう'],error:['盤を読み込めなかった','Could not load the board','ばんを よみこめなかった'],retry:['再読み込み','Retry','もういちど'],
 source:['出典','Source','しゅってん'],build:['ビルド','Build','ビルド'],
 own:['自分','You','じぶん'],rival:['相手','Rival','あいて'],high:['大きい辺が勝つ','Higher edge captures','おおきい へんが つよい'],
 same:['同じ数でも獲得','Equal edges also capture','おなじ かずでも とる'],low:['1は9にも勝つ','1 also captures 9','1は9にも かつ'],
 select:['札を選択','Choose a card','ふだを えらぶ'],place:['空きマスへ配置','Place in an empty space','あきマスに おく'],enemy:['相手の手番','Rival turn','あいての てばん'],empty:['空きマスを選んでください','Choose an empty square','あきマスを えらぼう'],
} as const;
type Save={open:number;best:number};
type Hud={scene:Scene;stage:number;pause:boolean;phase:number;done:boolean;reader:string;rule:number};
function loadSave():Save{try{const v=JSON.parse(localStorage.getItem(SAVE)??'{}');return {open:Math.max(1,Math.min(8,Number.isInteger(v.open)?v.open:1)),best:Math.max(0,Number.isInteger(v.best)?v.best:0)}}catch{return {open:1,best:0}}}
function padMask(){const p=Array.from(navigator.getGamepads?.()??[]).find(x=>x?.connected);if(!p)return 0;const down=(n:number)=>!!p.buttons[n]?.pressed;
 return ((down(14)||(p.axes[0]??0)<-.55)?L:0)|((down(15)||(p.axes[0]??0)>.55)?R:0)|((down(12)||(p.axes[1]??0)<-.55)?U:0)|((down(13)||(p.axes[1]??0)>.55)?D:0)|(down(0)?A:0)|(down(1)?B:0)|(down(9)?MENU:0);}
export function StarcardCourt({embedded=false,paused=false,palette='original',languageMode='JAPANESE',coreUrl,hostTimedOut=false,untimedTrial=false,
 onPlayable,onTrialEnd,onBack,onScore,renderDevice}:Props){
 const trial=embedded&&!!onTrialEnd;
 const locale=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0;
 const t=(k:keyof typeof copy)=>copy[k][locale];
 const root=useRef<HTMLElement>(null),lcd=useRef<HTMLCanvasElement>(null),press=useRef<(bit:number)=>void>(()=>{});
 const [load,loading]=useState<'wait'|'ok'|'error'>('wait'),[retry,retryLoad]=useState(0);
 const initial:Hud={scene:trial?'field':'title',stage:trial?8:0,pause:false,phase:0,done:false,reader:'',rule:0};
 const [hud,setHud]=useState(initial);
 const opts=useRef({paused,palette,locale,hostTimedOut,untimedTrial,onPlayable,onTrialEnd,onScore});
 opts.current={paused,palette,locale,hostTimedOut,untimedTrial,onPlayable,onTrialEnd,onScore};
 useEffect(()=>{
  const ctrl=new AbortController();
  let raf=0,engine:StarCore|undefined,s:Hud={scene:trial?'field':'title',stage:trial?8:0,pause:false,phase:0,done:false,reader:'',rule:0};
  let pad=0,saved=loadSave(),reported=false,dirty=true,aiAt=0,flashUntil=0,flash=false;
  let oldPalette:Palette|undefined,oldLocale=-1;
  loading('wait');setHud({...s});
  const blocked=()=>opts.current.paused||(opts.current.hostTimedOut&&!opts.current.untimedTrial)||document.hidden;
  function update(){
   if(engine&&s.scene==='field'){
     const v=readStarCore(engine),l=opts.current.locale,ct=(name:keyof typeof copy)=>copy[name][l];
     const vals=v.deck[v.pick];s.rule=v.rule;
     s.reader=ct('own')+' '+v.player+' / '+ct('rival')+' '+v.rival+' · '+ct(v.rule===0?'high':v.rule===1?'same':'low')+' · '+
      ct(v.invalid?'empty':v.mode===0?'select':v.mode===1?'place':'enemy')+' · #'+(v.pick+1)+' '+[ct('up'),ct('right'),ct('down'),ct('left')].map((dir,i)=>dir+' '+vals[i]).join(' / ');
   }else s.reader='';
   dirty=true;setHud({...s});
  }
  function begin(level:number){
   s={scene:'field',stage:level,pause:false,phase:0,done:false,reader:'',rule:0};reported=false;aiAt=0;flashUntil=0;flash=false;
   engine?.star_begin(level,Number(trial&&opts.current.untimedTrial));update();
  }
  function finish(p:number){
   if(!engine||s.phase===p||!p)return;
   s.phase=p;const points=engine.star_get(10);
   if(p===1&&!trial){s.done=s.stage===7;saved={open:Math.max(saved.open,Math.min(8,s.stage+2)),best:Math.max(saved.best,points)};
    try{localStorage.setItem(SAVE,JSON.stringify(saved))}catch{}opts.current.onScore?.(points);}
   update();
   if(trial&&!reported&&(p===1||p===2)){reported=true;if(p===1){opts.current.onPlayable?.();opts.current.onScore?.(points)}opts.current.onTrialEnd?.(p===1)}
  }
  function action(bit:number){
   if(!engine||blocked())return;
   if(bit===MENU){if(!trial&&s.scene==='field'&&!s.phase){s.pause=!s.pause;update()}return;}
   if(s.pause){if(bit===A){s.pause=false;update()}return;}
   if(s.scene==='title'){if(bit===A){s.scene='levels';s.stage=saved.open-1;update()}return;}
   if(s.scene==='levels'){
    if(bit===A)begin(s.stage);
    else if(bit===B){s.scene='title';update()}
    else if(bit&(L|R|U|D)){s.stage=(s.stage+saved.open+(bit&(R|D)?1:-1))%saved.open;update()}
    return;
   }
   if(s.phase){
    if(trial)return;
    if(bit===B||(s.done&&bit===A)){s.scene='levels';update()}
    else if(bit===A)begin(s.phase===1?Math.min(7,s.stage+1):s.stage);
    return;
   }
   const placed=engine.star_get(8),p=engine.star_tick(bit,0);
   if(engine.star_get(8)!==placed){flash=true;flashUntil=performance.now()+450;}
   if(engine.star_get(2)===2&&aiAt===0)aiAt=performance.now()+230;
   if(p)finish(p);else update();
  }
  press.current=action;
  function loop(){
   raf=requestAnimationFrame(loop);if(!engine)return;
   const now=performance.now(),stop=blocked(),newPad=padMask(),edges=newPad&~pad;pad=newPad;
   if(opts.current.palette!==oldPalette||opts.current.locale!==oldLocale){oldPalette=opts.current.palette;oldLocale=opts.current.locale;update()}
   if(trial&&s.scene==='field'&&!s.phase&&opts.current.hostTimedOut&&!opts.current.untimedTrial){finish(engine.star_tick(0,1))}
   if(s.scene==='field'&&engine.star_get(2)===2&&!s.phase){
    if(stop||s.pause){aiAt=now+230}
    else if(aiAt>0&&now>=aiAt){aiAt=0;const p=engine.star_tick(AI,0);flash=true;flashUntil=now+500;if(p)finish(p);else update()}
   }
   if(flash&&now>=flashUntil){flash=false;dirty=true;}
   if(edges&&!stop)for(const b of [L,R,U,D,A,B,MENU])if(edges&b)action(b);
   if(!dirty||!lcd.current)return;
   const ctx=lcd.current.getContext('2d');if(!ctx)return;dirty=false;
   const view=s.scene==='field'?readStarCore(engine):undefined;
   drawStar(ctx,{locale:opts.current.locale,palette:opts.current.palette,scene:s.scene,stage:s.stage,open:saved.open,best:saved.best,pause:s.pause,view,flash});
   const el=root.current;
   if(el){
    el.dataset.starScene=s.scene;el.dataset.starOpen=String(saved.open);el.dataset.starStage=String(s.stage);
    el.dataset.starLanguage=['ja','en','kana'][opts.current.locale];el.dataset.starPalette=opts.current.palette;
    if(view){const {cells,owners,deck,...rest}=view;for(const [k,v] of Object.entries(rest))el.setAttribute('data-star-'+k,String(v));el.dataset.starCells=cells.join(',');el.dataset.starOwners=owners.join(',');}
   }
  }
  void loadStarCore(coreUrl??assets+'core.wasm',ctrl.signal).then(result=>{
   if(ctrl.signal.aborted)return;engine=result;if(trial)begin(8);loading('ok');focusPocketCabinet(root.current);raf=requestAnimationFrame(loop);
  }).catch(()=>{if(!ctrl.signal.aborted)loading('error')});
  const keydown=(e:KeyboardEvent)=>{
   const bit=keys[e.key]??keys[e.key.toLowerCase()];
   if(!bit||!engine||!root.current?.contains(document.activeElement)||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
   if(bit===A&&(e.target as HTMLElement)?.tagName==='BUTTON'&&!(e.target as HTMLElement).hasAttribute('data-star-control'))return;
   e.preventDefault();action(bit);
  };
  window.addEventListener('keydown',keydown);
  return ()=>{ctrl.abort();cancelAnimationFrame(raf);press.current=()=>{};window.removeEventListener('keydown',keydown)};
 },[trial,coreUrl,retry,untimedTrial]);
 function touch(e:Touch<HTMLButtonElement>,bit:number){if(e.button!==0)return;e.preventDefault();root.current?.focus({preventScroll:true});press.current(bit)}
 const button=(bit:number,label:string)=><button key={bit} type="button" aria-label={label} data-star-control={bit}
  className={bit===MENU?'arduboy-case-reset':'arduboy-control'} disabled={load!=='ok'||paused||(hostTimedOut&&!untimedTrial)}
  onPointerDown={e=>touch(e,bit)} onClick={e=>{if(e.detail===0&&!(typeof PointerEvent!=='undefined'&&e.nativeEvent instanceof PointerEvent&&e.nativeEvent.pointerType))press.current(bit)}}
 >{bit>=A?label:null}</button>;
 const slots:StarcardSlots={lcd:<canvas width={128} height={64} aria-label={t('lcd')} ref={lcd}/>,directions:[button(U,t('up')),button(L,t('left')),button(D,t('down')),button(R,t('right'))],
  actions:[button(A,'A'),button(B,'B')],menu:!embedded&&hud.scene==='field'&&!hud.phase?button(MENU,t('menu')):undefined,native:true,compact:embedded};
 const guide=hud.scene==='levels'?'pick':!trial&&hud.phase===1?(hud.done?'all':'win'):!trial&&hud.phase===2?'fail':'guide';
 return <section className="starcard-court arduboy-device" tabIndex={0} ref={root} lang={locale===1?'en':'ja'} aria-label={t('title')}>
  {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{t('back')}</button>}<h3>{t('title')}</h3></header>}
  <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}<figcaption aria-live="polite">{t(guide)}{hud.scene==='field'&&<span className="star-rule">{t(hud.rule===0?'high':hud.rule===1?'same':'low')}</span>}</figcaption></figure>
  {load!=='ok'&&<div className="star-load" role={load==='error'?'alert':'status'}>{t(load==='wait'?'wait':'error')}{load==='error'&&<button type="button" onClick={()=>retryLoad(x=>x+1)}>{t('retry')}</button>}</div>}
  {!embedded&&<footer>Single Ennead · Jay Chan (Corruptio) · <a href={assets+'COPYING.txt'} target="_blank" rel="noreferrer">MIT</a> · <a href={assets+'SOURCE.txt'} target="_blank" rel="noreferrer">{t('source')}</a> · <a href={assets+'BUILD.txt'} target="_blank" rel="noreferrer">{t('build')}</a></footer>}
  <span className="star-reader" aria-live="polite">{hud.reader}</span>
 </section>
}
