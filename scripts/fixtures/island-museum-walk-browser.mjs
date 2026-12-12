import assert from 'node:assert/strict';
import {armCivicStop} from './island-civic-room-proof.mjs';

// Plan with the current geometry, then execute every segment through the
// real WASD controls. The player's save and coordinates are never written here.
export async function walkMuseumAisle(page,hall,{room,exhibit,stationId,donated,requireMove=false}){
 const position=await hall.getAttribute('data-museum-position');
 assert.equal(await hall.getAttribute('data-museum-room'),room);
 const route=await page.evaluate(async({position,room,exhibit,stationId,donated,requireMove})=>{
  const [{MUSEUM_ROOM_STATIONS,museumStationFacesPlayer,museumObservationDistance},{museumCanStand},{museumExhibitFloor}]=await Promise.all([
   import('/src/mini-games/gakuro-island/museumHabitatLayouts.ts'),
   import('/src/mini-games/gakuro-island/museumLayout.ts'),
   import('/src/mini-games/gakuro-island/museumExhibitFloor.ts'),
  ]);
  const stations=MUSEUM_ROOM_STATIONS[room],floor=museumExhibitFloor(room);
  const filter=donated?new Set(donated):null;
  const target=stations.find(s=>stationId?s.id===stationId:s.ids.includes(exhibit));
  if(!target||exhibit&&!target.ids.includes(exhibit))throw Error('Incorrect archive shelf: '+room+'/'+stationId+'/'+exhibit);
  const [x,z]=position.split(',').map(Number);
  const directions=[['KeyW',0,-1],['KeyS',0,1],['KeyA',-1,0],['KeyD',1,0]];
  const nearest=point=>stations.filter(s=>museumStationFacesPlayer(s,point)&&(!filter||s.ids.some(id=>filter.has(id))))
   .map(s=>({s,dist:museumObservationDistance(s,point)})).sort((a,b)=>a.dist-b.dist);
  const visit=(margin,spacing)=>{
   const point=(i,j)=>({x:x+i*spacing,z:z+j*spacing});
   const pass=p=>[-margin,0,margin].every(dx=>[-margin,0,margin].every(dz=>museumCanStand({x:p.x+dx,z:p.z+dz},stations,floor)));
   const visited=new Set(['0,0']),queue=[{i:0,j:0,path:[]}];
   for(let n=0;n<queue.length;n++){
    const {i,j,path}=queue[n],here=point(i,j),[first,next]=nearest(here);
    if(first?.s===target&&first.dist<=(room==='fossil'?1.13:1.50)&&(!next||next.dist-first.dist>.17)&&(!requireMove||path.length))return path;
    for(const [key,dx,dz] of directions){
     const ni=i+dx,nj=j+dz,encoded=ni+','+nj;if(visited.has(encoded))continue;
     const end=point(ni,nj),mid={x:(here.x+end.x)/2,z:(here.z+end.z)/2};
     if(!pass(end)||!pass(mid)||dz>0&&Math.abs(here.x-floor.entry.x)<1&&here.z>=floor.entry.z-.88)continue;
     visited.add(encoded);
     queue.push({i:ni,j:nj,path:[...path,{key,dx,dz,...end}]});
    }
   }
  };
  const path=visit(.125,.2)??visit(.09,.15);
  if(!path)throw Error('No reachable aisle observation: '+room+'/'+target.id+' from '+position);
  const steps=[];
  for(const step of path){
   if(steps.at(-1)?.key===step.key)steps[steps.length-1]=step;
   else steps.push(step);
  }
  return {steps,station:target.id,slot:target.x+','+target.z};
 },{position,room,exhibit,stationId,donated,requireMove});
 for(const step of route.steps){
  let reached=false,cause;
  for(let attempt=0;attempt<2&&!reached;attempt++){
   const [x,z]=(await hall.getAttribute('data-museum-position')).split(',').map(Number);
   // A rerender can release a held key; resume the same leg from the
   // observed position rather than skipping it or writing coordinates.
   const dx=step.dx?Math.sign(step.x-x):0,dz=step.dz?Math.sign(step.z-z):0;
   const key=dx<0?'KeyA':dx>0?'KeyD':dz<0?'KeyW':dz>0?'KeyS':step.key;
   if(Math.abs(x-step.x)<(step.dx?.073:.10)&&Math.abs(z-step.z)<(step.dz?.073:.10)){reached=true;break;}
   const stop=await armCivicStop(page,{...step,dx,dz,key,attr:'data-museum-position',tolerance:.073,axisTolerance:.10,touch:false,timeout:5500});
   await page.keyboard.down(key);
   try{await stop();reached=true;}catch(error){cause=error;}finally{await page.keyboard.up(key);}
  }
  if(!reached)throw Error('Could not walk to '+room+'/'+route.station+': at '+await hall.getAttribute('data-museum-position')+', wanted '+step.x+','+step.z,{cause});
 }
 if(exhibit)assert.equal(await hall.locator('[data-museum-exhibit="'+exhibit+'"]').getAttribute('data-museum-slot'),route.slot);
 return route;
}
