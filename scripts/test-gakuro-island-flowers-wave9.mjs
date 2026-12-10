import assert from 'node:assert/strict';
import {build} from 'esbuild';
import * as THREE from 'three';
const root='./src/mini-games/gakuro-island/';
const files=['engine','flowerGardenData','flowerGardenActions','islandFlowerBuds','islandFlowerRoomMeshes','farmCatalog','orchardData'];
const compiled=await build({stdin:{contents:files.map(f=>`export * from "${root+f}";`).join('\n'),resolveDir:process.cwd()},
 bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].text).toString('base64'));
const original=['cosmos','tulip','viola','sunflower','lily','lavender','poppy','iris','daisy','bellflower','lotus','snowdrop','columbine','foxglove','dahlia','birdOfParadise','redHotPoker','bleedingHeart','anthurium','spiderLily','mothOrchid','globeThistle','passionflower','morningGlory','wisteria','kingProtea','waterHyacinth','callaLily','kangarooPaw','venusFlytrap','capeSundew','globeAmaranth','saffronCrocus','cockscomb','cyclamen'];
const wave9=['nasturtium','snakeHeadFritillary','sweetPea','bottlebrush','nightCereus','pineappleLily','spiderFlower','yarrow'];
const wave12=['edelweiss','jadeVine','batFlower','pitcherPlant','lithops','balloonFlower','stapelia','hareTailGrass'];
const wave13=["blackBamboo","sensitivePlant","lunaria","beehiveGinger","alpineGentian","staghornFern","purpleOxalis","jadeTree","pricklyPear","fuchsia","inchPlant","fanFlower"];
const next=[...wave9,...wave12,...wave13];
assert.deepEqual(m.GARDEN_KINDS,[...original,...next],'51 original seeded species and all saved identifiers remain');
assert.equal(m.GARDEN_KINDS.length+m.GARDEN_SHRUB_IDS.length+m.CROP_IDS.length+m.FRUITS.length,80,'count gameplay plants, not pigments');
assert.equal(m.GARDEN_DISCOVERY_COUNT,378);
assert.equal(m.BLOOM_PIECE_LIMIT,24,'do not increase the previous total per-pot render-object budget');
const atSide=site=>({x:m.FLOWER_POTS[site].x,z:m.FLOWER_POTS[site].z+1});
const seal=s=>m.readIslandSave(m.writeIslandSave(s));
const shapeKey=plan=>JSON.stringify(plan?.map(({ink,...geometry})=>geometry));
const sig=new Set(original.map(id=>m.originalBloom(id)).filter(Boolean).map(shapeKey));
// Exercise the production room's real Three pose and visibility state. We
// supply primitive geometries through its existing injected factory, so a
// missing render registration cannot pass as merely an authored array.
const stemGeo=new THREE.CylinderGeometry(.5,.5,1,8),sphere=new THREE.SphereGeometry(.5,10,8),cube=new THREE.BoxGeometry(1,1,1);
const track=[];
const create=(geometry,ink,x,y,z,sx,sy,sz)=>{
 const mesh=new THREE.Mesh(geometry,new THREE.MeshLambertMaterial({color:ink}));
 mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);
 return mesh;
};
const pots=m.buildFlowerRoom({
 box:(...args)=>create(cube,...args),orb:(...args)=>create(sphere,...args),roll:(...args)=>create(stemGeo,...args),
 retain(mesh){track.push(mesh);},paint(mesh,ink){mesh.material.color.set(ink);}
});
const transform=mesh=>{
 mesh.updateMatrixWorld(true);
 return [...mesh.matrixWorld.elements];
};
for(const id of next){
 const [ja,en,hi]=m.GARDEN_SPECIES[id];
 assert(ja.length>1&&en.length>3&&hi.length>1&&/[A-Za-z]/.test(en));
 const plan=m.originalBloom(id),key=shapeKey(plan);
 assert(plan.length>=16&&plan.length<=24&&!sig.has(key));sig.add(key);
 const stage={plant:{species:id,color:'red',planted:1,firstWater:1,watered:1,parent:false},stage:'bloom',watered:false};
 pots([stage],-1);const bloom=track.filter(n=>n.visible);
 assert.equal(bloom.length,plan.length,id+' real room lights up the complete 3D plan');
 const transforms=bloom.map(transform),pigments=bloom.map(n=>n.material.color.getHex());
 for(const mesh of bloom){
  const bounds=new THREE.Box3().setFromObject(mesh,true),x=m.FLOWER_POTS[0].x,z=m.FLOWER_POTS[0].z;
  assert(bounds.min.x>x-.43&&bounds.max.x<x+.43&&bounds.min.z>z-.43&&bounds.max.z<z+.43&&bounds.min.y>=.40&&bounds.max.y<1.55,id+' rotated geometry remains in the plant footprint '+JSON.stringify(bounds));
 }
 pots([{...stage,plant:{...stage.plant,color:'yellow'}}],-1);
 const other=track.filter(n=>n.visible);
 assert.deepEqual(other.map(transform),transforms,'flower pigment cannot change geometry');
 assert.notDeepEqual(other.map(n=>n.material.color.getHex()),pigments,'color selector changes actual flower material');
 pots([{...stage,stage:'bud'}],-1);
 assert.equal(track.filter(n=>n.visible).length,4,'mature-only geometry is hidden before blooming');
 for(const mode of ['real','play']){
  const base=m.createIsland({seed:'new-flower-'+id,name:'花の島',playerName:'検査員',mode},0);
  const world=m.getIslandForState(base),hall=world.entities.find(e=>e.id==='hall');
  const nextToHall=world.tiles.find(p=>Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1&&m.canWalk(world,p));
  let s={...base,position:{x:nextToHall.x,z:nextToHall.z},inventory:{...base.inventory,wateringCan:1,flower:5},coins:30};
  const work=(state,action,site=0,point=atSide(site))=>m.workFlowerGarden(state,point,{...action,day:m.getConditions(state).day,site});
  const quote={kind:'plant',species:id,color:'yellow'};
  assert.equal(work({...s,coins:8},quote).code,'money');
  assert.equal(work(s,quote,0,m.FLOWER_DOOR).code,'far');
  assert.equal(work(s,{...quote,color:'violet'}).code,'unavailable');
  const bought=work(s,quote);assert.equal(bought.code,'done');assert.equal(bought.state.coins,21);
  s=seal(bought.state);assert.equal(s.flowerGarden.plants[0].species,id);assert.equal(s.inventory.flower,5);
  assert.equal(work(s,{kind:'harvest'}).code,'wait');
  const removed=work(s,{kind:'remove'});assert.equal(removed.code,'done');
  assert.equal(seal(removed.state).flowerGarden.plants[0],undefined,'removal persists without a duplicate refund');
  assert.equal(removed.state.coins,21);
  const watering=work(s,{kind:'water'});assert.equal(watering.code,'done');
  s=seal(watering.state);const delay=m.GARDEN_GROWTH_DAYS[id];
  assert.equal(work({...s,clockMinutes:s.clockMinutes+(delay-1)*1440},{kind:'harvest'}).code,'wait');
  const bloomState={...s,clockMinutes:s.clockMinutes+delay*1440};
  const filled={...bloomState,inventory:{...bloomState.inventory,flower:m.INVENTORY_LIMIT}};
  const full=work(filled,{kind:'harvest'});assert.equal(full.code,'full');assert.equal(full.state,undefined);
  assert.equal(filled.flowerGarden.plants[0].species,id);
  const picked=work(bloomState,{kind:'harvest'});assert.equal(picked.code,'harvested');
  const resumed=seal(picked.state);assert.equal(resumed.inventory.flower,6);
  assert.equal(resumed.energy,bloomState.energy);assert.equal(resumed.coins,21);assert.equal(resumed.flowerGarden.plants[0],undefined);
  assert(resumed.flowerGarden.discovered.includes(m.gardenKey(id,'yellow')));
  assert.equal(work(resumed,{kind:'harvest'}).code,'unavailable');
  const resetClock={...resumed,clockMinutes:s.clockMinutes};
  assert.equal(work(resetClock,{kind:'harvest'}).code,'unavailable');
 }
}
const oldDiscovery=[...original,...wave9,...wave12].flatMap(id=>Object.keys(m.GARDEN_COLORS).map(c=>m.gardenKey(id,c))).sort();
const legacy={version:1,maxDay:55,plants:{0:{species:'cyclamen',color:'pink',planted:49,watered:50,firstWater:50,parent:true}},discovered:oldDiscovery,
 shrubs:{6:{species:'azalea',planted:47,watered:51,firstWater:51}},stamps:['spring']};
assert.deepEqual(m.parseFlowerGarden(legacy),legacy,'whole 306-entry legacy journal plus planted flower, shrub and stamp survive');
console.log('PASS 28 original garden silhouettes + 3-language labels: 63 seeded species / 80 plants total; real 3D pose & pigments; purchase, water, growth, harvest, cap, no duplicate, legacy garden.');
