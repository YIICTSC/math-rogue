export const bowlCourses=[{"goal":4,"tiles":[[34,0,0],[34,3,1],[34,1,2],[34,2,2],[92,1,1],[110,2,0],[83,0,2]]},{"goal":4,"tiles":[[37,1,1],[37,2,0],[37,0,2],[37,3,2],[106,0,1],[96,3,0],[83,2,2]]},{"goal":4,"tiles":[[40,0,0],[40,2,1],[40,1,2],[40,3,2],[92,0,1],[110,1,1],[83,3,2]]},{"goal":4,"tiles":[[34,1,1],[34,3,0],[34,0,2],[34,2,2],[106,2,0],[96,3,1],[83,0,2]]},{"goal":4,"tiles":[[37,0,1],[37,2,0],[37,1,2],[37,3,2],[92,1,0],[110,3,1],[83,2,2]]},{"goal":4,"tiles":[[40,1,0],[40,3,1],[40,0,2],[40,2,2],[106,0,0],[96,2,1],[83,1,2]]},{"goal":4,"tiles":[[34,0,0],[34,3,1],[34,1,2],[34,2,2],[92,0,1],[110,3,0],[83,2,2]]},{"goal":4,"tiles":[[37,1,1],[37,2,0],[37,0,2],[37,3,2],[106,1,0],[96,2,1],[83,0,2]]}];
export const bowlTrial={"goal":2,"tiles":[[39,1,0],[39,0,2],[39,2,2],[39,3,2],[101,2,1],[83,1,2]]};
const clamp=(x,l,h)=>Math.min(h,Math.max(l,x));
export function curveY(x,lane,bend){const d=clamp(lane+bend,0,3)-lane,k=clamp(x-48,0,28);return 17+lane*12+Math.trunc(d*12*k*k*(84-2*k)/21952);}
export function contactAt(course,flat,lane,bend){
 return course.tiles.map(([x,l,t],i)=>[x,l,t,i]).sort((a,b)=>a[0]-b[0]).find(([x,l,t,i])=>!(flat&(1<<i))&&Math.abs(curveY(x,lane,bend)-(17+12*l))<=4)?.[3]??-1;
}
export function openMove(course,flat){
 for(let lane=0;lane<4;lane++)for(let bend=-1;bend<2;bend++){
  const i=contactAt(course,flat,lane,bend);
  if(i>=0&&course.tiles[i][2]<2)return {i,lane,bend,type:course.tiles[i][2]};
 }
 throw Error('No physical shot available');
}
