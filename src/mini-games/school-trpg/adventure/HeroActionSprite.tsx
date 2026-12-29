import React,{useEffect,useLayoutEffect,useMemo,useRef,useState,useSyncExternalStore} from 'react';
import {assetUrl} from '../../../utils/assetPaths';
import type {BattleCue,BattlePoint} from './battleFeedback';
import {HERO_ACTIONS,registeredHeroAction,heroActionPlan,activeHeroAction,heroActionFrame,type HeroActionCatalog} from './heroActionArt';

type XY={x:number;y:number};
const reducedQuery='(prefers-reduced-motion: reduce)';
const reducedSnapshot=()=>typeof window!=='undefined'&&window.matchMedia(reducedQuery).matches;
const subscribeReduced=(update:()=>void)=>{
 const media=window.matchMedia(reducedQuery);
 media.addEventListener('change',update);
 return ()=>media.removeEventListener('change',update);
};
/** Asset-free production fallback is exact original SVG crop. All visible
 * frames share the same outer SVG so the existing cue-driven Web Animations
 * motion/brightness on that element are never detached or restarted. */
export function HeroActionSprite({portrait,direction,cue,point,hp=1,motion=false,catalog}:{portrait:string;direction:number;cue?:BattleCue|null;point?:(p:BattlePoint)=>XY;hp?:number;motion?:boolean;catalog?:HeroActionCatalog}){
 const standing=assetUrl('sprites/frontier-quarter/'+portrait+'.webp');
 const entries=useMemo(()=>HERO_ACTIONS.flatMap(action=>{const atlas=registeredHeroAction(portrait,action,catalog);return atlas?[{action,atlas}]:[]}),[portrait,catalog]);
 const [ready,setReady]=useState<ReadonlySet<string>>(()=>new Set());
 useEffect(()=>{
  let alive=true;setReady(new Set());
  for(const {atlas} of entries){
   const image=new Image();
   image.onload=()=>{
    if(alive&&image.naturalWidth===atlas.cell*atlas.frames.length&&image.naturalHeight===atlas.cell*4)
      setReady(prev=>new Set([...prev,atlas.file]));
   };
   image.src=assetUrl(atlas.file);
  }
  return ()=>{alive=false;};
 },[entries]);
 const [clock,setClock]=useState<{cue:BattleCue;elapsed:number}|null>(null);
 // Read the current OS preference on each new cue, including before the
 // browser has delivered its asynchronous matchMedia change notification.
 const reduced=useSyncExternalStore(subscribeReduced,reducedSnapshot,()=>false);
 const begun=useRef<{cue:BattleCue;at:number}|null>(null);
 // Keep clock start even when artwork is unavailable or motion is toggled.
 useLayoutEffect(()=>{begun.current=cue?{cue,at:performance.now()}:null;},[cue]);
 useEffect(()=>{
  if(!cue||!motion||reduced||!entries.length)return;
  let frame=0;const run=()=>{
   const elapsed=Math.min(cue.duration,performance.now()-(begun.current?.at??performance.now()));
   setClock({cue,elapsed});if(elapsed<cue.duration)frame=requestAnimationFrame(run);
  };
  run();return()=>cancelAnimationFrame(frame);
 },[cue,entries,motion,reduced]);
 const elapsed=clock&&clock.cue===cue?clock.elapsed:0;
 const plan=cue&&point&&entries.length?heroActionPlan(cue,direction,point,hp):[];
 const clip=motion&&!reduced?activeHeroAction(plan,elapsed):undefined;
 const atlas=clip&&entries.find(e=>e.action===clip.action)?.atlas;
 const frame=atlas&&clip&&ready.has(atlas.file)?heroActionFrame(atlas,clip,elapsed):undefined;
 return <svg className="sa-portrait sa-quarter-hero" viewBox={frame?'0 0 256 256':`${direction%2*256} ${Math.floor(direction/2)*256} 256 256`} aria-hidden="true" overflow="hidden"
  data-hero-action={frame?clip?.action:undefined} data-hero-action-row={frame?.row} data-hero-action-frame={frame?.col}>
  {frame&&atlas?<svg x={frame.x} y={frame.y} width={256} height={256} viewBox={`${frame.col*frame.cell} ${frame.row*frame.cell} ${frame.cell} ${frame.cell}`} overflow="hidden">
    <image href={assetUrl(atlas.file)} width={frame.width} height={frame.height} onError={()=>setReady(prev=>{const next=new Set(prev);next.delete(atlas.file);return next;})}/>
  </svg>:<image href={standing} width={512} height={512}/>}
 </svg>;
}
