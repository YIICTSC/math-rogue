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
 const [radius,zoom]=useState(40);
 const side=radius*2+1;
 const [atlas,setAtlas]=useState<HTMLImageElement|null>(null);
 useEffect(()=>{
  const image=new Image();
  image.onload=()=>setAtlas(image);
  image.src=assetUrl('sprites/frontier-quarter/codex/webp/towns.webp');
  return ()=>{image.onload=null};
 },[]);
 const canvas=useRef<HTMLCanvasElement>(null);
 const drag=useRef<{x:number;y:number;start:Address;pan:boolean}|null>(null);
 const dx=goal.x-here.x,dy=goal.y-here.y,dist=Math.abs(dx)+Math.abs(dy);
 const dir=Math.abs(dx)>Math.abs(dy)?dx>0?1:3:dy>0?2:0;
 const next=atOffset(here,dir);
 const move=(d:number)=>{if(travel(d))look(atOffset(here,d))};
 useEffect(()=>{
  const ctx=canvas.current?.getContext('2d');
  if(!ctx)return;
  const unit=810/side;
  for(let y=0;y<side;y++)for(let x=0;x<side;x++){
   const place={world:here.world,x:focus.x+x-radius,y:focus.y+y-radius};
   const key=addressKey(place);
   const biome=townAt(place).biome;
   ctx.fillStyle=colors[biome];
   ctx.globalAlpha=s.knownTowns[key]?1:s.frontier.rumors[key]?.85:.62;
   ctx.fillRect(x*unit,y*unit,unit+.5,unit+.5);
   ctx.globalAlpha=1;
   if(atlas&&radius===10){
    const frame={academy:0,grove:1,coast:2,alpine:3,ember:4,sky:5}[biome];
    const w=atlas.width/3,h=atlas.height/3;
    ctx.drawImage(atlas,(frame%3)*w,Math.floor(frame/3)*h,w,h,x*unit,y*unit,unit,unit);
   }
   if(s.frontier.marks[key]||s.knownTowns[key]){
    ctx.fillStyle=s.frontier.marks[key]?'#ffdc68':'#fff6db';
    ctx.fillRect((x+.25)*unit,(y+.25)*unit,unit*.5,unit*.5);
   }
  }
  const px=(a:Address)=>(a.x-focus.x+radius+.5)*unit;
  const py=(a:Address)=>(a.y-focus.y+radius+.5)*unit;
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
 },[atlas,focus,goal,here,radius,s.knownTowns,s.frontier]);
 return <section className="sa-panel" data-continent="" style={{height:'100%',overflow:'auto'}}>
  <div className="sa-inline" style={{flexWrap:'wrap'}}>
   <button type="button" onClick={()=>leave(goal)}>{t(['地図へ戻る','Back to map','ちずへ もどる'])}</button>
   <strong>{t(townAt(here).name)} ({here.x}, {here.y})</strong>
   <button type="button" onClick={()=>look(here)}>{t(['現在地','Locate','げんざいち'])}</button>
   <button type="button" onClick={()=>zoom(radius===40?10:40)}>{radius===40?'＋ 21×21':'− 81×81'}</button>
  </div>
  <div style={{display:'flex',flexWrap:'wrap',gap:12,justifyContent:'center',alignItems:'center'}}>
   <canvas ref={canvas} width={810} height={810} aria-label={t(['大陸図','Continent','たいりくず'])}
    style={{width:'min(100%,62vh,680px)',height:'auto',touchAction:'none',background:'#102b31',cursor:'crosshair'}}
    onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);drag.current={x:e.clientX,y:e.clientY,start:focus,pan:false}}}
    onPointerMove={e=>{
     const p=drag.current;if(!p)return;
     const scale=side/e.currentTarget.getBoundingClientRect().width;
     const x=p.x-e.clientX,y=p.y-e.clientY;
     if(Math.hypot(x,y)>5)p.pan=true;
     if(p.pan)look({...p.start,x:p.start.x+Math.round(x*scale),y:p.start.y+Math.round(y*scale)});
    }}
    onPointerCancel={()=>{drag.current=null}}
    onPointerUp={e=>{
     const p=drag.current;drag.current=null;if(!p||p.pan)return;
     const r=e.currentTarget.getBoundingClientRect();
     const point={...focus,x:focus.x+Math.floor((e.clientX-r.left)*side/r.width)-radius,y:focus.y+Math.floor((e.clientY-r.top)*side/r.height)-radius};
     pick(point);remember(point);
    }}/>
   <div style={{display:'grid',gap:8,flex:'1 1 240px',maxWidth:410}}>
    <small>{t(['ドラッグで移動・タップで目的地を選択','Drag to pan · tap a destination','なぞって うごかす・タップで えらぶ'])}</small>
    <div style={{display:'flex',flexWrap:'wrap',gap:6}}>{(Object.keys(colors) as (keyof typeof colors)[]).map(k=><small key={k}><span style={{color:colors[k]}}>■ </span>{t(BIOMES[k].name)}</small>)}</div>
    <strong>{t(townAt(goal).name)} ({goal.x}, {goal.y}) · {dist} {t(['区間','legs','くかん'])}</strong>
    {dist>0&&<button type="button" className="sa-primary" onClick={()=>move(dir)}>
      {t(['一区間進む','Travel one leg','ひとつ すすむ'])} · {t(DIRECTIONS[dir])} · {t(roadBetween(here,next).name)} {hours(next)}h</button>}
    <div className="sa-inline" style={{flexWrap:'wrap'}}>
     <FieldPad tag="continent-step" t={t} move={move} repeat={false} tip={d=>t(DIRECTIONS[d])+' '+hours(atOffset(here,d))+'h'}/>
     <button type="button" onClick={city}>{t(['市街へ','Enter city','まちへ'])}</button>
     <button type="button" onClick={explore}>{t(['周辺探索','Explore','たんけん'])}</button>
    </div>
   </div>
  </div>
 </section>;
}
