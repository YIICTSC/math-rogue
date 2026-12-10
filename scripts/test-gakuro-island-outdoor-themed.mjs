import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles:[module]}=await build({stdin:{contents:[
 'islandOutdoorThemeCatalog','islandOutdoorThemeWaveFour','islandOutdoorThemeWaveFive','islandOutdoorTopology','islandOutdoorVisual','islandOutdoorEdit','engine'
].map(name=>`export * from './src/mini-games/gakuro-island/${name}';`).join('\n'),resolveDir:process.cwd()},
 bundle:true,write:false,platform:'node',format:'esm'});
const m=await import('data:text/javascript;base64,'+Buffer.from(module.text).toString('base64'));
assert.equal(m.OUTDOOR_THEME_IDS.length,46);
assert.equal(Object.keys(m.OUTDOOR_FIXTURE_COSTS).length,51);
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
assert.equal(silhouettes.size,46,'Not color swaps');
console.log('PASS 46 unique outdoor meshes and 2D layer sets, every part bounded to its existing collision tile');
const waveThree=['shore-sail-sculpture','fairground-teacup-statue','schoolyard-chalkboard','field-straw-scarecrow','garden-arch-stone-lantern','ridge-weather-monitor'];
const waveFour=Object.keys(m.OUTDOOR_THEME_WAVE_FOUR),waveFive=Object.keys(m.OUTDOOR_THEME_WAVE_FIVE);
assert.equal(waveFour.length,8);
assert.equal(waveFive.length,12);
for(const lang of [0,1,2])assert.equal(new Set(waveFive.map(id=>m.OUTDOOR_THEME_FIXTURES[id].name[lang])).size,12);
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
for(const release of [waveThree,waveFour,waveFive.slice(0,11),waveFive.slice(11)]){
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
 const rejected=apply({...at,inventory:{...at.inventory,wood:0,stone:0}},action);
 assert.equal(rejected.code,'need-material');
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
console.log('PASS six-, eight- and twelve-piece waves (with twelve-slot cap intact): material cost, placement, one-tile collision, route protection, rotation and reload; legacy fence retained');
