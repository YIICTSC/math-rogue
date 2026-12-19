import {useLayoutEffect,useRef,type ReactNode} from 'react';

/** A single screen-space seam under the whole dialogue cast. */
export function StoryPortraitCast({children}:{children:ReactNode}){
 const cast=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{
  const layer=cast.current,caption=layer?.closest('.lw-story')?.querySelector('.lw-story-script');
  if(!layer||!caption)return;
  const portraits=Array.from(layer.querySelectorAll<SVGSVGElement>('[data-story-lower-edge]'));
  const fit=()=>{
   const group=layer.getBoundingClientRect();
   if(!group.height)return;
   // Let both characters remain solid until the caption, unless one source
   // would expose a flat crop first. Conceal that edge on the shared layer.
   const captionEnd=caption.getBoundingClientRect().top-group.top+12;
   const edges=portraits.flatMap(node=>{
    const rect=node.getBoundingClientRect(),bottom=Number(node.dataset.storyLowerEdge);
    return rect.width>0&&bottom>0?[rect.top-group.top+bottom*rect.width/448-3]:[];
   });
   const end=Math.max(0,Math.min(group.height,captionEnd,...edges));
   const band=Math.max(14,Math.min(24,group.height*.042));
   layer.style.setProperty('--lw-story-cast-fade-from',Math.max(0,end-band)+'px');
   layer.style.setProperty('--lw-story-cast-fade-to',end+'px');
  };
  fit();
  if(typeof ResizeObserver==='undefined'){
   window.addEventListener('resize',fit);
   return()=>window.removeEventListener('resize',fit);
  }
  const observer=new ResizeObserver(fit);
  observer.observe(layer);observer.observe(caption);portraits.forEach(node=>observer.observe(node));
  return()=>observer.disconnect();
 });
 return <div className="lw-story-cast" data-shared-portrait-edge="" ref={cast}>{children}</div>;
}
