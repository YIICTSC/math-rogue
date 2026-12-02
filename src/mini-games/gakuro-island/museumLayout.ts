import {FOSSIL_IDS} from './fossilCatalog';
import type {IslandPoint} from './engine';

export const MUSEUM_ENTRY={x:4,z:6};
export const MUSEUM_SLOTS=FOSSIL_IDS.map((id,i)=>({id,x:[1,3,5,7,4][i],z:i===4?4:2}));
export const museumDistance=(a:IslandPoint,b:IslandPoint)=>Math.hypot(a.x-b.x,a.z-b.z);
export const museumCanStand=(p:IslandPoint)=>p.x>=.4&&p.x<=7.6&&p.z>=.85&&p.z<=6.65&&MUSEUM_SLOTS.every(s=>museumDistance(s,p)>=.66);
export function museumStep(p:IslandPoint,dx:number,dz:number):IslandPoint{
 let next=p;const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.18));
 for(let i=0;i<count;i++){
  const both={x:next.x+dx/count,z:next.z+dz/count};
  if(museumCanStand(both)){next=both;continue;}
  const x={x:both.x,z:next.z};if(dx&&museumCanStand(x))next=x;
  const z={x:next.x,z:both.z};if(dz&&museumCanStand(z))next=z;
 }
 return next;
}
