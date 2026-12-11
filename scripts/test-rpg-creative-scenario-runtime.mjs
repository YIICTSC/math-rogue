import assert from 'node:assert/strict';
import { createServer } from 'vite';

const vite=await createServer({optimizeDeps:{noDiscovery:true,entries:[]},
  server:{middlewareMode:true,hmr:false},appType:'custom',logLevel:'error'});
try {
  const E=await vite.ssrLoadModule('/src/rpg/engine.ts');
  const C=await vite.ssrLoadModule('/src/rpg/creative.ts');
  const V=await vite.ssrLoadModule('/src/rpg/voxel.ts');
  const D=await vite.ssrLoadModule('/src/rpg/worldDelta.ts');
  const {BLOCK_DROPS}=await vite.ssrLoadModule('/src/rpg/voxelCatalog.ts');
  const seed=42,now=Date.now();
  const basis=E.createWorld(seed,undefined,0,now,'COOP');
  C.openCreativeWorld(basis,{life:{bag:{}}});
  let start;
  let placed;
  // Find a dry, mutual flat within the same generated terrain as the scenario.
  outer:for(let z=5;z<40;z++)for(let x=5;x<85;x++){
    if(V.protectedVoxel(basis,x,z)||V.protectedVoxel(basis,x+1,z))continue;
    const y=V.floorAt(basis,x,z,V.terrainHeight(basis,x,z)+1);
    if(y===null||!Number.isInteger(y)||V.voxelWater(basis,x,z)||V.voxelWater(basis,x+1,z)||V.blockAt(basis,x+1,y,z))continue;
    if(!V.blockAt(basis,x+1,y-1,z))continue;
    start={x:x+.5,y,z:z+.5};
    placed={x:x+1,y,z,block:'plank',rotation:1};
    break outer;
  }
  assert(start&&placed);
  const fixture={version:1,world:{seed,start,edits:[placed]},rules:{materials:'gather',allowFlight:false,goal:null,combat:'off'}};
  const finite=C.buildCreativeScenarioWorld(fixture,undefined,now);
  const key=V.voxelKey(placed.x,placed.y,placed.z);
  assert.equal(finite.voxels.edits[key],'plank');
  assert.equal(finite.voxels.rotations[key],1);
  assert(!finite.voxels.placedBy&&!finite.voxels.containers&&!finite.localSaveId);
  assert.deepEqual(finite.creativeScenario, {start,rules:{materials:'gather',allowFlight:false,allowBuild:true,allowBreak:true,combat:'off',startingItems:[]}});
  assert(!finite.started);
  assert(!Object.keys(finite.players).length);
  assert.throws(()=>C.buildCreativeScenarioWorld({...fixture,players:{secret:{}}}),/形式/);
  assert.throws(()=>C.buildCreativeScenarioWorld({...fixture,rules:{...fixture.rules,combat:'pvp'}}),/まだ開始できません/);
  assert.throws(()=>C.buildCreativeScenarioWorld({...fixture,rules:{...fixture.rules,goal:{position:{...start,x:start.x+3},mode:'first'}}}),/まだ開始できません/);
  assert.throws(()=>C.buildCreativeScenarioWorld({...fixture,world:{...fixture.world,start:{...start,y:start.y+2}}}),/開始地点/);
  assert.throws(()=>C.buildCreativeScenarioWorld({...fixture,world:{...fixture.world,edits:[{...placed,x:0}]}}),/保護/);
  assert(E.addPlayer(finite,'host','Host'));
  finite.hostId='host';
  assert(E.addPlayer(finite,'guest','Guest'));
  const p=finite.players.host,g=finite.players.guest;
  assert.deepEqual(p.position3D,{...start,surface2D:true,layered2D:true});
  assert.deepEqual(g.position3D,p.position3D);
  assert.deepEqual(p.life.bag,{});
  assert.deepEqual(g.life.bag,{});
  assert(!E.applyAction(finite,'guest',{type:'rpg-start'},now));
  assert(E.applyAction(finite,'host',{type:'rpg-start'},now));
  assert(!E.applyAction(finite,'host',{type:'voxel-creative-flight'},now+300));
  assert(!C.toggleCreativeFlight(finite,g));
  assert(!p.creativeFlight&&!g.creativeFlight);
  assert(!C.creativeScenarioActionAllowed(finite,{type:'voxel-transport',command:'glide',heading:0}));
  assert(!E.applyAction(finite,'host',{type:'code-lab',command:'classroom-layout',layout:{}},now+400));
  assert(!E.applyAction(finite,'host',{type:'voxel-admin',command:'option',option:'noDuels',enabled:false},now+500));
  assert(!E.applyAction(finite,'host',{type:'duel-request',target:'guest'},now+600));
  const deltaWriter=new D.WorldDeltaWriter(), replica=structuredClone(finite);
  const {tiles,...initial}=finite;
  deltaWriter.capture(initial);
  const where={x:placed.x,y:placed.y,z:placed.z};
  const drop=BLOCK_DROPS.plank??'plank';
  assert(E.applyAction(finite,'host',{type:'voxel-break',...where},now+700));
  assert.deepEqual(p.life.bag,{[drop]:1},'mining grants only the drop, not unlimited stock');
  assert(p.life.energy<replica.players.host.life.energy,'mining spends energy');
  assert(!E.applyAction(finite,'guest',{type:'voxel-place',...where,block:'plank'},now+800),'guest has not mined this resource');
  const {tiles:_tiles,...after}=finite;
  const applied=D.applyWorldDelta(replica,JSON.parse(JSON.stringify(deltaWriter.capture(after))));
  assert.deepEqual(applied.creativeScenario,finite.creativeScenario);
  assert.deepEqual(applied.players.host.life.bag,p.life.bag);
  assert(finite.voxels.edits[key]===null);
  assert.equal(fixture.world.edits[0].block,'plank','working room never mutates the template');

  const unlimited=C.buildCreativeScenarioWorld({...fixture,rules:{...fixture.rules,materials:'infinite',allowFlight:true}},undefined,now);
  assert(E.addPlayer(unlimited,'host','Host')); assert(E.addPlayer(unlimited,'guest','Guest'));
  assert.equal(unlimited.players.host.life.bag.plank,512);
  assert.equal(unlimited.players.guest.life.bag.plank,512);
  assert(E.applyAction(unlimited,'host',{type:'rpg-start'},now));
  assert(E.applyAction(unlimited,'host',{type:'voxel-creative-flight'},now+300));
  assert.equal(unlimited.players.host.creativeFlight,true);
  const supplied=C.buildCreativeScenarioWorld({...fixture,
    rules:{...fixture.rules,materials:'starter',allowBreak:false,startingItems:[{item:'plank',quantity:2}]}},undefined,now);
  assert(E.addPlayer(supplied,'host','Host')); assert(E.addPlayer(supplied,'guest','Guest'));
  assert.deepEqual(supplied.players.host.life.bag,{plank:2});
  assert.deepEqual(supplied.players.guest.life.bag,{plank:2});
  assert(E.applyAction(supplied,'host',{type:'rpg-start'},now));
  assert(!E.applyAction(supplied,'host',{type:'voxel-break',...where},now+300));
  assert(!E.applyAction(supplied,'guest',{type:'voxel-blueprint',command:'demolish',...where,size:{x:1,y:1,z:1}},now+300));
  assert(!E.applyAction(supplied,'host',{type:'voxel-device',command:'use',...where},now+400));
  assert(E.applyAction(supplied,'host',{type:'voxel-place',x:where.x,y:where.y+1,z:where.z,block:'plank'},now+600));
  assert.equal(supplied.players.host.life.bag.plank,1,'defined inventory is consumed rather than refilled');
  assert.equal(supplied.players.guest.life.bag.plank,2,'inventories are independent');
  assert.equal(supplied.creativeScenario.rules.startingItems[0].quantity,2,'public loadout metadata is immutable');

  const removeOnly=C.buildCreativeScenarioWorld({...fixture,
    rules:{...fixture.rules,materials:'infinite',allowBuild:false}},undefined,now);
  assert(E.addPlayer(removeOnly,'host','Host'));
  assert(E.applyAction(removeOnly,'host',{type:'rpg-start'},now));
  assert(!E.applyAction(removeOnly,'host',{type:'voxel-place',x:where.x,y:where.y+1,z:where.z,block:'plank'},now+600));
  assert(E.applyAction(removeOnly,'host',{type:'voxel-break',...where},now+700));
  const legacy=E.createWorld(seed,undefined,0,now,'COOP');
  assert(E.addPlayer(legacy,'host','Host'));
  C.openCreativeWorld(legacy,legacy.players.host);
  assert.equal(legacy.players.host.life.bag.plank,512);
  assert.equal(C.allowsCreativeFlight(legacy),true);
  console.log('Creative scenario: fresh world, protected edits, verified spawn, material and flight authority, delta sync, legacy defaults passed');
} finally { await vite.close(); }
