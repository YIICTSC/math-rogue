/** Dry limestone shelf above two tidal pools. Keep the whole puzzle on dry ground. */
export const CAVERN_SHELF={halfWidth:8,front:21,back:-13,y:1.3};
export const CAVERN_COLUMNS=[-1,1].flatMap(sign=>[
 {x:sign*5.7,z:10,r:1.15},{x:sign*5.8,z:-2,r:1.3},{x:sign*4.2,z:-10,r:.9},
]);
export function tideCavernHeight(_x:number,_z:number){return CAVERN_SHELF.y;}
export function tideCavernBlocked(x:number,z:number,_y:number,radius=.31){
 const s=CAVERN_SHELF;
 return Math.abs(x)+radius>s.halfWidth||z+radius>s.front||z-radius<s.back||
  CAVERN_COLUMNS.some(c=>(x-c.x)**2+(z-c.z)**2<=(radius+c.r)**2);
}
