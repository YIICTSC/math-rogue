import {useLayoutEffect,useRef,useState} from 'react';
import type {MouseEvent,PointerEvent} from 'react';
type Point={x:number;y:number};
const clamp=(n:number)=>Math.max(1,Math.min(3,n));
const span=(a:Point,b:Point)=>Math.max(12,Math.hypot(a.x-b.x,a.y-b.y));
export function useHorizontalPinch({onMultiTouch,shouldPan,cellSelector}:{
  onMultiTouch?:()=>void;shouldPan?:(target:EventTarget)=>boolean;cellSelector?:string;
}={}) {
  const ref=useRef<HTMLDivElement>(null);
  const [scale,setScale]=useState(1);
  const current=useRef(1), pending=useRef<{fraction:number;x:number}|null>(null);
  const points=useRef(new Map<number,Point>());
  const anchor=useRef<{fraction:number;x:number;y:number;gap:number;scale:number}|null>(null);
  const single=useRef<{left:number;x:number;y:number;pan:boolean}|null>(null);
  const multiple=useRef(false), manipulated=useRef(false), blocked=useRef(false);
  // Measure the actual note cells so fixed row labels, gutters and responsive
  // column minimums do not shift the beat under the midpoint.
  const bounds=(box:HTMLDivElement)=>{
    if(cellSelector){
      const first=box.querySelector<HTMLElement>(cellSelector)?.parentElement;
      const cells=Array.from(first?.querySelectorAll<HTMLElement>(cellSelector)??[]);
      const start=cells.find(c=>c.offsetWidth>0)?.getBoundingClientRect();
      if(start){
        const last=cells.slice().reverse().find(c=>c.offsetWidth>0&&Math.abs(c.getBoundingClientRect().top-start.top)<1)?.getBoundingClientRect();
        if(last)return {left:start.left-box.getBoundingClientRect().left+box.scrollLeft,width:Math.max(1,last.right-start.left)};
      }
    }
    const child=box.firstElementChild?.getBoundingClientRect();
    return child?{left:child.left-box.getBoundingClientRect().left+box.scrollLeft,width:Math.max(1,child.width)}:{left:0,width:Math.max(1,box.scrollWidth)};
  };
  const fractionAt=(box:HTMLDivElement,x:number)=>{
    const b=bounds(box);
    return (box.scrollLeft+x-b.left)/b.width;
  };
  const restore=({fraction,x}:{fraction:number;x:number})=>{
    if(!ref.current)return;
    const b=bounds(ref.current);
    ref.current.scrollLeft=b.left+fraction*b.width-x;
  };
  const apply=(value:number,fraction:number,x:number)=>{
    if(!ref.current)return;
    if(value===current.current&&pending.current===null){restore({fraction,x});return;}
    pending.current={fraction,x};
    current.current=value;setScale(value);
  };
  useLayoutEffect(()=>{
    if(pending.current){restore(pending.current);pending.current=null;}
  });
  const zoomBy=(factor:number)=>{
    const box=ref.current;if(!box)return;
    const x=box.clientWidth/2;
    apply(clamp(current.current*factor),fractionAt(box,x),x);
  };
  const reset=()=>{
    const box=ref.current;
    if(box)apply(1,0,bounds(box).left);
  };
  const finish=(e:PointerEvent)=>{
    if(e.pointerType!=='touch')return;
    points.current.delete(e.pointerId);
    if(points.current.size<2)anchor.current=null;
    if(!points.current.size)single.current=null;
    if(e.type==='pointercancel')blocked.current=true;
  };
  return {ref,scale,zoomBy,reset,gestureActive:()=>multiple.current||manipulated.current,didManipulate:()=>manipulated.current,
    handlers:{
      onPointerDownCapture:(e:PointerEvent<HTMLDivElement>)=>{
        if(points.current.size===0){multiple.current=false;manipulated.current=false;blocked.current=false;}
        if(e.pointerType!=='touch')return;
        const box=e.currentTarget;points.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
        if(points.current.size===1)single.current={left:box.scrollLeft,x:e.clientX,y:e.clientY,pan:!!shouldPan?.(e.target)};
        if(points.current.size!==2)return;
        const [a,b]=Array.from(points.current.values());
        const x=(a.x+b.x)/2-box.getBoundingClientRect().left;
        anchor.current={fraction:fractionAt(box,x),x,y:(a.y+b.y)/2,gap:span(a,b),scale:current.current};
        if(!multiple.current)onMultiTouch?.();
        multiple.current=true;blocked.current=true;
      },
      onPointerMoveCapture:(e:PointerEvent<HTMLDivElement>)=>{
        if(e.pointerType!=='touch'||!points.current.has(e.pointerId))return;
        points.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
        const box=e.currentTarget;
        if(!multiple.current&&single.current?.pan&&box.scrollWidth>box.clientWidth){
          const first=single.current, dx=e.clientX-first.x;
          if(manipulated.current||Math.abs(dx)>8&&Math.abs(dx)>Math.abs(e.clientY-first.y)){
            manipulated.current=true;blocked.current=true;box.scrollLeft=first.left-dx;
          }
          return;
        }
        if(!anchor.current||points.current.size<2)return;
        const [a,b]=Array.from(points.current.values()), initial=anchor.current;
        const x=(a.x+b.x)/2-box.getBoundingClientRect().left, gap=span(a,b);
        if(!manipulated.current&&Math.abs(gap-initial.gap)<7&&Math.hypot(x-initial.x,(a.y+b.y)/2-initial.y)<8)return;
        manipulated.current=true;
        const next=clamp(initial.scale*gap/initial.gap);
        apply(next,initial.fraction,x);
      },
      onPointerUpCapture:finish,onPointerCancelCapture:finish,onLostPointerCapture:finish,
      onClickCapture:(e:MouseEvent<HTMLDivElement>)=>{
        if(blocked.current&&e.detail!==0){e.preventDefault();e.stopPropagation();}
      },
  }};
}
