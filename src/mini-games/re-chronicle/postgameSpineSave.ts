// Registry-independent validation. A route discovered at its near end is valid even
// before the far room is visited; a saved group of rooms still needs a traversed
// chain, not just an unordered collection of names.
export type WalkDoor={link:string,to:string};
export function buildMilestoneGraph(rooms:Record<string,{passages:readonly WalkDoor[]}>,portals:Record<string,readonly WalkDoor[]>={}){
 const graph=new Map<string,Set<string>>();
 const add=(from:string,p:WalkDoor)=>{const a=graph.get(p.link)??new Set<string>();a.add(from);a.add(p.to);graph.set(p.link,a);};
 for(const [id,r] of Object.entries(rooms))for(const p of r.passages)add(id,p);
 for(const [id,doors] of Object.entries(portals))for(const p of doors)add(id,p);
 return graph;
}
export function milestoneReachable(graph:Map<string,Set<string>>,newRooms:readonly string[],visited:readonly string[],known:readonly string[]){
 const owned=new Set(newRooms),stored=new Set(visited),at=new Set(visited.filter(id=>!owned.has(id)));
 const walkable:Map<string,string[]>=new Map();
 for(const route of known){
  const endpoints=graph.get(route);if(!endpoints)continue;
  if(endpoints.size!==2)return false;
  const [l,r]=[...endpoints];if(!stored.has(l)&&!stored.has(r))return false;
  if(!stored.has(l)||!stored.has(r))continue;
  for(const [from,to] of [[l,r],[r,l]]){const a=walkable.get(from)??[];a.push(to);walkable.set(from,a);}
 }
 const queue=[...at];for(let i=0;i<queue.length;i++)for(const next of walkable.get(queue[i])??[]){
  if(!at.has(next)){at.add(next);queue.push(next);}
 }
 return newRooms.every(id=>!stored.has(id)||at.has(id));
}
