import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles}=await build({stdin:{contents:`
 export * from './src/mini-games/gakuro-island/islandGuideHallLayout';
 export {sweepFreeMovement} from './src/mini-games/gakuro-island/freeMovement';
`,resolveDir:process.cwd(),loader:'ts'},bundle:true,platform:'node',format:'esm',write:false});
const {GUIDE_HALL_DOOR,GUIDE_HALL_FURNITURE,GUIDE_HALL_STATIONS,guideHallStation,walkGuideHall,sweepFreeMovement}
 =await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
assert(walkGuideHall(GUIDE_HALL_DOOR));
assert.equal(guideHallStation(GUIDE_HALL_DOOR),undefined);
for(const point of GUIDE_HALL_FURNITURE){assert(!walkGuideHall(point));assert.equal(guideHallStation(point),undefined);}
for(const point of [{x:NaN,z:2},{x:3,z:6},{x:-.24,z:3},{x:6.24,z:0}])assert(!walkGuideHall(point));
const path=sweepFreeMovement(sweepFreeMovement(GUIDE_HALL_DOOR,0,-1.5,walkGuideHall),0,-1.5,walkGuideHall);
for(const [id,point] of Object.entries(GUIDE_HALL_STATIONS)){
 const reachable=sweepFreeMovement(path,point.x-path.x,0,walkGuideHall);
 assert.equal(guideHallStation(reachable),id);
 const noClipping=sweepFreeMovement(point,0,-1.7,walkGuideHall);
 assert(noClipping.z>1.62);
}
console.log('PASS Guide hall bounds, furniture collision, two walkable station paths');
