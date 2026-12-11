import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const {outputFiles:[module]}=await build({stdin:{contents:[
 'islandOutdoorThemeCatalog','islandOutdoorThemeWaveFour','islandOutdoorThemeWaveFive','islandOutdoorThemeWaveSix','islandOutdoorThemeWaveSeven','islandOutdoorThemeWaveEight','islandOutdoorThemeWaveNine','islandOutdoorThemeWaveTenA','islandOutdoorThemeWaveElevenA','islandOutdoorThemeWaveTwelveA','islandOutdoorThemeWaveThirteenA','islandOutdoorScene3d','islandOutdoorTopology','islandOutdoorHistory','islandOutdoorVisual','islandOutdoorEdit','engine'
].map(name=>`export * from './src/mini-games/gakuro-island/${name}';`).join('\n')+"\nexport * from 'three';",resolveDir:process.cwd()},
 define:{'import.meta.env':'{}'},bundle:true,write:false,platform:'node',format:'esm'});
const m=await import('data:text/javascript;base64,'+Buffer.from(module.text).toString('base64'));
const fingerprint=rows=>createHash('sha256').update(JSON.stringify(rows)).digest('hex');
assert.equal(fingerprint(Object.entries(m.OUTDOOR_THEME_FIXTURES).slice(0,240)),'8492ba7465b086f1fa719d01b40aebb7c8b4732bf5ff69a820394c82a91a703e','preserve 240 prior names, costs, geometry and order');
assert.equal(fingerprint([...Object.entries(m.OUTDOOR_FIXTURE_COSTS).slice(0,240),...Object.entries(m.OUTDOOR_FIXTURE_COSTS).slice(-5)]),'b32ee76f1189e440ede5f3531fc36395fd99c0ba29eacf56eafc22c2ca58bcc2','preserve all 245 legacy placement IDs/costs');
assert(m.OUTDOOR_THEME_IDS.length>=268);
assert.equal(Object.keys(m.OUTDOOR_FIXTURE_COSTS).length,m.OUTDOOR_THEME_IDS.length+5);
const silhouettes=new Set();
for(const id of m.OUTDOOR_THEME_IDS){
 const row=m.OUTDOOR_THEME_FIXTURES[id];assert(m.isIslandOutdoorFixtureId(id));
 assert(row.name.every(v=>v.length>0)&&row.boxes.length>=6);
 assert(row.cost.wood>=0&&row.cost.stone>=0);
 const key=row.boxes.map(box=>box.slice(0,6).join(',')).sort().join(';');
 silhouettes.add(key);
 for(const [x,y,z,w,h,d,color] of row.boxes){
  assert(Math.abs(x)+w/2<=.5&&Math.abs(z)+d/2<=.5,id+' one tile');
  assert(y>=h/2-.001&&y+h/2<1.3&&w>0&&h>0&&d>0&&/^#[a-f0-9]{6}$/.test(color));
 }
 const fixture={x:1,z:1,fixture:id,rotation:1};
 const world={width:3,height:3,tiles:Array.from({length:9},()=>({terrain:'grass'}))};
 assert.equal(m.outdoorVisualFixtures(world,[fixture])[0],fixture);
 let paints=0;
 m.drawOutdoorFixture2d({save(){},translate(){},rotate(){},scale(){},restore(){},fillRect(){paints++;}},fixture,0,0,20,false);
 assert.equal(paints,row.boxes.length,id+' fallback has its own authored layers');
}
assert.equal(silhouettes.size,m.OUTDOOR_THEME_IDS.length,'Not color swaps');
console.log('PASS '+silhouettes.size+' unique outdoor meshes and 2D layer sets, every part bounded to its existing collision tile');
const waveThree=['shore-sail-sculpture','fairground-teacup-statue','schoolyard-chalkboard','field-straw-scarecrow','garden-arch-stone-lantern','ridge-weather-monitor'];
const waveFour=Object.keys(m.OUTDOOR_THEME_WAVE_FOUR),waveFive=Object.keys(m.OUTDOOR_THEME_WAVE_FIVE);
assert.equal(waveFour.length,8);
const waveSix=Object.keys(m.OUTDOOR_THEME_WAVE_SIX);
const waveSeven=Object.keys(m.OUTDOOR_THEME_WAVE_SEVEN);
assert.equal(new Set(waveSeven.map(id=>m.OUTDOOR_THEME_FIXTURES[id].name[0].split(' · ')[0])).size,12);
const waveEight=Object.keys(m.OUTDOOR_THEME_WAVE_EIGHT);
assert.equal(new Set(waveEight.map(id=>m.OUTDOOR_THEME_FIXTURES[id].name[0].split(' · ')[0])).size,12);
const waveNine=Object.keys(m.OUTDOOR_THEME_WAVE_NINE);
assert.equal(waveNine.length,18);
assert.equal(new Set(waveNine.map(id=>m.OUTDOOR_THEME_FIXTURES[id].name[0].split(' · ')[0])).size,13);
for(const lang of [0,1,2])assert.equal(new Set(waveNine.map(id=>m.OUTDOOR_THEME_FIXTURES[id].name[lang])).size,18);
const waveTenA=Object.keys(m.OUTDOOR_THEME_WAVE_TEN_A);
assert.equal(waveTenA.length,24);
for(const theme of ['庭','海辺','農村'])assert.equal(waveTenA.filter(id=>m.OUTDOOR_THEME_FIXTURES[id].name[0].startsWith(theme+' · ')).length,8);
for(const lang of [0,1,2])assert.equal(new Set(waveTenA.map(id=>m.OUTDOOR_THEME_FIXTURES[id].name[lang])).size,24);
const waveElevenA=Object.keys(m.OUTDOOR_THEME_WAVE_ELEVEN_A);
assert.equal(waveElevenA.length,24);
assert.equal(new Set(waveElevenA.map(id=>m.OUTDOOR_THEME_FIXTURES[id].name[0].split(' · ')[0])).size,5);
for(const lang of [0,1,2])assert.equal(new Set(waveElevenA.map(id=>m.OUTDOOR_THEME_FIXTURES[id].name[lang])).size,24);
for(const id of ['japanese-night-paper-lamp-replica','western-garden-globe-dusk-replica','magic-firefly-jar-replica-unlit']){
 const name=m.OUTDOOR_THEME_FIXTURES[id].name;
 assert(name[0].includes('点灯なし')&&name[1].includes('(unlit)')&&name[2].includes('ひは つかない'));
}
const waveTwelveA=Object.keys(m.OUTDOOR_THEME_WAVE_TWELVE_A);
assert.equal(waveTwelveA.length,24);
for(const theme of ['果樹園','養蜂','畑','縁側'])assert.equal(waveTwelveA.filter(id=>m.OUTDOOR_THEME_FIXTURES[id].name[0].startsWith(theme+' · ')).length,6);
for(const lang of [0,1,2])assert.equal(new Set(waveTwelveA.map(id=>m.OUTDOOR_THEME_FIXTURES[id].name[lang])).size,24);
for(const id of ['apiary-smoker-model-inactive','field-farm-wind-vane-model','porch-charcoal-brazier-replica-unlit']){
 const name=m.OUTDOOR_THEME_FIXTURES[id].name;
 assert(name[0].includes('なし')&&/\((?:static|unlit|no smoke)\)/.test(name[1])&&/ない/.test(name[2]));
}
const waveThirteenA=Object.keys(m.OUTDOOR_THEME_WAVE_THIRTEEN_A);
assert.equal(waveThirteenA.length,28);
for(const theme of ['和風','北欧','アンティーク','季節の庭'])assert.equal(waveThirteenA.filter(id=>m.OUTDOOR_THEME_FIXTURES[id].name[0].startsWith(theme+' · ')).length,7);
for(const lang of [0,1,2])assert.equal(new Set(waveThirteenA.map(id=>m.OUTDOOR_THEME_FIXTURES[id].name[lang])).size,28);
for(const release of [waveFive,waveSix,waveSeven,waveEight]){
 assert.equal(release.length,12);
 for(const lang of [0,1,2])assert.equal(new Set(release.map(id=>m.OUTDOOR_THEME_FIXTURES[id].name[lang])).size,12);
}
const key=p=>p.x+','+p.z;
const rowAt=(state,p)=>state.outdoorFixtures?.find(f=>key(f)===key(p));
const apply=m.applyIslandOutdoorEdit;
const dirs=[[0,-1],[1,0],[0,1],[-1,0]];
const initial=m.createIsland({seed:'bridge-save-6',name:'屋外の島',playerName:'旅人',mode:'play'},0);
const world=m.getIslandForState(initial);
function legal(s,id,reserved=[]){
 for(const p of world.tiles)for(const [dx,dz] of dirs){
  if(p.terrain!=='grass'||rowAt(s,p)||reserved.some(old=>key(old)===key(p)))continue;
  const at={...s,position:{x:p.x+dx,z:p.z+dz}};
  if(!m.canStepIslandSurface(at,at.position,p))continue;
  const action={kind:'place',point:{x:p.x,z:p.z},fixture:id};
  const placed=apply(at,action);
  if(placed.code==='placed')return {at,placed,action,p:action.point};
 }
 throw Error('No legal placement for '+id);
}
const bank={...initial,energy:40,inventory:{...initial.inventory,wood:96,stone:96}};
const oldFixture=legal(bank,'low-fence');
const oldSave=m.readIslandSave(m.writeIslandSave(oldFixture.placed.state));
const preserved=rowAt(oldSave,oldFixture.p);
assert.equal(preserved.fixture,'low-fence');
for(const release of [waveThree,waveFour,waveFive.slice(0,11),waveFive.slice(11),waveSix.slice(0,11),waveSix.slice(11),waveSeven.slice(0,11),waveSeven.slice(11),waveEight.slice(0,11),waveEight.slice(11),waveNine.slice(0,11),waveNine.slice(11),waveTenA.slice(0,11),waveTenA.slice(11,22),waveTenA.slice(22),waveElevenA.slice(0,11),waveElevenA.slice(11,22),waveElevenA.slice(22),waveTwelveA.slice(0,11),waveTwelveA.slice(11,22),waveTwelveA.slice(22),waveThirteenA.slice(0,11),waveThirteenA.slice(11,22),waveThirteenA.slice(22)]){
let running=oldSave;
for(const id of release){
 const {at,placed,action,p}=legal(running,id),cost=m.OUTDOOR_FIXTURE_COSTS[id];
 assert.deepEqual(placed.state.inventory,{...at.inventory,wood:at.inventory.wood-cost.wood,stone:at.inventory.stone-cost.stone});
 assert.equal(placed.state.energy,at.energy-m.ISLAND_OUTDOOR_EDIT_ENERGY);
 const delta={x:p.x-at.position.x,z:p.z-at.position.z};
 assert.equal(m.canStepIslandSurface(at,at.position,p),true,id+' clear before placement');
 assert.equal(m.canStepIslandSurface(placed.state,at.position,p),false,id+' collision stays on the placed tile');
 assert.strictEqual(m.movePlayer(placed.state,delta.x,delta.z),placed.state);
 assert(m.wouldPreserveIslandOutdoorFixtures(placed.state),id+' placement keeps routes valid');
 const poor={...at,inventory:{...at.inventory,wood:0,stone:0}},rejected=apply(poor,action);
 assert.equal(rejected.code,'need-material');
 assert.strictEqual(rejected.state,poor);
 if(waveSix.includes(id)||waveSeven.includes(id)||waveEight.includes(id)||waveNine.includes(id)||waveTenA.includes(id)||waveElevenA.includes(id)||waveTwelveA.includes(id)||waveThirteenA.includes(id)){
  const prior=m.createIslandOutdoorHistory();
  const receipt=m.editIslandOutdoor(at,prior,action);
  assert.equal(receipt.code,'placed');
  assert.deepEqual(receipt.state,placed.state);
  const entry=receipt.history.past[0];
  assert.deepEqual(entry.paid,{...cost,energy:m.ISLAND_OUTDOOR_EDIT_ENERGY});
  assert(Object.isFrozen(entry)&&Object.isFrozen(entry.paid),'confirmed charge is immutable');
  assert.equal(m.editIslandOutdoor(poor,prior,action).history,prior);
  if(id===waveSix[0]||id===waveSix.at(-1)||waveSeven.includes(id)||waveEight.includes(id)||waveNine.includes(id)||waveTenA.includes(id)||waveElevenA.includes(id)||waveTwelveA.includes(id)||waveThirteenA.includes(id)){
   const undone=m.undoIslandOutdoor(receipt.state,receipt.history);
   assert.equal(undone.code,'undone');
   assert.deepEqual(undone.state.inventory,at.inventory);
   assert.equal(undone.state.energy,at.energy);
   const replay=m.redoIslandOutdoor(undone.state,undone.history);
   assert.equal(replay.code,'redone');
   assert.deepEqual(replay.state.inventory,placed.state.inventory);
   assert.equal(replay.state.energy,placed.state.energy);
   assert.deepEqual(rowAt(replay.state,p),rowAt(placed.state,p));
   const empty={...undone.state,inventory:{...undone.state.inventory,wood:0,stone:0}};
   const cannotReplay=m.redoIslandOutdoor(empty,undone.history);
   assert.equal(cannotReplay.code,'need-material');assert.equal(cannotReplay.state,empty);
   assert.equal(cannotReplay.history,undone.history);
  }
 }
 const rotated=apply(placed.state,{kind:'rotate',point:p});
 assert.equal(rotated.code,'rotated');
 assert.equal(rotated.state.energy,placed.state.energy-m.ISLAND_OUTDOOR_EDIT_ENERGY);
 assert.strictEqual(rotated.state.inventory,placed.state.inventory);
 running=m.readIslandSave(m.writeIslandSave(rotated.state));
 assert.deepEqual(rowAt(running,p),{...p,fixture:id,rotation:1});
 assert.deepEqual(rowAt(running,oldFixture.p),preserved);
 const toggle=apply(running,{kind:'toggle-light',point:p});assert.equal(toggle.code,'not-lantern');assert.strictEqual(toggle.state,running);
}
assert.equal(running.outdoorFixtures.length,1+release.length);
assert.deepEqual(new Set(running.outdoorFixtures.map(f=>f.fixture)),new Set(['low-fence',...release]));
if(release.length+1===m.MAX_ISLAND_OUTDOOR_FIXTURES){
 const {at,action}=legal({...running,outdoorFixtures:running.outdoorFixtures.slice(1)},waveFive[11],running.outdoorFixtures);
 const capped={...at,outdoorFixtures:running.outdoorFixtures};
 const reject=apply(capped,action);
 assert.equal(reject.code,'limit');
 assert.strictEqual(reject.state,capped,'capped placement changes no stock or energy');
}
}
const corridor={width:7,height:5,spawn:{x:1,z:2},entities:[],
 tiles:Array.from({length:35},(_,i)=>({x:i%7,z:Math.floor(i/7),terrain:'grass'}))};
const corridorContext={base:corridor,walk:corridor,protectedKeys:new Set(['4,2']),canWalk:(_,p)=>p.z===2&&p.x>=1&&p.x<=5};
assert.equal(m.islandOutdoorSiteIssue(corridorContext,{x:3,z:2},[],{x:2,z:2}),'would-block');
assert.equal(m.islandOutdoorSiteIssue(corridorContext,{x:4,z:2},[],{x:3,z:2}),'occupied');
assert.equal(m.islandOutdoorSiteIssue(corridorContext,{x:5,z:2},[],{x:4,z:2}),null);
console.log('PASS six-, eight- and four twelve-piece waves and Waves9/10A/11A/12A/13A (with twelve-slot cap and recorded receipts intact): material cost, placement, one-tile collision, route protection, rotation and reload; legacy fence retained');

const museumDoor=m.islandFacilityDoor(world,'facility-museum');
assert(museumDoor,'real museum doorway present in test world');
const doorContext=m.islandOutdoorContext(bank);
assert(doorContext.protectedKeys.has(key(museumDoor)),'museum approach is reserved');
assert.equal(m.islandOutdoorSiteIssue(doorContext,museumDoor,[],{x:museumDoor.x,z:museumDoor.z+1}),'invalid-tile','museum approach tile cannot be occupied by a prop');
const meshSignatures=new Set();
for(const low of [false,true]){
 const scene=new m.Scene(),host={dataset:{}};
 const render=m.createOutdoorFixturesView(scene,host,{width:3,height:3,tiles:Array.from({length:9},()=>({terrain:'grass'}))},low);
 for(const id of [...waveSeven,...waveEight,...waveNine,...waveTenA,...waveElevenA,...waveTwelveA,...waveThirteenA]){
  const authored=m.OUTDOOR_THEME_FIXTURES[id];
  for(const rotation of [0,1,2,3]){
   render.update([{x:1,z:1,fixture:id,rotation}]);
   const mesh=scene.children.find(o=>o.isInstancedMesh&&o.material.vertexColors);
   assert(mesh,id+' renders through the actual production scene');
   assert.equal(mesh.count,1);assert.equal(mesh.geometry.getAttribute('position').count,authored.boxes.length*36);
   assert(mesh.geometry.getAttribute('position').count<=1800,'lightweight at one instanced draw per unique prop');
   const pose=new m.Matrix4();mesh.getMatrixAt(0,pose);mesh.geometry.computeBoundingBox();
   const b=mesh.geometry.boundingBox.clone().applyMatrix4(pose);
   assert(b.min.x>=.50&&b.max.x<=1.50&&b.min.z>=.50&&b.max.z<=1.50&&b.max.y-b.min.y<1.3,id+' one tile in world-space under rotation');
   assert.equal(host.dataset.islandOutdoorFixtures,'1');assert.equal(host.dataset.islandOutdoorThemed,id);
   assert.equal(host.dataset.islandOutdoorDraws,low?'1':'2','one instanced mesh plus one shared normal-quality floor shadow');
   if(low&&rotation===0)meshSignatures.add(JSON.stringify([...mesh.geometry.getAttribute('position').array]));
  }
 }
 render.dispose();assert.equal(scene.children.length,0);assert.deepEqual(host.dataset,{});
}
assert.equal(meshSignatures.size,142);
console.log('PASS 142 distinct Wave7/8/9/10A/11A/12A/13A 3D props, both quality modes and all 4 rotations, actual scene draw budget and disposal.');
