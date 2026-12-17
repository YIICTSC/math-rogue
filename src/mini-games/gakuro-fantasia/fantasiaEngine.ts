import {REED_FORD_WADE_SPEED,reedFordState} from './fantasiaReedFord';
/** Bounded exploration prototype. The initial region is deliberately local to
 * Fantasia: movement, terrain and save coordinates do not touch the RPG world. */
import {type FantasiaRegion,saltMarshHeight,saltMarshBlocked,SALT_MARSH_SPAWN,HEARTLAND_GATE} from './fantasiaRegions';
import type {FantasiaPhase,FantasiaWeather} from './fantasiaTime';
export type FantasiaPosition = { x:number; z:number; yaw:number; pitch:number };
import {TIDE_CAVERN_SPAWN} from './fantasiaRegions';
import {tideCavernBlocked,tideCavernHeight} from './fantasiaTideCavern';
import {HEARTLAND_HOUSE,HOUSE_INTERIOR_SPAWN,houseInteriorHeight,houseInteriorBlocked} from './fantasiaHousingGeometry';
import {FANTASIA_TRANSIT_FIXTURES} from './fantasiaTransitGeometry';
export const fantasiaSurface=(region:FantasiaRegion)=>region==='windward-home'?{height:houseInteriorHeight,blocked:houseInteriorBlocked}:
 region==='tide-cavern'?{height:tideCavernHeight,blocked:tideCavernBlocked}:
 region==='salt-marsh'?{height:saltMarshHeight,blocked:saltMarshOrTransitBlocked}:{height:terrainHeight,blocked:fantasiaBlocked};
export type FantasiaLocation = 'village' | 'woods' | 'ridge' | 'ruin' | 'field' | 'marsh' | 'cavern' | 'home';
export type FantasiaSnapshot = {
 position:FantasiaPosition; location:FantasiaLocation; view:'third'|'first';
 moving:boolean; sprinting:boolean; grounded:boolean; mounted?:boolean;
 worldMinute:number; phase:FantasiaPhase; weather:FantasiaWeather;
};
export type FantasiaMotion = FantasiaPosition & {
 y:number; vertical:number; grounded:boolean; moving:boolean; sprinting:boolean;
};
export type FantasiaObstacle = { x:number; z:number; rx:number; rz:number; height:number };

export const FANTASIA_EXTENT=88;
export const FANTASIA_SPAWN:Readonly<FantasiaPosition>=Object.freeze({x:0,z:23,yaw:0,pitch:-.1});
export const FANTASIA_VILLAGE=[
 {x:-7,z:10,rotation:0,large:false}, {x:7.6,z:7,rotation:Math.PI,large:false},
 {x:-9.8,z:-3.7,rotation:0,large:true}, {x:10.5,z:-7,rotation:Math.PI,large:false},
 {x:3.6,z:-11.8,rotation:0,large:false},
] as const;
export const FANTASIA_RUIN=[{x:33,z:-8},{x:40,z:-8},{x:42,z:-16},{x:31,z:-16},{x:37,z:-20}] as const;
export const FANTASIA_ROADS=[
 [[0,34],[0,19],[.8,7],[0,-3],[-1,-13],[-2,-24],[-8,-34],[-11,-50],[-3,-68],[8,-75]],
 [[0,-3],[9,-2],[19,-2],[27,-8],[36,-11],[45,-20],[54,-30]],
 [[-.2,10],[-12,13],[-21,7],[-30,-1],[-41,-16],[-52,-24],[-62,-31]],
] as const;

const peaks=[
 [-64,-55,28,31],[20,-74,35,31],[57,-55,31,28],[-63,38,17,27],
 [59,29,20,31],[-16,-67,12,22],[38,-33,14,16],
] as const;
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
const smooth=(n:number)=>{const t=clamp(n,0,1);return t*t*(3-2*t);};
const dist2=(x:number,z:number,ax:number,az:number,bx:number,bz:number)=>{
 const dx=bx-ax,dz=bz-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1);
 return (x-ax-dx*t)**2+(z-az-dz*t)**2;
};
export function roadDistance(x:number,z:number){
 let distance=Infinity;
 for(const road of FANTASIA_ROADS)for(let n=1;n<road.length;n++){
  const [ax,az]=road[n-1],[bx,bz]=road[n];
  distance=Math.min(distance,dist2(x,z,ax,az,bx,bz));
 }
 return Math.sqrt(distance);
}
export function terrainHeight(x:number,z:number){
 const low=1.8+Math.sin(x*.052)*1.3+Math.cos(z*.066)*1.8+
  Math.sin((x+z)*.104)*.52+Math.cos((x-z)*.101)*.43;
 let high=0;
 for(const [px,pz,height,spread] of peaks){
  const radial=Math.hypot((x-px)*1.12,z-pz);
  high+=height*Math.exp(-((radial/spread)**2)*1.74);
 }
 let y=low+high;
 for(const house of FANTASIA_VILLAGE){
  const distance=Math.hypot(x-house.x,z-house.z);
  if(distance<7){
   const flat=4.8;
   y=flat+(y-flat)*smooth((distance-3.4)/3.6);
  }
 }
 const ruin=Math.hypot((x-36)*.83,z+13);
 if(ruin<12)y=7+(y-7)*smooth((ruin-7)/5);
 const plotDistance=Math.hypot(x-HEARTLAND_HOUSE.x,z-HEARTLAND_HOUSE.z);
 if(plotDistance<6.8)y=4.05+(y-4.05)*smooth((plotDistance-3.55)/3.25);
 return y;
}
export function fantasiaLocation(x:number,z:number,region:FantasiaRegion='heartland'):FantasiaLocation {
 if(region==='windward-home')return 'home';
 if(region==='tide-cavern')return 'cavern';
 if(region==='salt-marsh')return 'marsh';
 if(Math.hypot(x*.88,z-1)<18) return 'village';
 if(Math.hypot((x-36)*.8,z+13)<11) return 'ruin';
 if(z < -43 || x > 49 && z < -26) return 'ridge';
 if(x < -20 || z < -20 && x < -6) return 'woods';
 return 'field';
}

function generator(seed:number){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}
export function makeFantasiaTrees(){
 const random=generator(2046761),trees:{x:number;z:number;size:number;palette:number}[]=[];
 const clearsGate=(x:number,z:number)=>Math.hypot(x-HEARTLAND_GATE.x,z-HEARTLAND_GATE.z)<=11;
 let cleared=0;
 for(let i=0;i<1100&&trees.length-cleared<270;i++){
  const x=(random()*2-1)*83,z=(random()*2-1)*83, chance=random(),size=.64+random()*.92;
  if(z<-72||terrainHeight(x,z)>24||roadDistance(x,z)<3.4||
   Math.hypot(x*.87,z-1)<20||Math.hypot(x-36,z+13)<16||
   chance>(x<-20||z<-30?.64:.30)||
   trees.some(t=>(t.x-x)**2+(t.z-z)**2<7))continue;
  trees.push({x,z,size,palette:Math.floor(random()*3)});
  if(clearsGate(x,z))cleared++;
 }
 // Keep the new landmark and the approach visible without reseeding the rest of the forest.
 return trees.filter(t=>!clearsGate(t.x,t.z));
}
export const FANTASIA_TREES=makeFantasiaTrees();
export const FANTASIA_OBSTACLES:readonly FantasiaObstacle[]=[
 HEARTLAND_HOUSE,
 FANTASIA_TRANSIT_FIXTURES.heartland,
 ...FANTASIA_VILLAGE.map(h=>({x:h.x,z:h.z,rx:h.large?3.15:2.5,rz:h.large?2.78:2.04,height:h.large?4.5:3.9})),
 ...FANTASIA_RUIN.map((r,i)=>({...r,rx:.62,rz:.62,height:i===4?5.6:3.9})),
 ...FANTASIA_TREES.map(t=>({x:t.x,z:t.z,rx:t.size*.32,rz:t.size*.32,height:t.size*4})),
];

function saltMarshOrTransitBlocked(x:number,z:number,y:number,radius=.31){
 const fixture=FANTASIA_TRANSIT_FIXTURES['salt-marsh'];
 return saltMarshBlocked(x,z,y,radius)||(overlaps(x,z,fixture,radius)&&y<saltMarshHeight(fixture.x,fixture.z)+fixture.height+.12);
}

function overlaps(x:number,z:number,o:FantasiaObstacle,radius:number){
 const dx=Math.max(0,Math.abs(x-o.x)-o.rx),dz=Math.max(0,Math.abs(z-o.z)-o.rz);
 return dx*dx+dz*dz<radius*radius;
}
export function fantasiaBlocked(x:number,z:number,y:number,radius=.31){
 if(Math.abs(x)>FANTASIA_EXTENT-radius||Math.abs(z)>FANTASIA_EXTENT-radius)return true;
 return FANTASIA_OBSTACLES.some(o=>{
  if(Math.abs(x-o.x)>o.rx+radius||Math.abs(z-o.z)>o.rz+radius)return false;
  return overlaps(x,z,o,radius)&&y<terrainHeight(o.x,o.z)+o.height+.12;
 });
}

export function createFantasiaMotion(saved?:FantasiaPosition,region:FantasiaRegion='heartland'):FantasiaMotion {
 const {blocked,height}=fantasiaSurface(region);
 const valid=saved&&[saved.x,saved.z,saved.yaw,saved.pitch].every(Number.isFinite)&&
  Math.abs(saved.x)<FANTASIA_EXTENT&&Math.abs(saved.z)<FANTASIA_EXTENT&&
  !blocked(saved.x,saved.z,height(saved.x,saved.z))?saved:region==='windward-home'?HOUSE_INTERIOR_SPAWN:region==='tide-cavern'?TIDE_CAVERN_SPAWN:region==='salt-marsh'?SALT_MARSH_SPAWN:FANTASIA_SPAWN;
 return {...valid,yaw:yawAngle(valid.yaw),pitch:clamp(valid.pitch,-1.03,1.04),
  y:height(valid.x,valid.z),vertical:0,grounded:true,moving:false,sprinting:false};
}
export function yawAngle(n:number){return ((n+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;}
export function fantasiaLook(s:FantasiaMotion,dx:number,dy:number){
 if(!Number.isFinite(dx)||!Number.isFinite(dy))return;
 s.yaw=yawAngle(s.yaw+clamp(dx,-320,320)*.0046);
 s.pitch=clamp(s.pitch-clamp(dy,-320,320)*.0041,-1.03,1.04);
}
export function fantasiaJump(s:FantasiaMotion){
 if(!s.grounded)return;
 s.vertical=6.6;s.grounded=false;
}
export function advanceFantasia(s:FantasiaMotion,right:number,forward:number,sprint:boolean,elapsed:number,region:FantasiaRegion='heartland'){
 const {blocked,height}=fantasiaSurface(region);
 const dt=clamp(elapsed||0,0,.05);
 if(!Number.isFinite(right)||!Number.isFinite(forward)){right=0;forward=0;}
 const scale=Math.max(1,Math.hypot(right,forward));
 const wading=region==='salt-marsh'&&reedFordState(s.x,s.z,height(s.x,s.z))==='wade';
 const v=(wading?5.35*REED_FORD_WADE_SPEED:sprint?9.1:5.35)*dt/scale,c=Math.cos(s.yaw),t=Math.sin(s.yaw);
 const dx=(right*c+forward*t)*v,dz=(right*t-forward*c)*v;
 const oldX=s.x,oldZ=s.z;
 // Axis fallback gives predictable sliding instead of freezing into a wall.
 if(dx&&!blocked(s.x+dx,s.z,s.y))s.x+=dx;
 if(dz&&!blocked(s.x,s.z+dz,s.y))s.z+=dz;
 s.moving=Math.hypot(s.x-oldX,s.z-oldZ)>.0001;
 s.sprinting=s.moving&&sprint&&!wading;
 const ground=height(s.x,s.z);
 if(s.grounded){s.y=ground;return;}
 s.vertical-=18*dt;s.y+=s.vertical*dt;
 if(s.y<=ground){s.y=ground;s.vertical=0;s.grounded=true;}
}
