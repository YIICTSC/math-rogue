import {useCallback,useLayoutEffect,useState} from 'react';

/** Preserve the ordinary zoom scale. On a narrow portrait phone the field
 * camera can otherwise put the player behind either of the two right HUDs
 * at an outer gate. Measure the actual clear portion rather than moving the
 * controls or changing any tile/route geometry. Overview remains unchanged. */
export function useTrailSafeCamera(width:number,height:number,overview:boolean){
 const [map,setMap]=useState<SVGSVGElement|null>(null);
 const mapRef=useCallback((node:SVGSVGElement|null)=>setMap(node),[]);
 const [offset,setOffset]=useState<{x:number;y:number}|null>(null);
 useLayoutEffect(()=>{
  const workspace=map?.closest('.sa-trail-workspace');
  if(!map||!workspace)return;
  const media=window.matchMedia('(orientation:portrait) and (max-width:460px)');
  const tools=workspace.querySelector('.sa-trail-tools'),guide=workspace.querySelector('.sa-trail-navigator'),actions=workspace.querySelector('.sa-trail-action-pane');
  const refresh=()=>{
   const clear=()=>setOffset(old=>old===null?old:null);
   if(overview||!media.matches||!tools||!guide||!actions){clear();return;}
   const m=map.getBoundingClientRect(),z=Math.min((m.width-2)/width,(m.height-2)/height);
   if(!Number.isFinite(z)||z<=0){clear();return;}
   // xMidYMid meet is the existing projection; calculate its content box.
   const cx=m.left+m.width/2,cy=m.top+m.height/2;
   const left=cx-width*z/2+5,right=Math.min(cx+width*z/2-5,guide.getBoundingClientRect().left-5,actions.getBoundingClientRect().left-5);
   const top=Math.max(cy-height*z/2+5,tools.getBoundingClientRect().bottom+5),bottom=cy+height*z/2-5;
   const sprite=82*z;
   if(right-left<sprite+4||bottom-top<sprite+4){clear();return;}
   // The actor's attachment is at its feet, including the small transparent
   // lower margin of the standing/walking atlas. Reserve the entire clip.
   const x=((left+right)/2-cx)/z;
   const foot=Math.max(top+sprite*.9,Math.min(bottom-sprite*.24,(top+bottom+sprite*.6)/2));
   const y=(foot-cy)/z;
   setOffset(old=>old&&Math.abs(old.x-x)<.5&&Math.abs(old.y-y)<.5?old:{x,y});
  };
  refresh();const observer=new ResizeObserver(refresh);observer.observe(map);if(tools)observer.observe(tools);if(guide)observer.observe(guide);if(actions)observer.observe(actions);
  media.addEventListener('change',refresh);return ()=>{observer.disconnect();media.removeEventListener('change',refresh);};
 },[map,width,height,overview]);
 return {mapRef,offset};
}
