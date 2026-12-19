import {useEffect,useRef,useState} from 'react';
import type {PointerEvent} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {loadMazeRider,mazeRiderAsset,MAZE_KEYS as K,M_SELECT,M_PLAY,M_PAUSE,M_NEXT,type MazeFrame,type MazeRiderPort} from './mazeRiderPort';
import {mazeLcdWidth,mazeLcdPath,mazeLcdWords} from './mazeRiderLcd';
import './maze-rider.css';
type Language='ja'|'en';
type Palette='original'|'pocket';
type LcdWord=keyof typeof mazeLcdWords;
type Layer='title'|'select'|'active'|'pause'|'next'|'finish'|'load'|'error';
export type MazeRiderProps={
 onBack?:()=>void;coreBytes?:BufferSource;language?:Language;palette?:Palette;seed?:number;
 embedded?:boolean;paused?:boolean;onPlayable?:()=>void;onTrialEnd?:(win:boolean)=>void;onScore?:(n:number)=>void;
};
const source='https://github.com/FreezingSnail/Maze-Rider/tree/ceac94d301f97e0bcf91a3df158e5283942ce1f7';
const dir=['up','left','down','right'] as const;
const physical:Record<string,number>={ArrowUp:K.up,ArrowDown:K.down,ArrowLeft:K.left,ArrowRight:K.right,
 w:K.up,s:K.down,a:K.left,d:K.right,z:K.a,x:K.b,Enter:K.a,Escape:K.b};
const t=(lang:Language,j:string,e:string)=>lang==='ja'?j:e;
const count=(m:number)=>[1,2,4,8,16].filter(bit=>m&bit).length;
const turn:Record<string,number>={'^':0,'>':90,v:180,'<':270};
const parts=['o','l','~','=','z'];
function DisplayWord({language,name}:{language:Language;name:LcdWord}){
 const [kana,en]=mazeLcdWords[name];if(language==='en')return <span data-mr-word={name}>{en}</span>;
 const width=mazeLcdWidth(kana)+2;
 return <svg className="mr-kana" data-mr-word={name} aria-label={kana} role="img" data-mr-kana={kana}
   viewBox={`0 0 ${width} 9`} style={{width:`min(100%, ${(width/9).toFixed(3)}em)`}} shapeRendering="crispEdges">
     <path fill="currentColor" d={mazeLcdPath(kana,1,1)}/></svg>;
}
function MazeBoard({f,palette}:{f:MazeFrame|null;palette:Palette}){
 const mono=palette==='original',bg=mono?'#000':'#0d1b29',ink=mono?'#fff':'#e8f3ff';
 const wall=mono?ink:'#49697f',floor=mono?bg:'#142f3c',amber=mono?ink:'#ffd58b';
 const teal=mono?ink:'#79e7cf',rose=mono?ink:'#f299b5';
 const tile=f?.tiles??[],isWall=(c?:string)=>!c||c==='-'||c==='|';
 return <svg role="img" aria-label="128 × 64" className="mr-board" viewBox="0 0 128 64"
    shapeRendering="crispEdges" data-mr-lcd={palette}>
  <path fill={bg} d="M0 0h128v64H0z"/>
  <path stroke={wall} fill="none" strokeWidth=".6" d="M1 1h126v62H1z M3 3h4m114 0h4M3 61h4m114 0h4"/>
  {tile.map((c,i)=>{
   const col=i%21,row=Math.floor(i/21),x=1+col*6,y=row*7;
   if(isWall(c)){
     const surrounds=(col>0&&!isWall(tile[i-1]))||(col<20&&!isWall(tile[i+1]))||!isWall(tile[i-21])||!isWall(tile[i+21]);
     return surrounds?<g key={i} transform={`translate(${x} ${y})`}>
       <path fill={wall} d="M0 0h6v7H0z"/><path fill={bg} d="M0 0h6v1H0z M0 3h6v1H0z M2 4h1v3H2z M4 1h1v2H4z"/>
      </g>:null;
   }
   return <g key={i} data-mr-cell={i} data-mr-tile={c} transform={`translate(${x} ${y})`}>
    <path fill={floor} d="M0 0h6v7H0z"/>
    {Object.hasOwn(turn,c)&&<path fill={amber} transform={`rotate(${turn[c]} 3 3.5)`} d="M0 4h2v2h2V4h2L3 1z"/>}
    {c==='@'&&<path fill={teal} d="M1 2h4v3H1z M2 1h2v5H2z"/>}
    {c==='*'&&<path fill={rose} d="M0 1h6v1H0z M0 5h6v1H0z M1 2h1v3H1z M4 2h1v3H4z"/>}
    {c==='#'&&<path fill={teal} d="M0 1h2v1H0z M4 1h2v1H4z M0 5h2v1H0z M4 5h2v1H4z"/>}
    {(c==='U'||c==='D')&&<path fill={teal} transform={c==='D'?'rotate(180 3 3.5)':undefined} d="M0 5h2V4h1V3h1V2h2v1H5v1H4v1H3v1H0z"/>}
    {parts.includes(c)&&<g fill={amber} stroke={amber} strokeWidth=".65">
     {c==='o'&&<circle cx="3" cy="3.5" r="2" fill="none"/>}
     {c==='l'&&<path d="M2 1h2v1h-1v4H2z"/>}
     {c==='~'&&<path d="M1 2h4v1H4v2H2V4H1z"/>}
     {c==='='&&<path d="M1 2h4 M1 5h4" fill="none"/>}
     {c==='z'&&<path d="M1 2h4L2 5h3" fill="none"/>}
    </g>}
   </g>;
  })}
  {f&&<g data-mr-pawn={f.pos} transform={`translate(${1+(f.pos%21)*6} ${Math.floor(f.pos/21)*7})`}>
    <path fill={bg} d="M0 0h6v7H0z"/>
    <path fill={rose} d="M2 1h2v1h1v3h1v1H0V5h1V2h1z"/>
    <path fill={ink} d="M2 3h1v1H2z M4 3h1v1H4z"/>
  </g>}
 </svg>;
}
export default function MazeRiderPilot({onBack,coreBytes,language='ja',palette='original',embedded=false,paused=false,
 onPlayable,onTrialEnd,onScore}:MazeRiderProps){
 const [frame,show]=useState<MazeFrame|null>(null),[error,setError]=useState(false),[retry,setRetry]=useState(0);
 const [splash,setSplash]=useState(!embedded),[selected,setSelected]=useState(0),[cleared,setCleared]=useState(false);
 const [acceptedFinish,setAcceptedFinish]=useState(false),[held,useHeld]=useState(0);
 const ctx=useRef({embedded,paused,splash,selected,acceptedFinish,onPlayable,onTrialEnd,onScore});
 ctx.current={embedded,paused,splash,selected,acceptedFinish,onPlayable,onTrialEnd,onScore};
 const port=useRef<MazeRiderPort|null>(null),state=useRef<MazeFrame|null>(null),trialDone=useRef(false);
 const keyHold=useRef(new Map<string,number>()),touch=useRef(new Map<number,number>()),pending=useRef(0);
 const setFrame=(f:MazeFrame)=>{state.current=f;show(f);};
 const clear=()=>{keyHold.current.clear();touch.current.clear();pending.current=0;useHeld(0);};
 const title=()=>{ctx.current.splash=false;setSplash(false);};
 function press(k:number){
   const c=ctx.current,s=state.current,p=port.current;
   if(!s||!p||c.paused||trialDone.current)return;
   if(c.splash){if(k===K.a)title();return;}
   if(s.won&&!c.acceptedFinish){if(k===K.a){c.acceptedFinish=true;setAcceptedFinish(true);}return;}
   if(s.state===M_SELECT){
     if(!c.embedded&&(k===K.up||k===K.down)){
       const index=(c.selected+s.stages+(k===K.up?-1:1))%s.stages;c.selected=index;setSelected(index);
     }
     if(k===K.a){
       const candidate=c.embedded?0:c.selected;
       if(candidate<=s.unlocked){
         clear();const next=p.start(candidate);setFrame(next);
         c.acceptedFinish=false;setAcceptedFinish(false);
         if(c.embedded&&next.state===M_PLAY)c.onPlayable?.();
       }
     }
     return;
   }
   if(c.embedded&&s.state===M_PLAY&&(k===K.a||k===K.b))return;
   pending.current|=k;
 }
 useEffect(()=>{
   let active=true;port.current=null;state.current=null;show(null);setError(false);setSelected(0);setSplash(!embedded);
   setCleared(false);setAcceptedFinish(false);trialDone.current=false;clear();
   loadMazeRider(coreBytes).then(p=>{if(active){port.current=p;setFrame(p.boot());}},()=>{if(active)setError(true);});
   return()=>{active=false;port.current=null;keyHold.current.clear();touch.current.clear();pending.current=0;};
 },[coreBytes,embedded,retry]);
 useEffect(()=>{if(paused)clear();},[paused]);
 useEffect(()=>{
   const clock=window.setInterval(()=>{
     const c=ctx.current,p=port.current,prior=state.current;
     if(!p||!prior||prior.state===M_SELECT||c.paused||document.hidden||trialDone.current)return;
     let bits=pending.current;pending.current=0;
     touch.current.forEach(k=>{bits|=k;});keyHold.current.forEach(k=>{bits|=k;});
     const after=p.tick(bits);
     const didClear=after.clears>prior.clears,score=didClear?5:count(after.parts);
     if(didClear||after.state!==prior.state||after.parts!==prior.parts||after.steps!==prior.steps)setFrame(after);
     else state.current=after;
     if(didClear||after.parts!==prior.parts)c.onScore?.(score);
     if(c.embedded&&didClear){trialDone.current=true;clear();setCleared(true);c.onTrialEnd?.(true);}
     if(after.state===M_SELECT&&prior.state!==M_SELECT){clear();c.selected=after.level;setSelected(after.level);}
   },1000/30);
   const kd=(e:KeyboardEvent)=>{
     if(e.defaultPrevented||e.repeat||e.metaKey||e.ctrlKey||e.altKey||!port.current||ctx.current.paused)return;
     const label=e.key.length===1?e.key.toLowerCase():e.key,key=physical[label];if(!key)return;
     if(ctx.current.embedded&&state.current?.state===M_PLAY&&(key===K.a||key===K.b))return;
     if(label==='Enter'&&e.target instanceof HTMLElement&&e.target.closest('button,a,input'))return;
     e.preventDefault();if(state.current?.state!==M_SELECT)keyHold.current.set(label,key);press(key);
   };
   const ku=(e:KeyboardEvent)=>keyHold.current.delete(e.key.length===1?e.key.toLowerCase():e.key);
   const visibility=()=>{if(document.hidden)clear();};
   window.addEventListener('keydown',kd);window.addEventListener('keyup',ku);window.addEventListener('blur',clear);
   document.addEventListener('visibilitychange',visibility);
   return()=>{window.clearInterval(clock);window.removeEventListener('keydown',kd);window.removeEventListener('keyup',ku);
      window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',visibility);};
 },[]);
 const sync=()=>useHeld([...touch.current.values()].reduce((m,n)=>m|n,0));
 const turnDown=(n:number,e:PointerEvent<HTMLButtonElement>)=>{
  if(e.button!==0)return;
  try{e.currentTarget.setPointerCapture(e.pointerId);}catch{/* touch button still works */}
  if(frame?.state!==M_SELECT){touch.current.set(e.pointerId,n);sync();}
  press(n);
 };
 const release=(e:PointerEvent<HTMLButtonElement>)=>{touch.current.delete(e.pointerId);sync();};
 const button=(n:number,label:string,char?:string)=><button type="button" key={n} className="arduboy-control"
   data-mr-key={n} data-held={held&n?true:undefined} aria-label={label}
   disabled={paused||!frame||error||cleared||(embedded&&(n===K.b||(n===K.a&&frame.state===M_PLAY)))}
   onPointerDown={e=>turnDown(n,e)} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
   onClick={e=>{if(e.detail===0)press(n);}}>{char}</button>;
 const label=(j:string,e:string)=>t(language,j,e);
 const fase:Layer=error?'error':!frame?'load':cleared?'next':paused?'pause':splash?'title'
  :frame.won&&!acceptedFinish?'finish':frame.state===M_SELECT?'select':frame.state===M_NEXT?'next':frame.state===M_PAUSE?'pause':'active';
 const word=(name:LcdWord)=><DisplayWord language={language} name={name}/>;
 const directions={up:label('上','Up'),left:label('左','Left'),down:label('下','Down'),right:label('右','Right')};
 return <section lang={language} className="mr-pilot arduboy-device" data-mr-phase={fase} data-mr-embedded={embedded||undefined}
    data-mr-floor={frame?.floor} data-mr-step={frame?.steps} data-mr-parts={frame?.parts} data-mr-chapter={frame?.level}
    data-mr-unlocked={frame?.unlocked} data-mr-clears={frame?.clears}
    aria-label={label('学園・一輪車の迷路','Academy Unicycle Maze')}>
  {!embedded&&<header><div><small>{label('学習ローグ · 学園アーケード','LEARNING ROGUE · CAMPUS ARCADE')}</small>
   <h1>{label('学園・一輪車の迷路','Academy Unicycle Maze')}</h1></div>
   {onBack&&<button type="button" className="mr-option" onClick={onBack}>{label('もどる','Back')}</button>}
  </header>}
  <div className="mr-stats"><span>{label('ステージ','Maze')} <strong>{Math.min(8,(frame?.level??0)+1)}</strong>{embedded?'':' / 8'}</span>
   <span>{label('階','Floor')} <strong>{(frame?.floor??0)+1}</strong></span>
   <span>{label('パーツ','Parts')} <strong data-mr-part-count>{cleared?5:count(frame?.parts??0)}</strong> / 5</span>
   <span>{label('歩数','Steps')} <strong>{fase==='next'||fase==='finish'?frame?.lastSteps??0:frame?.steps??0}</strong></span>
  </div>
  <PocketDeviceFrame native compact={embedded} state={fase==='active'?'play':fase}
   controlsLabel={label('ポケット筐体の操作','Pocket hardware controls')}
   menu={!embedded&&<button type="button" className="arduboy-case-reset" aria-label={label('休止・再開','Pause or resume')}
     disabled={paused||!frame||(fase!=='active'&&fase!=='pause')} onClick={()=>press(fase==='pause'?K.b:K.a)}>MENU</button>}
   directions={dir.map(d=>button(K[d],directions[d]))}
   actions={<>{button(K.a,label('A 決定・休止','A · select or pause'),'A')}{button(K.b,label('B 休止から戻る','B · resume'),'B')}</>}
   lcd={<div className="mr-screen">
    <MazeBoard f={frame} palette={palette}/>
    {fase!=='active'&&<div lang={language} className="mr-message" data-mr-message={fase}>
     {fase==='select'?<>{word('select')}<small>
       <strong data-mr-selection>{selected+1}</strong> / {embedded?1:8}
       {frame&&selected>frame.unlocked&&<> · {word('locked')}</>}
       {!!frame?.best[selected]&&<> · {frame.best[selected]}</>}</small></>
      :fase==='next'?<>{word('next')}{!embedded&&<small>A {word('continue')}</small>}</>
      :fase==='title'?<>{word('title')}<small>A</small></>
      :word(fase)}
    </div>}
   </div>}
  />
  {error&&<button className="mr-option" type="button" onClick={()=>setRetry(n=>n+1)}>{label('よみこみなおす','Retry loading')}</button>}
  <p className="mr-help">{label('矢印の向きに門を通り、階段とスイッチを使って、パーツを5つあつめよう。','Enter gates in the shown direction; use switches and stairs to collect five parts.')}</p>
  {!embedded&&<p className="mr-credit">{label('原作ロジック','Original logic')}: <a href={source}>Maze-Rider · FreezingSnail</a> · <a href={mazeRiderAsset('licenses/freezingsnail-maze-rider-MIT.txt')}>MIT</a> · <a href={mazeRiderAsset('arcade/maze-rider/SOURCE.txt')}>{label('出典','Source')}</a></p>}
 </section>;
}
