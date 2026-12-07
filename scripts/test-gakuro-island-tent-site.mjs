import assert from 'node:assert/strict';
import {build} from 'esbuild';
const bundle=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/home';
export {fossilSites} from './src/mini-games/gakuro-island/fossils';
export * from './src/mini-games/gakuro-island/islandFacilityConstructionData';
export {islandTerrainReservations} from './src/mini-games/gakuro-island/islandPondTopology';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const seeds=['sunrise-mile','ribbon-river','clover-shores'];
const at=p=>p.x+','+p.z;
const adjacent=p=>[{x:p.x-1,z:p.z},{x:p.x+1,z:p.z},{x:p.x,z:p.z-1},{x:p.x,z:p.z+1}];
for(const seed of seeds){
 const setup={seed,name:'ホーム',playerName:'学ロ',mode:'play'};
 const base=m.createIslandWithFacilityPlan(setup,Date.UTC(2026,11,7));
 const original=m.getIslandForState(base);
 const sites=m.islandInitialHomeSites(original);
 assert(sites.length>=5 && sites.length<=8,seed+': sufficient choices');
 assert.deepEqual(sites,m.islandInitialHomeSites(original));
 assert.equal(new Set(sites.map(at)).size,sites.length);
 assert.deepEqual(m.readIslandSave(m.writeIslandSave(base)),base,'legacy save unchanged');
 const reach=new Set([at(original.spawn)]),open=[original.spawn];
 for(let i=0;i<open.length;i++)for(const p of adjacent(open[i])){
  if(!reach.has(at(p))&&m.canWalk(original,p)){reach.add(at(p));open.push(p);}
 }
 for(const [i,site] of sites.entries()){
  const fresh=m.createIslandWithFacilityPlan({...setup,homeSite:site},Date.UTC(2026,11,7));
  const world=m.getIslandForState(fresh);
  assert.equal(m.getIslandForState(fresh),world,'stable renderer cache');
  assert.deepEqual(m.homeEntrance(fresh),site);
  assert.deepEqual(fresh.position,m.islandHomeApproach(site),'spawn right outside selected tent');
  assert.notDeepEqual(fresh.position,original.spawn,'not the old spawn tile');
  assert.deepEqual(world.tiles,original.tiles,'never overwrites natural map');
  assert.deepEqual(world.entities,original.entities,'never moves facilities/hall/market');
  assert.equal(m.getTile(world,site.x,site.z).terrain,'grass');
  assert(!world.entities.some(e=>at(e)===at(site)));
  for(const p of m.islandHomeReservedCells(world)){
   assert(m.canWalk(world,p));assert(reach.has(at(p)));
   assert(m.islandPathTileIssue(world,p),'cannot pave doorway/landing');
  }
  const reserved=new Set(m.islandHomeReservedCells(world).map(at));
  for(let day=1;day<=12;day++)assert(m.fossilSites({...fresh,clockMinutes:day*1440}).every(p=>!reserved.has(at(p))),'no dig spots under the home or its approach');
  assert(m.enterHome(fresh),'entry from the landing');
  assert.deepEqual(m.readIslandSave(m.writeIslandSave(fresh)),fresh);
  const resumed=m.readIslandSave(m.writeIslandSave({...fresh,position:original.spawn}));
  assert.deepEqual(resumed.position,original.spawn,'existing save continues from last outdoor position');
  assert.deepEqual(m.homeEntrance(resumed),site);
  assert.deepEqual(m.homeEntrance({...resumed,homeLevel:1}),site,'upgrading never moves home base');
  const backup=m.writeIslandSave(fresh),corrupted=JSON.parse(backup);
  corrupted.state.homeSite={x:-1,z:site.z};
  assert.equal(m.readIslandSave(JSON.stringify(corrupted)),null);
  assert.deepEqual(m.readIslandSaveWithBackup(JSON.stringify(corrupted),backup),fresh);
  if(i===0){
   const terrain=m.islandTerrainReservations(fresh);
   assert(terrain);
   for(const p of m.islandHomeReservedCells(world))assert(terrain.occupied.has(at(p)),'terrain, path and fixtures preserve the future doorway');
  }
 }
 assert.throws(()=>m.createIslandWithFacilityPlan({...setup,homeSite:{x:-1,z:2}}),/Invalid initial home site/);
 console.log('PASS',seed,sites.length,'reachable spawn choices, save reload, and protected door');
}
