import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {World} from '../engine';
import {bodyClear} from '../voxel';
import {activeEarthChunks,type EarthChunks} from './atlasRuntime';
import {earthChunkAt,earthGeo} from './atlas';
import {earthRoadCell} from './roadConnectivity';
import {MISSING_HEIGHT} from './rasterAtlas';
import {earthTrafficRoads,earthTrafficSide,type TrafficRoad} from './earthRoadTrafficSource';
import {EARTH_TRAFFIC_BUDGET,makeTrafficLanes,TrafficSimulation,trafficPose,type TrafficSurface,type TrafficPoint,type TrafficVehicle,type TrafficCar} from './earthRoadTrafficLogic';

const colors=['#c94636','#e1ebee','#395e85','#e6bd43','#498a73','#383b43'];
const shape=(width:number,height:number,depth:number)=>new T.BoxGeometry(width,height,depth);
const SIM_STEP=.075,APPEAR=.65,DISAPPEAR=.5;
const range=(p:TrafficRoad,x:number,z:number)=>{
 const dx=p.b.x-p.a.x,dz=p.b.z-p.a.z,t=Math.max(0,Math.min(1,((x-p.a.x)*dx+(z-p.a.z)*dz)/(dx*dx+dz*dz)));
 return Math.hypot(p.a.x+t*dx-x,p.a.z+t*dz-z);
};
function nearbyRoads(chunks:EarthChunks,x:number,z:number){
 const {cx,cz}=earthChunkAt(x,z),list=new Map<string,TrafficRoad>();
 for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){
  const c=chunks.get(cx+a,cz+b);if(!c)continue;
  for(const r of earthTrafficRoads(c))if(!list.has(r.key))list.set(r.key,r);
 }
 return [...list.values()].map(r=>({r,d:range(r,x,z)})).filter(v=>v.d<57).sort((a,b)=>a.d-b.d||a.r.key.localeCompare(b.r.key)).slice(0,110).map(v=>v.r);
}
const coeff=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));

/** Sample the exact generated drivable deck at centre and wheelbase envelope.
 * Suppress cars on discontinuities, rail/road crossings, player edits, and
 * water rather than inventing a connection or crossing gate phase. */
export function earthTrafficGround(w:World,chunks:EarthChunks):TrafficSurface{
 const column=(x:number,z:number)=>chunks.column(x,z);
 return (p,lane,vehicle)=>{
  const deck=(x:number,z:number,y?:number)=>{
   x=Math.floor(x);z=Math.floor(z);
   const col=column(x,z);
   if(!col||col.chunk.track[col.index])return;
   const lower=col.chunk.roadBelow?.[col.index];
   const preferred=y??(!lane.elevated&&lower!==undefined&&lower!==MISSING_HEIGHT?lower:undefined);
   return earthRoadCell(x,z,column,preferred);
  };
  const middle=deck(p.x,p.z);
  if(!middle)return;
  const halfL=vehicle.length*.501,halfW=vehicle.width*.525;
  const samples:{y:number;along:number}[]=[];
  for(const [lateral,along] of [
   [0,0],[-halfW,-halfL],[halfW,-halfL],[-halfW,halfL],[halfW,halfL],
   [halfW,0],[-halfW,0],[0,-halfL],[0,halfL],
   [-halfW,-halfL*.62],[halfW,-halfL*.62],[-halfW,halfL*.62],[halfW,halfL*.62]
  ]){
   const x=p.x+p.dx*along+p.dz*lateral,z=p.z+p.dz*along-p.dx*lateral,d=deck(x,z,middle.y);
   if(!d||Math.abs(d.y-middle.y)>1||!bodyClear(w,d.x,d.z,d.y,d.y+vehicle.height+.6))return;
   samples.push({y:d.y,along});
  }
  const front=(samples[3].y+samples[4].y+samples[8].y)/3;
  const rear=(samples[1].y+samples[2].y+samples[7].y)/3;
  const dy=coeff((front-rear)/(halfL*2),-.23,.23);
  // Float above the highest residual of the deck envelope, not the centre
  // cell alone. A voxel ledge that would require hopping rather than rolling
  // becomes a no-traffic boundary.
  const y=Math.max(...samples.map(s=>s.y-s.along*dy));
  if(y-middle.y>.64||samples.some(s=>y+s.along*dy-s.y>.76))return;
  const pitch=Math.asin(dy);
  return {y:y+.035,pitch};
 };
}

type Visual={root:T.Group;body:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;fade:T.MeshStandardMaterial;alpha:number;retiring:boolean;vehicle:string;drawS:number;car?:TrafficCar};
/** Render-only traffic deliberately does not change player physics or online data. */
export class EarthRoadTraffic{
 private readonly group=new T.Group();
 private readonly simulation=new TrafficSimulation();
 private readonly live=new Map<number,Visual>();
 private readonly geometry=new Map<string,T.BufferGeometry>();
 private readonly material=new T.MeshStandardMaterial({vertexColors:true,roughness:.69});
 private chunks?:EarthChunks;
 private area='';
 private revision=-1;
 private step=0;
 private scan=0;
 private side?:string;
 constructor(scene:T.Object3D){this.group.name='earth-road-npc-traffic';scene.add(this.group);}
 private car(vehicle:TrafficVehicle,color:number){
  const {width:w,length:l,height:h,id}=vehicle,root=new T.Group();root.name='earth-traffic-'+id;
  const key=id+':'+color;
  let geometry=this.geometry.get(key);
  if(!geometry){
  const raw:T.BufferGeometry[]=[];
  const paint=(g:T.BufferGeometry,hex:string)=>{
   g.deleteAttribute('uv');const t=g.index?g.toNonIndexed():g;if(t!==g)g.dispose();
   const c=new T.Color(hex),n=t.attributes.position.count,a=new Float32Array(n*3);
   for(let i=0;i<n;i++)c.toArray(a,i*3);
   t.setAttribute('color',new T.BufferAttribute(a,3));raw.push(t);
  };
  const big=id==='lorry',van=id==='van',suv=id==='suv',lower=big?.7:suv?.63:van?.58:.56;
  const body=colors[color],trim='#28323a',glass='#48707f',rubber='#212425',metal='#91a2a7';
  const box=(c:string,wx:number,hy:number,dz:number,x:number,y:number,z:number)=>paint(shape(wx,hy,dz).translate(x,y,z),c);
  box(trim,w*.9,lower*.32,l*.91,0,lower*.67,0);
  box(body,w,lower*.77,l,0,lower*1.36,0);
  if(big){
   box(body,w*.97,h-lower*1.55,l*.29,0,lower*1.55+(h-lower*1.55)*.5,-l*.33);
   box(glass,w*.87,.36,.018,0,h-.37,-l*.475);
   box('#c4ced1',w*.96,h*.63,l*.60,0,h*.66,l*.17);
   box('#778a91',w*.91,h*.55,.02,0,h*.65,l*.472);
  }else{
   const cabin=van?.73:suv?.65:.52,start=van?-.145:.08,roofHeight=h-lower*1.7;
   box(glass,w*.84,roofHeight,l*cabin,0,lower*1.7+roofHeight*.49,l*start);
   box(body,w*.89,.08,l*(cabin-.04),0,h-.04,l*start+.024);
   for(const x of [-1,1])box(trim,.018,roofHeight*.88,.07,x*w*.421,lower*1.7+roofHeight*.48,l*start+.075);
  }
  for(const side of [-1,1]){
   for(const axle of [-1,1]){
    const r=big?.365:.30;
    paint(new T.CylinderGeometry(r,r,.23,10).rotateZ(Math.PI/2).translate(side*w*.43,r,axle*l*.31),rubber);
    box(metal,.023,.19,.19,side*(w*.43+.123),big?.365:.30,axle*l*.31);
   }
   box('#f4e6bd',w*.2,.081,.021,side*w*.31,lower*1.47,-l*.5);
   box('#dc342d',w*.18,.081,.021,side*w*.31,lower*1.42,l*.5);
  }
   geometry=mergeGeometries(raw)??new T.BufferGeometry();
   for(const g of raw)g.dispose();
   geometry.computeBoundingSphere();this.geometry.set(key,geometry);
  }
  const fade=this.material.clone();fade.transparent=true;fade.depthWrite=false;fade.opacity=0;
  const body=new T.Mesh(geometry,fade);body.name='traffic-body';root.add(body);
  this.group.add(root);
  root.rotation.order='YXZ';
  return {root,body,fade,alpha:0,retiring:false,vehicle:id,drawS:0};
 }
 private remove(id:number,visual:Visual){
  visual.root.removeFromParent();visual.fade.dispose();this.live.delete(id);
 }
 private clear(){
  this.simulation.reset();
  for(const [id,visual] of this.live)this.remove(id,visual);
  this.group.clear();
  this.area='';this.revision=-1;this.step=0;this.scan=0;
 }
 update(w:World,focus:TrafficPoint,dt:number,lowQuality=false){
  const chunks=activeEarthChunks(w),only=w.hostId&&w.players[w.hostId];
  const location=w.earthProject&&earthGeo(w.earthProject,focus),side=location&&earthTrafficSide(location);
  if(!chunks||!side||w.dimensionId||!w.started||w.ended||w.gameMode!=='COOP'||Object.keys(w.players).length!==1||!only||only.spectator||only.life?.indoors||only.realm||w.codeLabClassroom){
   if(this.chunks||this.live.size)this.clear();
   this.chunks=undefined;this.side=undefined;
   return {count:0,types:'',side:undefined};
  }
  if(this.chunks!==chunks){this.clear();this.chunks=chunks;}
  this.side=side;
  dt=coeff(dt,0,.1);
  this.scan-=dt;
  const {cx,cz}=earthChunkAt(focus.x,focus.z),area=cx+','+cz;
  if(this.area!==area||this.scan<=0&&this.revision!==chunks.revision){
   this.simulation.setLanes(makeTrafficLanes(nearbyRoads(chunks,focus.x,focus.z)));
   this.scan=.45;this.revision=chunks.revision;this.area=area;
  }
  this.step+=dt;
  const ground=earthTrafficGround(w,chunks);
  const limit=lowQuality?EARTH_TRAFFIC_BUDGET.low:EARTH_TRAFFIC_BUDGET.standard;
  if(this.step>=SIM_STEP){
   const mounted=w.roadVehicle?.riderId===only.id?w.roadVehicle:undefined;
   const blocker=mounted??{x:only.position3D?.x??only.x+.5,z:only.position3D?.z??only.y+.5,y:only.position3D?.y??focus.y};
   while(this.simulation.cars.length>limit)this.simulation.cars.pop();
   while(this.step>=SIM_STEP){
    this.simulation.update(SIM_STEP,focus,ground,limit,blocker);
    this.step-=SIM_STEP;
   }
   const seen=new Set<number>();
   for(const c of this.simulation.cars){
    const pose=trafficPose(c,ground);if(!pose)continue;
    seen.add(c.id);
    let visual=this.live.get(c.id);
    if(!visual){visual=this.car(c.vehicle,c.color);visual.drawS=c.s;this.live.set(c.id,visual);}
    visual.car=c;visual.retiring=false;
   }
   for(const [id,model] of this.live)if(!seen.has(id))model.retiring=true;
  }
  const mix=1-Math.exp(-16*dt);
  for(const [id,visual] of this.live){
   const {root,car}=visual;
   visual.alpha=coeff(visual.alpha+(visual.retiring?-dt/DISAPPEAR:dt/APPEAR),0,1);
   if(visual.retiring&&visual.alpha<=0){this.remove(id,visual);continue;}
   visual.fade.opacity=visual.alpha*visual.alpha*(3-2*visual.alpha);
   visual.body.material=visual.alpha===1?this.material:visual.fade;
   if(!car)continue;
   const drawS=visual.drawS+(car.s-visual.drawS)*mix;
   // Fit height and tilt in the frame's actual longitudinal position. An xyz
   // lerp across two steps would delay the rise and sink the front into paving.
   const pose=trafficPose({...car,s:drawS},ground);
   if(!pose){this.remove(id,visual);continue;}
   visual.drawS=drawS;
   root.position.set(pose.x,pose.y,pose.z);
   root.rotation.set(pose.pitch,Math.atan2(-pose.dx,-pose.dz),0);
  }
  const active=[...this.live.values()].filter(v=>!v.retiring);
  return {count:active.length,types:[...new Set(active.map(v=>v.vehicle))].join(','),side:this.side};
 }
 dispose(){
  this.clear();this.chunks=undefined;this.group.removeFromParent();
  this.geometry.forEach(g=>g.dispose());this.geometry.clear();this.material.dispose();
 }
}
