import { cellPoint, neighbor, SIDE, type Floor } from './world';

export function project(cell:number, level=0) {
  const {x,y}=cellPoint(cell);
  return {x:(x-y)*48, y:(x+y)*24-level*12};
}

export function unproject(x:number,y:number,level=0) {
  const v=(y+level*12)/48;
  const col=Math.round(v+x/96), row=Math.round(v-x/96);
  return col>=0 && row>=0 && col<SIDE && row<SIDE ? row*SIDE+col : -1;
}

// Only reveal the same frontier as the paper map. Don't route through unresolved events.
export function survey(floor:Floor, seen:number[], cleared:number[], start:number) {
  const explored=new Set([...seen,start]);
  const fringe=new Set(explored);
  const adjacent=(cell:number)=>[0,1,2,3].map(i=>neighbor(cell,i)).filter(i=>i>=0);
  for(const cell of explored) for(const next of adjacent(cell)) fringe.add(next);
  const routes=new Map<number,number[]>([[start,[]]]);
  for(const [cell,path] of routes) {
    const event=floor.features[cell];
    if(!explored.has(cell) || (event && !cleared.includes(cell) && ['runes','trap','guardian','pack'].includes(event))) continue;
    for(const next of adjacent(cell)) {
      if(floor.open.has(next) && !routes.has(next)) routes.set(next,[...path,next]);
    }
  }
  return {explored,routes,cells:[...fringe].sort((a,b)=>project(a).y-project(b).y || a-b)};
}
