import {useState} from 'react';
import {FANTASIA_EXTENT as E,FANTASIA_ROADS,fantasiaLocation,terrainHeight} from './fantasiaEngine';
import type {FantasiaPosition,FantasiaSnapshot} from './fantasiaEngine';
import {ATLAS_MARKERS,atlasBearing,atlasTravel,createAtlas} from './fantasiaAtlas';
import type {AtlasState} from './fantasiaAtlas';

// Paint the same terrain the player walks on, not a decorative map image.
const chartLand=(()=>{
 const shades=['#273b36','#33463a','#405041','#515b48','#626452','#777260','#8b826e','#a79a83'];
 const paths=shades.map(()=>''), step=2*E/44;
 for(let row=0;row<44;row++)for(let col=0;col<44;col++){
  const x=-E+col*step,z=-E+row*step;
  const h=terrainHeight(x+step/2,z+step/2);
  const band=Math.max(0,Math.min(shades.length-1,Math.floor((h+1)/4)));
  paths[band]+='M'+x+' '+z+'h'+step+'v'+step+'h-'+step+'z';
 }
 return paths.map((d,i)=>({d,fill:shades[i]}));
})();
const regions={village:'村',field:'草原',woods:'森',ridge:'尾根',ruin:'遺跡',marsh:'潮鳴り湿原',cavern:'潮光の洞窟',home:'風待ちの家'};
export function FantasiaAtlasPanel({state,snapshot,onChange,onTravel,busy}:{
 state:AtlasState;snapshot:FantasiaSnapshot;onChange:(state:AtlasState)=>void;
 onTravel:(p:FantasiaPosition)=>void;busy:boolean;
}){
 const [error,setError]=useState('');
 if(snapshot.location==='marsh')return <p>湿原では「地域図」を使ってください。</p>;
 const p=snapshot.position,w=state.waypoint,b=atlasBearing(state,p);
 const known=ATLAS_MARKERS.filter(m=>state.discovered.includes(m.id));
 return <section aria-label="旅の地図" style={{color:'#fff3d1',background:'#132b31',padding:12,borderRadius:12}}>
  <strong>{regions[fantasiaLocation(p.x,p.z)]}　X {Math.round(p.x)} / Z {Math.round(p.z)}</strong>
  <div>発見 {known.length} / {ATLAS_MARKERS.length}　地図を押して目印を置く</div>
  <svg role="img" aria-label="北が上、白い矢印が現在地" viewBox={[-E,-E,2*E,2*E].join(' ')}
   style={{display:'block',width:'100%',maxHeight:'44dvh',cursor:'crosshair'}}
   onClick={e=>{
    const matrix=e.currentTarget.getScreenCTM();
    if(!matrix)return;
    const {x,y}=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());
    if(Math.max(Math.abs(x),Math.abs(y))>E)return;
    const next=createAtlas({...state,waypoint:{x,z:y}});
    if(!next.waypoint){setError('ここには立てません。少しずらしてください。');return;}
    setError('');onChange(next);
   }}>
   <rect x={-E} y={-E} width={2*E} height={2*E} fill="#214149" stroke="#9a926c"/>
   {chartLand.map(({d,fill})=><path key={fill} d={d} fill={fill} shapeRendering="crispEdges"/>)}
   <text x={-82} y={-77} fontSize="7" fill="#fff3d1">↑ 北</text>
   {FANTASIA_ROADS.map((road,i)=><polyline key={i} points={road.map(v=>v.join(',')).join(' ')} fill="none" stroke="#c2b793" strokeWidth="1.6"/>)}
   {known.map(m=><g key={m.id}><circle cx={m.x} cy={m.z} r="2" fill="#ffcf70"/>
    <text x={m.x+(m.x>0?4:-4)} textAnchor={m.x>0?'start':'end'} y={m.z+1.4} fontSize="4.3" fill="#fff3d1">{m.name}</text></g>)}
   {w&&<><line x1={p.x} y1={p.z} x2={w.x} y2={w.z} stroke="#63efdf" strokeDasharray="2 2"/><circle cx={w.x} cy={w.z} r="3" stroke="#63efdf" fill="none"/></>}
   <path transform={'translate('+p.x+' '+p.z+') rotate('+p.yaw*180/Math.PI+')'} d="M0 -4 L3 3 L0 2 L-3 3 Z" fill="white" stroke="#11242a" strokeWidth=".5"/>
  </svg>
  <div role="status">{error}{b&&<>目印：{regions[b.region]}　あと {Math.ceil(b.distance)} <button type="button" onClick={()=>{setError('');onChange({...state,waypoint:null});}}>消す</button></>}</div>
  <div>訪れた場所に移動</div>
  <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>{known.map(m=>{
   const target=atlasTravel(state,m.id,snapshot,busy);
   return <button type="button" key={m.id} disabled={!target} onClick={()=>{if(target)onTravel(target);}}>{m.name}</button>;
  })}</div>
 </section>;
}
