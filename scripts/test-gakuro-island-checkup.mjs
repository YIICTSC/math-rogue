import assert from 'node:assert/strict';
import {build} from 'esbuild';
const bundle=await build({stdin:{contents:`
 export * from './src/mini-games/gakuro-island/engine';
 export * from './src/mini-games/gakuro-island/museumGeologyData';
 export * from './src/mini-games/gakuro-island/islandCheckupStats';
 export * from './src/mini-games/gakuro-island/islandPaths';
 export * from './src/mini-games/gakuro-island/fishCatalog';
 export * from './src/mini-games/gakuro-island/insectCatalog';
 export * from './src/mini-games/gakuro-island/seaCatalog';
 export * from './src/mini-games/gakuro-island/fossilCatalog';
 export * from './src/mini-games/gakuro-island/farmCatalog';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
for(let i=0;i<24;i++){
 const s=m.createIsland({seed:'snapshot-'+i,name:'島',playerName:'プレイヤー',mode:i%2?'play':'real'},0);
 const empty=m.islandCheckup(s);
 assert.equal(empty.paths,0);assert.equal(empty.pathStyles,0);assert.equal(empty.neighbors,0);assert.equal(empty.neighborTotal,m.getResidents(s).length);
 assert.equal(empty.donations,0);assert.equal(empty.donationTotal,m.FISH_IDS.length+m.INSECT_IDS.length+m.SEA_IDS.length+m.FOSSIL_IDS.length+m.GEOLOGY_IDS.length+m.CROP_IDS.length);
 assert.equal(empty.planted,0);assert.equal(empty.plotTotal,6);assert.equal(empty.furnishings,0);assert.equal(empty.outdoorFixtures,0);assert.equal(empty.outdoorFixtureTypes,0);
 const world=m.getIsland(s.seed),[plot]=m.islandFarmSoil(world);
 const paths=world.tiles.filter(p=>m.previewIslandPath({...s,position:p},p,'dirt').code==='placeable').slice(0,2);
 assert.equal(paths.length,2);
 const active={...s,
  outdoorFixtures:Object.freeze([
   Object.freeze({x:0,z:0,fixture:'outdoor-lantern',rotation:0}),
   Object.freeze({x:1,z:0,fixture:'outdoor-lantern',rotation:1,lit:true}),
   Object.freeze({x:2,z:0,fixture:'outdoor-bench',rotation:0}),
  ]),
  homeFurnishings:[{item:'studyDesk',x:3,z:3,rotation:0}],
  customPaths:{[paths[0].x+','+paths[0].z]:'dirt',[paths[1].x+','+paths[1].z]:'brick'},
  fishDonations:{[m.FISH_IDS[0]]:true,ignored:true},insectDonations:{[m.INSECT_IDS[0]]:true},plantDonations:{tomato:true,carrot:false,unknown:true},
  friendships:{komugi:{points:1,lastTalkDay:0,lastGiftDay:0},shion:{points:0,lastTalkDay:-1,lastGiftDay:-1}},
  farmPlants:{[plot.id]:{crop:'tomato',waterings:1},unknown:{crop:'tomato',waterings:1}},
 };
 assert.deepEqual(empty.landscapeProgress,{connections:false,shapedTerrain:false,designedSpace:false});
 assert.deepEqual([empty.bridges,empty.ponds,empty.highlands,empty.ramps],[0,0,0,0]);
 // A topology projection is tested separately from placement acceptance.
 const built={...active,customBridges:[{x:3,z:4,axis:'x'}],customPonds:[{x:5,z:6},{x:5,z:7}],
   raisedTerrain:[{x:1,z:2}],highlandRamp:{x:1,z:3,direction:'north'}};
 const work=m.islandCheckup(built);
 assert.deepEqual([work.bridges,work.ponds,work.highlands,work.ramps],[1,2,1,1]);
 assert.deepEqual(work.landscapeProgress,{connections:true,shapedTerrain:true,designedSpace:true});
 assert.equal(m.islandCheckup({...built,customBridges:[],highlandRamp:undefined}).landscapeProgress.connections,false);
 assert.equal(m.islandCheckup({...built,outdoorFixtures:[]}).landscapeProgress.designedSpace,false);
 const raw=JSON.stringify(active);
 const filled=m.islandCheckup(active);
 assert.deepEqual(filled,{...empty,paths:2,pathStyles:2,neighbors:1,donations:3,planted:1,furnishings:1,outdoorFixtures:3,outdoorFixtureTypes:2,landscapeProgress:{connections:false,shapedTerrain:false,designedSpace:true}});
 const weatherOnly={...active,clockMinutes:23*60,energy:0,
  outdoorFixtures:active.outdoorFixtures.map(({lit,...fixture})=>fixture)};
 assert.deepEqual(m.islandCheckup(weatherOnly),filled);
 assert.deepEqual(m.islandCheckup({...active,outdoorFixtures:active.outdoorFixtures.slice(0,2)}),
  {...filled,outdoorFixtures:2,outdoorFixtureTypes:1});
 assert.equal(JSON.stringify(active),raw);
 assert.deepEqual(m.islandCheckup(s),empty);
 const legacy=JSON.parse(m.writeIslandSave(s));
 for(const k of ['customPaths','friendships','fishDonations','insectDonations','seaDonations','fossilDonations','farmPlants','homeFurnishings','outdoorFixtures'])delete legacy[k],delete legacy.state?.[k];
 const loaded=m.readIslandSave(JSON.stringify(legacy));assert(loaded);assert.deepEqual(m.islandCheckup(loaded),empty);
}
console.log('PASS 24 seeds: read-only notebook and island work measurements, current changes and old saves.');
