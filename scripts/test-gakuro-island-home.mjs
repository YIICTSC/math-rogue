import assert from 'node:assert/strict';
import {build} from 'esbuild';
const bundle=await build({stdin:{contents:`
  export * from './src/mini-games/gakuro-island/engine';
  export * from './src/mini-games/gakuro-island/home';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const offsets=[[0,1],[1,0],[0,-1],[-1,0]],key=p=>p.x+','+p.z;
for(let i=0;i<24;i++){
 const base=m.createIsland({seed:'home-'+i,name:'学ロア島',playerName:'みずき',mode:'play'});
 const world=m.getIsland(base.seed),entrance=m.homeEntrance(base),hall=world.entities.find(e=>e.id==='hall');
 assert.equal(m.getTile(world,entrance.x,entrance.z).terrain,'plaza');
 assert(!world.entities.some(e=>key(e)===key(entrance)));
 assert(Math.abs(entrance.x-hall.x)+Math.abs(entrance.z-hall.z)<=4);
 const reachable=new Set([key(world.spawn)]),queue=[world.spawn];
 for(let q=0;q<queue.length;q++)for(const [dx,dz] of offsets){
   const p={x:queue[q].x+dx,z:queue[q].z+dz};
   if(m.canWalk(world,p)&&!reachable.has(key(p))){reachable.add(key(p));queue.push(p);}
 }
 assert(reachable.has(key(entrance)));
 assert.equal(m.enterHome({...base,position:{x:-1,z:0}}),null);
 const doorState={...base,position:entrance,inventory:{...base.inventory,bench:2,lantern:10}};
 const session=m.enterHome(doorState);
 assert.deepEqual(session.position,m.HOME_DOOR);assert.deepEqual(session.outside,entrance);
 assert.equal(m.exitHome(doorState,session),doorState);
 const diagonal=m.walkInHome(doorState,session,.27,-.42);
 assert(Math.abs(diagonal.position.x-3.27)<1e-8&&Math.abs(diagonal.position.z-5.58)<1e-8);
 const outside=m.walkInHome(doorState,session,0,1);
 assert(outside.position.z>=6.19&&outside.position.z<=6.29,'door is not an exterior passage');
 assert.equal(m.walkInHome(doorState,session,NaN,0),session);
 const fail=(state,code,operation)=>{const r=operation(state);assert.equal(r.code,code);assert.equal(r.state,state);};
 fail(doorState,'blocked-door',s=>m.placeHomeFurniture(s,session,'bench',2,5));
 fail(doorState,'outside',s=>m.placeHomeFurniture(s,session,'bench',6,0));
 fail(doorState,'invalid-item',s=>m.placeHomeFurniture(s,session,'wood',1,0));
 fail(doorState,'invalid-rotation',s=>m.placeHomeFurniture(s,session,'bench',1,0,4));
 fail({...doorState,seed:'other'},'not-home',s=>m.placeHomeFurniture(s,session,'bench',1,0));
 fail({...doorState,inventory:{...doorState.inventory,bench:0}},'no-item',s=>m.placeHomeFurniture(s,session,'bench',1,0));
 const piece=m.placeHomeFurniture(doorState,session,'bench',1,1);
 assert.equal(piece.code,'placed');assert.deepEqual(piece.furniture,{item:'bench',x:1,z:1,rotation:0});
 assert.equal(piece.state.inventory.bench,1);assert.equal(piece.state.energy,doorState.energy);
 assert.equal(m.homeFurnitureAt(piece.state,2,1).item,'bench');
 fail(piece.state,'overlap',s=>m.placeHomeFurniture(s,session,'lantern',2,1));
 const rotated=m.rotateHomeFurniture(piece.state,session,2,1);
 assert.equal(rotated.code,'rotated');
 assert.deepEqual(m.homeFurnitureCells(rotated.furniture),[{x:1,z:1},{x:1,z:2}]);
 let walk=session;
 for(const [x,z] of [[0,-1],[0,-1],[0,-1],[0,-1],[-1,0]])walk=m.moveInHome(rotated.state,walk,x,z);
 assert.deepEqual(walk.position,{x:2,z:2});
 assert.equal(m.moveInHome(rotated.state,walk,-1,0),walk);
 const stopped=m.walkInHome(rotated.state,walk,-1.6,0);
 assert(stopped.position.x>=1.71&&stopped.position.x<1.82,'continuous capsule cannot enter a covered tile');
 const edge={...session,position:{x:2.6,z:3}};
 fail(doorState,'occupied-by-player',s=>m.placeHomeFurniture(s,edge,'lantern',2,3));
 fail(rotated.state,'occupied-by-player',s=>m.placeHomeFurniture(s,walk,'lantern',2,2));
 const removed=m.removeHomeFurniture(rotated.state,walk,1,2);
 assert.equal(removed.code,'removed');assert.equal(removed.state.inventory.bench,2);
 assert.deepEqual(m.homeFurniture(removed.state),[]);
 let barrier=doorState;
 for(const x of [0,1,2,3,4,5]){
   const step=m.placeHomeFurniture(barrier,session,'lantern',x,4);
   assert.equal(step.code,'placed');barrier=step.state;
 }
 fail(barrier,'blocked-route',s=>m.placeHomeFurniture(s,session,'lantern',6,4));
 const raw=m.writeIslandSave(rotated.state),pre=JSON.parse(raw);
 assert.deepEqual(m.readIslandSave(raw),rotated.state);
 delete pre.state.homeFurnishings;delete pre.state.inventory.lantern;
 const old=m.readIslandSave(JSON.stringify(pre));
 assert.deepEqual(old.homeFurnishings,[]);assert.equal(old.inventory.lantern,0);
 const corrupt=JSON.parse(raw);
 corrupt.state.homeFurnishings.push({item:'bench',x:1,z:1,rotation:0},{item:'lantern',...m.HOME_DOOR,rotation:0},{item:'lantern',x:9,z:9,rotation:0});
 assert.deepEqual(m.readIslandSave(JSON.stringify(corrupt)),rotated.state);
 assert.deepEqual(m.readIslandSaveWithBackup('bad',raw),rotated.state);
 const atHall=offsets.map(([dx,dz])=>({x:hall.x+dx,z:hall.z+dz})).find(p=>m.canWalk(world,p));
 assert.equal(m.craftItem({...base,position:atHall,inventory:{...base.inventory,wood:1,stone:1}},'lantern').code,'crafted');
}
console.log('PASS 24 seeds: reachable home entrance, interior movement, furniture footprint/route integrity, v1 saves');
