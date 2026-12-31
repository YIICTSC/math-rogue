import { cellPoint, neighbor, dungeonCell, LEGACY_FLOOR_BOUNDS, type FloorBounds } from './world';

export function project(cell:number, level=0) {
  const {x,y}=cellPoint(cell);
  return {x:(x-y)*48, y:(x+y)*24-level*12};
}

export function unproject(x:number,y:number,level=0,bounds:FloorBounds=LEGACY_FLOOR_BOUNDS) {
  const v=(y+level*12)/48;
  const col=Math.round(v+x/96), row=Math.round(v-x/96);
  return col>=0 && row>=0 && col<bounds.width && row<bounds.height ? dungeonCell(col,row) : -1;
}

// Reveal only the same fringe as the existing paper map.
export function survey(seen: number[], start: number,bounds:FloorBounds=LEGACY_FLOOR_BOUNDS) {
  const explored = new Set([...seen, start]);
  const fringe = new Set(explored);
  for (const cell of explored) {
    for (let dir = 0; dir < 4; dir++) {
      const next = neighbor(cell, dir,bounds);
      if (next >= 0) fringe.add(next);
    }
  }
  const cells = [...fringe].sort((a,b) => project(a).y - project(b).y || a - b);
  return { explored, cells };
}

// Emit only boundaries touching a visited floor. Never trace rooms beyond fog.
export function wallEdges(explored: Set<number>, open: ReadonlySet<number>) {
  const edges = [];
  for (const cell of explored) {
    if (!open.has(cell)) continue;
    const p = project(cell);
    for (let dir = 0; dir < 4; dir++) {
      if (open.has(neighbor(cell, dir))) continue;
      const front = dir === 1 || dir === 2;
      edges.push({
        key: cell + ':' + dir,
        x: p.x + (dir < 2 ? 24 : -24),
        y: p.y + (front ? 12 : -12),
        // Atlas wall slopes down to the right: north/south keep that slope.
        mirror: dir % 2 === 1,
        front,
      });
    }
  }
  return edges;
}

// Only join known, orthogonally adjacent cells. Fill the interior of a
// complete 2x2 patch without bridging a missing or unexplored corner.
export function surfaceLinks(cells: readonly number[]) {
  const known=new Set(cells);
  const links:string[]=[];
  for(const i of cells){
    const p=project(i);
    const east=neighbor(i,1),south=neighbor(i,2);
    const point=(n:number)=>{const {x,y}=project(n);return x+' '+(2*y)};
    for(const next of [east,south]){
      if(known.has(next))links.push('M'+point(i)+'L'+point(next));
    }
    if(known.has(east)&&known.has(south)&&known.has(neighbor(east,2)))
      links.push('M'+p.x+' '+(2*p.y)+'v96');
  }
  return links.join(' ');
}
