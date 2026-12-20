import { nativeDestination, usePocketNativeAudio } from '../nativeAudio';
import {useEffect,useRef,useState} from 'react';
import type {PointerEvent} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {loadPawnPath,pawnPathAsset,PP,type PawnFrame,type PawnMode,type PawnPort} from './pawnPathPort';
import {pawnLcdPath,pawnLcdWidth,pawnLcdWords} from './pawnPathLcdKana';
import './pawn-path.css';

const src='https://github.com/franalvarez21/PawnPath/tree/2f9444ed24fd322a803f18c9fe090ad36877cffb';
const directions=['up','left','down','right'] as const, label={up:['上','Up'],down:['下','Down'],left:['左','Left'],right:['右','Right']} as const;
const modes=['ENDLESS','CLASSIC','ADVANCE'] as const;
const keys:Record<string,number>={ArrowUp:PP.up,ArrowLeft:PP.left,ArrowDown:PP.down,ArrowRight:PP.right,w:PP.up,a:PP.left,s:PP.down,d:PP.right,z:16,x:32,Enter:16,Escape:32};
type Palette='original'|'pocket';
type Stage='loading'|'title'|'active'|'pause'|'won'|'lost'|'error';
export type PawnPathProps={onBack?:()=>void;coreBytes?:BufferSource;language?:'ja'|'en';palette?:Palette;
 embedded?:boolean;paused?:boolean;seed?:number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void;};

function Board({frame,palette}:{frame:PawnFrame|null;palette:Palette}){
 const ink=palette==='original'?'#fff':'#e7efec', bg=palette==='original'?'#000':'#172330';
 const teal=palette==='original'?ink:'#80d8bc', gold=palette==='original'?ink:'#f6ca7e', pink=palette==='original'?ink:'#f893a8';
 const cells=(frame?.cells??[]).flatMap((kind,i)=>kind?[{kind,x:i%16,y:Math.floor(i/16)}]:[]);
 const x0=cells.length?Math.min(...cells.map(p=>p.x)):0, y0=cells.length?Math.min(...cells.map(p=>p.y)):0;
 const columns=cells.length?Math.max(...cells.map(p=>p.x))-x0+1:1,rows=cells.length?Math.max(...cells.map(p=>p.y))-y0+1:1;
 const size=Math.min(13,Math.floor(116/columns),Math.floor(57/rows));
 const xy=(x:number,y:number)=>[Math.floor((128-columns*size)/2)+(x-x0)*size,Math.floor((64-rows*size)/2)+(y-y0)*size];
 return <svg viewBox="0 0 128 64" shapeRendering="crispEdges" role="img" aria-label="128 × 64" data-pp-lcd={palette}>
  <path fill={bg} d="M0 0h128v64H0z"/>
  <path fill={ink} d="M3 5h2v1H3z M123 5h2v1h-2z M3 57h2v1H3z M123 57h2v1h-2z"/>
  {cells.map(c=>{
    const [x,y]=xy(c.x,c.y), at=size/12;
    return <g key={c.y*16+c.x} data-pp-cell={c.kind} data-x={c.x} data-y={c.y}
       transform={`translate(${x} ${y}) scale(${at})`}>
     {c.kind===1?<path fill="none" stroke={ink} strokeDasharray="1 1" strokeWidth=".6" d="M2 2h8v8H2z"/>:
      <><rect x="1" y="1" width="10" height="10" fill={bg} stroke={c.kind===6?pink:c.kind===4||c.kind>=7?gold:c.kind===5?teal:ink} strokeWidth=".8"/>
      {c.kind===2&&<path stroke={ink} fill="none" d="M1 8h2l2-2h3l2-3"/>}
      {c.kind===3&&<path fill={ink} d="M2 2h2v1H2z M8 9h2v1H8z"/>}
      {c.kind===4&&<path fill={gold} d="M5 3h2v2h2v2H7v2H5V7H3V5h2z"/>}
      {c.kind===5&&<path stroke={teal} fill="none" d="M4 2H2v3m6 5h2V7M4 4h4v4H4z"/>}
      {c.kind===6&&<path fill={pink} d="M2 9l2-5 2 5 2-5 2 5z"/>}
      {c.kind===7&&<path stroke={gold} fill="none" d="M4 9V3h4l1 1-1 1H4m0 4H3m1 0h2"/>}
      {c.kind===8&&<path fill={gold} d="M3 9V2h5l2 2-2 2H5v3z"/>}
      {c.kind===9&&<path stroke={ink} fill="none" d="M3 3h6v6H3z"/>}</>}
    </g>;
  })}
  {frame&&(()=>{const [x,y]=xy(frame.x,frame.y);
   return <g data-pp-pawn={`${frame.x},${frame.y}`} transform={`translate(${x} ${y}) scale(${size/12})`}>
    <path fill={bg} d="M2 2h8v8H2z"/>
    <path fill={teal} d="M5 1h2L9 4v3l2 3H1l2-3V4z"/>
    <path fill={bg} d="M4 5h1v1H4z M7 5h1v1H7z M5 8h2v1H5z"/>
   </g>;})()}
 </svg>;
}

type PawnLcdKey=keyof typeof pawnLcdWords;
const lcdModeKeys=['endless','classic','advance'] as const;

function PawnLcdLabel({language,name}:{language:'ja'|'en';name:PawnLcdKey}){
 const [kana,en]=pawnLcdWords[name];
 if(language==='en')return <span data-pp-lcd-word={name}>{en}</span>;
 const width=pawnLcdWidth(kana)+2;
 return <svg className="pp-lcd-kana" role="img" aria-label={kana} data-pp-lcd-word={name}
    data-pp-kana={kana} viewBox={`0 0 ${width} 9`} style={{width:`min(100%, ${(width/9).toFixed(3)}em)`}} shapeRendering="crispEdges">
  <path d={pawnLcdPath(kana,1,1)} fill="currentColor"/>
 </svg>;
}

export default function PawnPathPilot({onBack,coreBytes,language='ja',palette='original',embedded=false,
 paused=false,seed,onPlayable,onTrialEnd,onScore}:PawnPathProps){
 const pocketAudio=usePocketNativeAudio();
 const [stage,setStage]=useState<Stage>('loading'),[frame,setFrame]=useState<PawnFrame|null>(null),[mode,setMode]=useState<PawnMode>(embedded?1:0);
 const [selection,setSelection]=useState(0),[sound,setSound]=useState(false),[reload,retry]=useState(0),[touched,setTouched]=useState(0);
 const [sessionSeed]=useState(()=>1+Math.floor(Math.random()*2147483645));
 const ref=useRef({stage,frame,mode,selection,sound,paused,embedded,seed,sessionSeed,onPlayable,onTrialEnd,onScore});
 ref.current={stage,frame,mode,selection,sound,paused,embedded,seed,sessionSeed,onPlayable,onTrialEnd,onScore};
 const port=useRef<PawnPort|null>(null), acted=useRef<number[]>([]), hit=useRef<number|null>(null);
 const voices=useRef<AudioContext|null>(null);
 const t=(j:string,e:string)=>language==='ja'?j:e;
 const apply=(f:PawnFrame)=>{ref.current.frame=f;setFrame(f);};
 const phase=(s:Stage)=>{ref.current.stage=s;setStage(s);};
 const choose=(m:PawnMode)=>{ref.current.mode=m;setMode(m);};
 const select=(index:number)=>{ref.current.selection=index;setSelection(index);};
 const clear=()=>{acted.current=[];hit.current=null;setTouched(0);};
 const tone=(cue:number)=>{
   const a=voices.current;
   if(!ref.current.sound||!cue||!a||a.state!=='running')return;
   try{
    const o=a.createOscillator(),g=a.createGain(),at=a.currentTime;
    o.type='sine';o.frequency.setValueAtTime(cue&1?176:cue&16?523:392,at);o.frequency.exponentialRampToValueAtTime(cue&1?106:cue&16?725:483,at+.115);
    g.gain.setValueAtTime(.038,at);g.gain.exponentialRampToValueAtTime(.0002,at+.135);
    o.connect(g).connect(nativeDestination(pocketAudio, a));o.start(at);o.stop(at+.145);
   }catch{/* optional */}
 };
 function start(){
   const p=port.current,c=ref.current;if(!p)return;
   clear();const f=p.boot(c.embedded?1:c.mode,c.seed??c.sessionSeed);apply(f);phase('active');
   if(c.embedded)c.onPlayable?.();
 }
 function openPause(){
   const c=ref.current;if(c.embedded||c.paused)return;
   if(c.stage==='active'){clear();select(0);phase('pause');}
   else if(c.stage==='pause'){clear();phase('active');}
 }
 function soundMode(){
   const next=!ref.current.sound;ref.current.sound=next;setSound(next);
   if(next&&typeof AudioContext!=='undefined')try{voices.current??=new AudioContext();void voices.current.resume().catch(()=>{});}catch{/* optional */}
 }
 function act(key:number){
   const c=ref.current;
   if(c.paused||!port.current||c.stage==='loading'||c.stage==='error')return;
   if(c.stage==='won'||c.stage==='lost'){
     if(!c.embedded&&(key===16||key===32)){clear();phase('title');setFrame(null);}
     return;
   }
   if(c.stage==='title'){
     if(key===16)start();
     else if(!c.embedded&&(key===PP.left||key===PP.right))choose(((c.mode+(key===PP.left?2:1))%3) as PawnMode);
     return;
   }
   if(c.stage==='pause'&&!c.embedded){
     if(key===PP.up)select(Math.max(0,c.selection-1));
     else if(key===PP.down)select(Math.min(2,c.selection+1));
     else if(key===16&&c.selection===2){clear();phase('title');setFrame(null);}
     else if((key===16&&c.selection===0)||key===32)openPause();
     else if(c.selection===1&&(key===16||key===PP.left||key===PP.right))soundMode();
     return;
   }
   if(c.stage==='active'){
     if(key===32){openPause();return;}
     if(key<=8&&acted.current.length<6)acted.current.push(key);
   }
 }
 useEffect(()=>{
   let valid=true;port.current=null;setFrame(null);phase('loading');clear();choose(embedded?1:0);
   loadPawnPath(coreBytes).then(p=>{if(valid){port.current=p;phase('title');}},()=>{if(valid)phase('error');});
   return()=>{valid=false;port.current=null;acted.current=[];hit.current=null;};
 },[coreBytes,embedded,reload]);
 useEffect(()=>{if(paused)clear();},[paused]);
 useEffect(()=>{
   const tick=window.setInterval(()=>{
     const p=port.current,c=ref.current;
     if(!p||c.paused||document.hidden||c.stage!=='active')return;
     const next=acted.current[0];
     // Paired release edges preserve the source justPressed semantics.
     const key=next===hit.current?0:(acted.current.shift()??0);
     hit.current=key||null;
     const before=c.frame?.score??0;
     const f=p.tick(key);
     if(key||f.hurt||f.cue)apply(f);
     if(f.cue)tone(f.cue);
     if(f.score!==before)c.onScore?.(f.score);
     const won=c.embedded?f.level>0:f.result===1;
     if(won||f.result===2){
       clear();phase(won?'won':'lost');
       if(c.embedded)c.onTrialEnd?.(won);
     }
   },1000/15);
   const kd=(e:KeyboardEvent)=>{
     if(e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
     const key=keys[e.key.length===1?e.key.toLowerCase():e.key];
     if(!key||!port.current||ref.current.paused)return;
     if((key===16||key===32)&&e.target instanceof HTMLElement&&e.target.closest('button,a,input')&&e.key==='Enter')return;
     e.preventDefault();act(key);
   };
   const hide=()=>{if(document.hidden)clear();};
   window.addEventListener('keydown',kd);window.addEventListener('blur',clear);
   document.addEventListener('visibilitychange',hide);
   return()=>{window.clearInterval(tick);window.removeEventListener('keydown',kd);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',hide);
      void voices.current?.close().catch(()=>{});voices.current=null;};
 },[]);
 const maskOn=(key:number,e:PointerEvent<HTMLButtonElement>)=>{
   if(e.button!==0)return;try{e.currentTarget.setPointerCapture(e.pointerId);}catch{/* presses still work */}
   setTouched(key);act(key);
 };
 const disabled=(key:number)=>paused||stage==='loading'||stage==='error'
  ||(embedded&&stage!=='active'&&stage!=='title')
  ||(key===32&&(embedded||stage==='title'))
  ||(embedded&&stage==='title'&&key<16)
  ||(stage==='active'&&key===16);
 const key=(n:number,name:string,text?:string)=><button key={n} type="button" className="arduboy-control"
   data-pp-key={n} data-held={touched===n||undefined} disabled={disabled(n)} aria-label={name}
   onPointerDown={e=>maskOn(n,e)} onPointerUp={()=>setTouched(0)} onPointerCancel={()=>setTouched(0)} onLostPointerCapture={()=>setTouched(0)}
   onClick={e=>{if(e.detail===0)act(n);}}>{text}</button>;
 const state=paused&&stage!=='loading'?'paused':stage;
 const pausedItems:readonly PawnLcdKey[]=['continue',sound?'mute':'unmute','menu'];
 const lcdWord=(name:PawnLcdKey)=><PawnLcdLabel language={language} name={name}/>;
 return <section className="pp-pilot arduboy-device" data-pp={state} data-pp-mode={modes[mode]} data-pp-embedded={embedded||undefined}
     aria-label={t('学園・灯旗の小径','Academy Lantern Paths')}>
   {!embedded&&<header><div><small>{t('学習ローグ · 学園アーケード','LEARNING ROGUE · CAMPUS ARCADE')}</small>
    <h1>{t('学園・灯旗の小径','Academy Lantern Paths')}</h1></div>
    {onBack&&<button type="button" className="pp-option" onClick={onBack}>{t('もどる','Back')}</button>}
   </header>}
   <div className="pp-stats">
    <span>{t('のこり','Lives')} <strong data-pp-hp>{frame?.hp??8}</strong></span>
    <span>{embedded?t('踏破','Cleared'):t('ステージ','Stage')} <strong data-pp-level={frame?.level??0}>
      {embedded?frame?.level??0:frame?Math.min(frame.limit,frame.level+1):'–'}</strong>{embedded?' / 1':frame&&frame.mode>0?` / ${frame.limit}`:''}</span>
    <span>{t('消えている旗','Unlit flags')} <strong data-pp-left>{frame?.unlit??0}</strong></span>
    <span>{t('得点','Score')} <strong data-pp-score>{frame?.score??0}</strong></span>
   </div>
   <PocketDeviceFrame native compact={embedded} state={stage==='active'?'play':stage}
    controlsLabel={t('ポケット筐体の操作','Pocket hardware controls')}
    menu={!embedded&&<button type="button" className="arduboy-case-reset" aria-label={stage==='pause'?t('再開','Resume'):t('一時停止','Pause')}
       disabled={stage!=='active'&&stage!=='pause'} onClick={openPause}>MENU</button>}
    directions={directions.map(n=>key(PP[n],t(label[n][0],label[n][1])))}
    actions={<>{key(16,t('A 決定','A · select'),'A')}{key(32,t('B 一時停止・戻る','B · pause or return'),'B')}</>}
    lcd={<div className="pp-screen">
     <Board frame={frame} palette={palette}/>
     {state!=='active'&&<div className="pp-message" data-pp-message={state} lang={language}>
       {state==='title'?<>{lcdWord(embedded?'task':lcdModeKeys[mode])}
        <small>{language==='en'?lcdWord(embedded?'start':'advanceHint'):<span className="pp-lcd-hint">
         {!embedded&&<span><b aria-hidden="true">← →</b> {lcdWord('select')}</span>}
         <span><b>A</b> {lcdWord('start')}</span>
        </span>}</small></>
       :state==='pause'?<ul aria-label={t('一時停止メニュー','Pause menu')}>{pausedItems.map((v,i)=><li key={v} data-pp-option={i===selection||undefined}>
         {i===selection&&<b aria-hidden="true">▶ </b>}{lcdWord(v)}
        </li>)}</ul>
       :lcdWord(state==='won'?'won':state==='lost'?'lost':state==='paused'?'paused':state==='error'?'error':'loading')}
     </div>}
    </div>}
   />
   {stage==='error'&&<button type="button" className="pp-option" onClick={()=>retry(n=>n+1)}>{t('読み込みなおす','Retry loading')}</button>}
   <p className="pp-help">{t('十字キーで移動。床が崩れる前に、消えている旗をすべて灯す。','Move with the D-pad. Turn on every flag before the floor crumbles.')}</p>
   {!embedded&&<p className="pp-credit">{t('原作ロジック','Original logic')}: <a href={src}>Pawn Path · Fran J. Alvarez</a> · <a href={pawnPathAsset('licenses/fran-alvarez-pawn-path-BSD-3-Clause.txt')}>BSD-3-Clause</a></p>}
 </section>;
}
