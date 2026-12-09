/** The three-season nature fair. Inputs are small and stateless until the
 * festival reward transaction checks the finished activity. */
export type NatureFestival='spring-flowers'|'autumn'|'snow';
export const isNatureFestival=(id:string):id is NatureFestival=>id==='spring-flowers'||id==='autumn'||id==='snow';
export const springBeds=(day:number)=>[0,1,2].map(slot=>(slot+(day%3))%3);
export function autumnLeaves(day:number){
 const rotation=day%4;
 return [0,1,2,3].map(id=>{
  const card=(id+rotation)%4;
  return {id,size:[1,2,3,2][card],color:[1,2,2,0][card]};
 });
}
export const autumnOrder=(day:number)=>autumnLeaves(day).sort((a,b)=>a.size-b.size||a.color-b.color).map(leaf=>leaf.id);
export function snowTargets(day:number){
 const head=2+day%2;
 return {head,body:head+2};
}
export function matchesNatureFestival(id:NatureFestival,day:number,moves:readonly number[]){
 if(!Number.isSafeInteger(day)||day<0||day>100000)return false;
 const snow=snowTargets(day);
 const expected=id==='spring-flowers'?springBeds(day):id==='autumn'?autumnOrder(day):[snow.body,snow.head];
 return expected.length===moves.length&&expected.every((value,i)=>moves[i]===value);
}
