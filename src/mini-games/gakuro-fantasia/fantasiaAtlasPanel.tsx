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
const regions={village:['村','Village'],field:['草原','Meadow'],woods:['森','Woods'],ridge:['尾根','Ridge'],ruin:['遺跡','Ruins'],marsh:['潮鳴り湿原','Salt Marsh'],cavern:['潮光の洞窟','Tide Cavern'],home:['風待ちの家','Windward Home']};
const markerNames:Record<string,string>={start:'Trailhead',inn:'Inn Entrance',training:'Training Yard',west:'Forest Bend',north:'Ridge Fork',gate:'Ruin Entrance',pass:'Pass Waystone',forest:'Deep Woods',summit:'North Lookout'};
export function FantasiaAtlasPanel({state,snapshot,onChange,onTravel,busy,lang}:{
 state:AtlasState;snapshot:FantasiaSnapshot;onChange:(state:AtlasState)=>void;
 onTravel:(p:FantasiaPosition)=>void;busy:boolean;lang?:string;
}){
 const [error,setError]=useState('');
 const en=lang==='ENGLISH';
 const t=(ja:string,eng:string)=>en?eng:ja;
 const markerLabel=(m:{id:string;name:string})=>en?(markerNames[m.id]??m.id):m.name;
 if(snapshot.location==='marsh')return <p>{t('湿原では「地域図」を使ってください。','Use the regional map while in the marsh.')}</p>;
 const p=snapshot.position,w=state.waypoint,b=atlasBearing(state,p);
 const known=ATLAS_MARKERS.filter(m=>state.discovered.includes(m.id));
 return <section aria-label={t('旅の地図','Travel map')} style={{color:'#fff3d1',background:'#132b31',padding:12,borderRadius:12}}>
  <strong>{regions[fantasiaLocation(p.x,p.z)][en?1:0]}　X {Math.round(p.x)} / Z {Math.round(p.z)}</strong>
  <div>{t('発見','Discovered')} {known.length} / {ATLAS_MARKERS.length} · {t('地図を押して目印を置く','Select the map to set a waypoint')}</div>
  <svg role="img" aria-label={t('北が上、白い矢印が現在地','North is up. The white arrow shows your location.')} viewBox={[-E,-E,2*E,2*E].join(' ')}
   style={{display:'block',width:'100%',maxHeight:'44dvh',cursor:'crosshair'}}
   onClick={e=>{
    const matrix=e.currentTarget.getScreenCTM();
    if(!matrix)return;
    const {x,y}=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());
    if(Math.max(Math.abs(x),Math.abs(y))>E)return;
    const next=createAtlas({...state,waypoint:{x,z:y}});
    if(!next.waypoint){setError(t('ここには立てません。少しずらしてください。','That point is not walkable. Choose a point nearby.'));return;}
    setError('');onChange(next);
   }}>
   <rect x={-E} y={-E} width={2*E} height={2*E} fill="#214149" stroke="#9a926c"/>
   {chartLand.map(({d,fill})=><path key={fill} d={d} fill={fill} shapeRendering="crispEdges"/>)}
   <text x={-82} y={-77} fontSize="7" fill="#fff3d1">{t('↑ 北','↑ N')}</text>
   {FANTASIA_ROADS.map((road,i)=><polyline key={i} points={road.map(v=>v.join(',')).join(' ')} fill="none" stroke="#c2b793" strokeWidth="1.6"/>)}
   {known.map(m=><g key={m.id}><circle cx={m.x} cy={m.z} r="2" fill="#ffcf70"/>
    <text x={m.x+(m.x>0?4:-4)} textAnchor={m.x>0?'start':'end'} y={m.z+1.4} fontSize="4.3" fill="#fff3d1">{markerLabel(m)}</text></g>)}
   {w&&<><line x1={p.x} y1={p.z} x2={w.x} y2={w.z} stroke="#63efdf" strokeDasharray="2 2"/><circle cx={w.x} cy={w.z} r="3" stroke="#63efdf" fill="none"/></>}
   <path transform={'translate('+p.x+' '+p.z+') rotate('+p.yaw*180/Math.PI+')'} d="M0 -4 L3 3 L0 2 L-3 3 Z" fill="white" stroke="#11242a" strokeWidth=".5"/>
  </svg>
  <div role="status">{error}{b&&<>{t('目印：','Waypoint: ')}{regions[b.region][en?1:0]} · {t('あと','Distance')} {Math.ceil(b.distance)} <button type="button" onClick={()=>{setError('');onChange({...state,waypoint:null});}}>{t('消す','Clear')}</button></>}</div>
  <div>{t('訪れた場所に移動','Travel to discovered locations')}</div>
  <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>{known.map(m=>{
   const target=atlasTravel(state,m.id,snapshot,busy);
   return <button type="button" key={m.id} disabled={!target} onClick={()=>{if(target)onTravel(target);}}>{markerLabel(m)}</button>;
  })}</div>
 </section>;
}
