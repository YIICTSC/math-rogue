import assert from 'node:assert/strict';
import {build} from 'esbuild';
const out=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-island/engine';
export * from './src/mini-games/gakuro-island/islandHighlandEdit';
export * from './src/mini-games/gakuro-island/islandHighlandTopology';
export * from './src/mini-games/gakuro-island/islandOutdoorEdit';
export * from './src/mini-games/gakuro-island/islandPondEdit';
export * from './src/mini-games/gakuro-island/islandBridgePreview';
export * from './src/mini-games/gakuro-island/fossils';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const key=({x,z})=>x+','+z;
const at=(s,{x,z})=>({...s,position:{x,z}});
const near=({x,z})=>[{x:x+1,z},{x:x-1,z},{x,z:z-1},{x,z:z+1}];
const edit=m.applyIslandHighlandEdit, json=s=>JSON.parse(m.writeIslandSave(s)), read=r=>m.readIslandSave(JSON.stringify(r));
const reject=(s,kind,point,code)=>{const result=edit(s,{kind,point});assert.equal(result.code,code);assert.strictEqual(result.state,s);};
const fake={width:7,height:5,spawn:{x:1,z:2},entities:[],tiles:Array.from({length:35},(_,i)=>({x:i%7,z:Math.floor(i/7),terrain:'grass'}))};
const corridor={base:fake,world:fake,protectedKeys:new Set(),canWalk:p=>p.z===2&&p.x>=1&&p.x<=5};
assert.equal(m.preservesIslandHighlandReach(corridor,[{x:3,z:2}],{x:2,z:2}),false);
assert(m.preservesIslandHighlandReach(corridor,[{x:4,z:2},{x:5,z:2}],{x:2,z:2}));
assert.deepEqual(m.normalizeIslandHighlands([{x:5,z:2},{x:4,z:2}],corridor,{x:2,z:2}),[{x:4,z:2},{x:5,z:2}]);
let fossil=0,pond=0,outdoor=0,bridge=0;
for(let i=0;i<60;i++){
 const fresh=m.createIsland({seed:'bridge-save-'+i,name:'高台',playerName:'試験',mode:i%2?'play':'real'},0);
 const base={...fresh,energy:80,coins:13,fishLog:{suzuki:2},inventory:{...fresh.inventory,wood:60,stone:60}};
 const ctx=m.islandHighlandContext(base),normal=m.islandHighlandReach(ctx,[]);
 assert.equal(json(base).state.raisedTerrain,undefined);
 let setup;
 for(const t of ctx.base.tiles){
  if(t.terrain!=='grass')continue;
  const b=near(t).find(p=>normal.has(key(p)));
  if(!b)continue;
  const before=at(base,b), r=edit(before,{kind:'raise',point:t});
  if(r.code==='raised'){setup={t,b,before,raised:r.state};break;}
 }
 assert(setup);
 const {t,b,before,raised}=setup;
 assert.equal(raised.energy,79);assert.strictEqual(raised.inventory,before.inventory);assert.strictEqual(raised.fishLog,before.fishLog);
 assert.equal(raised.coins,13);assert.equal(m.islandHighlandElevation(raised,t),.6);assert.equal(m.islandHighlandElevation(raised,b),0);
 assert.equal(m.getTile(m.getIsland(base.seed),t.x,t.z).terrain,'grass');
 assert.strictEqual(m.movePlayer(raised,t.x-b.x,t.z-b.z),raised);
 const after=m.islandHighlandReach(m.islandHighlandContext(raised),raised.raisedTerrain);
 for(const p of normal)assert(p===key(t)||after.has(p));
 reject(raised,'raise',t,'already-raised');reject(before,'lower',t,'not-found');
 reject({...before,energy:0},'raise',t,'need-energy');reject({...raised,energy:0},'lower',t,'need-energy');
 reject(at(before,t),'raise',t,'too-far');reject({...before,bambooExpedition:{...before.bambooExpedition,active:{}}},'raise',t,'away');
 assert.deepEqual(read(json(raised)).raisedTerrain,raised.raisedTerrain);
 assert.deepEqual(m.readIslandSaveWithBackup('bad',m.writeIslandSave(raised)).raisedTerrain,raised.raisedTerrain);
 const raw=json(raised);raw.state.raisedTerrain=[null,{x:1.3,z:22},{x:-2,z:0},{x:t.x,z:t.z,elevation:999},t];
 assert.deepEqual(read(raw).raisedTerrain,raised.raisedTerrain);
 raw.state.position={x:t.x,z:t.z};const recovered=read(raw);assert.deepEqual(recovered.position,raw.state.position);
 assert.equal(recovered.raisedTerrain,undefined);
 const road={...raised,customPaths:{[key(t)]:'stone'}};
 assert.equal(m.wouldPreserveIslandHighlands(road),false);assert.throws(()=>m.writeIslandSave(road),/highland occupancy/);
 reject({...before,customPaths:road.customPaths},'raise',t,'occupied');
 const pondResult=m.applyIslandPondEdit(before,t,'dig');
 if(pondResult.code==='dug'){
  pond++;reject(pondResult.state,'raise',t,'occupied');assert.strictEqual(m.applyIslandPondEdit(raised,t,'dig').state,raised);
 }
 const o={kind:'place',point:t,fixture:'low-fence'};
 const outdoorResult=m.applyIslandOutdoorEdit(before,o);
 if(outdoorResult.code==='placed'){
  outdoor++;reject(outdoorResult.state,'raise',t,'occupied');assert.strictEqual(m.applyIslandOutdoorEdit(raised,o).state,raised);
 }
 const span=ctx.base.tiles.map(p=>m.previewIslandBridge(at(base,p),p,{x:p.x+4,z:p.z})).find(b=>b.code==='preview');
 if(span){
  bridge++;const existing=json(base);existing.state.customBridges=[{start:span.start,end:span.end}];existing.state.raisedTerrain=[span.start];
  const loaded=read(existing);assert.equal(loaded.customBridges.length,1);assert.equal(loaded.raisedTerrain,undefined);
 }
 for(let day=1;day<150;day++){
  const s={...before,clockMinutes:day*1440};
  if(!m.fossilSites(s).some(p=>key(p)===key(t)))continue;
  fossil++;reject(s,'raise',t,'occupied');
  const changed={...raised,clockMinutes:s.clockMinutes};assert(m.fossilSites(changed).every(p=>key(p)!==key(t)));
  assert.equal(m.fossilSites(changed).length,3);assert.deepEqual(read(json(changed)).raisedTerrain,raised.raisedTerrain);break;
 }
 const lowered=edit(raised,{kind:'lower',point:t});
 assert.equal(lowered.code,'lowered');assert.equal(lowered.state.energy,78);assert.equal(lowered.state.raisedTerrain,undefined);
 assert.equal(m.islandHighlandElevation(lowered.state,t),0);
 assert.equal(key(m.movePlayer(lowered.state,t.x-b.x,t.z-b.z).position),key(t));
 const reedit=edit(lowered.state,{kind:'raise',point:t});
 assert.equal(reedit.code,'raised');assert.equal(reedit.state.energy,77);assert.deepEqual(reedit.state.raisedTerrain,raised.raisedTerrain);
 if(i===0){
  let s=base;
  for(const t of ctx.base.tiles){
   const b=near(t).find(q=>normal.has(key(q))&&!m.isIslandHighlandTile(s,q));
   if(!b)continue;
   const result=edit(at(s,b),{kind:'raise',point:t});
   if(result.code==='raised')s=result.state;
   if(s.raisedTerrain?.length===12)break;
  }
  assert.equal(s.raisedTerrain.length,12);
  assert.deepEqual(read(json(s)).raisedTerrain,s.raisedTerrain);
  const adjacent=near(s.position).find(q=>!m.isIslandHighlandTile(s,q));
  reject(s,'raise',adjacent,'limit');
 }
}
assert(pond&&outdoor&&fossil&&bridge===60);
console.log('PASS 60 islands: raised elevation (0.6), terrain footprint, connectivity/corridor, occupancy, immutable energy, lower/re-edit, new/legacy v1 and cap; '+JSON.stringify({pond,outdoor,bridge,fossil}));
