import type {Terrain} from './adventure';

type Point = {x:number; y:number};
type Feature = Exclude<Terrain,'SECRET'>;
const key = (x:number,y:number) => x+','+y;
const directions = [[1,0],[0,1],[-1,0],[0,-1]];

// All originally reachable dry tiles must remain connected, including room
// doors, pickups and dead ends. Reject the whole feature if it cuts a route.
function reachable(map:string[][], start:Point, terrain:Record<string,Terrain>) {
  const queue=[start], seen=new Set([key(start.x,start.y)]);
  for(const {x,y} of queue) for(const [dx,dy] of directions){
    const nx=x+dx,ny=y+dy,id=key(nx,ny);
    if(!map[ny]?.[nx]||map[ny][nx]==='WALL'||terrain[id]||seen.has(id)) continue;
    seen.add(id);
    queue.push({x:nx,y:ny});
  }
  return seen;
}

export function placeTerrain(map:string[][], start:Point, terrain:Record<string,Terrain>,
  cells:Point[], plan:Feature[], random=Math.random) {
  const available=new Set(cells.map(({x,y})=>key(x,y)));
  let dry=reachable(map,start,terrain);
  const anchors=cells.slice();
  for(let i=anchors.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [anchors[i],anchors[j]]=[anchors[j],anchors[i]];
  }
  for(const kind of plan){
    if(!available.size) break;
    let attempts=0;
    // Each row gives the width of a pool or lane, rotated to fit the room.
    const water=random()<.5 ? [[6],[5],[4],[3,4,2],[3,3],[3],[2,1]]
                             : [[3,4,2],[3,3],[2,2],[2,1],[3]];
    const shapes = kind==='ICE' ? [[5],[4],[3],[2]] :
      kind==='WATER' ? water :
      kind==='HOLE' ? [[2,1],[2]] : [[3,2],[3],[2]];
    // Prefer a long uninterrupted run. Keep banks between adjacent features.
    search: for(const rows of shapes) for(const {x,y} of anchors){
      if(!available.has(key(x,y))) continue;
      const turn=Math.floor(random()*4);
      for(let i=0;i<4;i++){
        const [dx,dy]=directions[(turn+i)%4];
        const points:Point[]=[];
        for(let j=0;j<rows.length;j++) for(let k=0;k<rows[j];k++)
          points.push({x:x+k*dx-j*dy,y:y+k*dy+j*dx});
        if(!points.every(p=>available.has(key(p.x,p.y))&&dry.has(key(p.x,p.y)))) continue;
        if(kind==='ICE'){
          const n=rows[0];
          if(![key(x-dx,y-dy),key(x+n*dx,y+n*dy)].every(id=>dry.has(id))) continue;
        }
        for(const p of points) terrain[key(p.x,p.y)]=kind;
        const after=reachable(map,start,terrain);
        if(after.size===dry.size-points.length){
          dry=after;
          for(const p of points) for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)
            available.delete(key(p.x+u,p.y+v));
          break search;
        }
        for(const p of points) delete terrain[key(p.x,p.y)];
        if(++attempts>=12) break search;
      }
    }
  }
}

export function slideAcrossIce(map:string[][],terrain:Record<string,Terrain>,x:number,y:number,
  dx:number,dy:number,blocked:(x:number,y:number)=>boolean){
  while((dx||dy)&&terrain[key(x,y)]==='ICE'){
    const nx=x+dx,ny=y+dy, next=terrain[key(nx,ny)];
    if(!map[ny]?.[nx]||map[ny][nx]==='WALL'||next==='HOLE'||next==='WATER'||blocked(nx,ny)) break;
    if(dx&&dy&&(map[y]?.[nx]==='WALL'||map[ny]?.[x]==='WALL')) break;
    x=nx;y=ny;
  }
  return {x,y};
}
