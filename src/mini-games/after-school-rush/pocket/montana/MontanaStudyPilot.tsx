import {useEffect,useRef,useState} from 'react';
import type {PointerEvent} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {CARD_KEYS as K,loadMontana,cardAsset,trialReturned,type CardTable,type MontanaPort} from './montanaPort';
import {MontanaLCD,describeCard,type DeckMode,type Language,type Palette} from './montanaLcd';
import './montana-study.css';
const source='https://github.com/FrankVanDeVen/Montana/tree/35810a194a4cbe2ae71d4fb663dc78ebd32cb218';
const jaDeck=['返却のはじめ','ふたつの栞','書棚の入れ替え','ひみつの分類','夕暮れの書庫','閉館前の大仕事','フリープレイ'];
const enDeck=['First Returns','Two Bookmarks','Shelf Switch','Secret Catalogue','Library at Dusk','Closing Shift','Free Play'];
const dirs=['up','left','down','right'] as const;
const keys:Record<string,number>={ArrowUp:K.up,ArrowLeft:K.left,ArrowDown:K.down,ArrowRight:K.right,
 w:K.up,a:K.left,s:K.down,d:K.right,z:K.a,x:K.b,Enter:K.a,Escape:K.b};
export type MontanaStudyProps={embedded?:boolean;paused?:boolean;language?:Language;palette?:Palette;coreBytes?:BufferSource;
 seed?:number;onBack?:()=>void;onPlayable?:()=>void;onScore?:(n:number)=>void;onTrialEnd?:(won:boolean)=>void};
export default function MontanaStudyPilot({embedded=false,paused=false,language='ja',palette='original',coreBytes,seed,onBack,
 onPlayable,onScore,onTrialEnd}:MontanaStudyProps){
 const [board,setBoard]=useState<CardTable|null>(null),[mode,setMode]=useState<DeckMode>('loading'),[select,setSelection]=useState(0);
 const [localPause,pause]=useState(false),[held,setHeld]=useState(0),[retry,setRetry]=useState(0);
 const port=useRef<MontanaPort|null>(null),live=useRef<CardTable|null>(null),s=useRef({mode:'loading' as DeckMode,select:0,options:1,done:false});
 const cfg=useRef({embedded,paused,localPause,seed,onPlayable,onScore,onTrialEnd});
 cfg.current={embedded,paused,localPause,seed,onPlayable,onScore,onTrialEnd};
 const keysDown=useRef(new Map<number,number>()), serial=useRef(0);
 const lang=(ja:string,en:string)=>language==='ja'?ja:en;
 function show(t:CardTable){live.current=t;setBoard(t);}
 function switchTo(m:DeckMode){s.current.mode=m;setMode(m);}
 function choose(x:number){s.current.select=x;setSelection(x);}
 function open(kind:number,choices:number){
  const p=port.current;if(!p)return;
  const c=cfg.current,level=kind===0?s.current.select:0;
  const fresh=(c.seed??Date.now())+serial.current++;
  show(p.start(kind,level,fresh,choices));s.current.done=false;switchTo('play');
  if(c.embedded)c.onPlayable?.();
 }
 function input(k:number){
  const state=s.current,c=cfg.current,p=port.current,f=live.current;
  if(!p||!f||c.paused||c.localPause||document.hidden||(c.embedded&&(state.done||k===K.b)))return;
  if(state.mode==='title'){
    if(k===K.a){if(c.embedded)open(2,1);else switchTo('select');}
    return;
  }
  if(state.mode==='select'){
    if(k===K.left||k===K.up)choose((state.select+6)%7);
    if(k===K.right||k===K.down)choose((state.select+1)%7);
    if(k===K.a&&state.select===6)switchTo('hint');
    else if(k===K.a)open(0,1);
    if(k===K.b)switchTo('title');return;
  }
  if(state.mode==='hint'&&(k===K.a||k===K.b)){state.options=k===K.a?1:0;switchTo('limit');return;}
  if(state.mode==='limit'&&(k===K.a||k===K.b)){open(1,state.options|(k===K.a?2:0));return;}
  if(!c.embedded&&(state.mode==='win'||state.mode==='end')){
    if(k===K.b){switchTo('select');return;}
    if(k===K.a){
     if(f.mode===1){open(1,f.flags);return;}
     if(state.select<5){choose(state.select+1);open(0,1);}
     else switchTo('select');
    }
    return;
  }
  if(state.mode!=='play')return;
  if(k===K.b&&f.mode===0&&!c.embedded){switchTo('select');return;}
  const next=p.press(k);show(next);
  if(c.embedded&&trialReturned(next)!==trialReturned(f))c.onScore?.(trialReturned(next));
  if(next.phase===1){state.done=true;switchTo('win');if(c.embedded)c.onTrialEnd?.(true);}
  if(next.phase===2){state.done=true;switchTo('end');if(c.embedded)c.onTrialEnd?.(false);}
 }
 function clear(){keysDown.current.clear();setHeld(0);}
 useEffect(()=>{
  let active=true;port.current=null;live.current=null;setBoard(null);s.current.done=false;choose(0);pause(false);clear();switchTo('loading');
  loadMontana(coreBytes).then(p=>{if(active){port.current=p;show(p.start(embedded?2:0,0,seed??1,1));switchTo('title');}},
  ()=>{if(active)switchTo('error');});
  return()=>{active=false;port.current=null;};
 },[coreBytes,embedded,retry]);
 useEffect(()=>{if(paused)clear();},[paused]);
 useEffect(()=>{
  const down=(e:KeyboardEvent)=>{
   if(e.repeat||e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||!port.current||cfg.current.paused||cfg.current.localPause)return;
   const n=keys[e.key.length===1?e.key.toLowerCase():e.key];if(!n||(e.key==='Enter'&&e.target instanceof HTMLElement&&e.target.closest('button,a,input')))return;
   e.preventDefault();input(n);
  };
  let frame=0,previous=0;
  const poll=()=>{
    let bits=0;
    try{
      const g=navigator.getGamepads?.().find(x=>x?.connected);
      if(g)bits=(g.buttons[12]?.pressed||g.axes[1]<-.5?K.up:0)|(g.buttons[14]?.pressed||g.axes[0]<-.5?K.left:0)
       |(g.buttons[13]?.pressed||g.axes[1]>.5?K.down:0)|(g.buttons[15]?.pressed||g.axes[0]>.5?K.right:0)
       |(g.buttons[0]?.pressed?K.a:0)|(g.buttons[1]?.pressed?K.b:0);
    }catch{/* Iframe permissions may opt out. */}
    const press=bits&~previous;previous=bits;
    for(const k of [K.b,K.a,K.up,K.left,K.down,K.right])if(k&press){input(k);break;}
    frame=requestAnimationFrame(poll);
  };
  frame=requestAnimationFrame(poll);window.addEventListener('keydown',down);window.addEventListener('blur',clear);
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('keydown',down);window.removeEventListener('blur',clear);};
 },[]);
 const sync=()=>setHeld([...keysDown.current.values()].reduce((a,b)=>a|b,0));
 function startPointer(n:number,e:PointerEvent<HTMLButtonElement>){
  if(e.button!==0)return;
  try{e.currentTarget.setPointerCapture(e.pointerId);}catch{/* direct edge is still processed */}
  keysDown.current.set(e.pointerId,n);sync();input(n);
 }
 function release(e:PointerEvent<HTMLButtonElement>){keysDown.current.delete(e.pointerId);sync();}
 const visible:DeckMode=paused||localPause?'pause':mode;
 const frozen=!board||mode==='error'||paused||localPause||(embedded&&mode==='win');
 const button=(n:number,label:string,char?:string)=><button type="button" key={n} className="arduboy-control"
  data-mt-button={n} data-held={held&n?true:undefined} aria-label={label} disabled={frozen||(embedded&&n===K.b)}
  onPointerDown={e=>startPointer(n,e)} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
  onClick={e=>{if(e.detail===0)input(n);}}>{char}</button>;
 const names={up:lang('上','Up'),left:lang('左','Left'),down:lang('下','Down'),right:lang('右','Right')};
 const selectedCard=board?.cards[board.cursor]??98;
 return <section className="mt-pilot arduboy-device" data-mt-mode={visible} data-mt-embedded={embedded||undefined}
  data-mt-cursor-pos={board?.cursor} data-mt-moves={board?.moves} data-mt-deals={board?.deals} data-mt-matched={board?.matched}
  data-mt-from={board?.from} data-mt-to={board?.to} data-mt-chapter={select}
  aria-label={lang('Montana：学園のカード文庫','Montana: Academy Card Library')}>
  {!embedded&&<header><div><small>{lang('学習ローグ · 学園アーケード','LEARNING ROGUE · CAMPUS ARCADE')}</small>
    <h1>{lang('Montana：学園のカード文庫','Montana: Academy Card Library')}</h1></div>
   {onBack&&<button type="button" className="mt-option" onClick={onBack}>{lang('もどる','Back')}</button>}</header>}
  <div className="mt-stats"><strong>{(language==='ja'?jaDeck:enDeck)[select]}</strong>
   {mode==='play'?<span>{describeCard(selectedCard,language)} · {lang('手数','Moves')} {board?.moves??0}</span>:
   mode==='hint'?<span>{lang('ヒントを表示しますか？','Enable valid card hints?')}</span>:
   mode==='limit'?<span>{lang('配り直しを含めて3回まで？','Limit to three deals in total?')}</span>:null}</div>
  <PocketDeviceFrame native compact={embedded} state={visible==='play'?'play':visible} controlsLabel={lang('ポケット筐体の操作','Pocket hardware controls')}
   directions={dirs.map(n=>button(K[n],names[n]))}
   actions={<>{button(K.a,lang('A 選択・カードを移す','A · Select / place card'),'A')}
    {button(K.b,lang('B 配り直し・もどる','B · Redeal / go back'),'B')}</>}
   menu={!embedded&&<button type="button" className="arduboy-case-reset" aria-label={lang('休止・再開','Pause or resume')}
    disabled={paused||!board||mode!=='play'} onClick={()=>pause(v=>!v)}>MENU</button>}
   lcd={<MontanaLCD table={board} mode={visible} language={language} palette={palette} selection={select} trial={embedded}/>}/>
  {mode==='error'&&<button className="mt-option" type="button" onClick={()=>setRetry(n=>n+1)}>{lang('よみこみなおす','Retry loading')}</button>}
  <p className="mt-help">{lang('同じしるしの1つ大きい札を、となりの空きへ。左はしは「2」。Aで札を移そう。',
    'Press A on a card that follows the matching suit and rank. A left-edge gap takes a 2.')}</p>
  {!embedded&&<p className="mt-credit">{lang('原作カードルール','Original card-move logic')}: <a href={source}>Montana · Frank van de Ven</a>
   {' · '}<a href={cardAsset('licenses/frank-van-de-ven-montana-MIT.txt')}>MIT</a>{' · '}<a href={cardAsset('arcade/montana/SOURCE.txt')}>{lang('しゅってん資料','Source notice')}</a></p>}
 </section>;
}
