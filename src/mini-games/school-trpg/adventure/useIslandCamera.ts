import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
type Point={x:number;y:number};
type Bounds={left:number;right:number;top:number;bottom:number};
type View=Point&{width:number;follow:boolean};
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
const midpoint=(a:Point,b:Point)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
export const fitIsland=(b:Bounds,ratio:number):View=>({x:(b.left+b.right)/2,y:(b.top+b.bottom)/2,
  width:Math.max(290,b.right-b.left+16,(b.bottom-b.top+16)*ratio,230*ratio),follow:false});
export function useIslandCamera(bounds:Bounds,player:Point){
  const svg=useRef<SVGSVGElement>(null);
  const [ratio,setRatio]=useState(1.25);
  const [chosen,setChosen]=useState<View|null>(null);
  const fit=fitIsland(bounds,ratio);
  const current=chosen??fit;
  const frame=useRef({bounds,ratio,fit,current,player});
  frame.current={bounds,ratio,fit,current,player};
  const previousPlayer=useRef(player);
  const points=useRef(new Map<number,Point>());
  const start=useRef<Point>({x:0,y:0});
  const dragged=useRef(false);
  const blockClickUntil=useRef(0);
  function bounded(c:View):View {
    const {bounds:b,fit:f,ratio:r}=frame.current;
    const width=clamp(c.width,Math.max(180,150*r),Math.max(450,f.width*1.25));
    return {x:clamp(c.x,b.left-70,b.right+70),y:clamp(c.y,b.top-70,b.bottom+70),width,follow:c.follow};
  }
  const worldPoint=(p:Point)=>{
    const matrix=svg.current?.getScreenCTM();
    return matrix?new DOMPoint(p.x,p.y).matrixTransform(matrix.inverse()):null;
  };
  function zoom(factor:number,anchor?:Point){
    const at=anchor?worldPoint(anchor):null;
    setChosen(before=>{
      const c=before??frame.current.fit;
      const n=bounded({...c,width:c.width/factor,follow:at?false:c.follow});
      if(!at)return n;
      const scale=n.width/c.width;
      return bounded({...n,x:at.x-(at.x-c.x)*scale,y:at.y-(at.y-c.y)*scale});
    });
  }
  const pan=(dx:number,dy:number)=>setChosen(c=>bounded({...(c??frame.current.fit),x:(c??frame.current.fit).x+dx,y:(c??frame.current.fit).y+dy,follow:false}));
  const locate=()=>setChosen(bounded({x:frame.current.player.x,y:frame.current.player.y-24,width:Math.max(320,240*frame.current.ratio),follow:true}));
  const reset=()=>setChosen(null);
  useLayoutEffect(()=>{
    const node=svg.current;
    if(!node)return;
    const resize=()=>{const b=node.getBoundingClientRect();if(b.width>0&&b.height>0)setRatio(clamp(b.width/b.height,.5,3.5));};
    resize();const observer=new ResizeObserver(resize);observer.observe(node);return()=>observer.disconnect();
  },[]);
  useLayoutEffect(()=>{
    const changed=previousPlayer.current.x!==player.x||previousPlayer.current.y!==player.y;
    previousPlayer.current=player;
    if(!changed)return;
    points.current.clear();
    setChosen(c=>{
      if(!c)return null;
      const far=Math.abs(c.x-player.x)>c.width*.38||Math.abs(c.y-player.y)>c.width/frame.current.ratio*.38;
      return c.follow||far?bounded({...c,x:player.x,y:player.y-24}):c;
    });
  },[player.x,player.y]);
  useEffect(()=>{
    const el=svg.current;if(!el)return;
    const wheel=(e:WheelEvent)=>{e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-120,120)*.0025),{x:e.clientX,y:e.clientY});};
    el.addEventListener('wheel',wheel,{passive:false});return()=>el.removeEventListener('wheel',wheel);
  },[]);
  const height=current.width/ratio;
  const left=current.x-current.width/2,right=current.x+current.width/2,top=current.y-height/2,bottom=current.y+height/2;
  function begin(e:React.PointerEvent<SVGSVGElement>){
    if(e.button!==0||points.current.size>=2)return;
    if(!points.current.size){start.current={x:e.clientX,y:e.clientY};dragged.current=false;}
    else{dragged.current=true;blockClickUntil.current=performance.now()+400;}
    points.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
  }
  function move(e:React.PointerEvent<SVGSVGElement>){
    const old=points.current.get(e.pointerId);if(!old)return;
    const next={x:e.clientX,y:e.clientY},matrix=svg.current?.getScreenCTM();
    if(!matrix||!matrix.a)return;
    if(!dragged.current&&distance(start.current,next)<6)return;
    dragged.current=true;
    if(!e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.setPointerCapture(e.pointerId);
    const other=[...points.current].find(([id])=>id!==e.pointerId)?.[1];
    points.current.set(e.pointerId,next);
    if(other){
      const factor=Math.max(12,distance(next,other))/Math.max(12,distance(old,other));
      const oldMid=midpoint(old,other),newMid=midpoint(next,other);
      const at=worldPoint(oldMid);
      setChosen(before=>{
        const c=before??frame.current.fit;
        const n=bounded({...c,width:c.width/factor,follow:false});
        const k=n.width/c.width;
        return bounded({...n,x:(at?at.x-(at.x-c.x)*k:c.x)-(newMid.x-oldMid.x)/matrix.a*k,
          y:(at?at.y-(at.y-c.y)*k:c.y)-(newMid.y-oldMid.y)/matrix.a*k});
      });
    }else pan(-(next.x-old.x)/matrix.a,-(next.y-old.y)/matrix.a);
    blockClickUntil.current=performance.now()+400;
  }
  function end(e:React.PointerEvent<SVGSVGElement>){
    if(!points.current.delete(e.pointerId))return;
    if(dragged.current)blockClickUntil.current=performance.now()+350;
  }
  return {
    svg,view:{left,right,top,bottom,width:current.width,height},zoom,locate,reset,fit:chosen===null,
    canSelect:()=>!points.current.size&&performance.now()>blockClickUntil.current,
    bindings:{
      ref:svg,viewBox:[left,top,current.width,height].join(' '),onPointerDown:begin,onPointerMove:move,
      onPointerUp:end,onPointerCancel:end,onLostPointerCapture:end,onPointerLeave:(e:React.PointerEvent<SVGSVGElement>)=>{if(!e.currentTarget.hasPointerCapture(e.pointerId))end(e);},
      onKeyDown(e:React.KeyboardEvent<SVGSVGElement>){
        if(e.target!==e.currentTarget)return;
        const vectors:Record<string,[number,number]>={ArrowLeft:[-48,0],ArrowRight:[48,0],ArrowUp:[0,-48],ArrowDown:[0,48]};
        // Ordinary arrows are for walking even when the scene has keyboard focus.
        // Shift+Arrow is the explicit camera-pan chord.
        if(e.shiftKey&&vectors[e.key]){e.preventDefault();pan(...vectors[e.key]);}
        else if(e.key==='+'||e.key==='='){e.preventDefault();zoom(1.35);}
        else if(e.key==='-'){e.preventDefault();zoom(1/1.35);}
        else if(e.key==='Home'){e.preventDefault();locate();}
      },
    }
  };
}
