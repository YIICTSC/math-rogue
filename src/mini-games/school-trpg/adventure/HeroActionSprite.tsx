import React,{useEffect,useLayoutEffect,useMemo,useRef,useState,useSyncExternalStore} from 'react';
import {assetUrl} from '../../../utils/assetPaths';
import type {BattleCue,BattlePoint} from './battleFeedback';
import {HERO_ACTIONS,registeredHeroAction,heroActionDirectionAvailable,heroActionPlan,activeHeroAction,heroActionFrame,type HeroActionAtlas,type HeroActionCatalog} from './heroActionArt';

type XY={x:number;y:number};
const reducedQuery='(prefers-reduced-motion: reduce)';
const atlasKey=(atlas:HeroActionAtlas)=>[atlas.file,atlas.sha256,atlas.cell,atlas.frames.length].join(':');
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
 // Consult the live system preference before scheduling any image request.
 const reduced=useSyncExternalStore(subscribeReduced,reducedSnapshot,()=>false);
 const enabled=motion&&!reduced;
 const loaded=useRef(new Set<string>());
 const [ready,setReady]=useState<ReadonlySet<string>>(()=>new Set());
 useEffect(()=>{
  // Retain only validated keys of the current selected portrait/catalog.
  // No decoded HTMLImageElement is retained beyond its in-flight request.
  const keys=new Set(entries.map(({atlas})=>atlasKey(atlas)));
  for(const key of loaded.current)if(!keys.has(key))loaded.current.delete(key);
  setReady(prev=>{const next=new Set([...prev].filter(key=>keys.has(key)));return next.size===prev.size?prev:next;});
  // A disabled cold battle should use only the ordinary standing atlas.
  // An OS change can occur between commit and this passive effect.
  if(!enabled||reducedSnapshot())return;
  let alive=true;
  const pending=new Set<HTMLImageElement>();
  const release=(image:HTMLImageElement)=>{pending.delete(image);image.onload=null;image.onerror=null;};
  for(const {atlas} of entries){
   const key=atlasKey(atlas);
   if(loaded.current.has(key))continue;
   const image=new Image();pending.add(image);
   image.onload=()=>{
    release(image);
    if(!alive||reducedSnapshot()||image.naturalWidth!==atlas.cell*atlas.frames.length||image.naturalHeight!==atlas.cell*4)return;
    loaded.current.add(key);
    setReady(prev=>prev.has(key)?prev:new Set([...prev,key]));
   };
   image.onerror=()=>release(image);
   image.src=assetUrl(atlas.file);
  }
  // In-flight requests may already have been sent while enabled, but their
  // completion must not publish a stale atlas after disable/portrait change.
  return ()=>{alive=false;for(const image of pending)release(image);};
 },[entries,enabled]);
 const [clock,setClock]=useState<{cue:BattleCue;elapsed:number}|null>(null);
 const begun=useRef<{cue:BattleCue;at:number}|null>(null);
 // Keep clock start even when artwork is unavailable or motion is toggled.
 useLayoutEffect(()=>{begun.current=cue?{cue,at:performance.now()}:null;},[cue]);
 // Re-enabling an existing cue resumes its actual elapsed time, never the
 // old frozen frame (including a cue whose animation window has expired).
 useLayoutEffect(()=>{
  if(cue&&enabled)setClock({cue,elapsed:Math.min(cue.duration,performance.now()-(begun.current?.at??performance.now()))});
 },[cue,enabled]);
 useEffect(()=>{
  if(!cue||!enabled||!entries.length)return;
  let frame=0;const run=()=>{
   const elapsed=Math.min(cue.duration,performance.now()-(begun.current?.at??performance.now()));
   setClock({cue,elapsed});if(elapsed<cue.duration)frame=requestAnimationFrame(run);
  };
  run();return()=>cancelAnimationFrame(frame);
 },[cue,entries,enabled]);
 const elapsed=clock&&clock.cue===cue?clock.elapsed:0;
 const plan=enabled&&cue&&point&&entries.length?heroActionPlan(cue,direction,point,hp):[];
 const clip=enabled?activeHeroAction(plan,elapsed):undefined;
 const atlas=clip&&entries.find(e=>e.action===clip.action)?.atlas;
 const held=Boolean(atlas&&clip&&!heroActionDirectionAvailable(atlas,clip.facing));
 const frame=atlas&&clip&&!held&&ready.has(atlasKey(atlas))?heroActionFrame(atlas,clip,elapsed):undefined;
 // A known rejected direction retains the correct facing via the original
 // standing atlas. Unregistered/404/disabled art keeps the prior fallback.
 const standingDirection=held&&clip?clip.facing:direction;
 return <svg className="sa-portrait sa-quarter-hero" viewBox={frame?'0 0 256 256':`${standingDirection%2*256} ${Math.floor(standingDirection/2)*256} 256 256`} aria-hidden="true" overflow="hidden"
  data-hero-action={frame?clip?.action:undefined} data-hero-action-row={frame?.row} data-hero-action-frame={frame?.col}>
  {frame&&atlas?<svg x={frame.x} y={frame.y} width={256} height={256} viewBox={`${frame.col*frame.cell} ${frame.row*frame.cell} ${frame.cell} ${frame.cell}`} overflow="hidden">
    <image href={assetUrl(atlas.file)} width={frame.width} height={frame.height} onError={()=>{const key=atlasKey(atlas);loaded.current.delete(key);setReady(prev=>{const next=new Set(prev);next.delete(key);return next;});}}/>
  </svg>:<image href={standing} width={512} height={512}/>}
 </svg>;
}
