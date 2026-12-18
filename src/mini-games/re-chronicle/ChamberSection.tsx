import {ROOMS} from './world';
import type {RoomId,RouteId} from './save';
import type {LanguageMode} from '../../types';
const labels={caption:['部屋の断面','へやの だんめん','Room cross-section'],floor:['床・足場','ゆか・あしば','Terrain'],portal:['発見した出口','みつけた でぐち','Known exits'],size:['幅 × 高さ','はば × たかさ','Width × height']};
export default function ChamberSection({id,discovered,language}:{id:RoomId;discovered:readonly RouteId[];language:LanguageMode}){
 const room=ROOMS[id],w=room.width,h=room.height??360;
 const tx=(key:keyof typeof labels)=>labels[key][language==='ENGLISH'?2:language==='HIRAGANA'?1:0];
 const floor=room.floorSegments??[[0,w]],doors=room.passages.filter(p=>discovered.includes(p.link));
 return <figure className="rc-atlas-section">
   <figcaption><strong>{tx('caption')}</strong><span>{tx('size')}: {w} × {h}</span></figcaption>
   <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label={tx('caption')+' '+w+' × '+h}>
     <rect x="1" y="1" width={w-2} height={h-2} className="rc-atlas-outline"/>
     {floor.map(([x,width],i)=><rect key={'f'+i} x={x} y={room.floor} width={width} height={Math.max(8,h-room.floor)} className="rc-atlas-terrain"/>)}
     {[...room.platforms,...(room.oneWayPlatforms??[]),...(room.climbWalls??[])].map(([x,y,width,height],i)=><rect key={'p'+i} x={x} y={y} width={width} height={Math.max(height,6)} className="rc-atlas-platform"/>)}
     {room.movingPlatforms?.map((p,i)=><line key={'m'+i} x1={p.from.x+p.width/2} y1={p.from.y} x2={p.to.x+p.width/2} y2={p.to.y} className="rc-atlas-lift"/>)}
     {doors.map(p=><circle key={p.link} cx={p.at.x} cy={p.at.y-12} r={Math.max(w,h)*.012} className="rc-atlas-door"/>)}
   </svg>
   <small><span>▬ {tx('floor')}</span><span>● {tx('portal')}</span></small>
 </figure>
}