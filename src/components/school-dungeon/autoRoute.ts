type Point = { x: number; y: number };
type Route = {
  trail?: ReadonlySet<string>;
  map: string[][]; player: Point; known: (x:number,y:number)=>boolean;
  enemies: (Point & { enemyType?: string })[];
  items: Point[]; traps: (Point & { visible?: boolean })[];
  trapSight: boolean; terrain: Record<string,string>;
  events: Record<string,{ done?: boolean }>;
  facilities?: readonly Point[];
};
const key = ({x,y}:Point) => x+','+y;
const steps = [[1,0],[0,1],[-1,0],[0,-1]] as const;

// Search only mapped walkable tiles. Never spend a turn on an attack or
// cross a known hazard to reach an objective. Replan after each real turn.
export function nextStep(r: Route) {
  const {player, map, known} = r;
  const blocked = new Set(r.enemies.map(key));
  for (const enemy of r.enemies) {
    if (enemy.enemyType !== 'SHOPKEEPER' &&
      Math.max(Math.abs(player.x-enemy.x),Math.abs(player.y-enemy.y)) <= 2) return null;
  }
  for (const t of r.traps) if (t.visible || r.trapSight) blocked.add(key(t));
  for (const p of r.facilities ?? []) blocked.add(key(p));
  const goals = new Set(r.items.map(key));
  const seen = new Set([...(r.trail ?? []),key(player)]);
  type Step = {dx: -1|0|1; dy: -1|0|1; stop:boolean};
  const queue: (Point & {first?: Step})[] = [player];
  let frontier: Step | undefined;
  for (let i=0;i<queue.length;i++) {
    const {x,y,first} = queue[i];
    for (const [dx,dy] of steps) {
      const p = {x:x+dx,y:y+dy}, id = key(p);
      if (seen.has(id) || !known(p.x,p.y)) {
        if (!seen.has(id) && first && map[p.y]?.[p.x]) frontier ??= first;
        continue;
      }
      seen.add(id);
      const tile = map[p.y]?.[p.x];
      if (!tile || tile==='WALL' || blocked.has(id) || r.terrain[id]) continue;
      if (r.events[id] && !r.events[id].done) continue;
      const goal = tile==='STAIRS' || goals.has(id);
      const step = first ?? {dx,dy,stop:goal};
      if (goal) return step;
      queue.push({...p,first:step});
    }
  }
  return frontier ?? null;
}

export function townGoal(x:number, direction:number, buildings:readonly {x:number}[]) {
  const ahead = buildings.map(b=>b.x).sort((a,b)=>a-b);
  if(direction<0) ahead.reverse();
  return ahead.find(pos=>direction<0?pos<x:pos>x) ?? ahead.reverse().find(pos=>pos!==x);
}
