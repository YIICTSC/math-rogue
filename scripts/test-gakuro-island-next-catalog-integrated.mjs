import assert from 'node:assert/strict';
import {build} from 'esbuild';
const imports=['fishCatalog','insectCatalog','seaCatalog','fossilCatalog','museumHabitatLayouts','museumLayout','museumExhibitFloor','museumSpecimenCards'];
const {outputFiles}=await build({stdin:{resolveDir:process.cwd(),loader:'ts',contents:imports.map(id=>'export * from "./src/mini-games/gakuro-island/'+id+'";').join('\n')},bundle:true,platform:'node',format:'esm',write:false});
const m=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const expected={fish:m.FISH_IDS,insect:m.INSECT_IDS,sea:m.SEA_IDS,fossil:m.FOSSIL_IDS};
let count=0,stands=0;
for(const [room,ids] of Object.entries(expected)){
 const stations=m.MUSEUM_ROOM_STATIONS[room],all=stations.flatMap(s=>s.ids);
 assert.deepEqual([...all].sort(),[...ids].sort(),room+' maps each specimen to one exhibit');
 const floor=m.museumExhibitFloor(room),key=({x,z})=>x.toFixed(2)+','+z.toFixed(2);
 assert(m.museumCanStand(floor.entry,stations,floor),room+' door opens on walkable floor');
 const starts=[floor.entry],seen=new Set([key(floor.entry)]),selectable=new Set();
 for(const p of starts){
  const candidates=stations.filter(s=>m.museumStationFacesPlayer(s,p)).sort((a,b)=>m.museumObservationDistance(a,p)-m.museumObservationDistance(b,p));
  const first=candidates.find(s=>m.museumObservationDistance(s,p)<=(room==='fossil'?1.27:1.64));
  if(first)selectable.add(first.id);
  for(const station of stations){
   if(room==='fish'&&m.museumSideFishBasinReach(station,p))selectable.add(station.id);
  }
  for(const [dx,dz] of [[.1,0],[-.1,0],[0,.1],[0,-.1]]){
   const n=m.museumStep(p,dx,dz,stations,floor);
   const k=key(n);
   if(!seen.has(k)){seen.add(k);starts.push(n);}
  }
 }
 assert.deepEqual([...selectable].sort(),stations.map(s=>s.id).sort(),room+' has a reachable observation point for each full exhibit');
 for(const id of all){
  assert(m.EXHIBIT_INFO[id].names.every(x=>x.length>0));
  if(id==='seaStar')continue; // Dedicated in-game sea star observation.
  const card=m.specimenObservation(id);
  assert(card.detail.every(x=>x.length>0)&&card.choices.length===3&&card.choices.every(x=>x.every(w=>w.length>0)),id+' has complete JA/EN/HI observation');
 }
 count+=all.length;stands+=stations.length;
 console.log('PASS integrated exhibits',room,all.length,'specimens',stations.length,'full-case walkable stations');
}
console.log('PASS integrated museum',count,'specimens over',stands,'stations');
