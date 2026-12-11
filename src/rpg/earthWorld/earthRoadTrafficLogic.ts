import type {TrafficRoad} from './earthRoadTrafficSource';
import {trafficPointKey} from './earthRoadTrafficSource';

type Point={x:number;z:number};
export type TrafficPoint=Point&{y:number};
type Edge={a:Point;b:Point;dx:number;dz:number;length:number;road:TrafficRoad;start:string;end:string;key:string};
type Section={edge:Edge;from:number;to:number;length:number};
export type TrafficLane={key:string;sections:Section[];length:number;speed:number;large:boolean;elevated:boolean};
export const TRAFFIC_VEHICLES=[
 {id:'compact',length:3.55,width:1.54,height:1.52,speed:1},
 {id:'sedan',length:4.53,width:1.78,height:1.43,speed:1},
 {id:'suv',length:4.48,width:1.84,height:1.73,speed:.93},
 {id:'van',length:4.46,width:1.8,height:1.98,speed:.86},
 {id:'lorry',length:5.8,width:2.05,height:2.52,speed:.79},
] as const;
export type TrafficVehicle=typeof TRAFFIC_VEHICLES[number];
const cross=(a:Point,b:Point)=>a.x*b.z-a.z*b.x;
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
const hash=(s:string)=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
const near=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z);
export const EARTH_TRAFFIC_BUDGET={standard:5,low:3} as const;
const ENTRY_DISTANCE=24, ENTRY_FAR=53, EXIT_DISTANCE=68, STEP_GAP=1.8;
const cruise=(lane:TrafficLane,vehicle:TrafficVehicle,id:number)=>lane.speed*vehicle.speed*(.88+(hash(lane.key+':cruise:'+id)%13)*.01);
const bucket=(point:Point)=>trafficPointKey(point);
const vec=(a:Point,b:Point):Point=>({x:b.x-a.x,z:b.z-a.z});

function crossing(a:Edge,b:TrafficRoad){
 if(a.road.key===b.key||a.road.elevated!==b.elevated)return;
 const u={x:a.dx,z:a.dz},v=vec(b.a,b.b),d=cross(u,v);
 const length=Math.hypot(v.x,v.z);
 if(Math.abs(d)<length*.45)return;
 const p=vec(a.a,b.a),t=cross(p,v)/d,s=cross(p,u)/d;
 return t>.25&&t<a.length-.25&&s>=-.005&&s<=1.005?t:undefined;
}

/** Track the readable local carriageways and stop before ambiguous junctions.
 * Never infer a turn, right-of-way, or signal phase from raster paint. */
export function makeTrafficLanes(input:readonly TrafficRoad[]):TrafficLane[]{
 const roads=[...new Map(input.slice(0,400).map(v=>[v.key,v])).values()];
 const edges:Edge[]=[],net=new Map<string,Set<string>>();
 for(const road of roads){
  for(const [a,b] of [[road.a,road.b],[road.b,road.a]]){
   const key=Number(road.elevated)+':'+bucket(a), links=net.get(key)??new Set<string>();
   links.add(bucket(b));net.set(key,links);
  }
  for(const dir of [1,-1]){
   if(road.direction&&dir!==road.direction)continue;
   const a=dir===1?road.a:road.b,b=dir===1?road.b:road.a,length=near(a,b);
   edges.push({a,b,length,road,dx:(b.x-a.x)/length,dz:(b.z-a.z)/length,key:road.key+':'+dir,
     start:Number(road.elevated)+':'+bucket(a),end:Number(road.elevated)+':'+bucket(b)});
  }
 }
 const from=new Map<string,Edge[]>();
 for(const a of edges){const next=from.get(a.start)??[];next.push(a);from.set(a.start,next);}
 const after=new Map<Edge,Edge>(),before=new Map<Edge,Edge>();
 for(const a of edges){
  if(net.get(a.end)?.size!==2)continue;
  const links=(from.get(a.end)??[]).filter(b=>a.road.key!==b.road.key&&a.dx*b.dx+a.dz*b.dz>.84&&
   (a.road.direction===0)===(b.road.direction===0)&&Math.abs(a.road.width-b.road.width)<1.4);
  if(links.length!==1||before.has(links[0]))continue;
  after.set(a,links[0]);before.set(links[0],a);
 }
 const visited=new Set<Edge>(),lanes:TrafficLane[]=[];
 const add=(chain:Section[],key:string)=>{
  const length=chain.reduce((n,s)=>n+s.length,0);
  if(length<16)return;
  lanes.push({sections:chain,length,key,speed:Math.min(...chain.map(s=>s.edge.road.speed)),
   large:chain.every(s=>s.edge.road.large),elevated:chain[0].edge.road.elevated});
 };
 for(const a of [...edges.filter(e=>!before.has(e)),...edges]){
  if(visited.has(a))continue;
  let current:Edge|undefined=a,parts:Section[]=[],index=0;
  while(current&&!visited.has(current)){
   const e:Edge=current;visited.add(e);
   const lo=before.has(e)?0:net.get(e.start)!.size>1?4.75:1;
   const hi=e.length-(after.has(e)?0:net.get(e.end)!.size>1?5:1);
   const stops=roads.flatMap(r=>{const t=crossing(e,r);return t!==undefined?[t]:[];}).sort((x,y)=>x-y);
   let at=lo;
   for(const stop of stops){
    if(stop+5<=at)continue;
    const to=Math.min(hi,stop-5);
    if(to>at)parts.push({edge:e,from:at,to,length:to-at});
    add(parts,a.key+'@'+index++);parts=[];at=Math.max(at,stop+5);
   }
   if(hi>at)parts.push({edge:e,from:at,to:hi,length:hi-at});
   current=after.get(e);
  }
  add(parts,a.key+'@'+index);
 }
 return lanes;
}
const laneOffset=(e:Edge)=>e.road.direction?clamp((e.road.width-5)*.22,0,.9):clamp(e.road.width*.24,1.23,1.75);
function offset(e:Edge,d:number):Point {
 const side=laneOffset(e);
 return {x:e.a.x+e.dx*d+e.dz*side,z:e.a.z+e.dz*d-e.dx*side};
}
export function trafficLanePoint(lane:TrafficLane,s:number){
 let at=clamp(s,0,lane.length),i=0;
 while(i+1<lane.sections.length&&at>lane.sections[i].length)at-=lane.sections[i++].length;
 const sec=lane.sections[i],e=sec.edge;
 let p=offset(e,at+sec.from),dx=e.dx,dz=e.dz;
 // Blend the miter against neighbouring tangents on gentle curves.
 const front=lane.sections[i+1],back=lane.sections[i-1];
 if(front&&sec.length-at<2){
  const a=(1-(sec.length-at)/2)*.5,q=offset(front.edge,front.from-(sec.length-at));
  p={x:p.x*(1-a)+q.x*a,z:p.z*(1-a)+q.z*a};dx=dx*(1-a)+front.edge.dx*a;dz=dz*(1-a)+front.edge.dz*a;
 }else if(back&&at<2){
  const a=(1-at/2)*.5,q=offset(back.edge,back.to+at);
  p={x:p.x*(1-a)+q.x*a,z:p.z*(1-a)+q.z*a};dx=dx*(1-a)+back.edge.dx*a;dz=dz*(1-a)+back.edge.dz*a;
 }
 const length=Math.hypot(dx,dz);
 return {...p,dx:dx/length,dz:dz/length};
}

export type TrafficCar={id:number;lane:TrafficLane;s:number;speed:number;vehicle:TrafficVehicle;color:number;wait:number};
export type TrafficSupport={y:number;pitch:number};
export type TrafficSurface=(pose:ReturnType<typeof trafficLanePoint>,lane:TrafficLane,vehicle:TrafficVehicle)=>number|TrafficSupport|undefined;
const height=(support:number|TrafficSupport)=>typeof support==='number'?support:support.y;
export const trafficPose=(c:TrafficCar,ground:TrafficSurface)=>{
 const p=trafficLanePoint(c.lane,c.s),support=ground(p,c.lane,c.vehicle);
 return support===undefined?undefined:{...p,y:height(support),pitch:typeof support==='number'?0:support.pitch};
};

export class TrafficSimulation {
 readonly cars:TrafficCar[]=[];
 private next=0;
 private spawnIn=.9;
 private probe=0;
 private lanes:TrafficLane[]=[];
 setLanes(next:TrafficLane[]){
  // Keep pre-existing lane geometry through harmless stream-halo updates. The
  // column sampler below still vetoes a car whose support actually unloads.
  this.lanes=next;
 }
 reset(){this.cars.length=0;this.lanes=[];this.next=0;this.probe=0;this.spawnIn=.9;}
 update(dt:number,focus:TrafficPoint,ground:TrafficSurface,limit:number,blocker?:TrafficPoint){
  dt=clamp(dt,0,.1);
  this.spawnIn-=dt;
  const poses=new Map(this.cars.map(c=>[c.id,trafficPose(c,ground)]));
  for(let i=this.cars.length-1;i>=0;i--){
   const c=this.cars[i],here=poses.get(c.id);
   if(!here||near(here,focus)>EXIT_DISTANCE){this.cars.splice(i,1);continue;}
   const end=c.lane.length-c.vehicle.length*.5-1.4;
   let room=end-c.s, followSpeed=Infinity;
   for(const lead of this.cars){
    if(lead===c)continue;
    const p=poses.get(lead.id);
    if(!p||Math.abs(p.y-here.y)>1.5)continue;
    const along=(p.x-here.x)*here.dx+(p.z-here.z)*here.dz,lateral=Math.abs(cross({x:here.dx,z:here.dz},vec(here,p)));
    const sameLane=lead.lane.key===c.lane.key&&lead.s>c.s;
    if(!sameLane&&!(along>0&&lateral<1.6))continue;
    const gap=(sameLane?lead.s-c.s:along)-(lead.vehicle.length+c.vehicle.length)*.5-STEP_GAP;
    room=Math.min(room,gap);
    // Match the leader's pace with about a second of extra space, instead
    // of repeatedly accelerating into the geometric clearance limit.
    followSpeed=Math.min(followSpeed,Math.max(0,lead.speed+(gap-c.speed*1.25)*.65));
   }
   if(blocker&&Math.abs(blocker.y-here.y)<1.65){
    const delta=vec(here,blocker),along=here.dx*delta.x+here.dz*delta.z,lateral=Math.abs(cross({x:here.dx,z:here.dz},delta));
    if(along>=-c.vehicle.length*.5&&lateral<c.vehicle.width*.5+.8)
     room=Math.min(room,along-c.vehicle.length*.5-2.4);
   }
   room=Math.max(0,room);
   const scan=Math.min(Math.max(0,end-c.s),Math.min(12,Math.max(3,c.speed*c.speed/6+1)));
   let supportRoom=scan;
   // Brake for a missing deck before the wheels leave it. This also keeps
   // chunk seams and abrupt ledges from producing a sudden crawl.
   for(let d=Math.min(2.5,scan);d>0;d=Math.min(scan,d+2.5)){
    const p=ground(trafficLanePoint(c.lane,c.s+d),c.lane,c.vehicle);
    if(p===undefined){supportRoom=Math.max(0,d-2.5);break;}
    if(d>=scan)break;
   }
   const groundLimit=supportRoom<scan?Math.sqrt(5.2*supportRoom):Infinity;
   const desired=Math.min(cruise(c.lane,c.vehicle,c.id),Math.sqrt(4.6*room),followSpeed,groundLimit);
   c.speed=clamp(desired,Math.max(0,c.speed-4.6*dt),c.speed+1.85*dt);
   const move=Math.min(room,c.speed*dt);
   const nextPoint=trafficLanePoint(c.lane,c.s+move),next=ground(nextPoint,c.lane,c.vehicle);
   if(next===undefined||Math.abs(height(next)-here.y)>1.01)c.speed=0;
   else {c.s+=move;poses.set(c.id,{...nextPoint,y:height(next),pitch:typeof next==='number'?0:next.pitch});}
   c.wait=(room<.12&&end-c.s<.35)||next===undefined||supportRoom===0&&scan>0&&c.speed<.1?c.wait+dt:0;
   if(c.wait>3.4&&near(focus,here)>30)this.cars.splice(i,1);
  }
  if(this.spawnIn>0||this.cars.length>=limit||!this.lanes.length)return;
  // A sparse flow: one admitted car at a time, a genuine gap between
  // arrivals, no vehicles materialising beside the player.
  this.spawnIn=1;
  const cycle=this.probe++;
  const ordered=[...this.lanes].sort((a,b)=>hash(a.key+cycle)-hash(b.key+cycle));
  let attempts=0;
  for(const lane of ordered){
   if(this.cars.filter(c=>c.lane.key===lane.key).length>=Math.ceil(lane.length/66))continue;
   const baseKinds=lane.large?TRAFFIC_VEHICLES:TRAFFIC_VEHICLES.slice(0,3);
   const vehicle=baseKinds[this.next%baseKinds.length];
   const first=vehicle.length*.5+1.4,last=lane.length-first-9;
   let best:{s:number;score:number;speed:number}|undefined;
   for(let s=first+(cycle%3)*2;s<last;s+=6){
    if(++attempts>340)break;
    const p=trafficLanePoint(lane,s),dist=near(focus,p);
    if(dist<ENTRY_DISTANCE||dist>ENTRY_FAR||blocker&&near(blocker,p)<20)continue;
    const support=ground(p,lane,vehicle);
    if(support===undefined||Math.abs(height(support)-focus.y)>15||ground(trafficLanePoint(lane,s+6),lane,vehicle)===undefined)continue;
    const y=height(support);
    let nextGap=last+9-s;
    if(this.cars.some(c=>{
     const point=poses.get(c.id);if(!point||Math.abs(point.y-y)>2)return false;
     if(c.lane.key===lane.key){
      if(c.s>s)nextGap=Math.min(nextGap,c.s-s-(c.vehicle.length+vehicle.length)*.5-STEP_GAP);
      return Math.abs(c.s-s)<24;
     }
     return near(point,p)<(point.dx*p.dx+point.dz*p.dz>.65?15:9);
    }))continue;
    const approach=((focus.x-p.x)*p.dx+(focus.z-p.z)*p.dz)/dist;
    const score=Math.abs(dist-39)-approach*4;
    const speed=Math.min(cruise(lane,vehicle,this.next)*.7,Math.sqrt(4.6*Math.max(0,nextGap)));
    if(!best||score<best.score)best={s,score,speed};
   }
   if(best){
    const id=this.next++;
    this.cars.push({id,lane,s:best.s,vehicle,color:hash(lane.key+id)%6,speed:best.speed,wait:0});
    this.spawnIn=2.6+(hash(lane.key+':arrival:'+id)%11)*.12;
    return;
   }
   if(attempts>340)break;
  }
 }
}
