import assert from 'node:assert/strict';
import {build} from 'esbuild';
const b=await build({stdin:{contents:['engine','islandBridgeTopology','islandCinemaData','islandCinemaActions'].map(f=>`export * from './src/mini-games/gakuro-island/${f}';`).join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].contents).toString('base64'));
const time=new Date(2026,11,5,11).valueOf(),key=p=>p.x+','+p.z,read=s=>m.readIslandSave(m.writeIslandSave(s));
let runs=0;
for(const mode of ['real','play'])for(const seed of ['ribbon-river','asahi-bay','clover-shores',...Array.from({length:28},(_,i)=>'cinema-'+i)]){
 let s=m.createIsland({seed,mode,name:'QA',playerName:'QA'},time);if(mode==='play')s.clockMinutes=660;
 const base=m.getIslandForState({...s,cinemaSite:'deferred'}),world=m.getIslandForState(s),door=m.islandFacilityDoor(world,m.CINEMA);
 assert(door,seed);assert(m.bridgeReachable(world,world.spawn).has(key(door)),seed);
 assert.deepEqual(world.entities.filter(e=>e.id!==m.CINEMA),base.entities);
 const authored={x:door.x,z:door.z-1};assert.equal(m.islandPathTileIssue(base,authored),null);
 const old={...s,position:authored,customPaths:{[key(authored)]:'stone'}};delete old.cinemaSite;
 const migrated=read(old);assert.deepEqual(migrated.position,authored);assert.equal(migrated.customPaths[key(authored)],'stone');assert.notDeepEqual(m.islandFacilityDoor(m.getIslandForState(migrated),m.CINEMA),door);
 assert.equal(m.checkScreening(s,m.CINEMA_PROJECTOR,'boat',[0,1,2]).code,'unavailable');
 s={...s,position:door,energy:17,coins:103};
 assert.equal(m.checkScreening(s,m.CINEMA_ENTRY,'boat',[0,1,2]).code,'far');
 assert.equal(m.checkScreening({...s,clockMinutes:s.clockMinutes+9*60},m.CINEMA_PROJECTOR,'boat',[0,1,2]).code,'closed');
 const featured=m.featuredFilm(s);assert.notEqual(m.featuredFilm({...s,clockMinutes:s.clockMinutes+1440}),featured);
 for(const id of m.FILM_IDS){
  assert.equal(m.checkScreening(s,m.CINEMA_PROJECTOR,id,[2,0,1]).code,'order');
  const r=m.checkScreening(s,m.CINEMA_PROJECTOR,id,[0,1,2]);assert.equal(r.code,'recorded');
  assert.equal(r.next.inventory,s.inventory);assert.equal(r.next.energy,17);assert.equal(r.next.coins,103);assert.deepEqual(r.next.position,door);
  s=read(r.next);assert(s.cinemaLog.watched.includes(id));assert.equal(m.checkScreening(s,m.CINEMA_PROJECTOR,id,[0,1,2]).code,'replay');
 }
 runs++;
}
const s=m.createIsland({seed:'ribbon-river',mode:'real',name:'QA',playerName:'QA'},time),w=m.getIslandForState({...s,cinemaSite:'deferred'}),axis=w.civicCauseway.at(-1).z;
const paths=Object.fromEntries(m.CINEMA_LOTS.map(([x,z])=>({x:w.width-16+x,z:axis+z})).filter(p=>!m.islandPathTileIssue(w,p)).map(p=>[key(p),'stone']));
const legacy={...s,customPaths:paths};delete legacy.cinemaSite;const blocked=read(legacy);
assert.equal(blocked.cinemaSite,'deferred');assert.deepEqual(blocked.customPaths,paths);
const hall=w.entities.find(e=>e.kind==='hall'),p=w.tiles.find(p=>m.canWalk(w,p)&&Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1);
assert.equal(m.availableCinemaInstallation({...blocked,position:p}),undefined);assert(Number.isInteger(m.availableCinemaInstallation({...blocked,position:p,customPaths:{}})));
assert.equal(m.parseCinemaLog({version:1,watched:['boat','boat']}),undefined);
assert.equal(m.parseCinemaLog({version:1,watched:['other']}),undefined);
assert.equal(m.validCinemaSite(-1),false);
console.log('PASS',runs,'real/play worlds: safe migration, retry, hour limits, daily feature, three films, stamps and no economy changes');
