import assert from 'node:assert/strict';
import {build} from 'esbuild';

const bundle=await build({stdin:{contents:`
 export * from './src/mini-games/gakuro-island/engine';
 export * from './src/mini-games/gakuro-island/home';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const bed=m.HOME_BED_ITEM;
const pt=(x,z)=>({x,z});
const signature=s=>[s.coins,s.energy,s.clockMinutes,s.createdAt,s.position];
const fail=(state,code,action)=>{
 const result=action();
 assert.equal(result.code,code);
 assert.strictEqual(result.state,state,'a rejected edit must not publish a partial change');
};

assert(m.HOME_ITEMS.includes(bed));
assert.deepEqual(m.ISLAND_RECIPES[bed].cost,{wood:4,stone:1});
assert.deepEqual(m.ISLAND_RECIPES.studyDesk.cost,{wood:3,stone:1});
for(let i=0;i<24;i++){
 const original=m.createIsland({seed:'bed-'+i,name:'試験の島',playerName:'旅人',mode:i%2?'play':'real'},Date.UTC(2026,3,12,3));
 const entrance=m.homeEntrance(original);
 const stock={...original,homeLevel:i%2,position:entrance,inventory:{...original.inventory,[bed]:2,bench:1,lantern:2,studyDesk:1}};
 const session=m.enterHome(stock);
 assert(session);
 const room=m.homeRoom(stock);
 const place=(state,x,z,rotation=0,at=session)=>m.placeHomeFurniture(state,at,bed,x,z,rotation);
 const rotate=(state,x,z,at=session)=>m.rotateHomeFurniture(state,at,x,z);
 const move=(state,from,to,rotation,at=session)=>m.moveHomeFurniture(state,at,from,to,rotation);
 const player=(x,z)=>({...session,position:pt(x,z)});
 const testFoot=[pt(2,3),pt(1,2),pt(2,1),pt(3,2)];
 for(let angle=0;angle<4;angle++){
  const result=place(stock,2,2,angle);
  assert.equal(result.code,'placed');
  assert.equal(result.state.inventory[bed],1);
  assert.equal(result.state.inventory.studyDesk,1);
  assert.deepEqual(signature(result.state),signature(stock));
  assert.deepEqual(m.homeFurnitureCells(result.furniture),[pt(2,2),testFoot[angle]]);
  assert.equal(m.homeFurnitureAt(result.state,2,2),result.furniture);
  assert.equal(m.homeFurnitureAt(result.state,testFoot[angle].x,testFoot[angle].z),result.furniture);
 }
 for(const [x,z,angle] of [[1,room.depth-1,0],[0,2,1],[2,0,2],[room.width-1,2,3]]){
  fail(stock,'outside',()=>place(stock,x,z,angle));
 }
 fail(stock,'blocked-door',()=>place(stock,room.door.x,room.door.z,2)); // Head.
 fail(stock,'blocked-door',()=>place(stock,room.door.x-1,room.door.z,3)); // Foot only.
 fail(stock,'blocked-door',()=>place(stock,room.door.x-1,room.door.z-1,3)); // Entrance approach.
 fail(stock,'invalid-rotation',()=>place(stock,2,2,4));
 fail(stock,'not-home',()=>place(stock,2,2,0,{...session,seed:'other'}));
 fail(stock,'occupied-by-player',()=>place(stock,2,2,0,player(2,2)));
 fail(stock,'occupied-by-player',()=>place(stock,2,2,0,player(2,3)));
 fail(stock,'occupied-by-player',()=>place(stock,2,2,0,player(2.61,3))); // Capsule edge.
 fail(stock,'outside',()=>place(stock,2.5,1,0));
 const denied={...stock,inventory:{...stock.inventory,[bed]:0}};
 fail(denied,'no-item',()=>place(denied,2,2));

 let barrier={...stock,inventory:{...stock.inventory,lantern:room.width}};
 for(let x=0;x<room.width-2;x++){
  const r=m.placeHomeFurniture(barrier,session,'lantern',x,4);
  assert.equal(r.code,'placed');
  barrier=r.state;
 }
 fail(barrier,'blocked-route',()=>place(barrier,room.width-2,4,3));
 const edgeBed=place(stock,0,2).state;
 fail(edgeBed,'outside',()=>rotate(edgeBed,0,3));
 const nearDoor=place(stock,room.door.x+1,room.door.z,2).state;
 const toApproach=place(stock,room.door.x+1,room.door.z-1,0).state;
 fail(toApproach,'blocked-door',()=>rotate(toApproach,room.door.x+1,room.door.z));
 assert.equal(m.homeFurnitureAt(nearDoor,room.door.x+1,room.door.z-1).item,bed);

 const withDesk=m.placeHomeFurniture(stock,session,'studyDesk',3,2).state;
 assert.deepEqual(m.homeFurnitureCells(withDesk.homeFurnishings[0]),[pt(3,2)]);
 fail(withDesk,'overlap',()=>place(withDesk,3,2,0)); // Head hits desk.
 fail(withDesk,'overlap',()=>place(withDesk,2,2,3)); // Foot hits desk.
 const placed=place(withDesk,2,2);
 assert.equal(placed.code,'placed');
 const s=placed.state;
 assert.deepEqual(m.homeFurnitureCells(s.homeFurnishings[1]),[pt(2,2),pt(2,3)]);
 for(const z of [2,3]){
  const adjacent=player(1,z);
  assert.strictEqual(m.moveInHome(s,adjacent,1,0),adjacent);
  const stopped=m.walkInHome(s,adjacent,1.7,0);
  assert(stopped.position.x>1&&stopped.position.x<=1.3,'continuous body must stop before either bed tile');
 }
 fail(s,'occupied-by-player',()=>rotate(s,2,3,player(1,2))); // Rotated foot.
 const turned=rotate(s,2,3);
 assert.equal(turned.code,'rotated');
 assert.deepEqual(m.homeFurnitureCells(turned.furniture),[pt(2,2),pt(1,2)]);
 assert.strictEqual(turned.state.inventory,s.inventory);
 const sameMove=move(turned.state,pt(1,2),pt(2,2));
 assert.strictEqual(sameMove.state,turned.state,'same pose is an idempotent move');
 const partial=move(turned.state,pt(1,2),pt(1,2),0);
 assert.equal(partial.code,'moved','a move may reuse its own prior occupied tile');
 assert.deepEqual(m.homeFurnitureCells(partial.furniture),[pt(1,2),pt(1,3)]);
 fail(turned.state,'overlap',()=>move(turned.state,pt(1,2),pt(3,3),2));
 fail(turned.state,'occupied-by-player',()=>move(turned.state,pt(1,2),pt(4,2),0,player(4,3)));
 fail(turned.state,'outside',()=>move(turned.state,pt(1,2),pt(1,room.depth-1),0));
 fail(turned.state,'blocked-door',()=>move(turned.state,pt(1,2),pt(room.door.x-1,room.door.z),3));
 fail(turned.state,'invalid-rotation',()=>move(turned.state,pt(1,2),pt(4,2),7));
 const moved=move(turned.state,pt(1,2),pt(4,2),0);
 assert.equal(moved.code,'moved');
 assert.deepEqual(m.homeFurnitureCells(moved.furniture),[pt(4,2),pt(4,3)]);
 assert.equal(m.homeFurnitureAt(moved.state,1,2),undefined);
 assert.strictEqual(moved.state.inventory,turned.state.inventory);
 assert.deepEqual(signature(moved.state),signature(stock));
 const raw=m.writeIslandSave(moved.state);
 const restored=m.readIslandSave(raw);
 assert.deepEqual(restored,moved.state);
 assert.equal(JSON.parse(raw).version,1);
 assert.deepEqual(m.homeFurnitureCells(m.homeFurnitureAt(restored,4,3)),[pt(4,2),pt(4,3)]);
 const corrupted=JSON.parse(raw);
 corrupted.state.homeFurnishings.push({item:bed,x:1,z:room.depth-1,rotation:0},{item:bed,x:4,z:3,rotation:0});
 assert.deepEqual(m.readIslandSave(JSON.stringify(corrupted)),restored);

 const atLimit={...restored,inventory:{...restored.inventory,[bed]:m.INVENTORY_LIMIT}};
 fail(atLimit,'full',()=>m.removeHomeFurniture(atLimit,session,4,3));
 const removed=m.removeHomeFurniture(restored,session,4,3);
 assert.equal(removed.code,'removed');
 assert.equal(removed.state.inventory[bed],2);
 assert.equal(removed.state.inventory.studyDesk,0);
 assert.deepEqual(signature(removed.state),signature(stock));
 assert.deepEqual(m.homeFurniture(removed.state),[{item:'studyDesk',x:3,z:2,rotation:0}]);
 const old=JSON.parse(m.writeIslandSave(removed.state));
 delete old.state.inventory[bed];
 const imported=m.readIslandSave(JSON.stringify(old));
 assert.equal(imported.inventory[bed],0);
 assert.deepEqual(imported.homeFurnishings,removed.state.homeFurnishings);
 const shop=m.getIsland(stock.seed).entities.find(e=>e.id==='shop');
 const merchant={...stock,position:pt(shop.x,shop.z)};
 assert.equal(m.sellItem(merchant,bed).code,'not-enough-items','no sale price or economy added');
}
console.log('PASS 24 home seeds (7×7 / 9×9): directed 1×2 bed, both tile collisions, rotation, atomic move, capped recovery, v1 saves, legacy desk and no bed economy');
