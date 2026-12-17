/** Original wading shortcut between the western and northern causeways.
 * The shallow center, deeper shoulders, and rendered markers use the same line. */
export const REED_FORD_BANKS=[{x:-15,z:-11.12},{x:-11,z:-44.91}] as const;
export const REED_FORD_HALF_WIDTH=1.65;
export const REED_FORD_WATER_Y=0;
export const REED_FORD_WADE_SPEED=.62;
const [a,b]=REED_FORD_BANKS;
const dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz);
export const REED_FORD_LENGTH=length;
export function reedFordPoint(t:number,offset=0) {
 return {x:a.x+dx*t-dz/length*offset,z:a.z+dz*t+dx/length*offset};
}
export function reedFordSample(x:number,z:number) {
 const along=((x-a.x)*dx+(z-a.z)*dz)/length;
 const lateral=Math.abs((a.x-x)*dz+(z-a.z)*dx)/length;
 return {along,lateral,endDistance:Math.min(along,length-along)};
}
const smooth=(v:number)=>{
 const q=Math.min(1,Math.max(0,v));
 return q*q*(3-2*q);
};
export function reedFordHeight(x:number,z:number,base:number,roadDistance:number) {
 const {lateral,endDistance}=reedFordSample(x,z);
 if(lateral>=7||endDistance<=0||roadDistance<=2.5)return base;
 const size=smooth((endDistance-2)/5)*smooth((roadDistance-2.5)/2.4)*(1-smooth((lateral-4.7)/2.3));
 const profile=-.17-.45*smooth((lateral-REED_FORD_HALF_WIDTH)/1.3);
 return base+(profile-base)*size;
}
export function reedFordState(x:number,z:number,height:number):'bank'|'wade'|null {
 const {lateral,endDistance}=reedFordSample(x,z);
 if(endDistance<=0||lateral>REED_FORD_HALF_WIDTH)return null;
 return height<REED_FORD_WATER_Y?'wade':'bank';
}
export function isReedFordDeep(x:number,z:number,height:number,radius:number) {
 const {lateral,endDistance}=reedFordSample(x,z);
 return endDistance>2&&lateral+radius>REED_FORD_HALF_WIDTH&&lateral<7&&height<-.12;
}
