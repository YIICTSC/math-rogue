import type {IslandVisitCoopCheckpoint} from './islandVisitWire';
import {islandVisitWalkStart} from './islandVisitPreview';
import {useCallback,useEffect,useId,useLayoutEffect,useMemo,useRef,useState,type CSSProperties,type ReactNode,type PointerEvent} from 'react';

const style={
 grass:['#8bc676','#528e58'],sand:['#f4dc9c','#ba914d'],sea:['#448fc2','#2f699b'],
 river:['#60b4d2','#3783a8'],bridge:['#c9925e','#754525'],
 plaza:['#d7ccb1','#9b8665'],path:['#ddac77','#a07546'],
} as const;
type Tag=keyof typeof style;
export type IslandVisitGuestMap=Readonly<{version:1;access:'view-only';width:number;height:number;terrain:readonly Tag[]}>;
export type IslandVisitGuestPoint=Readonly<{x:number;z:number}>;
type Point=IslandVisitGuestPoint;
const move={up:{x:0,z:-1},down:{x:0,z:1},left:{x:-1,z:0},right:{x:1,z:0}} as const;
type Direction=keyof typeof move;
const bindings:Readonly<Record<string,Direction>>={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'};
const directions:readonly Direction[]=['up','left','down','right'];
const arrow={up:'↑',left:'←',down:'↓',right:'→'} as const;
const labels={
 up:['上','Up','うえ'],left:['左','Left','ひだり'],down:['下','Down','した'],right:['右','Right','みぎ'],
 grass:['草地','Grass','くさち'],sand:['砂地','Sand','すなち'],sea:['海','Sea','うみ'],river:['川','River','かわ'],
 bridge:['橋','Bridge','はし'],plaza:['広場','Plaza','ひろば'],path:['道','Path','みち'],
} as const;
type Lang=0|1|2;
const tr=(lang:Lang,ja:string,en:string,hi:string)=>[ja,en,hi][lang];
const walkable=(tag:Tag|undefined)=>tag!==undefined&&tag!=='sea'&&tag!=='river';
const at=(map:IslandVisitGuestMap,p:Point):Tag|undefined=>
 Number.isSafeInteger(p.x)&&Number.isSafeInteger(p.z)&&p.x>=0&&p.x<map.width&&p.z>=0&&p.z<map.height?map.terrain[p.z*map.width+p.x]:undefined;
export function parseIslandVisitGuestMap(input:unknown):IslandVisitGuestMap|null{
 if(!input||typeof input!=='object'||Array.isArray(input))return null;
 const o=input as Record<string,unknown>;
 if(Object.keys(o).length!==5||!['version','access','width','height','terrain'].every(k=>Object.hasOwn(o,k)))return null;
 const {version,access,width,height,terrain}=o;
 if(version!==1||access!=='view-only'||typeof width!=='number'||typeof height!=='number'
  ||!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width>64||height>64
  ||!Array.isArray(terrain)||terrain.length!==width*height)return null;
 const copy:Tag[]=[];
 for(const value of terrain){
  if(typeof value!=='string'||!Object.hasOwn(style,value))return null;
  copy.push(value as Tag);
 }
 return {version:1,access:'view-only',width,height,terrain:copy};
}
export function islandVisitGuestStart(map:IslandVisitGuestMap):Point|null{return islandVisitWalkStart(map);}
export function islandVisitGuestStep(map:IslandVisitGuestMap,from:Point,direction:Direction):Point{
 if(!walkable(at(map,from))||!Object.hasOwn(move,direction))return from;
 const delta=move[direction],next={x:from.x+delta.x,z:from.z+delta.z};
 return walkable(at(map,next))?next:from;
}
const button:CSSProperties={minWidth:48,minHeight:48,fontSize:'1.15rem',fontWeight:700,cursor:'pointer'};
const panel:CSSProperties={minWidth:0,display:'grid',gap:8,color:'#223e32',background:'#f0fbef',padding:12,border:'1px solid #9cbd9d',borderRadius:14};
const typeNames=Object.keys(style) as Tag[];
const walkCss=`
[data-island-visit-guest-controls]:focus-visible{outline:2px solid #246656;outline-offset:2px}
[data-island-visit-guest-pad]{display:grid;grid-template-columns:repeat(4,48px);justify-content:center;gap:6px;margin-top:6px;touch-action:none}
[data-island-visit-guest-direction]{touch-action:none;user-select:none;-webkit-touch-callout:none}
[data-island-visit-guest-controls] svg{width:100%;height:clamp(100px,37dvh,420px);display:block;background:#e6f1e5;border-radius:10px}
[data-island-visit-guest-bar],[data-island-visit-guest-footer]{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}
@media (orientation:landscape) and (max-height:480px){
 [data-island-visit-guest-walk]{padding:7px!important;gap:4px!important}
 [data-island-visit-guest-controls]{display:grid;grid-template-columns:minmax(0,1fr) 102px;align-items:center;gap:7px}
 [data-island-visit-guest-controls] svg{height:clamp(104px,38dvh,178px)}
 [data-island-visit-guest-pad]{grid-template-columns:repeat(2,48px);margin-top:0}
}
`;

/** Render only while the parent has a live, approved view. Moving never saves or sends coordinates. */
export function IslandVisitGuestWalk({lang,approvedMap,onLeave,onBackToMap,startAt,checkpoints,onObserve}:{
 lang:Lang;approvedMap:unknown;onLeave:()=>void;onBackToMap?:(point:Point|null)=>void;startAt?:Point|null;
 checkpoints?:readonly IslandVisitCoopCheckpoint[];onObserve?:(id:number)=>void;
}){
 const map=useMemo(()=>parseIslandVisitGuestMap(approvedMap),[approvedMap]);
 if(!map)return null;
 const identity=map.width+'x'+map.height+':'+map.terrain.map(t=>typeNames.indexOf(t)).join('');
 return <Walk key={identity} lang={lang} map={map} onLeave={onLeave} onBackToMap={onBackToMap} startAt={startAt} checkpoints={checkpoints} onObserve={onObserve}/>;
}
function Walk({lang,map,onLeave,onBackToMap,startAt,checkpoints,onObserve}:
 {lang:Lang;map:IslandVisitGuestMap;onLeave:()=>void;onBackToMap?:(point:Point|null)=>void;startAt?:Point|null;
  checkpoints?:readonly IslandVisitCoopCheckpoint[];onObserve?:(id:number)=>void}){
 const title=useId(),help=useId(),focus=useRef<HTMLDivElement>(null);
 const [point,setPoint]=useState(()=>startAt&&walkable(at(map,startAt))?startAt:islandVisitGuestStart(map));
 const held=useRef<{id:number;direction:Direction;timer:number|null}|null>(null);
 const keys=useRef(new Set<string>());
 const stop=useCallback(()=>{
  const existing=held.current;held.current=null;
  if(existing?.timer!=null)window.clearTimeout(existing.timer);
  keys.current.clear();
 },[]);
 useLayoutEffect(()=>{
  const region=focus.current;if(!region)return;
  const dialog=region.closest('dialog'),prior=document.activeElement;
  const fallback=dialog?.querySelector<HTMLElement>('[role="status"][tabindex="-1"]')??(prior instanceof HTMLElement?prior:null);
  region.focus({preventScroll:true});
  return ()=>{
   const active=document.activeElement,section=region.closest('[data-island-visit-guest-walk]');
   if(active!==document.body&&!(section??region).contains(active))return;
   queueMicrotask(()=>{
    if(!region.isConnected&&document.activeElement===document.body&&fallback?.isConnected&&(!dialog||dialog.open))
     fallback.focus({preventScroll:true});
   });
  };
 },[]);
 useEffect(()=>{
  window.addEventListener('blur',stop);document.addEventListener('visibilitychange',stop);
  return()=>{stop();window.removeEventListener('blur',stop);document.removeEventListener('visibilitychange',stop);};
 },[stop]);
 const nudge=(direction:Direction)=>{if(!document.hidden)setPoint(from=>from?islandVisitGuestStep(map,from,direction):null);};
 const schedule=(record:NonNullable<typeof held.current>,delay:number)=>{
  if(record.timer!=null)window.clearTimeout(record.timer);
  record.timer=window.setTimeout(()=>{
   if(held.current!==record||document.hidden)return stop();
   nudge(record.direction);schedule(record,125);
  },delay);
 };
 const startHold=(e:PointerEvent<HTMLButtonElement>,direction:Direction)=>{
  if(!e.isPrimary||e.button!==0||held.current||document.hidden)return;
  const pad=e.currentTarget.parentElement;if(!pad)return;
  e.preventDefault();e.stopPropagation();
  focus.current?.focus({preventScroll:true});
  const record={id:e.pointerId,direction,timer:null};
  pad.setPointerCapture(e.pointerId);
  held.current=record;nudge(direction);schedule(record,280);
 };
 const slideHold=(e:PointerEvent<HTMLDivElement>)=>{
  const record=held.current;if(!record||record.id!==e.pointerId)return;
  const target=document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLElement>('[data-island-visit-guest-direction]');
  if(!target||!e.currentTarget.contains(target)){stop();return;}
  const direction=target.getAttribute('data-island-visit-guest-direction') as Direction;
  if(Object.hasOwn(move,direction)&&direction!==record.direction){
   record.direction=direction;nudge(direction);schedule(record,280);
  }
 };
 const endHold=(e:PointerEvent<HTMLDivElement>)=>{if(held.current?.id===e.pointerId)stop();};
 const width=Math.min(map.width,17),height=Math.min(map.height,13);
 const left=Math.max(0,Math.min(map.width-width,(point?.x??0)-Math.floor(width/2)));
 const top=Math.max(0,Math.min(map.height-height,(point?.z??0)-Math.floor(height/2)));
 const shown:ReactNode[]=[];
 for(let z=top;z<top+height;z++)for(let x=left;x<left+width;x++){
  const tag=map.terrain[z*map.width+x];
  const [fill,detail]=style[tag];
  shown.push(<g key={x+','+z}>
   <rect x={x} y={z} width={1} height={1} fill={fill} stroke={detail} strokeOpacity={0.38} strokeWidth={0.02}/>
   {(tag==='river'||tag==='sea')&&<path d={`M${x+.13} ${z+.69}q.15 -.13 .3 0t.3 0`} fill="none" stroke="#e5f6ff" strokeOpacity={0.55} strokeWidth={0.04}/>}
   {tag==='bridge'&&<path d={`M${x+.1} ${z+.26}h.8m-.8 .24h.8m-.8 .24h.8`} fill="none" stroke={detail} strokeOpacity={0.72} strokeWidth={0.04}/>}
   {tag==='grass'&&(x+z)%3===0&&<path d={`M${x+.72} ${z+.32}l-.06 -.14m.06 .14 .06 -.15`} fill="none" stroke={detail} strokeWidth={0.035}/>}
  </g>);
 }
 const tag=point?at(map,point):undefined;
 const onCheckpoint=point&&checkpoints?.find(p=>p.x===point.x&&p.z===point.z);
 const completed=checkpoints?.filter(p=>p.done).length??0;
 const compactProgress=checkpoints&&(completed===checkpoints.length
  ?tr(lang,'すべての観察が完了！','All observations complete!','ぜんぶ かんさつ できたよ！')
  :tr(lang,`観察 ${completed}/${checkpoints.length}`,`Observations ${completed}/${checkpoints.length}`,`かんさつ ${completed}/${checkpoints.length}`));
 return <section style={panel} aria-labelledby={title} data-island-visit-guest-walk onKeyDown={e=>{
  if(!onBackToMap||e.key!=='Escape'||e.nativeEvent.isComposing)return;
  e.preventDefault();e.stopPropagation();
  if(!e.repeat){stop();onBackToMap(point);}
 }}>
  <style>{walkCss}</style>
  <div data-island-visit-guest-bar>
   <h4 id={title} style={{margin:0}}>{tr(lang,'地形を散策','Walk the terrain','ちけいを さんさく')}</h4>
   {compactProgress&&<div data-island-visit-walk-progress>
    <p role="status" aria-live="polite" aria-atomic="true">{compactProgress}</p>
   </div>}
   {onBackToMap&&<button type="button" onClick={()=>{stop();onBackToMap(point);}} style={{...button,fontSize:'1rem'}}>{tr(lang,'地形図に戻る','Back to terrain map','ちけいずに もどる')}</button>}
  </div>
  {checkpoints&&onObserve&&<button type="button" data-island-visit-observe={onCheckpoint?.id??''}
   disabled={!onCheckpoint||onCheckpoint.done} onClick={()=>{if(onCheckpoint)onObserve(onCheckpoint.id);}}
   style={{...button,fontSize:'1rem'}}>
   {!onCheckpoint?tr(lang,'観察地点まで歩く','Step onto a landmark','かんさつの ばしょへ あるこう')
    :onCheckpoint.done?tr(lang,'観察を記録済み','Observation marked','かんさつを つけたよ')
    :tr(lang,`地点 ${onCheckpoint.id} を観察した`,`Observe landmark ${onCheckpoint.id}`,`ばしょ ${onCheckpoint.id} を かんさつした`)}
  </button>}
  <div className="island-visit-readonly">
   <b>{tr(lang,'見るだけ · 保存なし','View only · Nothing saved','みるだけ・ほぞん なし')}</b>
   <span id={help} className="island-hud-a11y" data-island-visit-walk-help>{tr(lang,'WASD・矢印キー・画面の矢印で移動します。','Move with WASD, arrow keys, or the on-screen arrows.','キーか がめんの やじるしで いどうするよ。')}</span>
  </div>
  <div tabIndex={0} ref={focus} role="group" aria-label={tr(lang,'散策の操作','Walking controls','さんさくの そうさ')} aria-describedby={help} data-island-visit-guest-controls
    onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))stop();}}
    onKeyUp={e=>{keys.current.delete(e.code);}}
    onKeyDown={e=>{
     const direction=Object.hasOwn(bindings,e.code)?bindings[e.code]:undefined;
     if(!direction||e.ctrlKey||e.metaKey||e.altKey||e.nativeEvent.isComposing)return;
     e.preventDefault();e.stopPropagation();
     if(!e.repeat)keys.current.add(e.code);
     if(keys.current.has(e.code))nudge(direction);
    }}>
   <svg
     viewBox={`${left} ${top} ${width} ${height}`} role="img" aria-label={tr(lang,'現在地を示した地形図','Terrain map with your position','いま いる ばしょの ちけいず')}>
    {shown}
    {checkpoints?.map(goal=><g key={goal.id} data-island-visit-observation-marker={goal.id} aria-hidden="true">
     <circle cx={goal.x+.78} cy={goal.z+.22} r=".17" fill={goal.done?'#1d5b40':'#534ac2'} stroke="#fff" strokeWidth=".025"/>
     <text x={goal.x+.78} y={goal.z+.23} textAnchor="middle" dominantBaseline="central" fill="#fff" fontSize=".23">{goal.done?'✓':goal.id}</text>
    </g>)}
    {point&&<g transform={`translate(${point.x+.5} ${point.z+.51})`} data-island-visit-guest-marker aria-hidden="true">
     <ellipse cy=".25" rx=".29" ry=".11" fill="#213750" opacity=".35"/>
     <path d="M-.25 .13Q-.25 -.04 0 -.04T.25 .13V.25H-.25Z" fill="#5b63c7" stroke="#fff" strokeWidth=".065"/>
     <circle cy="-.22" r=".21" fill="#ffe5a5" stroke="#fff" strokeWidth=".065"/>
     <path d="M-.19 -.23Q-.13 -.48 .12 -.37L.23 -.22Z" fill="#5946a3"/>
    </g>}
   </svg>
   {point&&<div data-island-visit-guest-pad onPointerMove={slideHold} onPointerUp={endHold} onPointerCancel={endHold} onLostPointerCapture={endHold} onContextMenu={e=>e.preventDefault()}>
    {directions.map(direction=><button type="button" key={direction} style={button} aria-label={labels[direction][lang]} data-island-visit-guest-direction={direction}
     onPointerDown={e=>startHold(e,direction)} onClick={e=>{if(e.detail===0)nudge(direction);}} aria-disabled={islandVisitGuestStep(map,point,direction)===point}>{arrow[direction]}</button>)}
   </div>}
  </div>
  <div data-island-visit-guest-footer>
  <p role="status" aria-atomic="true" style={{margin:0}} className={point&&tag?'island-hud-a11y':undefined} data-island-visit-guest-position={point?`${point.x},${point.z}`:undefined}>
   {point&&tag?tr(lang,`現在地：${labels[tag][lang]}（${point.x+1}, ${point.z+1}）`,`You are here: ${labels[tag][lang]} (${point.x+1}, ${point.z+1})`,`いま いる ばしょ：${labels[tag][lang]}（${point.x+1}, ${point.z+1}）`)
    :tr(lang,'歩ける場所はありません。地形図は見ることができます。','There is no walkable land. You can still look at the map.','あるける ばしょは ないよ。ちけいずは みられるよ。')}
  </p>
  <button type="button" onClick={onLeave} style={{...button,justifySelf:'end',fontSize:'1rem'}}>{tr(lang,'見学をやめる','Leave visit','けんがくを やめる')}</button>
  </div>
 </section>;
}
