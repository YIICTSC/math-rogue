import {trails} from './trails';
import type {Biome} from './content';

export const fieldSide=25;
const offset=(fieldSide-5)/2;
const max=fieldSide-offset-1;
export const worldCell=(x:number,y:number)=>{
 if(x< -offset||y< -offset||x>max||y>max)return -1;
 return x>=0&&x<5&&y>=0&&y<5?x+y*5:25+(x+offset)+(y+offset)*fieldSide;
};
export function grid(i:number){
 return i<25?{x:i%5,y:Math.floor(i/5)}:{x:(i-25)%fieldSide-offset,y:Math.floor((i-25)/fieldSide)-offset};
}
export function fieldPoint(i:number){
 const {x,y}=grid(i);
 return {x:240+46*(x-y),y:102+23*(x+y)};
}
export function neighbors(i:number){
 const {x,y}=grid(i);
 return [worldCell(x,y-1),worldCell(x+1,y),worldCell(x,y+1),worldCell(x-1,y)];
}
export function landscape(biome:Biome,tx:number,ty:number){
 const core=trails[biome];
 const trees=new Set(core.trees),pond=new Set(core.pond);
 const cells:number[]=[],roads=[core.road];
 let seed=Math.imul(tx+41,73856093)^Math.imul(ty-17,19349663)^biome.charCodeAt(0);
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 const river=Math.floor(random()*3)+7;
 for(let y=-offset;y<=max;y++)for(let x=-offset;x<=max;x++){
  const i=worldCell(x,y);
  cells.push(i);
  if(i<25)continue;
  const bend=Math.round(Math.sin(y*.54+tx)*1.5);
  if(Math.abs(x-river-bend)<=(biome==='coast'?2:1)&&y!==2&&y!==-6&&y!==10)pond.add(i);
  else if(x!==2&&y!==2){
   const density={academy:.16,grove:.38,coast:.12,ember:.08,sky:.14,alpine:.29}[biome];
   const cluster=Math.sin(.63*x+.31*y+tx)*Math.cos(.72*y-.23*x+ty)+.4*Math.sin(.94*x-.61*y);
   if(random()<density*(1+.85*cluster))trees.add(i);
  }
 }
 const available=(i:number)=>i>=0&&!pond.has(i)&&!trees.has(i);
 function search(start:number){
  const parents=new Map([[start,-1]]);
  for(const i of parents.keys())for(const j of neighbors(i)){
   if(available(j)&&!parents.has(j))parents.set(j,i);
  }
  return parents;
 }
 function path(start:number,end:number,parents=search(start)){
  if(!parents.has(end))return [];
  const result:number[]=[];
  for(let i=end;i!==start;i=parents.get(i)!)result.push(i);
  return result.reverse();
 }
 // Keep the town's original 5x5 landmarks and connect each gate by a winding path.
 for(const [x,y] of [[2,-offset],[max,2],[2,max],[-offset,2]]){
  const gate=worldCell(x,y);
  trees.delete(gate);pond.delete(gate);
  // A bank can block the inner east or west exit. Only clear the
  // outer connection when no natural crossing exists.
  if(!search(12).has(gate)){
   const side=x<2?-1:5;
   for(let j=2;j<=5;j++){
    for(const i of [worldCell(side,j),worldCell(x<2?4-j:j,5)]){
     trees.delete(i);pond.delete(i);
    }
   }
  }
  const way=path(12,gate);
  if(way.length)roads.push([12,...way]);
 }
 const reach=search(12);
 for(const i of cells)if(available(i)&&!reach.has(i))trees.add(i);
 const water=[...pond].map(i=>{
  const {x,y}=fieldPoint(i);
  return 'M'+(x-47)+' '+y+'l47 -23.5 47 23.5 -47 23.5Z';
 }).join(' ');
 const paths=roads.map(road=>road.map((i,j)=>{
  const p=fieldPoint(i);return (j?'L':'M')+p.x+' '+p.y;
 }).join(' ')).join(' ');
 return {cells,trees:[...trees],pond:[...pond],water,paths,path,available};
}

export function fieldCamera(i:number,width:number,height:number){
 const p=fieldPoint(i);
 const dx=p.x-240,dy=p.y-194;
 const edge=Math.abs(dx)/1150+Math.abs(dy)/575;
 const limit=Math.max(0,1-width/2300-height/1150);
 const shift=edge?Math.max(0,1-limit/edge):0;
 const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
 return {
  x:p.x-clamp(dx*shift,144-width/2,width/2-144),
  y:p.y-clamp(dy*shift,92-height/2,height/2-38),
 };
}
