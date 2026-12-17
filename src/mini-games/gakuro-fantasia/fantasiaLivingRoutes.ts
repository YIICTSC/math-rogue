import {fantasiaBlocked, terrainHeight, FANTASIA_SPAWN} from './fantasiaEngine';
import {residentsAt, type LivingWorld, type ResidentId} from './fantasiaLivingWorld';

type Point = {x:number;z:number};
type Player = Point & {yaw:number;moving?:boolean};
export type LivingPose = ReturnType<typeof residentsAt>[number] & Point & {yaw:number;moving:boolean};
type Stop = readonly [minute:number,x:number,z:number];

// A route is a clock, not simulation state. Reopening a save, resting or
// travelling all put the same person on the same segment of their commute.
// Repeated stops are intentional: the actor remains available at that spot.
const routes: Record<ResidentId,readonly Stop[]> = {
  mina:[
    [0,-5.4,13.5],[330,-5.4,13.5],[355,1.3,17],[703,1.3,17],
    [716,-3,16.3],[725,-5.4,13.5],[780,-5.4,13.5],[810,1.3,17],[1050,1.3,17],
    [1085,2.6,11.5],[1210,2.6,11.5],[1230,-1,14.5],[1260,-5.4,13.5],[1440,-5.4,13.5],
  ],
  sora:[
    [0,-9,13.4],[390,-9,13.4],[400,-12,13],[435,-21,7],[458,-26,2],
    [497,-26,2],[525,-21,7],[560,-12,13],[600,-2,14.9],[710,-2,14.9],
    [742,-.7,9],[780,-.8,-3],[815,-1,-13],[850,-2,-24],[890,-8,-34],
    [925,-11,-50],[966,-11,-50],[990,-8,-34],[1015,-2,-24],[1040,0,-3],
    [1060,0,9],[1080,-3.5,14],[1160,-3.5,14],[1190,-9,13.4],[1440,-9,13.4],
  ],
  nagi:[
    [0,3,13.7],[60,3,13.7],[120,3,2],[185,-3,2],[245,-3,14.6],
    [300,-7.7,14.9],[945,-7.7,14.9],[995,-3,12],[1045,-3,3],
    [1100,4.3,3],[1145,4.3,15.5],[1200,-7.7,14.9],[1380,-7.7,14.9],[1440,3,13.7],
  ],
};

function walk(id:ResidentId,minute:number) {
  const stops=routes[id];
  let index=1;
  while(index<stops.length-1&&minute>=stops[index][0])index++;
  const [start,x,z]=stops[index-1], [end,u,v]=stops[index];
  const t=(minute-start)/(end-start),dx=u-x,dz=v-z;
  const moving=dx!==0||dz!==0;
  return {x:x+t*dx,z:z+t*dz,moving,yaw:moving?Math.atan2(dx,-dz):Math.PI};
}

// Test the whole short segment, not just the destination: a companion must
// not appear on the far side of a ruin wall or tree when the player turns.
function clear(a:Point,b:Point){
  const steps=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.2));
  for(let i=1;i<=steps;i++){
    const x=a.x+(b.x-a.x)*i/steps,z=a.z+(b.z-a.z)*i/steps;
    if(fantasiaBlocked(x,z,terrainHeight(x,z)))return false;
  }
  return true;
}
function follow(player:Player, others:readonly Point[]){
  const p=[player.x,player.z,player.yaw].every(Number.isFinite)?player:FANTASIA_SPAWN;
  for(const d of [1.65,1.05,.6])for(const angle of [.63,-.63,0,1.38,-1.38,2.2,-2.2,Math.PI]){
    const a=p.yaw+angle;
    const pos={x:p.x-d*Math.sin(a),z:p.z+d*Math.cos(a)};
    if(others.every(o=>Math.hypot(o.x-pos.x,o.z-pos.z)>.77)&&clear(p,pos))
      return {...pos,yaw:p.yaw,moving:!!player.moving};
  }
  return {x:p.x,z:p.z,yaw:p.yaw,moving:false};
}
export function livingPoses(state:LivingWorld, worldMinute:number, player:Player):LivingPose[]{
  const time=Number.isFinite(worldMinute)?((worldMinute%1440)+1440)%1440:0;
  const poses=residentsAt(state,time).map(r=>({...r,...walk(r.id,time)}));
  const follower=poses.find(p=>p.task==='follow');
  if(follower)Object.assign(follower,follow(player,poses.filter(p=>p!==follower)));
  return poses;
}

// The caller decides whether to include sleepers or the active companion.
// Never offer a conversation through a wall.
export function nearestResident(poses:readonly LivingPose[], player:Point, radius=2.9):LivingPose|null{
  if(!Number.isFinite(radius)||radius<0)return null;
  let best:LivingPose|null=null;
  for(const pose of poses){
    const d=Math.hypot(pose.x-player.x,pose.z-player.z);
    if(d<=radius&&(!best||d<radius)&&clear(player,pose)){
      best=pose;radius=d;
    }
  }
  return best;
}
