import {useId,useLayoutEffect,useMemo,useRef,useState,type CSSProperties,type ReactNode} from 'react';

const style={
 grass:['#8bc676','#528e58'],sand:['#f4dc9c','#ba914d'],sea:['#448fc2','#2f699b'],
 river:['#60b4d2','#3783a8'],bridge:['#c9925e','#754525'],
 plaza:['#d7ccb1','#9b8665'],path:['#ddac77','#a07546'],
} as const;
type Tag=keyof typeof style;
export type IslandVisitGuestMap=Readonly<{version:1;access:'view-only';width:number;height:number;terrain:readonly Tag[]}>;
type Point=Readonly<{x:number;z:number}>;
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
export function islandVisitGuestStart(map:IslandVisitGuestMap):Point|null{
 let first:Point|null=null,bestRank=Infinity,bestDistance=Infinity;
 map.terrain.forEach((tag,i)=>{
  if(!walkable(tag))return;
  const x=i%map.width,z=Math.floor(i/map.width);
  const rank=tag==='plaza'?0:tag==='path'?1:tag==='bridge'?3:2;
  const distance=Math.abs(x-(map.width-1)/2)+Math.abs(z-(map.height-1)/2);
  if(rank<bestRank||(rank===bestRank&&distance<bestDistance)){
   bestRank=rank;bestDistance=distance;first={x,z};
  }
 });
 return first;
}
export function islandVisitGuestStep(map:IslandVisitGuestMap,from:Point,direction:Direction):Point{
 if(!walkable(at(map,from))||!Object.hasOwn(move,direction))return from;
 const delta=move[direction],next={x:from.x+delta.x,z:from.z+delta.z};
 return walkable(at(map,next))?next:from;
}
const button:CSSProperties={minWidth:48,minHeight:48,fontSize:'1.15rem',fontWeight:700,cursor:'pointer'};
const panel:CSSProperties={minWidth:0,display:'grid',gap:8,color:'#223e32',background:'#f0fbef',padding:12,border:'1px solid #9cbd9d',borderRadius:14};
const typeNames=Object.keys(style) as Tag[];

/** Render only while the parent has a live, approved view. Moving never saves or sends coordinates. */
export function IslandVisitGuestWalk({lang,approvedMap,onLeave}:{
 lang:Lang;approvedMap:unknown;onLeave:()=>void;
}){
 const map=useMemo(()=>parseIslandVisitGuestMap(approvedMap),[approvedMap]);
 if(!map)return null;
 const identity=map.width+'x'+map.height+':'+map.terrain.map(t=>typeNames.indexOf(t)).join('');
 return <Walk key={identity} lang={lang} map={map} onLeave={onLeave}/>;
}
function Walk({lang,map,onLeave}:{lang:Lang;map:IslandVisitGuestMap;onLeave:()=>void}){
 const title=useId(),help=useId(),focus=useRef<HTMLDivElement>(null);
 const [point,setPoint]=useState(()=>islandVisitGuestStart(map));
 useLayoutEffect(()=>focus.current?.focus({preventScroll:true}),[]);
 const nudge=(direction:Direction)=>setPoint(from=>from?islandVisitGuestStep(map,from,direction):null);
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
 return <section style={panel} aria-labelledby={title} data-island-visit-guest-walk>
  <h4 id={title} style={{margin:0}}>{tr(lang,'地形を散策','Walk the terrain','ちけいを さんさく')}</h4>
  <p id={help} style={{margin:0}}>{tr(lang,'見るだけの散策です。WASD・矢印キー・画面の矢印で移動。島には何も保存しません。','Look around with WASD, arrow keys, or the on-screen arrows. No changes are saved.','みるだけの さんさくだよ。キーか がめんの やじるしで あるこう。しまには ほぞん しないよ。')}</p>
  <div tabIndex={0} ref={focus} role="group" aria-label={tr(lang,'散策の操作','Walking controls','さんさくの そうさ')} aria-describedby={help} data-island-visit-guest-controls
    onKeyDown={e=>{
     const direction=Object.hasOwn(bindings,e.code)?bindings[e.code]:undefined;
     if(!direction||e.ctrlKey||e.metaKey||e.altKey||e.nativeEvent.isComposing)return;
     e.preventDefault();e.stopPropagation();nudge(direction);
    }}>
   <svg style={{width:'100%',height:'min(44dvh, 420px)',display:'block',background:'#e6f1e5',borderRadius:10}}
     viewBox={`${left} ${top} ${width} ${height}`} role="img" aria-label={tr(lang,'現在地を示した地形図','Terrain map with your position','いま いる ばしょの ちけいず')}>
    {shown}
    {point&&<g transform={`translate(${point.x+.5} ${point.z+.51})`} data-island-visit-guest-marker aria-hidden="true">
     <ellipse cy=".25" rx=".29" ry=".11" fill="#213750" opacity=".35"/>
     <path d="M-.25 .13Q-.25 -.04 0 -.04T.25 .13V.25H-.25Z" fill="#5b63c7" stroke="#fff" strokeWidth=".065"/>
     <circle cy="-.22" r=".21" fill="#ffe5a5" stroke="#fff" strokeWidth=".065"/>
     <path d="M-.19 -.23Q-.13 -.48 .12 -.37L.23 -.22Z" fill="#5946a3"/>
    </g>}
   </svg>
   {point&&<div style={{display:'flex',justifyContent:'center',gap:6,flexWrap:'wrap',marginTop:8}}>
    {directions.map(direction=><button type="button" key={direction} style={button} aria-label={labels[direction][lang]}
     onClick={()=>nudge(direction)} aria-disabled={islandVisitGuestStep(map,point,direction)===point}>{arrow[direction]}</button>)}
   </div>}
  </div>
  <p role="status" aria-atomic="true" style={{margin:0}} data-island-visit-guest-position={point?`${point.x},${point.z}`:undefined}>
   {point&&tag?tr(lang,`現在地：${labels[tag][lang]}（${point.x+1}, ${point.z+1}）`,`You are here: ${labels[tag][lang]} (${point.x+1}, ${point.z+1})`,`いま いる ばしょ：${labels[tag][lang]}（${point.x+1}, ${point.z+1}）`)
    :tr(lang,'歩ける場所はありません。地形図は見ることができます。','There is no walkable land. You can still look at the map.','あるける ばしょは ないよ。ちけいずは みられるよ。')}
  </p>
  <button type="button" onClick={onLeave} style={{...button,justifySelf:'end',fontSize:'1rem'}}>{tr(lang,'散策を退出','Leave walk','さんさくを おわる')}</button>
 </section>;
}
