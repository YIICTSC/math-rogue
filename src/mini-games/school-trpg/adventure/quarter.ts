import { cellPoint, neighbor, SIDE } from './world';

export function project(cell:number, level=0) {
  const {x,y}=cellPoint(cell);
  return {x:(x-y)*48, y:(x+y)*24-level*12};
}

export function unproject(x:number,y:number,level=0) {
  const v=(y+level*12)/48;
  const col=Math.round(v+x/96), row=Math.round(v-x/96);
  return col>=0 && row>=0 && col<SIDE && row<SIDE ? row*SIDE+col : -1;
}

// Reveal only the same fringe as the existing paper map.
export function survey(seen: number[], start: number) {
  const explored = new Set([...seen, start]);
  const fringe = new Set(explored);
  for (const cell of explored) {
    for (let dir = 0; dir < 4; dir++) {
      const next = neighbor(cell, dir);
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
        mirror: dir % 2 === 0,
        front,
      });
    }
  }
  return edges;
}
