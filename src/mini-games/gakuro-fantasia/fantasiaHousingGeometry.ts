/** Coordinates shared by Third Person rendering, interaction probes, and collision. */
export const HEARTLAND_HOUSE=Object.freeze({x:12,z:16,rx:2.65,rz:2.1,height:4.8});
export const HOUSE_DOOR=Object.freeze({x:12,z:19.15});
export const HOUSE_RETURN=Object.freeze({x:12,z:19.3,yaw:Math.PI,pitch:-.08});
export const HOUSE_INTERIOR_SPAWN=Object.freeze({x:0,z:3.2,yaw:0,pitch:-.08});
export const HOUSE_INTERIOR_EXIT=Object.freeze({x:0,z:4.0});
export const HOUSE_STORAGE=Object.freeze({x:2.1,z:-2.65});
export const HOUSE_HALF_X=5.6, HOUSE_BACK=-5.1, HOUSE_FRONT=4.85;
const fixtures=[
 {x:-3.78,z:-3.10,rx:1.18,rz:1.50}, // bed
 {x:.10,z:-4.63,rx:1.14,rz:.32}, // hearth
 {x:3.72,z:-2.70,rx:.69,rz:.50}, // chest
 {x:4.48,z:.75,rx:.58,rz:1.2}, // workbench
 {x:-4.64,z:.49,rx:.36,rz:1.26}, // pantry
] as const;
export function houseInteriorHeight(_x:number,_z:number){return 0;}
export function houseInteriorBlocked(x:number,z:number,y:number,radius=.31){
 if(![x,z,y,radius].every(Number.isFinite)||radius<0)return true;
 if(Math.abs(x)+radius>HOUSE_HALF_X||z-radius<HOUSE_BACK||z+radius>HOUSE_FRONT)return true;
 return fixtures.some(o=>{
  const dx=Math.max(0,Math.abs(x-o.x)-o.rx),dz=Math.max(0,Math.abs(z-o.z)-o.rz);
  return dx*dx+dz*dz<=radius*radius;
 });
}
