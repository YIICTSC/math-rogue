import assert from 'node:assert/strict';
import {build} from 'esbuild';

const source=`import assert from 'node:assert/strict';
 import {advanceFantasia,createFantasiaMotion,fantasiaBlocked,fantasiaJump,fantasiaLook,terrainHeight,FANTASIA_EXTENT,FANTASIA_SPAWN,FANTASIA_VILLAGE,FANTASIA_TREES,FANTASIA_ROADS,roadDistance,makeFantasiaTrees,fantasiaLocation} from './src/mini-games/gakuro-fantasia/fantasiaEngine';
 import {advanceFantasiaTime,fantasiaSky,validFantasiaMinute,FANTASIA_START_MINUTE,FANTASIA_TIME_CYCLE} from './src/mini-games/gakuro-fantasia/fantasiaTime';
 import {parseFantasiaSave} from './src/mini-games/gakuro-fantasia/fantasiaSave';
 import {normalizeFantasiaHero} from './src/mini-games/gakuro-fantasia/fantasiaHeroes';
 const legacy={version:1,position:{x:1,z:2,yaw:0,pitch:0},view:'third',worldMinute:900};
 assert.deepEqual(parseFantasiaSave(JSON.stringify(legacy)),legacy);
 for(const hero of ['high-school-warrior','magic-akari']){
  assert.equal(normalizeFantasiaHero(hero),hero);
  assert.deepEqual(parseFantasiaSave(JSON.stringify({...legacy,hero})),{...legacy,hero});
 }
 for(const invalid of ['traveler','../models/anything','magic-shizuku','__proto__',null,1,[]]){
  assert.equal(normalizeFantasiaHero(invalid),'traveler');
  assert.deepEqual(parseFantasiaSave(JSON.stringify({...legacy,hero:invalid})),legacy);
 }
 const wrap=advanceFantasiaTime(FANTASIA_TIME_CYCLE-.15,.05);
 assert(wrap>.24&&wrap<.26);
 assert.equal(advanceFantasiaTime(FANTASIA_START_MINUTE,-500),FANTASIA_START_MINUTE);
 assert.equal(advanceFantasiaTime(FANTASIA_START_MINUTE,1e9),FANTASIA_START_MINUTE+.4);
 assert(!validFantasiaMinute(-1)&&!validFantasiaMinute('600')&&!validFantasiaMinute(FANTASIA_TIME_CYCLE));
 assert.deepEqual(fantasiaSky(1500),fantasiaSky(1500));
 assert.equal(fantasiaSky(1500).weather,'mist');
 assert.equal(fantasiaSky(FANTASIA_START_MINUTE).phase,'day');
 assert.equal(fantasiaSky(1130).phase,'dusk');
 assert.equal(fantasiaSky(1320).phase,'night');
 const move=(p,dx,dz,run=false,n=120,dt=1/120)=>{for(let i=0;i<n;i++)advanceFantasia(p,dx,dz,run,dt);return p;};
 const initial=createFantasiaMotion(),walk=move(createFantasiaMotion(),0,1),run=move(createFantasiaMotion(),0,1,true);
 assert(walk.z<initial.z-5);assert(run.z<walk.z-3);
 const magnitude=(s)=>Math.hypot(s.x-initial.x,s.z-initial.z);
 assert(Math.abs(magnitude(move(createFantasiaMotion(),1,1))-magnitude(walk))<1e-3);
 assert(Math.abs(move(createFantasiaMotion(),0,1,false,30,1/30).z-walk.z)<1e-6);
 const rotated=createFantasiaMotion({...FANTASIA_SPAWN,yaw:Math.PI*.5});
 const before={...rotated};move(rotated,0,1);assert(rotated.x>before.x+5);assert(Math.abs(rotated.z-before.z)<.001);
 fantasiaLook(rotated,280,-3000);assert(rotated.pitch<=1.04);
 const jumping=createFantasiaMotion();fantasiaJump(jumping);
 move(jumping,0,0,false,35);assert(jumping.y>initial.y+.6); assert(!jumping.grounded);
 const speed=jumping.vertical;fantasiaJump(jumping);assert.equal(speed,jumping.vertical);
 move(jumping,0,0,false,150);assert(jumping.grounded&&jumping.y===initial.y);
 const home=FANTASIA_VILLAGE[0];
 const alongWall=createFantasiaMotion({x:home.x,z:home.z+4,yaw:0,pitch:0});
 move(alongWall,0,1,false,200);
 assert(alongWall.z>home.z+2 && alongWall.z<home.z+2.5,JSON.stringify(alongWall));
 const diagonal=move(alongWall,1,1,false,160);assert(diagonal.x>home.x+3);
 const edge=createFantasiaMotion({x:FANTASIA_EXTENT-.4,z:30,yaw:0,pitch:0});move(edge,1,0);
 assert(edge.x<FANTASIA_EXTENT-.3);
 assert.deepEqual(createFantasiaMotion({x:home.x,z:home.z,yaw:0,pitch:0}),initial);
 assert.deepEqual(createFantasiaMotion({x:1e9,z:1,yaw:0,pitch:0}),initial);
 const saved=createFantasiaMotion({x:35,z:-12,yaw:Math.PI*.9,pitch:.4});
 assert.equal(fantasiaLocation(saved.x,saved.z),'ruin');assert.equal(saved.pitch,.4);
 assert(terrainHeight(20,-74)>terrainHeight(0,23)+28);
 assert(FANTASIA_TREES.length===270);assert.deepEqual(FANTASIA_TREES,makeFantasiaTrees());
 for(const t of FANTASIA_TREES)assert(roadDistance(t.x,t.z)>3.39 && fantasiaBlocked(t.x,t.z,terrainHeight(t.x,t.z)));
 // Follow the authored road waypoints through the original physics, never teleport.
 const adventurer=createFantasiaMotion();
 const visit=([x,z]:readonly [number,number])=>{
  for(let n=0;n<2600&&Math.hypot(x-adventurer.x,z-adventurer.z)>.28;n++){
   const dx=x-adventurer.x,dz=z-adventurer.z;
   const distance=Math.hypot(dx,dz);
   advanceFantasia(adventurer,dx/distance,-dz/distance,false,1/60);
  }
  assert(Math.hypot(x-adventurer.x,z-adventurer.z)<=.28,JSON.stringify({x,z,adventurer}));
 };
 visit([0,-3]);
 for(const p of FANTASIA_ROADS[1].slice(1,5))visit(p);
 assert.equal(fantasiaLocation(adventurer.x,adventurer.z),'ruin');
 for(const p of FANTASIA_ROADS[1].slice(0,4).reverse())visit(p);
 for(const p of FANTASIA_ROADS[0].slice(4,8))visit(p);
 assert.equal(fantasiaLocation(adventurer.x,adventurer.z),'ridge');
 console.log('PASS: normalized 360° and dt-independent input, speed, jump/no double jump, walls/sliding, boundaries, finite save, deterministic landscape and real traversal to the ruin and ridge');`;
const bundle=await build({stdin:{contents:source,resolveDir:process.cwd(),sourcefile:'fantasia-core-regression.ts',loader:'ts'},
 bundle:true,platform:'node',format:'esm',write:false});
assert.equal(bundle.outputFiles.length,1);
await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
