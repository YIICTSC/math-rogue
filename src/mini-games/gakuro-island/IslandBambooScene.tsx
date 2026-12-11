import type {IslandReward} from './islandActionFeedback';
import {IslandRewardBubble,IslandSvgReward} from './IslandRewardBubble';
import {useEffect,useMemo,useRef,useState} from 'react';
import type {IslandPoint} from './engine';
import type {BambooMap} from './islandBambooExpedition';
import type {BambooSceneView} from './islandBambooScene3d';
import './islandBambooScene.css';

type Props={reward?:IslandReward;map:BambooMap;position:IslandPoint;gathered:ReadonlySet<string>;lowQuality:boolean;label:string};
const paints={sea:'#61b5c3',grass:'#91bc78',sand:'#edc898',walkway:'#b98960'};
export function IslandBambooScene({map,position,gathered,lowQuality,label,reward}:Props){
 const host=useRef<HTMLDivElement>(null),draw=useRef<BambooSceneView|null>(null);
 const rewardPosition=useRef<HTMLDivElement>(null);
 const [readyKey,setReadyKey]=useState<string|null>(null);
 const mapKey=JSON.stringify(map);
 const geometry=useRef(map);geometry.current=map;
 const ready=readyKey===mapKey;
 const visual=useRef({position,gathered});visual.current={position,gathered};
 useEffect(()=>{
  const el=host.current;setReadyKey(null);
  if(lowQuality||!el)return;
  const lifetime=new AbortController();
  const fallback=()=>{if(lifetime.signal.aborted)return;draw.current?.dispose();draw.current=null;setReadyKey(null);};
  void import('./islandBambooScene3d').then(async ({createBambooScene})=>{
   if(lifetime.signal.aborted)return;
   const scene=await createBambooScene(el,geometry.current,fallback,lifetime.signal,()=>rewardPosition.current);
   if(lifetime.signal.aborted){scene.dispose();return;}
   draw.current=scene;scene.update(visual.current);setReadyKey(mapKey);
  }).catch(fallback);
  return()=>{lifetime.abort();draw.current?.dispose();draw.current=null;};
 },[mapKey,lowQuality]);
 useEffect(()=>{draw.current?.update({position,gathered});},[position,gathered,reward]);
 const tiles=useMemo(()=>map.tiles.map((tile,i)=><rect key={i} x={i%map.width-.5} y={Math.floor(i/map.width)-.5} width={1.002} height={1.002} fill={paints[tile]} />),[map]);
 const boatX=map.dock.x+.20,boatZ=Math.min(map.height-1,map.dock.z+.72);
 return <div className="island-bamboo-visual" role="img" aria-label={label} data-bamboo-renderer={!lowQuality&&ready?'webgl':'2d'}>
  <svg viewBox={`-.5 -.5 ${map.width} ${map.height}`} aria-hidden="true" className="island-bamboo-map-view" data-visible={lowQuality||!ready}>
   {tiles}
   <g transform={`translate(${boatX} ${boatZ})`}><path d="m-.39 -.20 h.50 q.19 0 .32 .2 q-.13 .20 -.32 .20 h-.50 q-.10 -.20 0 -.40z" fill="#2f7781" stroke="#255966" strokeWidth=".05"/><rect x="-.16" y="-.14" width=".31" height=".27" rx=".04" fill="#f4d482"/></g>
   {map.harvests.map(site=><g key={site.id} transform={`translate(${site.at.x} ${site.at.z})`} data-bamboo-site={site.id} data-gathered={gathered.has(site.id)}>
    {gathered.has(site.id)?<><circle r=".27" fill="#eac995" stroke="#795f43" strokeWidth=".045"/><path d="M-.15 .01l.09 .10 .22-.22" stroke="#554b36" strokeWidth=".065" fill="none" strokeLinecap="round" strokeLinejoin="round"/></>:
     <><circle r=".32" fill="#d2e69d" stroke="#487c51" strokeWidth=".055"/><path d="M-.15 .18v-.25m.14 .27v-.42m.15 .40v-.34m-.29 .17h.10m-.01-.13h.11m.03 .17h.10" fill="none" stroke="#356144" strokeWidth=".066" strokeLinecap="round"/></>}
   </g>)}
   <g transform={`translate(${position.x} ${position.z})`}><circle r=".34" fill="#fff7dc" stroke="#165870" strokeWidth=".07"/><circle r=".19" fill="#287e93"/></g>
   {(lowQuality||!ready)&&reward&&<IslandSvgReward reward={reward} x={position.x} y={Math.max(.35,position.z-.43)} scale={.035}/>}
  </svg>
  {!lowQuality&&ready&&reward&&<div className="gi-reward-anchor" key={reward.id} ref={rewardPosition}><IslandRewardBubble reward={reward}/></div>}
  <div ref={host} className="island-bamboo-canvas" aria-hidden="true" data-visible={!lowQuality&&ready}/>
 </div>;
}
