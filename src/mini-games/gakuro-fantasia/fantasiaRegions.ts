import {reedFordHeight,reedFordSample,reedFordState,isReedFordDeep} from './fantasiaReedFord';
/** Tidebell causeways share the same centre lines for rendering and traversal. */
export type FantasiaRegion = 'heartland' | 'salt-marsh' | 'tide-cavern' | 'windward-home';
export const HEARTLAND_GATE = {x:-8,z:-34} as const;
export const SALT_MARSH_GATE = {x:0,z:24} as const;
export const SALT_MARSH_SPAWN = {...SALT_MARSH_GATE,yaw:0,pitch:-.1} as const;
export const MARSH_CAVERN_GATE = {x:12,z:-24} as const;
export const TIDE_CAVERN_EXIT = {x:0,z:17} as const;
export const TIDE_CAVERN_SPAWN = {x:0,z:15,yaw:0,pitch:-.1} as const;
export const SALT_MARSH_SITES = [
 {id:'bell',nameJa:'潮鐘の塔',nameEn:'Tidebell Tower',x:0,z:-12},
 {id:'pier',nameJa:'月葦の桟橋',nameEn:'Moonreed Pier',x:-38,z:-23},
 {id:'beacon',nameJa:'琥珀の灯台',nameEn:'Amber Beacon',x:37,z:-38},
] as const;

const [bell,pier,beacon] = SALT_MARSH_SITES;
const paths = [
 [SALT_MARSH_GATE,bell,{x:-17,z:-11},pier],
 [bell,{x:12,z:-24},{x:25,z:-27},beacon],
 [pier,{x:-29,z:-40},{x:-7,z:-46},{x:14,z:-53},beacon],
] as const;

export function saltMarshRoadDistance(x:number,z:number){
 let d2=Infinity;
 for(const path of paths)for(let i=1;i<path.length;i++){
  const a=path[i-1], b=path[i], dx=b.x-a.x, dz=b.z-a.z;
  const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)));
  d2=Math.min(d2,(x-a.x-dx*t)**2+(z-a.z-dz*t)**2);
 }
 return Math.sqrt(d2);
}

function smooth(value:number){
 const t=Math.max(0,Math.min(1,value));
 return t*t*(3-2*t);
}
const landings=[SALT_MARSH_GATE,...SALT_MARSH_SITES];
export function saltMarshHeight(x:number,z:number){
 // A dry spine with wide, flat landings; exposed channels at low tide.
 const distance=saltMarshRoadDistance(x,z);
 let blend=smooth((distance-2.4)/5.6);
 for(const p of landings)blend=Math.min(blend,smooth((Math.hypot(x-p.x,z-p.z)-5)/5));
 const silt=.34+.62*Math.sin(.115*x+.65*Math.cos(.08*z))+.55*Math.cos(.13*z)+.25*Math.sin(.17*(x-z));
 const rim=3.6*smooth((Math.max(Math.abs(x),Math.abs(z))-70)/18);
 return reedFordHeight(x,z,1.3+(silt+rim-1.3)*blend,distance);
}

type Rock = {x:number;z:number;rx:number;rz:number;height:number};
function outcrops():Rock[]{
 const rocks:Rock[]=[];
 let seed=48117;
 const rand=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 for(let i=0;i<320&&rocks.length<84;i++){
  const x=rand()*164-82,z=rand()*164-82;
  if(saltMarshRoadDistance(x,z)<7||landings.some(p=>Math.hypot(x-p.x,z-p.z)<11)||
     rocks.some(r=>(x-r.x)**2+(z-r.z)**2<25))continue;
  const size=.55+rand()*1.15;
  rocks.push({x,z,rx:size,rz:size*(.6+.55*rand()),height:size*(1.1+1.3*rand())});
 }
 return rocks;
}
export const SALT_MARSH_OBSTACLES:readonly Rock[]=outcrops().filter(rock=>{
 const ford=reedFordSample(rock.x,rock.z);
 return ford.endDistance < -2 || ford.lateral > Math.max(rock.rx,rock.rz)+2.1;
});
const structures:readonly Rock[]=[
 ...[-1,1].map(side=>({x:SALT_MARSH_GATE.x+side*2.35,z:SALT_MARSH_GATE.z,rx:.31,rz:.31,height:4.4})),
 ...[-1,1].map(side=>({x:pier.x+side*3,z:pier.z,rx:.17,rz:.17,height:4.2})),
 ...[bell,beacon].flatMap(site=>[-1,1].flatMap(dx=>[-1,1].map(dz=>({
   x:site.x+dx*2,z:site.z+dz*3.1,rx:.28,rz:.28,height:site.id==='beacon'?14:9,
 })))),
];
const collision=[...SALT_MARSH_OBSTACLES,...structures];

export function saltMarshBlocked(x:number,z:number,y:number,radius=.31){
 const ground=saltMarshHeight(x,z);
 if(Math.max(Math.abs(x),Math.abs(z))+radius>88||isReedFordDeep(x,z,ground,radius)||
    (ground<-.12&&reedFordState(x,z,ground)!=='wade'))return true;
 return collision.some(o=>{
  const dx=Math.abs(x-o.x)-o.rx,dz=Math.abs(z-o.z)-o.rz;
  return dx<=radius&&dz<=radius&&Math.max(0,dx)**2+Math.max(0,dz)**2<=radius**2&&
   y<saltMarshHeight(o.x,o.z)+o.height+.12;
 });
}

export {paths as SALT_MARSH_ROADS};
