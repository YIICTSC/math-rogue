import {useEffect,useMemo,useRef,useState} from 'react';
import {Compass, Minus, Plus} from 'lucide-react';
import type {LanguageMode} from '../../types';
import {ALL_ROOM_IDS,type ChronicleProgress,type RoomId,type RouteId} from './save';
import {ROOMS,canUsePassage} from './world';
import {atlasLayout,chamberSize} from './atlasGeometry';
const copy={
 map:['回廊図','かいろうず','Corridor atlas'],fog:['未踏の部屋','みとうの へや','Unexplored room'],
 here:['現在地','いま いる へや','Here'],explored:['探索済み','いった へや','Visited'],
 locked:['封印','ふういん','Sealed'],guide:['道順','みちじゅん','Route'],
 center:['現在地へ','いまの へやへ','Locate me'],zoomIn:['拡大','おおきく','Zoom in'],zoomOut:['縮小','ちいさく','Zoom out'],
 travel:['ドラッグ／スクロールで移動','ゆびで ずらすと いどう','Drag or scroll to explore']
} as const;
const zoomSteps=[.8,1,1.25,1.55,1.9],tile=21;
type Props={progress:ChronicleProgress;selected:RoomId;visible:RoomId[];edges:[RouteId,readonly [RoomId,RoomId]][];route:Set<RouteId>;language:LanguageMode;name:(r:RoomId)=>string;choose:(r:RoomId)=>void};
export default function ChronicleAtlas({progress,selected,visible,edges,route,language,name,choose}:Props){
 const t=(k:keyof typeof copy)=>copy[k][language==='ENGLISH'?2:language==='HIRAGANA'?1:0];
 const [zoom,setZoom]=useState(1),scroller=useRef<HTMLDivElement>(null),inner=useRef<HTMLDivElement>(null);
 const ids=visible.join('|'), edgeIds=edges.map(e=>e[0]).join('|');
 const geo=useMemo(()=>atlasLayout(ALL_ROOM_IDS,visible,edges.map(([id,[from,to]])=>({id,from,to}))),[ids,edgeIds]);
 const {box}=geo,scale=tile*zoomSteps[zoom];const width=box.width*scale,height=box.height*scale;
 const focusRoom=useRef(progress.room);
 function centerOn(id:RoomId){const p=geo.places.get(id),el=scroller.current,board=inner.current;if(!p||!el||!board)return;
   const er=el.getBoundingClientRect(),br=board.getBoundingClientRect();
   el.scrollLeft+=br.left+(p.x-box.x)*scale-er.left-el.clientWidth/2;
   el.scrollTop+=br.top+(p.y-box.y)*scale-er.top-el.clientHeight/2;
 }
 useEffect(()=>{const frame=requestAnimationFrame(()=>centerOn(focusRoom.current));return ()=>cancelAnimationFrame(frame)},[zoom,ids,edgeIds]);
 const drag=useRef<{id:number;x:number;y:number;l:number;t:number;moved:boolean}|null>(null);
 return <section className="rc-atlas" aria-label={t('map')}>
  <div className="rc-atlas-tools"><span>{t('map')}</span>
   <button type="button" title={t('zoomOut')} aria-label={t('zoomOut')} disabled={!zoom} onClick={()=>{focusRoom.current=selected;setZoom(z=>z-1)}}><Minus size={15}/></button>
   <output>{Math.round(100*zoomSteps[zoom])}%</output>
   <button type="button" title={t('zoomIn')} aria-label={t('zoomIn')} disabled={zoom===zoomSteps.length-1} onClick={()=>{focusRoom.current=selected;setZoom(z=>z+1)}}><Plus size={15}/></button>
   <button type="button" onClick={()=>{choose(progress.room);focusRoom.current=progress.room;centerOn(progress.room)}}><Compass size={14}/>{t('center')}</button>
  </div>
  <div className="rc-atlas-window" ref={scroller} tabIndex={0} aria-label={t('travel')}
    onPointerDown={e=>{if(e.pointerType!=='mouse'||e.button!==0)return;const el=e.currentTarget;drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,l:el.scrollLeft,t:el.scrollTop,moved:false}}}
    onPointerMove={e=>{const d=drag.current;if(!d||d.id!==e.pointerId||!(e.buttons&1))return;
      if(!d.moved&&Math.abs(d.x-e.clientX)+Math.abs(d.y-e.clientY)>5){d.moved=true;e.currentTarget.setPointerCapture(e.pointerId);}
      if(d.moved){e.currentTarget.scrollLeft=d.l+d.x-e.clientX;e.currentTarget.scrollTop=d.t+d.y-e.clientY;}}}
    onPointerUp={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);}}
    onPointerCancel={()=>{drag.current=null}} onClickCapture={e=>{if(drag.current?.moved){e.preventDefault();e.stopPropagation();}drag.current=null;}}>
   <div className="rc-atlas-board" ref={inner} style={{width,height}}>
    <svg viewBox={[box.x,box.y,box.width,box.height].join(' ')} preserveAspectRatio="none" aria-hidden="true">
      {edges.map(([id,[a,b]])=>{const line=geo.paths.get(id);if(!line)return null;
       const from=progress.room===b?b:a;const passage=ROOMS[from].passages.find(p=>p.link===id)??ROOMS[a].passages.find(p=>p.link===id);
       const type=route.has(id)?'rc-map-guided':passage&&!canUsePassage(progress,passage)?'rc-atlas-locked':'';
       const data=line.map((p,i)=>(i?'L':'M')+p.x+' '+p.y).join(' ');
       return <g key={id}><path d={data} className="rc-atlas-trench"/><path d={data} className={'rc-atlas-link '+type}/></g>})}
    </svg>
    {visible.map((room,i)=>{const p=geo.places.get(room)!,seen=progress.visited.includes(room),here=room===progress.room;
     const roomName=seen?name(room):t('fog')+' '+(i+1);
     const r=ROOMS[room],shape=seen?chamberSize(r.width,r.height??360):{w:3.5,h:1.55};
     return <button type="button" key={room} className="rc-atlas-chamber" data-room={room} data-known={seen} data-width={seen?r.width:undefined} data-height={seen?r.height??360:undefined} aria-current={here?'location':undefined} aria-pressed={selected===room}
       title={roomName} style={{left:(p.x-box.x)*scale,top:(p.y-box.y)*scale,width:scale*shape.w,height:scale*shape.h}}
       onClick={()=>{focusRoom.current=room;choose(room)}} aria-label={(here?t('here')+' · ':'')+roomName}>
       <span aria-hidden="true">{here?'◆':seen?'◇':'?'}</span><span>{roomName}</span>
     </button>})}
   </div>
  </div>
  <p className="rc-atlas-legend"><span>◆ {t('here')}</span><span>◇ {t('explored')}</span><span>? {t('fog')}</span><span>┄ {t('locked')}</span><span>━ {t('guide')}</span></p>
 </section>
}
