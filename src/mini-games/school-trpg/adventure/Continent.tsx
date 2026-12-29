import {OUTPOSTS} from './roadsideOutposts';
import React,{useRef,useState,useEffect} from 'react';
import {addressKey,atOffset,DIRECTIONS,roadBetween,townAt,type Address} from './world';
import {assetUrl} from '../../../utils/assetPaths';
import {BIOMES} from './content';
import type {Adventure} from './state';
import type {Local} from './ui';
import {FieldPad} from './FieldPad';

const colors={academy:'#d6b16a',grove:'#65965a',coast:'#4289ac',alpine:'#bbcbd4',ember:'#ce7250',sky:'#9d94ce'};
export function Continent({s,t,travel,hours,leave,explore,city,initial,remember}:{
 s:Adventure;t:Local;travel:(d:number)=>boolean;hours:(a:Address)=>number;leave:(a:Address)=>void;
 explore:()=>void;city:()=>void;initial:Address;remember:(a:Address)=>void;
}){
 const here=s.location;
 const [focus,look]=useState(here);
 const [goal,pick]=useState(initial);
 const [radius,zoom]=useState(10);
 const side=radius*2+1;
 // Keep tiles square while making the entire available field selectable. The
 // nominal zoom is measured along the short edge; widescreens reveal more land.
 const [aspect,setAspect]=useState(1);
 const cols=aspect>1?Math.max(side,Math.round(side*aspect)):side;
 const rows=aspect<1?Math.max(side,Math.round(side/aspect)):side;
 const rx=(cols-1)/2,ry=(rows-1)/2;
 const unit=810/side;
 const rasterWidth=Math.round(cols*unit),rasterHeight=Math.round(rows*unit);
 const [atlas,setAtlas]=useState<HTMLImageElement|null>(null);
 useEffect(()=>{
  const image=new Image();
  image.onload=()=>setAtlas(image);
  image.src=assetUrl('sprites/frontier-quarter/codex/webp/towns.webp');
  return ()=>{image.onload=null};
 },[]);
 const canvas=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{const node=canvas.current?.parentElement;if(!node)return;
  const resize=()=>{const b=node.getBoundingClientRect();if(b.width>0&&b.height>0)setAspect(Math.max(0.18,Math.min(5.5,b.width/b.height)))};
  resize();const observer=new ResizeObserver(resize);observer.observe(node);return()=>observer.disconnect();
 },[]);
 const drag=useRef<{x:number;y:number;start:Address;pan:boolean}|null>(null);
 const dx=goal.x-here.x,dy=goal.y-here.y,dist=Math.abs(dx)+Math.abs(dy);
 const dir=Math.abs(dx)>Math.abs(dy)?dx>0?1:3:dy>0?2:0;
 const next=atOffset(here,dir);
 const move=(d:number)=>{if(travel(d))look(atOffset(here,d))};
 useEffect(()=>{
  const ctx=canvas.current?.getContext('2d');
  if(!ctx)return;
  ctx.clearRect(0,0,rasterWidth,rasterHeight);
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
   const place={world:here.world,x:focus.x+x-Math.floor(rx),y:focus.y+y-Math.floor(ry)};
   const key=addressKey(place);
   const biome=townAt(place).biome;
   ctx.fillStyle=colors[biome];
   ctx.globalAlpha=s.knownTowns[key]?1:s.frontier.rumors[key]?.85:.62;
   ctx.fillRect(x*unit,y*unit,unit+.5,unit+.5);
   ctx.globalAlpha=1;
   if(atlas&&radius===10&&(s.knownTowns[key]||s.frontier.rumors[key])){
    const frame={academy:0,grove:1,coast:2,alpine:3,ember:4,sky:5}[biome];
    const w=atlas.width/3,h=atlas.height/3;
    ctx.drawImage(atlas,(frame%3)*w,Math.floor(frame/3)*h,w,h,x*unit,y*unit,unit,unit);
   }
   if(radius===10){ctx.strokeStyle='#102c3155';ctx.lineWidth=1;ctx.strokeRect(x*unit,y*unit,unit,unit)}
   const batch=s.fieldwork.outposts?.[biome];
   if(batch&&batch.collectedAt===undefined&&addressKey(batch.place)===key){ctx.fillStyle='#b7e5bd';ctx.fillRect((x+.1)*unit,(y+.1)*unit,Math.max(3,unit*.27),Math.max(3,unit*.27));}
   if(s.frontier.marks[key]||s.knownTowns[key]){
    ctx.fillStyle=s.frontier.marks[key]?'#ffdc68':'#fff6db';
    ctx.fillRect((x+.25)*unit,(y+.25)*unit,unit*.5,unit*.5);
   }
  }
  const px=(a:Address)=>(a.x-focus.x+Math.floor(rx)+.5)*unit;
  const py=(a:Address)=>(a.y-focus.y+Math.floor(ry)+.5)*unit;
  ctx.beginPath();ctx.moveTo(px(here),py(here));
  // Follow the same dominant-axis rule as the single-step route button.
  let cursor=here;
  for(let i=0;i<Math.min(dist,side*3);i++){
   const x=goal.x-cursor.x,y=goal.y-cursor.y;
   cursor=atOffset(cursor,Math.abs(x)>Math.abs(y)?x>0?1:3:y>0?2:0);
   ctx.lineTo(px(cursor),py(cursor));
  }
  ctx.strokeStyle='#ffe08e';ctx.lineWidth=4;ctx.stroke();
  for(const point of [goal,here]){
   ctx.beginPath();ctx.arc(px(point),py(point),point===here?10:15,0,Math.PI*2);
   ctx.strokeStyle='#142833';ctx.lineWidth=9;ctx.stroke();
   ctx.strokeStyle=point===here?'white':'#ffd261';ctx.lineWidth=5;ctx.stroke();
  }
 },[atlas,focus,goal,here,radius,cols,rows,rx,ry,unit,rasterWidth,rasterHeight,s.knownTowns,s.frontier,s.fieldwork.outposts]);
 return <section className="sa-panel sa-continent-full" data-continent="">
  <div className="sa-inline sa-continent-head" style={{flexWrap:'wrap'}}>
   <button type="button" onClick={()=>leave(goal)}>{t(['地図へ戻る','Back to map','ちずへ もどる'])}</button>
   <strong>{t(townAt(here).name)} ({here.x}, {here.y})</strong>
   <button type="button" onClick={()=>look(here)}>{t(['現在地','Locate','げんざいち'])}</button>
   <button type="button" data-continent-zoom={side} onClick={()=>zoom(radius===40?10:40)}>{radius===40?'＋ 21×21':'− 81×81'}</button>
  </div>
  <div className="sa-continent-body">
   <canvas ref={canvas} width={rasterWidth} height={rasterHeight} aria-label={t(['大陸図','Continent','たいりくず'])}
    data-continent-grid={cols+"x"+rows} data-continent-center={focus.x+","+focus.y} className="sa-continent-map" style={{touchAction:'none',background:'#102b31',cursor:'crosshair'}}
    onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);drag.current={x:e.clientX,y:e.clientY,start:focus,pan:false}}}
    onPointerMove={e=>{
     const p=drag.current;if(!p)return;
     const r=e.currentTarget.getBoundingClientRect();const sx=cols/r.width,sy=rows/r.height;
     const x=p.x-e.clientX,y=p.y-e.clientY;
     if(Math.hypot(x,y)>5)p.pan=true;
     if(p.pan)look({...p.start,x:p.start.x+Math.round(x*sx),y:p.start.y+Math.round(y*sy)});
    }}
    onPointerCancel={()=>{drag.current=null}}
    onPointerUp={e=>{
     const p=drag.current;drag.current=null;if(!p||p.pan)return;
     const r=e.currentTarget.getBoundingClientRect();
     const point={...focus,x:focus.x+Math.floor((e.clientX-r.left)*cols/r.width)-Math.floor(rx),y:focus.y+Math.floor((e.clientY-r.top)*rows/r.height)-Math.floor(ry)};
     pick(point);remember(point);
    }}/>
   <div className="sa-continent-move"><FieldPad tag="continent-step" t={t} move={move} repeat={false} tip={d=>t(DIRECTIONS[d])+' '+hours(atOffset(here,d))+'h'}/></div>
   <div className="sa-continent-actions">
    <small>{t(['ドラッグで移動・タップで目的地を選択','Drag to pan · tap a destination','なぞって うごかす・タップで えらぶ'])}</small>
    <div style={{display:'flex',flexWrap:'wrap',gap:6}}>{(Object.keys(colors) as (keyof typeof colors)[]).map(k=><small key={k}><span style={{color:colors[k]}}>■ </span>{t(BIOMES[k].name)}</small>)}</div>
    <strong data-continent-target={goal.x+","+goal.y}>{t(townAt(goal).name)} ({goal.x}, {goal.y}) · {dist} {t(['区間','legs','くかん'])}</strong>
    {s.fieldwork.outposts?.[townAt(goal).biome]&&s.fieldwork.outposts[townAt(goal).biome]!.collectedAt===undefined&&addressKey(s.fieldwork.outposts[townAt(goal).biome]!.place)===addressKey(goal)&&<small data-continent-outpost>{t(OUTPOSTS[townAt(goal).biome].title)}</small>}
    {dist>0&&<button type="button" className="sa-primary" onClick={()=>move(dir)}>
      {t(['一区間進む','Travel one leg','ひとつ すすむ'])} · {t(DIRECTIONS[dir])} · {t(roadBetween(here,next).name)} {hours(next)}h</button>}
    <div className="sa-inline" style={{flexWrap:'wrap'}}>
     <button type="button" onClick={city}>{t(['市街へ','Enter city','まちへ'])}</button>
     <button type="button" onClick={explore}>{t(['周辺探索','Explore','たんけん'])}</button>
    </div>
   </div>
  </div>
 </section>;
}
