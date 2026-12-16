import assert from 'node:assert/strict';
import {build} from 'esbuild';

const bundle=await build({stdin:{contents:`
 export * from './src/mini-games/gakuro-island/museumLayout.ts';
 export * from './src/mini-games/gakuro-island/museumHabitatLayouts.ts';
 export * from './src/mini-games/gakuro-island/museumExhibitFloor.ts';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const e=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
const minimum={fossil:80,fish:100,insect:100,sea:50};
const relocated={fish:['river-shapes','coastal-shapes','connected-river','connected-coast'],insect:['flowers-flight','trees-shapes','trees-wave9','aquatic-connections-wave16','wings-and-colors-wave16','habitat-comparisons-wave17','adapted-forms-wave18']};
const physical={fish:[1.479,.73],insect:[.827,.621]}; // shipped GLB dimensions
const resolution=40;

for(const [room,stations] of Object.entries(e.MUSEUM_ROOM_STATIONS)){
 const floor=e.museumExhibitFloor(room),origin=[floor.entry.x*resolution,floor.entry.z*resolution];
 assert(e.museumCanStand(floor.entry,stations,floor),room+' opens on a walkable entry');
 const ids=stations.flatMap(s=>s.ids);
 assert(ids.length>=minimum[room]);assert.equal(new Set(ids).size,ids.length);
 const visited=new Set([origin.join(',')]),path=[origin],approached=new Map();
 for(const [x,z] of path){
  const point={x:x/resolution,z:z/resolution};
  const [candidate,next]=stations.map(s=>[s,e.museumObservationDistance(s,point)])
   .filter(([s])=>e.museumStationFacesPlayer(s,point)).sort((a,b)=>a[1]-b[1]);
  if(candidate&&candidate[1]<=(room==='fossil'?1.27:1.64)){
   const id=candidate[0].id,margin=(next?.[1]??Infinity)-candidate[1];
   approached.set(id,Math.max(approached.get(id)??0,margin));
  }
  for(const s of stations)if(e.museumSideFishBasinReach(s,point))approached.set(s.id,Infinity);
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const nx=x+dx,nz=z+dz,key=nx+','+nz;
   if(!visited.has(key)&&e.museumCanStand({x:nx/resolution,z:nz/resolution},stations,floor)){
    visited.add(key);path.push([nx,nz]);
   }
  }
 }
 assert.deepEqual([...approached.keys()].sort(),stations.map(s=>s.id).sort(),room+' remains independently selectable with every exhibit donated');
 if(room==='fish')for(const id of ['river-surface-and-depth','coastal-reef-and-tidal']){
  assert(approached.get(id)>.10,id+' has more than a single exact pointing spot');
 }
 if(!relocated[room])continue;
 const [width,depth]=physical[room];
 for(const a of stations.filter(s=>relocated[room].includes(s.id)))for(const b of stations){
  if(a!==b)assert(Math.abs(a.x-b.x)>=width||Math.abs(a.z-b.z)>=depth,a.id+' and '+b.id+' display glass must not overlap');
 }
 const half=room==='fish'?.39:.31;
 for(let z=136;z<=216;z++)for(let dx=-Math.floor(half*resolution);dx<=Math.floor(half*resolution);dx++){
  assert(e.museumCanStand({x:4+dx/resolution,z:z/resolution},stations,floor),room+' open central aisle');
 }
 // Walk the same path with the repeated sideways error that touch-stick users can produce.
 let p=floor.entry;
 for(let i=0;i<35;i++){
  const x=4+Math.sin(i*.27)*half*.88;
  p=e.museumStep(p,x-p.x,-.07,stations,floor);
 }
 assert(p.z<3.56,room+' sideways stick input must not catch at the central case');
 // A real loop makes the test cover simultaneous X/Z input and preserves the turning area.
 const radialStart={x:4+half,z:4.25};let turn=radialStart;
 for(let i=1;i<=32;i++){
  const angle=i*Math.PI/16,target={x:4+half*Math.cos(angle),z:4.25+half*Math.sin(angle)};
  turn=e.museumStep(turn,target.x-turn.x,target.z-turn.z,stations,floor);
  assert(e.museumDistance(turn,target)<1e-8,room+' can take the turning loop');
 }
 assert(e.museumDistance(turn,radialStart)<1e-8);
 console.log('PASS',room,ids.length+' exhibits',approached.size+'/'+stations.length+' reachable displays',2*half+'-wide control lane',half+'-radius turning loop');
}
