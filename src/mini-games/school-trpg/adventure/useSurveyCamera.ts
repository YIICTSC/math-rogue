import React, { useLayoutEffect, useEffect, useRef, useState } from 'react';
import { LEGACY_FLOOR_BOUNDS, type FloorBounds } from './world';
import { project, unproject } from './quarter';

type Point = {x:number; y:number};
type Camera = Point & {zoom:number};
const clamp = (n:number, min:number, max:number) => Math.max(min,Math.min(max,n));
const distance = (a:Point,b:Point) => Math.hypot(a.x-b.x,a.y-b.y);
const home = (cell:number): Camera => ({...project(cell),zoom:1.5});
// Clamp on the two world axes so diagonal pans stop at the diamond edge.
const limits = (c:Camera,bounds:FloorBounds): Camera => {
  const col=clamp(c.y/48+c.x/96,0,bounds.width-1);
  const row=clamp(c.y/48-c.x/96,0,bounds.height-1);
  return {x:48*(col-row),y:24*(col+row),zoom:clamp(c.zoom,0.5,3)};
};

export function useSurveyCamera(cell:number, select:(cell:number)=>boolean, radius=390,bounds:FloorBounds=LEGACY_FLOOR_BOUNDS) {
  const world=useRef<SVGGElement>(null);
  const svg=useRef<SVGSVGElement>(null);
  const [camera,setCamera]=useState(()=>home(cell));
  const pointers=useRef(new Map<number,Point>());
  const drag=useRef(false);
  const origin=useRef<Point>({x:0,y:0});
  useLayoutEffect(()=>{
    // A move invalidates a gesture begun over the previous tile.
    pointers.current.clear();
    setCamera(c=>({...c,...project(cell)}));
  },[cell,bounds.width,bounds.height]);
  const size=radius/camera.zoom;
  const scaleBy=(factor:number)=>setCamera(c=>limits({...c,zoom:c.zoom*factor},bounds));
  useEffect(()=>{
    const el=svg.current;
    if(!el)return;
    const wheel=(e:WheelEvent)=>{
      e.preventDefault();
      scaleBy(Math.exp(-clamp(e.deltaY,-120,120)*0.002));
    };
    el.addEventListener('wheel',wheel,{passive:false});
    return ()=>el.removeEventListener('wheel',wheel);
  },[bounds.width,bounds.height]);
  const finish=(e:React.PointerEvent<SVGSVGElement>)=>{
    if(!pointers.current.delete(e.pointerId) || pointers.current.size || drag.current || e.type!=='pointerup')return;
    // Include the tracking layer's current offset when tapping mid-step.
    const matrix=world.current?.getScreenCTM();
    if(!matrix || distance(origin.current,{x:e.clientX,y:e.clientY})>6)return;
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());
    const target=unproject(p.x,p.y,0,bounds);
    if(target>=0 && select(target))setCamera(c=>({...c,...project(target)}));
  };
  return {
    world,zoom:camera.zoom, scaleBy, reset:()=>setCamera(home(cell)),
    bindings:{
      ref:svg,
      viewBox:[camera.x-size,camera.y-size*0.65-20,size*2,size*1.3].join(' '),
      onPointerDown(e:React.PointerEvent<SVGSVGElement>){
        if(e.button!==0 || pointers.current.size>=2)return;
        e.currentTarget.setPointerCapture(e.pointerId);
        origin.current={x:e.clientX,y:e.clientY};
        drag.current=pointers.current.size>0;
        pointers.current.set(e.pointerId,origin.current);
      },
      onPointerMove(e:React.PointerEvent<SVGSVGElement>){
        const points=pointers.current, old=points.get(e.pointerId);
        const matrix=e.currentTarget.getScreenCTM();
        if(!old || !matrix)return;
        const next={x:e.clientX,y:e.clientY};
        if(!drag.current && distance(origin.current,next)<=6)return;
        drag.current=true;
        const other=[...points].find(([id])=>id!==e.pointerId)?.[1];
        points.set(e.pointerId,next);
        const ratio=other?Math.max(10,distance(next,other))/Math.max(10,distance(old,other)):1;
        const scale=matrix.a*(other?2:1);
        setCamera(c=>limits({x:c.x-(next.x-old.x)/scale,y:c.y-(next.y-old.y)/scale,zoom:c.zoom*ratio},bounds));
      },
      onPointerUp:finish,onPointerCancel:finish,onLostPointerCapture:finish,
    },
  };
}
