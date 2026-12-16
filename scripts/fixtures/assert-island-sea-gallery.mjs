import assert from 'node:assert/strict';

/** Exercise the same collision and nearest-plaque ranking as the museum UI. */
export function assertSeaGalleryWalk(e, stations=e.MUSEUM_ROOM_STATIONS.sea) {
 const floor=e.museumExhibitFloor('sea'),walkable=p=>e.museumCanStand(p,stations,floor);
 assert(walkable(floor.entry),'Sea gallery opens on walkable floor');
 const path=[floor.entry],key=p=>p.x.toFixed(2)+','+p.z.toFixed(2),seen=new Set([key(floor.entry)]);
 const selectable=new Set();
 for(const pos of path){
  const ordered=stations.filter(s=>e.museumStationFacesPlayer(s,pos))
   .map(s=>[s,e.museumObservationDistance(s,pos)]).sort((a,b)=>a[1]-b[1]);
  if(ordered[0]&&ordered[0][1]<=1.64&&ordered[0][1]+.02<(ordered[1]?.[1]??Infinity))selectable.add(ordered[0][0].id);
  for(const [dx,dz] of [[.1,0],[-.1,0],[0,.1],[0,-.1]]){
   const next=e.museumStep(pos,dx,dz,stations,floor),n=key(next);
   if(!seen.has(n)){seen.add(n);path.push(next);}
  }
 }
 assert.deepEqual([...selectable].sort(),stations.map(s=>s.id).sort(),'Each sea exhibit has its own reachable inspection point');
 for(let z=floor.crossAisle;z<=floor.entry.z;z+=.05)for(const x of [3.5,4,4.5]){
  assert(walkable({x,z}),'Sea gallery centre aisle from the door stays open');
 }
}

export function assertFeaturedSeaStations(e, stations, expected) {
 const floor=e.museumExhibitFloor('sea'),featured=stations.slice(0,expected.length);
 assert.deepEqual(featured.map(s=>[s.id,s.span]),expected.map(([id,span])=>[id,span]));
 for(const [index,[id,,zoneId]] of expected.entries()){
  const s=featured[index],zone=e.museumExhibitZone(floor,id);
  assert.equal(zone?.id,zoneId);
  assert(s.x>=zone.x&&s.x<=zone.x+zone.width&&s.z>=zone.z&&s.z<=zone.z+zone.depth,id+' lies inside its labelled zone');
 }
}
