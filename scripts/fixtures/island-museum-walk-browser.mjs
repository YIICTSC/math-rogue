import assert from 'node:assert/strict';

// Plan with the current room geometry, then execute and verify every move
// through the game's ordinary keyboard input. No injected avatar positions.
export async function walkMuseumAisle(page,hall,{room,exhibit,stationId,donated}){
 const position=await hall.getAttribute('data-museum-position');
 assert.equal(await hall.getAttribute('data-museum-room'),room);
 const route=await page.evaluate(async({position,room,exhibit,stationId,donated})=>{
  const [{MUSEUM_ROOM_STATIONS,museumStationFacesPlayer,museumObservationDistance},{museumStep},{museumExhibitFloor}]=await Promise.all([
   import('/src/mini-games/gakuro-island/museumHabitatLayouts.ts'),
   import('/src/mini-games/gakuro-island/museumLayout.ts'),
   import('/src/mini-games/gakuro-island/museumExhibitFloor.ts'),
  ]);
  const stations=MUSEUM_ROOM_STATIONS[room],floor=museumExhibitFloor(room);
  const filter=donated?new Set(donated):null;
  const target=stations.find(s=>stationId?s.id===stationId:s.ids.includes(exhibit));
  if(!target||exhibit&&!target.ids.includes(exhibit))throw Error('Incorrect archive shelf: '+room+'/'+stationId+'/'+exhibit);
  const [x,z]=position.split(',').map(Number);
  const directions=[['ArrowUp',0,-1],['ArrowDown',0,1],['ArrowLeft',-1,0],['ArrowRight',1,0]];
  const stable=p=>[p.x.toFixed(3),p.z.toFixed(3)].join(',');
  const visited=new Set([position]),queue=[{point:{x,z},path:[]}];
  for(let i=0;i<queue.length;i++){
   const {point,path}=queue[i];
   const nearest=stations.filter(s=>museumStationFacesPlayer(s,point)&&(!filter||s.ids.some(id=>filter.has(id))))
    .map(s=>({s,dist:museumObservationDistance(s,point)})).sort((a,b)=>a.dist-b.dist)[0];
   if(nearest?.s===target&&nearest.dist<=(room==='fossil'?1.19:1.56)){
    return {steps:path,station:target.id,slot:target.x+','+target.z};
   }
   for(const [key,dx,dz] of directions){
    const to=museumStep(point,dx,dz,stations,floor);
    // Keep to complete steps on the public arrow-key grid. Discard any
    // partial stop against a wall/case and any motion south out of the door.
    if(Math.abs(to.x-point.x-dx)>.001||Math.abs(to.z-point.z-dz)>.001||
      key==='ArrowDown'&&Math.abs(point.x-floor.entry.x)<.9&&point.z>=floor.entry.z-.75)continue;
    const pos=stable(to);if(visited.has(pos))continue;visited.add(pos);
    queue.push({point:to,path:[...path,[key,pos]]});
   }
  }
  throw Error('No reachable aisle observation: '+room+'/'+target.id+' from '+position);
 },{position,room,exhibit,stationId,donated});
 for(const [key,point] of route.steps){
  await page.keyboard.press(key);
  await page.waitForFunction(pos=>document.querySelector('[data-island-museum]')?.getAttribute('data-museum-position')===pos,point,{timeout:2500});
 }
 if(exhibit){
  assert.equal(await hall.locator('[data-museum-exhibit="'+exhibit+'"]').getAttribute('data-museum-slot'),route.slot);
 }
 return route;
}
