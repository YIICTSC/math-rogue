import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {Box3,MeshBasicMaterial} from 'three';
const b=await build({stdin:{contents:`
 export * from './src/mini-games/gakuro-island/museumHabitatMotion';
 export * from './src/mini-games/gakuro-island/museumHabitatLayouts';
 export * from './src/mini-games/gakuro-island/museumHabitatModels';
 export {insectCaseScale} from './src/mini-games/gakuro-island/islandOriginalInsectModels';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const {AQUARIUM_FISH_SCALE,AQUARIUM_SAND_Y,habitatAnchor,habitatMove,habitatPose,HABITAT_WATCH,MUSEUM_ROOM_STATIONS,EXHIBIT_INFO,buildSmallSpecimen,insectCaseScale}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const tallies={},moving=new Set(['swim','bottom','flutter','pulse']);
const intersection=new Box3(),sweep=new Box3(),paint=new MeshBasicMaterial();
let frames=0;
for(const [room,stations] of Object.entries(MUSEUM_ROOM_STATIONS)){
 if(room==='fossil')continue;
 for(const {ids,id:caseId} of stations)ids.forEach((id,i)=>{
  const move=habitatMove(room,id);tallies[move]=(tallies[move]??0)+1;
  assert(HABITAT_WATCH[move].every(x=>x.length>10));
  const {x,y:anchorY,z}=habitatAnchor(room,move,ids.length,i,id);
  const still=habitatPose(move,0,i,true);
  assert.deepEqual(habitatPose(move,125,i,true),still);
  const sample=buildSmallSpecimen(id,room,EXHIBIT_INFO[id].color,g=>g,()=>paint);
  if(room==='fish')sample.root.scale.setScalar(AQUARIUM_FISH_SCALE);
  if(room==='insect')sample.root.scale.setScalar(insectCaseScale(ids.length,move==='flutter'));
  const y=room==='sea'&&move==='still'
   ? AQUARIUM_SAND_Y-intersection.setFromObject(sample.root,true).min.y : anchorY;
  sweep.makeEmpty();
  const setMeshPose=p=>{
   sample.root.position.set(x+p.dx,y+p.dy,z+p.dz);
   if(moving.has(move))sample.root.rotation.y=p.yaw+(move==='flutter'?-Math.PI/2:move==='pulse'?Math.PI/2:0);
   if(sample.tail)sample.tail.rotation.y=p.tail;
   if(move==='flutter')sample.wings.forEach((w,j)=>{w.rotation.z=(j===0?-1:1)*p.wing;});
   if(move==='perch')sample.wings.forEach((w,j)=>{w.rotation.z=(j===0?-1:1)*.23;w.scale.x=.62;});
   if(move==='pulse')sample.root.scale.set(1/p.stretch,p.stretch,1/p.stretch);
   sample.fronds.forEach((f,j)=>{f.rotation.z=p.sway*(.7+j*.19);});
   sweep.union(intersection.setFromObject(sample.root,true));
  };
  setMeshPose(still);
  let prior;
  for(let frame=0;frame<=360;frame++){
   const p=habitatPose(move,frame/30,i);
   assert(Object.values(p).every(Number.isFinite));
   if(move==='bottom')assert.equal(y+p.dy,.412);
   if(move==='sway'||move==='perch'||move==='still')assert([p.dx,p.dy,p.dz].every(x=>x===0));
   if(prior&&moving.has(move))assert(Math.cos(p.yaw-prior.yaw)>.94,'no flip while turning');
   if(frame===0||move!=='still')setMeshPose(p);
   prior=p;frames++;
  }
  // Whole transformed geometry, not only centers; dimensions measured from shipped GLBs.
  const bounds=room==='insect'?{x:.333,z:.219,bottom:.421,top:.720}:{x:.621,z:.265,bottom:.344,top:.834};
  const label=room+'/'+caseId+'/'+id+' '+[...sweep.min.toArray(),...sweep.max.toArray()].map(n=>n.toFixed(4)).join(' ');
  assert(Math.max(-sweep.min.x,sweep.max.x)<bounds.x,'width: '+label);
  assert(Math.max(-sweep.min.z,sweep.max.z)<bounds.z,'depth: '+label);
  assert(sweep.min.y>=bounds.bottom&&sweep.max.y<bounds.top,'vertical fit: '+label);
 });
}
// Keep the original visible motions while allowing content waves to add specimens.
for(const [kind,min] of Object.entries({swim:9,bottom:4,hover:1,still:27,flutter:2,perch:1,sway:1,pulse:1}))assert(tallies[kind]>=min,kind);
console.log('PASS',frames,'motion frames, actual specimen geometry fits glass, reduced motion and no instant turns');
