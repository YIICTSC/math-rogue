import {useEffect,useRef,useState} from 'react';
import type {PointerEvent} from 'react';
import {PocketDeviceFrame} from '../../../arduboy/PocketDeviceFrame';
import {greenhouseAsset,loadGreenhouse,LIGHT_KEYS as K,type GreenhousePort,type GreenhouseFrame} from './laserMazePort';
import {greenhouseKanaPath,greenhouseKanaWidth,greenhouseWords} from './greenhouseLcd';
import './greenhouse.css';

type Language='ja'|'en';
type Palette='original'|'pocket';
type Screen='ready'|'active'|'pause'|'load'|'error';
type Word=keyof typeof greenhouseWords;
export type LightGreenhouseProps={embedded?:boolean;paused?:boolean;onBack?:()=>void;coreBytes?:BufferSource;
 language?:Language;palette?:Palette;seed?:number;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;onScore?:(score:number)=>void};
const directions=['up','left','down','right'] as const;
const keyboard:Record<string,number>={ArrowUp:K.up,ArrowLeft:K.left,ArrowDown:K.down,ArrowRight:K.right,
 w:K.up,a:K.left,s:K.down,d:K.right,z:K.a,x:K.b,Enter:K.a,Escape:K.b};
const tr=(l:Language,ja:string,en:string)=>l==='ja'?ja:en;
const copper='#e8bc80',teal='#a2dbc0',jade='#84e3a8';
const source='https://github.com/FrankVanDeVen/LaserMaze/tree/46615d2a1faa765e9b7ec5addd3536ed38261546';
const chapterNames=['はじめのしずく','のっぽの芽','ふたつの苗','月の葉','霧のかけ橋','分かれ道','雨あがり','大温室'];
const chapterEn=['First Dew','Tall Stem','Two Sprouts','Moon Leaves','Mist Bridge','Split Beds','After Rain','Grand Glasshouse'];
function LcdText({language,word,x,y,color}:{language:Language;word:Word;x:number;y:number;color:string}){
 const [ja,en]=greenhouseWords[word];return language==='ja'?
 <path fill={color} d={greenhouseKanaPath(ja,x,y)} data-lg-lcd-word={word} data-lg-lcd-ja={ja}
   aria-label={ja} data-lg-title-width={greenhouseKanaWidth(ja)}/>:
 <text x={x} y={y+6.5} fill={color} fontSize="6.5" fontWeight="700" data-lg-lcd-word={word}>{en}</text>;
}

const centers=[[5.5,1.5],[9.5,5.5],[5.5,9.5],[1.5,5.5]];
function GreenhouseScreen({f,status,language,palette,embedded}:{
 f:GreenhouseFrame|null;status:Screen;language:Language;palette:Palette;embedded:boolean}){
 const mono=palette==='original',bg=mono?'#000':'#132324',ink=mono?'#fff':'#f2f8e8';
 const rail=mono?ink:'#6b9b88',leaf=mono?ink:jade,panel=mono?bg:'#233a38',beam=mono?ink:copper,split=mono?ink:teal;
 const board=f?.tiles??[],stage=(f?.chapter??0)+1;
 const isDone=!!f?.finished, overlay=status!=='active'||isDone;
 return <svg className="lg-lcd" role="img" aria-label={tr(language,'温室の128×64ドット盤面','128×64 greenhouse board')}
 viewBox="0 0 128 64" shapeRendering="crispEdges" data-lg-palette={palette}>
 <rect width="128" height="64" fill={bg}/>
 <path fill={panel} d="M42 3h61v60H42z M110 3h16v60h-16z M1 1h37v62H1z"/>
 <path stroke={rail} strokeWidth=".55" fill="none" d="M41.5 2.5h61v60h-61z M109.5 2.5h16v60h-16z
 M54 3v59 M66 3v59 M78 3v59 M90 3v59 M42 15h60 M42 27h60 M42 39h60 M42 51h60
 M110 15h15 M110 27h15 M110 39h15 M110 51h15 M39 2v60"/>
 <LcdText language={language} word="title" x={4} y={4} color={ink}/>
 <text x="4" y="23" fontSize="9" fill={leaf} fontWeight="800">{String(stage).padStart(2,'0')}</text>
 <text x="5" y="35" fontSize="7" fill={ink}>{(f?.targets??0)-(f?.remaining??0)} / {f?.targets??0}</text>
 <path fill="none" stroke={beam} strokeWidth="1" d="M4 40h12"/>
 <path fill="none" stroke={split} strokeWidth="1" strokeDasharray="1 2" d="M22 40h12"/>
 <LcdText language={language} word={f?.solved?'solved':f?.lit?'wrong':'rays'} x={4} y={46} color={leaf}/>
 {f?.solved&&!embedded&&<><text x="4" y="61" fontSize="6" fill={ink}>B</text><LcdText language={language} word="next" x={12} y={55} color={ink}/></>}
 {f?.solid&&<path data-lg-ray="solid" fill={beam} d={f.solid}/>}
 {f?.dotted&&<path data-lg-ray="dotted" fill={split} d={f.dotted}/>}
 {board.map((tile,i)=>{
  if(!tile)return null;
  const row=Math.floor(i/6),col=i%6,tx=col===5?112:42+col*12,ty=3+row*12;
  const lit=col<5&&f?.hits[row*5+col];
  const opening=(tile-9)&3;
  const [ox,oy]=centers[opening];
  const [sx,sy]=centers[(tile-18)&3];
  const mirror=tile<=4,splitting=tile===5||tile===6,prism=tile===7||tile===8;
  const diagon=tile%2?'M2 2l7 7':'M2 9l7-7';
  return <g key={i} data-lg-cell={i} data-lg-tile={tile} data-lit={lit||undefined} transform={`translate(${tx} ${ty})`}>
    {mirror&&<path d={`M5.5 5.5L${centers[tile-1].join(' ')}M5.5 5.5L${centers[tile&3].join(' ')}`}
      fill="none" stroke={ink} strokeWidth="1.4"/>}
    {splitting&&<><path d={diagon} stroke={leaf} fill="none" strokeWidth="1.3"/><circle cx="5.5" cy="5.5" r="2" fill="none" stroke={leaf}/></>}
    {prism&&<><path d={diagon} stroke={beam} strokeDasharray="1 1" fill="none" strokeWidth="1.2"/>
      <path d="M5.5 3l2.5 2.5L5.5 8 3 5.5z" fill={bg} stroke={beam}/></>}
    {tile>=9&&tile<=16&&<><path d={`M5.5 5.5L${ox} ${oy}`} fill="none" stroke={tile<13?beam:split} strokeDasharray={tile<13?undefined:'1 1'}/>
      <path d="M3 7c0-3 2-4 5-4C8 6 7 8 4 8z M3 9l3-3" fill={lit?leaf:bg} stroke={leaf}
         strokeDasharray={tile<13?undefined:'1 1'}/></>}
    {tile===17&&<path d="M2 2h7v7H2z M2 8l6-6 M4 9l5-5" fill={bg} stroke={rail}/>}
    {tile>17&&<><circle cx="5.5" cy="5.5" r="2.3" fill={beam}/>
      <path d={`M5.5 5.5L${sx} ${sy}`} stroke={beam} strokeWidth="1.4"/></>}
   </g>;
 })}
 {f&&!f.lit&&f.selected>=0&&<rect x={f.selected%6===5?110.5:42.5+(f.selected%6)*12} y={3.5+Math.floor(f.selected/6)*12}
    width={f.selected%6===5?14:10} height="10" stroke={leaf} fill="none" strokeDasharray="2 1"/>}
 {f&&!f.lit&&<path data-lg-pointer={f.cursor} transform={`translate(${f.cursor%6===5?110:42+(f.cursor%6)*12} ${3+Math.floor(f.cursor/6)*12})`}
    fill="none" stroke={ink} d="M.5 3V.5H3 M8 .5h2.5V3 M.5 8v2.5H3 M8 10.5h2.5V8"/>}
 {overlay&&<g data-lg-overlay={isDone?'finish':status}><path fill={bg} stroke={rail} d="M29.5 21.5h69v22h-69z"/>
   <LcdText language={language} word={isDone?'finish':status as Exclude<Screen,'active'>} x={43} y={26} color={ink}/>
   {(status==='ready'||isDone)&&<text x="63" y="39" fill={leaf} fontSize="6" textAnchor="middle">A</text>}</g>}
 </svg>;
}

export default function LightGreenhousePilot({embedded=false,paused=false,onBack,coreBytes,language='ja',palette='original',
 onPlayable,onTrialEnd,onScore}:LightGreenhouseProps){
 const [frame,put]=useState<GreenhouseFrame|null>(null),[ready,setReady]=useState(true),[error,fail]=useState(false);
 const [retry,reload]=useState(0),[held,highlight]=useState(0),[lPause,setPause]=useState(false);
 const p=useRef<GreenhousePort|null>(null),last=useRef<GreenhouseFrame|null>(null),done=useRef(false);
 const bag=useRef({embedded,paused,lPause,ready,onPlayable,onTrialEnd,onScore});bag.current={embedded,paused,lPause,ready,onPlayable,onTrialEnd,onScore};
 const pressed=useRef(new Map<number,number>());
 const setFrame=(f:GreenhouseFrame)=>{last.current=f;put(f);};
 function input(key:number){
  const c=bag.current,h=p.current,f=last.current;
  if(!h||!f||c.paused||c.lPause||done.current||document.hidden)return;
  if(c.ready||f.finished){
   if(key!==K.a)return;
   if(f.finished)setFrame(h.boot(false));
   c.ready=false;setReady(false);
   if(c.embedded)c.onPlayable?.();
   return;
  }
  const next=h.press(key);
  setFrame(next);
  if(next.lit&&!f.lit){
    c.onScore?.(next.targets-next.remaining);
    if(c.embedded&&next.solved){
      done.current=true;
      pressed.current.clear();highlight(0);
      c.onTrialEnd?.(true);
    }
  }
 }
 useEffect(()=>{
  let current=true;p.current=null;last.current=null;done.current=false;setReady(true);setPause(false);put(null);fail(false);highlight(0);pressed.current.clear();
  loadGreenhouse(coreBytes).then(h=>{if(current){p.current=h;setFrame(h.boot(embedded));}},()=>{if(current)fail(true);});
  return()=>{current=false;p.current=null;};
 },[coreBytes,embedded,retry]);
 useEffect(()=>{if(paused){pressed.current.clear();highlight(0);}},[paused]);
 useEffect(()=>{
  const down=(e:KeyboardEvent)=>{
   if(e.defaultPrevented||e.repeat||e.ctrlKey||e.metaKey||e.altKey||!p.current||bag.current.paused||bag.current.lPause)return;
   const k=keyboard[e.key.length===1?e.key.toLowerCase():e.key];
   if(!k||(e.key==='Enter'&&e.target instanceof HTMLElement&&e.target.closest('button,a,input')))return;
   e.preventDefault();input(k);
  };
  const clear=()=>{pressed.current.clear();highlight(0);};
  let raf=0,lastPad=0;
  const pad=()=>{
    let g:Gamepad|undefined|null;
    try{g=navigator.getGamepads?.().find(x=>x?.connected);}catch{/* Permission Policy can disable gamepads in an iframe. */}
    if(g){
     const raw=(g.buttons[12]?.pressed||g.axes[1]<-.5?K.up:0)|(g.buttons[14]?.pressed||g.axes[0]<-.5?K.left:0)
      |(g.buttons[13]?.pressed||g.axes[1]>.5?K.down:0)|(g.buttons[15]?.pressed||g.axes[0]>.5?K.right:0)
      |(g.buttons[0]?.pressed?K.a:0)|(g.buttons[1]?.pressed?K.b:0);
     const hit=raw&~lastPad;lastPad=raw;
     for(const k of [K.b,K.a,K.up,K.left,K.down,K.right])if(hit&k){input(k);break;}
    }else lastPad=0;
    raf=requestAnimationFrame(pad);
  };
  raf=requestAnimationFrame(pad);
  window.addEventListener('keydown',down);window.addEventListener('blur',clear);
  return()=>{cancelAnimationFrame(raf);window.removeEventListener('keydown',down);window.removeEventListener('blur',clear);};
 },[]);
 const sync=()=>highlight([...pressed.current.values()].reduce((a,b)=>a|b,0));
 function pointer(n:number,e:PointerEvent<HTMLButtonElement>){
  if(e.button!==0)return;try{e.currentTarget.setPointerCapture(e.pointerId);}catch{/* edge still received */}
  pressed.current.set(e.pointerId,n);sync();input(n);
 }
 function release(e:PointerEvent<HTMLButtonElement>){pressed.current.delete(e.pointerId);sync();}
 const label=(ja:string,en:string)=>tr(language,ja,en);
 const words={up:label('上','Up'),left:label('左','Left'),down:label('下','Down'),right:label('右','Right')};
 const status:Screen=error?'error':!frame?'load':paused||lPause?'pause':ready?'ready':'active';
 const clear=!!frame?.solved;
 const button=(n:number,name:string,char?:string)=><button className="arduboy-control" type="button" key={n}
   aria-label={name} data-lg-button={n} data-held={held&n?true:undefined}
   disabled={!frame||error||paused||lPause||(embedded&&clear)}
   onPointerDown={e=>pointer(n,e)} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
   onClick={e=>{if(e.detail===0)input(n);}}>{char}</button>;
 return <section lang={language} className="lg-pilot arduboy-device" data-lg-phase={status} data-lg-embedded={embedded||undefined}
   data-lg-stage={frame?.chapter} data-lg-lamp={frame?.lit?'on':'off'} data-lg-remaining={frame?.remaining}
   data-lg-clear={clear||undefined} data-lg-finish={frame?.finished||undefined}
   aria-label={label('学園・光の温室','Academy Greenhouse Lights')}>
 {!embedded&&<header><div><small>{label('学習ローグ · 学園アーケード','LEARNING ROGUE · CAMPUS ARCADE')}</small>
  <h1>{label('学園・光の温室','Academy Greenhouse Lights')}</h1></div>
  {onBack&&<button className="lg-option" onClick={onBack} type="button">{label('もどる','Back')}</button>}</header>}
 <div className="lg-stats"><strong>{language==='ja'?chapterNames[frame?.chapter??0]:chapterEn[frame?.chapter??0]}</strong>
  <span>{label('照らした芽','Lit seedlings')} {(frame?.targets??0)-(frame?.remaining??0)}/{frame?.targets??0}</span>
  <span>{label('鏡の操作','Mirror moves')} {frame?.moves??0}</span></div>
 <PocketDeviceFrame native compact={embedded} state={status==='active'?'play':status}
   controlsLabel={label('ポケット筐体の操作','Pocket hardware controls')}
   directions={directions.map(d=>button(K[d],words[d]))}
   actions={<>{button(K.a,label('A 選択・移動・回転','A · Select, move, turn'),'A')}
     {button(K.b,label('B 点灯・消灯','B · Test light'),'B')}</>}
   menu={!embedded&&<button className="arduboy-case-reset" type="button" aria-label={label('休止・再開','Pause or resume')}
      disabled={!frame||paused} onClick={()=>setPause(old=>!old)}>MENU</button>}
   lcd={<GreenhouseScreen f={frame} status={status} language={language} palette={palette} embedded={embedded}/>}/>
 {error&&<button className="lg-option" type="button" onClick={()=>reload(old=>old+1)}>{label('よみこみなおす','Retry loading')}</button>}
 <p className="lg-help">{label('Aで鏡をえらぶ・おく。同じ場所でAを押すと回転。Bで光をたしかめよう。',
   'A picks or places a mirror. Press A again on it to turn. B tests the route.')}</p>
 {!embedded&&<p className="lg-credit">{label('原作の光路ロジック','Original optical logic')}: <a href={source}>Laser Maze · Frank van de Ven</a>
  {' · '}<a href={greenhouseAsset('licenses/frank-van-de-ven-laser-maze-MIT.txt')}>MIT</a> · <a href={greenhouseAsset('arcade/laser-maze/SOURCE.txt')}>{label('出典','Source')}</a></p>}
 </section>;
}
