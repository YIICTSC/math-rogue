import {useLayoutEffect,useRef} from 'react';

export type CityMapLabel={id:string;title:string;x:number;y:number;groundY:number;priority:number;distance:number;accent:boolean};
type Rect={left:number;top:number;right:number;bottom:number};
const overlaps=(a:Rect,b:Rect,space=0)=>a.left<b.right+space&&a.right>b.left-space&&a.top<b.bottom+space&&a.bottom>b.top-space;
const limit=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));

/** Keep map annotations in CSS pixels rather than scaling them up with the
 * isometric camera. Labels are purely visual; the actual guide and nearby
 * action controls keep their existing hit areas and full accessible names. */
export function CityMapLabels({labels,view,overview}:{labels:CityMapLabel[];view:string;overview:boolean}){
 const layer=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{
  const el=layer.current,stage=el?.parentElement,field=stage?.parentElement;
  const map=stage?.querySelector<SVGSVGElement>('.sa-city-map');
  const guide=field?.querySelector<HTMLElement>('.sa-city-guide'),pad=field?.querySelector<HTMLElement>('.sa-city-controls>.sa-field-pad');
  if(!el||!stage||!map)return;
  const fit=()=>{
   const bounds=el.getBoundingClientRect(),matrix=map.getScreenCTM();
   if(!matrix||bounds.width<=0||bounds.height<=0)return;
   const margin=7,w=bounds.width,h=bounds.height;
   const avoid=[guide,pad].filter((v):v is HTMLElement=>!!v).map(v=>{const r=v.getBoundingClientRect();return {left:r.left-bounds.left,top:r.top-bounds.top,right:r.right-bounds.left,bottom:r.bottom-bounds.top}});
   const occupied:Rect[]=[];
   const nodes=new Map(Array.from(el.querySelectorAll<HTMLElement>('[data-city-map-label]')).map(n=>[n.dataset.cityMapLabel,{node:n,width:n.offsetWidth,height:n.offsetHeight}]));
   const placements=new Map<HTMLElement,{left:number;top:number}>();
   // Measuring hidden nodes still gives their real text dimensions. No stale
   // width estimate, even for long Japanese / kana / English translations.
   const project=(x:number,y:number)=>{const pt=new DOMPoint(x,y).matrixTransform(matrix);return {x:pt.x-bounds.left,y:pt.y-bounds.top}};
   const ordered=[...labels].sort((a,b)=>b.priority-a.priority||a.distance-b.distance||a.id.localeCompare(b.id));
   for(const l of ordered){
    const entry=nodes.get(l.id);if(!entry)continue;
    const {node,width:rw,height:rh}=entry;
    const ground=project(l.x,l.groundY),anchor=project(l.x,l.y);
    // A label only belongs to a currently visible building (or one whose
    // upper facade is visible at the edge). Off-screen destinations retain
    // their full title and routing information in the guide selector.
    if(Math.max(ground.y,anchor.y)<-10||Math.min(ground.y,anchor.y)>h+10||ground.x<-16||ground.x>w+16)continue;
    if(rw>w-margin*2||rh>h-margin*2)continue;
    const x=limit(anchor.x-rw/2,margin,w-margin-rw),y=limit(anchor.y-rh/2,margin,h-margin-rh);
    // Prefer the building's own anchor. When the camera reaches an edge or
    // a highly compact label cluster, a nearby alternative is acceptable;
    // distant labels are omitted instead of obscuring the route or a HUD.
    const delta=overview?14:22;
    const choices=[{x,y},{x,y:y-delta},{x:x-delta,y},{x:x+delta,y},{x,y:y+delta},{x:x-delta,y:y-delta},{x:x+delta,y:y-delta}];
    if(l.priority>0){choices.push({x:limit(ground.x-rw/2,margin,w-margin-rw),y:limit(ground.y-rh-25,margin,h-margin-rh)});}
    for(const p of choices){
     const left=limit(p.x,margin,w-margin-rw),top=limit(p.y,margin,h-margin-rh),rect={left,top,right:left+rw,bottom:top+rh};
     if(avoid.some(r=>overlaps(rect,r,5))||occupied.some(r=>overlaps(rect,r,4)))continue;
     occupied.push(rect);placements.set(node,{left,top});break;
    }
   }
   // Apply positions only after all DOM reads to avoid relayout once per name.
   for(const {node} of nodes.values()){
    const p=placements.get(node);node.dataset.cityLabelVisible=p?'true':'false';
    if(p){node.style.left=p.left+'px';node.style.top=p.top+'px';}
    node.style.visibility=p?'visible':'hidden';
   }
  };
  fit();
  const ro=new ResizeObserver(fit);ro.observe(el);ro.observe(map);for(const n of el.querySelectorAll('[data-city-map-label]'))ro.observe(n);if(guide)ro.observe(guide);if(pad)ro.observe(pad);
  return ()=>ro.disconnect();
 },[labels,view,overview]);
 return <div ref={layer} className="sa-city-map-labels" data-city-map-labels data-city-label-overview={overview} aria-hidden="true">
  {labels.map(l=><div key={l.id} className="sa-city-map-label" data-city-map-label={l.id} data-city-label-priority={l.priority} data-city-label-accent={l.accent} data-city-label-visible="false">{l.title}</div>)}
 </div>;
}
