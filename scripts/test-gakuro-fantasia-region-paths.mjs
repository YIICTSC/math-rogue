import {build} from 'esbuild';
const code=`import assert from 'node:assert/strict';
import {advanceFantasia,createFantasiaMotion,fantasiaBlocked,terrainHeight} from './src/mini-games/gakuro-fantasia/fantasiaEngine';
import {HEARTLAND_GATE,SALT_MARSH_SPAWN,SALT_MARSH_ROADS,SALT_MARSH_SITES,saltMarshBlocked,saltMarshHeight} from './src/mini-games/gakuro-fantasia/fantasiaRegions';
const marsh='salt-marsh';
const sample=createFantasiaMotion(undefined,marsh);
assert.equal(sample.x,SALT_MARSH_SPAWN.x);assert.equal(sample.z,SALT_MARSH_SPAWN.z);
assert(!fantasiaBlocked(HEARTLAND_GATE.x,HEARTLAND_GATE.z,terrainHeight(HEARTLAND_GATE.x,HEARTLAND_GATE.z)));
for(const road of SALT_MARSH_ROADS)for(const route of [road,[...road].reverse()]){
 const motion=createFantasiaMotion({...SALT_MARSH_SPAWN,...route[0]},marsh);
 for(const goal of route.slice(1)){
  const length=Math.hypot(goal.x-motion.x,goal.z-motion.z);
  let i=0;
  while(Math.hypot(goal.x-motion.x,goal.z-motion.z)>.28&&i++<Math.ceil(length/.2675)+20){
   motion.yaw=Math.atan2(goal.x-motion.x,motion.z-goal.z);
   advanceFantasia(motion,0,1,false,.05,marsh);
  }
  assert(Math.hypot(goal.x-motion.x,goal.z-motion.z)<.3,'blocked boardwalk '+JSON.stringify(goal));
  assert(motion.grounded);
 }
}
for(const site of SALT_MARSH_SITES)assert(!saltMarshBlocked(site.x,site.z,saltMarshHeight(site.x,site.z)));
const bell=SALT_MARSH_SITES[0];
assert(saltMarshBlocked(bell.x+2,bell.z+3.1,1.3),'tower column has collision');
assert(saltMarshBlocked(88,0,2),'world edge has collision');
console.log('PASS: six directed boardwalk routes; three sites; two gates; structural collision');`;
const result=await build({stdin:{contents:code,resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
