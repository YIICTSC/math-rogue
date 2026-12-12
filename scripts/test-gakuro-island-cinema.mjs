import assert from 'node:assert/strict';
import {build} from 'esbuild';
const b=await build({stdin:{contents:['engine','islandBridgeTopology','islandCinemaData','islandCinemaActions','freeMovement','islandCivicRoomMeshes'].map(f=>`export * from './src/mini-games/gakuro-island/${f}';`).join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].contents).toString('base64'));
const oldSeats=[2,3].flatMap(z=>[1,2,4,5].map(x=>({x,z})));
const oldFloor=p=>p.x>=0&&p.x<=6&&p.z>=1&&p.z<=5&&!oldSeats.some(s=>s.x===p.x&&s.z===p.z);
const clearance=floor=>{
 let l=3,r=3;
 while(m.freePositionAllowed({x:l-.01,z:2.5},floor))l-=.01;
 while(m.freePositionAllowed({x:r+.01,z:2.5},floor))r+=.01;
 return +(r-l).toFixed(2);
};
assert.equal(m.CINEMA_SEATS.length,8);
assert.equal(new Set(m.CINEMA_SEATS.map(p=>p.x+','+p.z)).size,8);
for(const p of [...m.CINEMA_SEATS,m.CINEMA_PROJECTION_BOOTH])assert(!m.freePositionAllowed(p,m.cinemaWalkable),'seat/booth never clips playable floor');
assert(clearance(oldFloor)>=.56&&clearance(oldFloor)<=.59);
assert(clearance(m.cinemaWalkable)>=2.56&&clearance(m.cinemaWalkable)<=2.59);
for(const x of [2,3,4]){
 let p={x,z:5};
 for(let i=0;i<40;i++)p=m.sweepFreeMovement(p,0,-.1,m.cinemaWalkable);
 assert(Math.abs(p.x-x)<.001&&Math.abs(p.z-1)<.001,'each lane reaches the screen from the door');
 for(let i=0;i<40;i++)p=m.sweepFreeMovement(p,0,.1,m.cinemaWalkable);
 assert(Math.abs(p.x-x)<.001&&Math.abs(p.z-5)<.001,'each lane returns to the door');
}
assert(m.atProjector(m.CINEMA_PROJECTOR));
assert(!m.atProjector({x:4,z:3}));
assert(!m.atProjector(m.CINEMA_PROJECTION_BOOTH));
// Check the real 3D builder rather than the grid alone. Tall solid geometry
// must not overhang any of the three center lanes, and both rows stay inside.
const shapes=[];
const shape=(color,x,y,z,sx,sy,sz)=>{
 const obj={position:{x,y,z},scale:{x:sx,y:sy,z:sz},rotation:{x:0,y:0,z:0},visible:true};
 shapes.push(obj);return obj;
};
m.buildCivicRoom('cinema',{box:shape,orb:shape,roll:shape,tip:shape,retain(){},paint(){}});
for(const {position:p,scale:s} of shapes){
 if(p.y+s.y/2<=.15||p.z+s.z/2<=.50||p.z-s.z/2>=5.5)continue;
 assert(p.x-s.x/2>=-.45&&p.x+s.x/2<=6.58,'furniture remains inside the floor/wall');
 assert(p.x+s.x/2<=1.5||p.x-s.x/2>=4.5,'solid 3D geometry does not intrude on the aisle');
}
console.log('PASS cinema aisle effective width',clearance(oldFloor),'→',clearance(m.cinemaWalkable),'tiles; 8 seats retained; three swept routes, no furniture overlap');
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
