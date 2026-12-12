import assert from 'node:assert/strict';

// Check the production room instead of the previous aquarium's fixed 8×7 layout.
export function assertExpandedAquariumRoutes(e, minimumCells) {
 const stations=e.MUSEUM_ROOM_STATIONS.fish,floor=e.museumExhibitFloor('fish');
 const {entry,crossAisle:cross}=floor,units=20;
 assert.equal(floor.zones.length,4);
 assert(Number.isFinite(cross));
 const start=[Math.round(entry.x*units),Math.round(entry.z*units)],queue=[start];
 const seen=new Set([start.join(',')]),normal=new Map(),side=new Map();
 const walkable=p=>e.museumCanStand(p,stations,floor);
 const inc=(map,id)=>map.set(id,(map.get(id)??0)+1);
 assert(walkable(entry),'walkable aquarium entrance');
 for(let i=0;i<queue.length;i++){
  const [x,z]=queue[i],p={x:x/units,z:z/units};
  let nearest,distance=1.64;
  for(const s of stations){
   if(e.museumSideFishBasinReach(s,p))inc(side,s.id);
   if(!e.museumStationFacesPlayer(s,p))continue;
   const d=e.museumObservationDistance(s,p);
   if(d<distance){nearest=s;distance=d;}
  }
  if(nearest)inc(normal,nearest.id);
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const nx=x+dx,nz=z+dz,key=nx+','+nz,next={x:nx/units,z:nz/units};
   if(seen.has(key)||!walkable(next)||e.crossesIslandDoor(p,next,entry,1))continue;
   const walked=e.museumStep(p,dx/units,dz/units,stations,floor);
   if(Math.hypot(walked.x-next.x,walked.z-next.z)>1e-8)continue;
   seen.add(key);queue.push([nx,nz]);
  }
 }
 const reachable=(x,z)=>seen.has(Math.round(x*units)+','+Math.round(z*units));
 const north=(floor.top??0)+(floor.northWalkInset??.85);
 const west=(floor.left??0)+.4,east=(floor.left??0)+floor.width-.4;
 for(let i=Math.ceil(north*units)+1;i<=start[1];i++)
  for(const x of [entry.x-.55,entry.x,entry.x+.55])assert(reachable(x,i/units),'continuous center aisle at '+x+','+i/units);
 for(let i=Math.ceil(west*units)+1;i<Math.floor(east*units);i++)
  for(const z of [cross-.15,cross,cross+.15])assert(reachable(i/units,z),'continuous cross aisle at '+i/units+','+z);
 assert.equal(side.size,2,'independent controls for both side basins');
 for(const s of stations){
  if(e.isSideFishBasin(s)){
   assert((side.get(s.id)??0)>=100,s.id+' has a distinct broad real path and side control');
   assert(!normal.has(s.id),s.id+' does not steal normal exhibit selection');
  }else{
   assert((normal.get(s.id)??0)>=(minimumCells[s.id]??4),s.id+' selectable from the entrance with every specimen on display');
  }
 }
 for(const [i,a] of stations.entries())for(const b of stations.slice(i+1))
  assert(Math.abs(a.x-b.x)>=1.49||Math.abs(a.z-b.z)>=.72,'tank glass must physically separate '+a.id+'/'+b.id);
 console.log('PASS expanded aquarium: '+seen.size+' reachable cells, '+normal.size+' nearest plaques plus two independent side controls, continuous main and cross aisles.');
}
