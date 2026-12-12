import assert from 'node:assert/strict';
import {build} from 'esbuild';
const source=await build({stdin:{contents:`
 export {MUSEUM_ROOM_STATIONS,EXHIBIT_INFO,museumStationFacesPlayer,museumObservationDistance,museumSideFishBasinReach} from './src/mini-games/gakuro-island/museumHabitatLayouts';
 export {museumExhibitFloor} from './src/mini-games/gakuro-island/museumExhibitFloor';
 export {museumCanStand,museumStep} from './src/mini-games/gakuro-island/museumLayout';
 export { FISH_IDS } from './src/mini-games/gakuro-island/fishCatalog';
 export { INSECT_IDS } from './src/mini-games/gakuro-island/insectCatalog';
 export { SEA_IDS } from './src/mini-games/gakuro-island/seaCatalog';
 export { FOSSIL_CATALOG } from './src/mini-games/gakuro-island/fossilCatalog';
`,resolveDir:process.cwd()},bundle:true,platform:'node',format:'esm',write:false});
const {MUSEUM_ROOM_STATIONS,EXHIBIT_INFO,museumStationFacesPlayer,museumObservationDistance,museumSideFishBasinReach,museumCanStand,museumStep,museumExhibitFloor,FISH_IDS,INSECT_IDS,SEA_IDS,FOSSIL_CATALOG}=await import('data:text/javascript;base64,'+Buffer.from(source.outputFiles[0].text).toString('base64'));
const catalog={fossil:Object.keys(FOSSIL_CATALOG),fish:FISH_IDS,insect:INSECT_IDS,sea:SEA_IDS};
const quantum=20,links=[[1,0],[-1,0],[0,1],[0,-1]];
const encode=(x,z)=>x+z*1024;
for(const [room,stations] of Object.entries(MUSEUM_ROOM_STATIONS)){
 const floor=museumExhibitFloor(room),entry=floor.entry;
 assert(stations.length>=4);
 assert.equal(new Set(stations.map(x=>x.id)).size,stations.length);
 const displayed=stations.flatMap(x=>x.ids);
 assert.deepEqual([...displayed].sort(),[...catalog[room]].sort(),room+' displayed exactly once');
 assert(displayed.every(id=>EXHIBIT_INFO[id]),room+' missing exhibit label');
 assert(museumCanStand(entry,stations,floor),room+' blocked entrance');
 const queue=[[Math.round(entry.x*quantum),Math.round(entry.z*quantum)]];
 const seen=new Set(queue.map(p=>encode(...p))), approach=new Map();
 const radius=room==='fossil'?1.27:1.64;
 for(let k=0;k<queue.length;k++){
  const [x,z]=queue[k],p={x:x/quantum,z:z/quantum};
  let closest,dmin=radius;
  for(const station of stations){
   if(museumSideFishBasinReach(station,p))approach.set(station.id,(approach.get(station.id)??0)+1);
   if(!museumStationFacesPlayer(station,p))continue;
   const d=museumObservationDistance(station,p);
   if(d<dmin){dmin=d;closest=station;}
  }
  if(closest) approach.set(closest.id,(approach.get(closest.id)??0)+1);
  for(const [dx,dz] of links){
   const ix=x+dx,iz=z+dz, uid=encode(ix,iz);
   if(seen.has(uid))continue;
   if(!museumCanStand({x:ix/quantum,z:iz/quantum},stations,floor))continue;
   const walked=museumStep(p,dx/quantum,dz/quantum,stations,floor);
   if(Math.hypot(walked.x-ix/quantum,walked.z-iz/quantum)>1e-8)continue;
   seen.add(uid);queue.push([ix,iz]);
  }
 }
 for(const station of stations)assert((approach.get(station.id)??0)>=12,room+'/'+station.id+' cannot be selected when every nearby specimen is donated');
 console.log(room,stations.length+' stands',displayed.length+' specimens','min select area cells',Math.min(...approach.values()),'walkable cells',seen.size);
}
