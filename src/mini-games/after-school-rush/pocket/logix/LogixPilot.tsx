import { focusPocketCabinet } from '../focusPocketCabinet';
import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode} from 'react';
import type {LanguageMode} from '../../../../types';
import {gameText} from '../../copy';
import {loadLogix,logixSnapshot,LogixPhase,type LogixCore,type LogixPalette,type LogixScreen} from './logixCore';
import {renderLogix} from './logixVisual';
import './logix.css';
const C={
 title:['ロジックス（Logix）｜学ロ回路教室','Logix: Learning Rogue Circuit Lab','ロジックス（Logix）｜がくロ かいろ きょうしつ'],
 brand:['ロジックス（Logix）','Logix','ロジックス（Logix）'],edition:['学ロ回路教室','Learning Rogue Circuit Lab','がくロ かいろ きょうしつ'],
 loading:['回路の準備中…','Preparing the circuit…','かいろの じゅんびちゅう…'],error:['回路を読み込めませんでした','Could not load the circuit','かいろを よみこめませんでした'],
 start:['Aで始める。','Press A to start.','Aで はじめる。'],select:['左右で実験を選ぶ。Aで開く。','Select an experiment with left or right, then press A.','さゆうで じっけんを えらんで、Aで ひらく。'],
 edit:['Aを押しながら方向キーで配線、離して確定。B＋上下でゲートかスイッチを変更。','Hold A and a direction to route a wire; release A to place it. Hold B and Up/Down to change a gate or switch.','Aを おしながら じゅうじキーで せんを のばし、はなして つなぐ。Bと うえ・したで ゲートか スイッチを かえる。'],
 first:['まずAを押しながら左、離して配線。次に右端メニューでテスト。','Hold A, press Left, then release A to wire. Open the menu at the far right and run Test.','Aを おしながら ひだり、Aを はなして せんを つなぐ。みぎはしの メニューで テスト。'],
 menu:['テスト・目標・ゲート表を選べます。','Test your circuit, read the target, or open the gate guide.','テスト・もくひょう・ゲートの ひょうを えらべる。'],
 help:['上下でゲート。AまたはBでメニューへ。','Up/Down changes the gate. A or B returns to the menu.','うえ・したで ゲート。Aか Bで メニューへ。'],
 wrong:['不一致の組み合わせを確認。Bで配線に戻る。','Check the inputs that did not match. B returns to wiring.','あわなかった くみあわせを かくにん。Bで せんの へんしゅうへ。'],
 open:['配線が未完成です。すべての入力と出力をつないで再テスト。','Finish connecting every active input and output before testing again.','せんが まだ つながっていません。つないでから テストしよう。'],
 target:['左から入力、目標、実測。Bで配線に戻る。','From the left: input, target, actual output. B goes back.','ひだりから にゅうりょく、もくひょう、じっさい。Bで もどる。'],
 won:['すべての組み合わせが一致。Aで次の面、Bで見直す。','Every row matches. A continues; B inspects the circuit.','ぜんぶ あっているね。Aで つぎへ、Bで みなおし。'],
 trialWin:['回路完成！','Circuit complete!','かいろ クリア！'],
 done:['全12実験クリア。AかBで実験一覧へ。','All 12 experiments complete. A or B returns to the list.','ぜん12の じっけんを クリア。Aか Bで いちらんへ。'],
 reset:['この面の配線を初めから？ Aではい、Bで戻る。','Reset the wires for this circuit? A confirms; B returns.','この めんの せんを はじめから？ Aで はい、Bで もどる。'],
 canvas:['左からスイッチ、論理ゲート、点灯ランプの回路','Circuit with switches, logic gates, and output lamps from left to right','ひだりから スイッチ、ゲート、ランプの かいろ'],
 back:['戻る','Back','もどる'],up:['上','Up','うえ'],left:['左','Left','ひだり'],down:['下','Down','した'],right:['右','Right','みぎ'],
 original:['原作','Based on','げんさく'],source:['出典','Source','しゅってん'],
}as const;
const SOURCE='https://github.com/Press-Play-On-Tape/Logix/blob/e1186dd2dc99e9c7699024312d62f0338cc88e74/src/utils/Utils.h';
const SAVE='learning-rogue:logix:v1';
const asset=(name:string)=>new URL('arcade/logix-pilot/'+name,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
const KEY:Readonly<Record<string,number>>={ArrowLeft:1,ArrowRight:2,ArrowUp:4,ArrowDown:8,a:1,d:2,w:4,s:8,z:16,x:32,Enter:16};
const fromPad=()=>{
 let m=0;
 try{for(const p of navigator.getGamepads?.()??[]){if(!p?.connected)continue;
  if(p.buttons[14]?.pressed||(p.axes[0]??0)<-.25)m|=1;
  if(p.buttons[15]?.pressed||(p.axes[0]??0)>.25)m|=2;
  if(p.buttons[12]?.pressed||(p.axes[1]??0)<-.25)m|=4;
  if(p.buttons[13]?.pressed||(p.axes[1]??0)>.25)m|=8;
  if(p.buttons[0]?.pressed)m|=16;if(p.buttons[1]?.pressed)m|=32;break;
 }}catch{}
 return m;
};

export type LogixDeviceSlots={lcd:ReactNode;directions:[ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu:ReactNode;native:true;compact:boolean};
type Props={
 languageMode?:LanguageMode;palette?:LogixPalette;embedded?:boolean;paused?:boolean;coreUrl?:string;
 renderDevice?:(slots:LogixDeviceSlots)=>ReactNode;onBack?:()=>void;onPlayable?:()=>void;
 onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void;
};
export function LogixPilot({languageMode='JAPANESE',palette='original',paused=false,embedded=false,coreUrl,renderDevice,onBack,onPlayable,onTrialEnd,onScore}:Props){
 const trial=embedded&&!!onTrialEnd,device=!!renderDevice;
 const frame=useRef<HTMLElement>(null),canvas=useRef<HTMLCanvasElement>(null),core=useRef<LogixCore|null>(null);
 const held=useRef(new Map<string,number>()),pulse=useRef(0),ended=useRef(false);
 const recent=useRef<{mask:number;at:number}|null>(null);
 const [screen,setScreen]=useState<LogixScreen>(),[error,setError]=useState(false);
 const live=useRef({languageMode,palette,paused,onPlayable,onTrialEnd,onScore});live.current={languageMode,palette,paused,onPlayable,onTrialEnd,onScore};
 const release=()=>{held.current.clear();pulse.current=0;core.current?.logix_release();};
 const press=(id:string,mask:number)=>{if(!core.current||live.current.paused||ended.current)return;held.current.set(id,mask);pulse.current|=mask;};
 useEffect(()=>{
  const stop=new AbortController();let raf=0,last=0,budget=0,reported=false,wrote=1,published='',vis='',neutralFrame=false;
  release();ended.current=false;setError(false);setScreen(undefined);
  const blur=()=>{last=budget=0;neutralFrame=true;release();};
  window.addEventListener('blur',blur);document.addEventListener('visibilitychange',blur);
  const update=(c:LogixCore,ms:number)=>{
    if(stop.signal.aborted)return;
    if(document.hidden){blur();raf=requestAnimationFrame(t=>update(c,t));return;}
    const st=live.current,r=c.logix_read;
    if(st.paused){release();budget=0;neutralFrame=true;}
    else if(last&&!ended.current)budget+=Math.min(60,ms-last);
    last=ms;
    while(budget>=1000/60&&!ended.current){
       let input=pulse.current;pulse.current=0;held.current.forEach(k=>{input|=k;});
       const pad=fromPad();if(!pad&&neutralFrame)neutralFrame=false;if(!neutralFrame)input|=pad;
       c.logix_tick(input);budget-=1000/60;
       if(r(0)===LogixPhase.Board&&!reported){reported=true;st.onPlayable?.();}
       if(r(0)===LogixPhase.Results&&r(16)){
         if(trial){ended.current=true;st.onScore?.(r(7));st.onTrialEnd?.(true);}
         else if(r(2)>wrote){wrote=r(2);try{localStorage.setItem(SAVE,String(wrote));}catch{}}
       }
    }
    const k=[r(0),r(1),r(2),r(3),r(4),r(5),r(6),r(7),r(9),r(12),r(14),r(15),r(16),r(17),r(18),r(20),r(21)].join(),p=k+st.languageMode+st.palette;
    if(k!==published||p!==vis){
      const s=logixSnapshot(c);
      if(k!==published){published=k;setScreen(s);}
      if(p!==vis){const ctx=canvas.current?.getContext('2d');if(ctx){vis=p;renderLogix(ctx,s,st.palette,st.languageMode!=='ENGLISH',trial);}}
    }
    raf=requestAnimationFrame(t=>update(c,t));
  };
  void loadLogix(coreUrl??asset('core.wasm'),stop.signal).then(c=>{
    if(stop.signal.aborted)return;
    core.current=c;
    if(!trial)try{const n=Number(localStorage.getItem(SAVE));if(Number.isInteger(n)&&n>=1&&n<=13)wrote=n;}catch{}
    c.logix_reset(wrote);
    if(trial){c.logix_open(0);reported=true;live.current.onPlayable?.();}
    if(!live.current.paused&&!frame.current?.contains(document.activeElement))focusPocketCabinet(frame.current);
    raf=requestAnimationFrame(t=>update(c,t));
  }).catch(()=>{if(!stop.signal.aborted)setError(true);});
  return ()=>{stop.abort();cancelAnimationFrame(raf);blur();core.current=null;window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',blur);};
 },[coreUrl,trial,device]);
 const keyboard=(e:KeyboardEvent<HTMLElement>,down:boolean)=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||(e.key==='Enter'&&e.target instanceof HTMLButtonElement))return;
  const k=KEY[e.key.length===1?e.key.toLowerCase():e.key];if(!k)return;
  e.preventDefault();if(down){if(!e.repeat)press(e.code,k);}else held.current.delete(e.code);
 };
 const onTouch=(e:PointerEvent<HTMLButtonElement>,m:number)=>{
  if(e.button!==0||!screen||paused||ended.current)return;
  e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);recent.current={mask:m,at:performance.now()};press('p'+e.pointerId,m);
 };
 const l=(copy:Parameters<typeof gameText>[1])=>gameText(languageMode,copy);
 const button=(mask:number,aria:string,glyph:string)=><button type="button" key={mask} className={device?'arduboy-control':undefined}
    aria-label={aria} data-logix-button={mask} aria-disabled={paused||ended.current||undefined} disabled={!screen}
    onPointerDown={e=>onTouch(e,mask)} onPointerUp={e=>{held.current.delete('p'+e.pointerId);recent.current={mask,at:performance.now()};}}
    onPointerCancel={e=>{held.current.delete('p'+e.pointerId);pulse.current&=~mask;}} onLostPointerCapture={e=>held.current.delete('p'+e.pointerId)}
    onClick={e=>{
     if(paused||ended.current)return;
     const v=e.nativeEvent as MouseEvent&{pointerType?:string;sourceCapabilities?:{firesTouchEvents?:boolean}},last=recent.current;
     if(e.detail===0&&!v.pointerType&&!v.sourceCapabilities?.firesTouchEvents&&!(last?.mask===mask&&performance.now()-last.at<350))pulse.current|=mask;
    }}>{device&&mask<16?null:glyph}</button>;
 const directions:[ReactNode,ReactNode,ReactNode,ReactNode]=[button(4,l(C.up),'▲'),button(1,l(C.left),'◀'),button(8,l(C.down),'▼'),button(2,l(C.right),'▶')];
 const actions=[button(16,'A','A'),button(32,'B','B')];
 const lcd=<canvas ref={canvas} width={128} height={64} aria-label={l(C.canvas)}/>;

 const guide=error?C.error:!screen?C.loading:
  screen.phase===LogixPhase.Title?C.start:screen.phase===LogixPhase.Select?C.select:
  screen.phase===LogixPhase.Menu?C.menu:screen.phase===LogixPhase.Help?C.help:
  screen.phase===LogixPhase.Done?C.done:screen.phase===LogixPhase.Reset?C.reset:
  screen.phase===LogixPhase.Results?(screen.complete?(trial?C.trialWin:C.won):!screen.tested?C.target:screen.wired?C.wrong:C.open):
  screen.stage===0&&!screen.wired?C.first:C.edit;
 return <section ref={frame} tabIndex={0} lang={languageMode==='ENGLISH'?'en':'ja'} aria-label={l(C.title)}
   className={device?'logix-pilot arduboy-device':'logix-pilot'} data-logix-device={device||undefined}
   data-logix-phase={screen?.phase} data-logix-stage={screen?.stage} data-logix-cursor={screen?.cursor}
   data-logix-pending={screen?.preview?.[0]} data-logix-wired={Number(!!screen?.wired)} data-logix-matched={screen?.matched}
   data-logix-complete={Number(!!screen?.complete)} data-logix-unlocked={screen?.unlocked} data-logix-menu={screen?.menu} data-logix-value={screen?.lit}
   onKeyDown={e=>keyboard(e,true)} onKeyUp={e=>keyboard(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))release();}}>
   {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{l(C.back)}</button>}<h1><span>{l(C.brand)}</span>{' '}<small>{l(C.edition)}</small></h1></header>}
   <figure>{renderDevice?renderDevice({lcd,directions,actions,menu:null,native:true,compact:embedded}):lcd}
     <figcaption aria-live="polite">{l(guide)}</figcaption></figure>
   <p>{l(guide)}</p>
   {!device&&<div className="logix-buttons">{directions}{actions}</div>}
   {!embedded&&<footer>{l(C.original)}{' '}Logix © Filmote ·{' '}
     <a href={asset('COPYING.txt')} target="_blank" rel="noopener noreferrer">BSD-3-Clause</a>{' · '}
     <a href={SOURCE} target="_blank" rel="noopener noreferrer">{l(C.source)}</a>{' · '}
     <a href={asset('SOURCE.txt')}>{l(['配布元資料','Source notice','はいふもと しりょう'])}</a>
   </footer>}
 </section>;
}
export default LogixPilot;
