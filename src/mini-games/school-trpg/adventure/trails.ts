import type { Biome } from './content';

// Start at the crossroads (12) or on the north bank (2).
export const trails: Record<Biome,{trees:number[];pond:number[];road:number[]}> = {
  academy: {trees:[1,8,16,18], pond:[3,4], road:[10,11,12,13,14]},
  grove: {trees:[0,5,6,15,19], pond:[3,4,9], road:[20,21,22,17,12,13,14]},
  coast: {trees:[6,16,21], pond:[3,4,9,14,19], road:[10,11,12,17,18,23]},
  alpine: {trees:[5,8,18,21], pond:[3,4,0], road:[15,16,11,12,17,22]},
  ember: {trees:[6,19], pond:[3,4,9,10,15], road:[20,21,22,17,12,13,14]},
  sky: {trees:[1,8,10,18], pond:[3,4,9,20], road:[22,17,12,11,16,15]},
};
export const trailPoint=(i:number)=>({x:240+46*(i%5-Math.floor(i/5)),y:102+23*(i%5+Math.floor(i/5))});
export const beside=(a:number,b:number)=>Math.abs(a%5-b%5)+Math.abs(Math.floor(a/5)-Math.floor(b/5))===1;
export function shoreline(pond:number[]){
 return pond.map(i=>{
  const {x,y}=trailPoint(i);
  return `M${x-47} ${y}l47 -23.5 47 23.5 -47 23.5Z`;
 }).join(' ');
}
export function footpath(road:number[]){
 return road.map((i,index)=>{
  const {x,y}=trailPoint(i);
  return (index?'L':'M')+x+' '+y;
 }).join(' ');
}

export function trailRoute(biome:Biome,start:number,goal:number){
 const {trees,pond}=trails[biome];
 const seen=new Set([...trees,...pond,start]);
 const queue=[[start]];
 for(const path of queue){
  const at=path[path.length-1];
  if(at===goal)return path.slice(1);
  for(const i of [at-5,at+1,at+5,at-1]){
   if(i<0||i>=25||seen.has(i)||!beside(at,i))continue;
   seen.add(i);
   queue.push([...path,i]);
  }
 }
 return [];
}

export function shorePath(biome:Biome,x:number,y:number){
 const {road,pond,trees}=trails[biome];
 const seen=new Set([...road,...pond,...trees]);
 const queue=road.map(i=>[i]);
 const banks:number[][]=[];
 for(const path of queue){
  if(path.length>=4)continue;
  const i=path[path.length-1];
  for(const j of [i-5,i+5,i-1,i+1]){
   if(j<0||j>=25||!beside(i,j)||seen.has(j))continue;
   seen.add(j);
   const next=[...path,j];
   if(pond.some(k=>beside(j,k)))banks.push(next);
   else queue.push(next);
  }
 }
 return banks[Math.abs(Math.imul(x,73856093)^Math.imul(y,19349663))%banks.length]??[];
}
export function routePreview(current:{x:number;y:number},goal:{x:number;y:number},radius=2){
 const steps:string[]=[];
 let {x,y}=current;
 while(steps.length<2*radius){
  const dx=goal.x-x,dy=goal.y-y;
  if(!dx&&!dy)break;
  if(Math.abs(dx)>Math.abs(dy))x+=Math.sign(dx);
  else y+=Math.sign(dy);
  if(Math.max(Math.abs(x-current.x),Math.abs(y-current.y))>radius)break;
  steps.push(x+','+y);
 }
 return steps;
}
