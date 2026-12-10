import assert from 'node:assert/strict';
import {build} from 'esbuild';
const b=await build({stdin:{contents:`
 export * from './src/mini-games/gakuro-island/museumHabitatMotion';
 export * from './src/mini-games/gakuro-island/museumHabitatLayouts';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const {habitatAnchor,habitatMove,habitatPose,HABITAT_WATCH,MUSEUM_ROOM_STATIONS}=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const tallies={};let frames=0;
for(const [room,stations] of Object.entries(MUSEUM_ROOM_STATIONS)){
 if(room==='fossil')continue;
 for(const {ids} of stations)ids.forEach((id,i)=>{
  const move=habitatMove(room,id);tallies[move]=(tallies[move]??0)+1;
  assert(HABITAT_WATCH[move].every(x=>x.length>10));
  const anchor=habitatAnchor(room,move,ids.length,i);
  const still=habitatPose(move,0,i,true);
  assert.deepEqual(habitatPose(move,125,i,true),still);
  let prior;
  for(let t=0;t<=12;t+=1/30){
   const p=habitatPose(move,t,i),{x,y,z}=anchor;
   assert(Object.values(p).every(Number.isFinite));
   assert(Math.abs(x+p.dx)<(room==='insect'?.25:.53));
   assert(Math.abs(z+p.dz)<.145);
   assert(y+p.dy>=(room==='insect'?.42:.345));
   assert(y+p.dy<(room==='insect'?.60:.74));
   if(move==='bottom')assert.equal(y+p.dy,.412);
   if(move==='sway'||move==='perch'||move==='still')assert([p.dx,p.dy,p.dz].every(x=>x===0));
   if(prior&&['swim','bottom','flutter','pulse'].includes(move))assert(Math.cos(p.yaw-prior.yaw)>.94,'no flip while turning');
   prior=p;frames++;
  }
 });
}
assert.deepEqual(tallies,{swim:9,bottom:4,hover:1,still:27,flutter:2,perch:1,sway:1,pulse:1});
console.log('PASS',frames,'bounded frames including swim, bottom, butterfly, octopus, plant, perched/still, reduced motion, no instant flips');
