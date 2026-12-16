import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const modules=['engine','islandFieldToolCatalog','islandFieldSurveyWaveFive','islandItemModel3d','islandBridgePreview','islandEnergy','islandLearningMissionRules','farm','farmCatalog','IslandFieldReadingsWaveFive','IslandFieldToolPanel'];
const {outputFiles:[file]}=await build({stdin:{contents:[
 ...modules.map(n=>`export * from './src/mini-games/gakuro-island/${n}'`),
 "export {createElement} from 'react';export {renderToStaticMarkup} from 'react-dom/server';export {Box3} from 'three';",
].join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',platform:'node',jsx:'automatic'});
// Use Node SSR instead of the browser server renderer, which can leave a
// MessageChannel alive after assertions on Node 24.
const dir=await mkdtemp(join(tmpdir(),'island-field-tools-wave5-'));
const path=join(dir,'fixture.cjs');
let m;
try{
 await writeFile(path,file.contents);
 m=createRequire(import.meta.url)(path);
}finally{
 await rm(dir,{recursive:true,force:true});
}
const ids=Object.keys(m.FIELD_TOOL_WAVE_FIVE),old=m.FIELD_TOOL_IDS.slice(0,23);
assert.equal(ids.length,6);
assert.deepEqual(m.FIELD_TOOL_IDS.slice(0,old.length+ids.length),[...old,...ids]);
const resume=s=>{const r=m.readIslandSave(m.writeIslandSave(s));assert(r);return r;};
const start=m.createIsland({seed:'bridge-save-6',name:'Test island',playerName:'Tester',mode:'real'},Date.parse('2026-12-05T11:00:00+09:00'));
const world=m.getIslandForState(start),hall=world.entities.find(e=>e.id==='hall');
const hallTile=world.tiles.find(t=>m.canWalk(world,t)&&Math.abs(t.x-hall.x)+Math.abs(t.z-hall.z)===1);
assert(hallTile);
const render=(View,props)=>m.renderToStaticMarkup(m.createElement(View,props));
const itemName=id=>m.ISLAND_ITEMS[id]?.name??id;
assert.equal(render(m.IslandFieldToolPanel,{state:start,world,lang:0,marker:null,setMarker(){},itemName}),'');
const hallState={...start,position:{x:hallTile.x,z:hallTile.z}};
const raw=JSON.parse(m.writeIslandSave(hallState));
for(const id of ids)delete raw.state.inventory[id];
old.forEach((id,i)=>{raw.state.inventory[id]=i+1;});
const legacy=m.readIslandSave(JSON.stringify(raw));assert(legacy);
old.forEach((id,i)=>assert.equal(legacy.inventory[id],i+1,id));
assert(ids.every(id=>legacy.inventory[id]===0));
let state={...legacy,inventory:{...legacy.inventory,wood:70,stone:70,shell:70},energy:70,coins:999};
const shape=model=>JSON.stringify(model.children.map(o=>[o.geometry.type,o.geometry.parameters,o.position.toArray(),o.quaternion.toArray()]));
const known=new Set(old.map(id=>shape(m.createIslandItemModel(id))));
for(const id of ids){
 const before=state,cost=m.FIELD_TOOLS[id].cost;
 assert.equal(m.craftItem(start,id).code,'need-hall');
 assert.equal(m.craftItem(hallState,id).code,'not-enough-materials');
 assert.equal(m.craftItem({...before,inventory:{...before.inventory,[id]:999}},id).code,'full');
 const crafted=m.craftItem(before,id);assert.equal(crafted.code,'crafted',id);
 state=resume(crafted.state);
 assert.equal(state.inventory[id],1);assert.equal(state.coins,before.coins);
 for(const [stock,n] of Object.entries(cost))assert.equal(state.inventory[stock],before.inventory[stock]-n,id);
 const model=m.createIslandItemModel(id);
 assert(model.children.length>=7,id);
 const signature=shape(model);assert(!known.has(signature),id);known.add(signature);
 const bounds=new m.Box3().setFromObject(model);
 assert(bounds.min.y>=-.03&&bounds.max.y<1.20,id+' grounded preview');
 assert(Math.max(Math.abs(bounds.min.x),Math.abs(bounds.max.x),Math.abs(bounds.min.z),Math.abs(bounds.max.z))<.50,id+' tool footprint');
}
const panel=render(m.IslandFieldToolPanel,{state,world,lang:0,marker:null,setMarker(){},itemName});
assert(ids.every(id=>panel.includes(`data-field-tool="${id}"`)));
assert(old.every(id=>panel.includes(`data-field-tool="${id}"`)));

const map=m.getIslandForState(state);
const step=m.readStepSampler(state);
assert.deepEqual(step.neighbors.map(r=>r.side),['north','east','south','west']);
for(const [i,[dx,dz]] of [[0,-1],[1,0],[0,1],[-1,0]].entries()){
 const p={x:state.position.x+dx,z:state.position.z+dz};
 assert.equal(step.neighbors[i].canStep,m.canStepIslandSurface(state,state.position,p));
}
assert(m.readStepSampler({...state,position:{x:0,z:0}}).neighbors.some(r=>r.terrain==='edge'&&!r.canStep));
const pKey=state.position.x+','+state.position.z;
assert.equal(m.readStepSampler({...state,customPaths:{[pKey]:'wood'}}).here.style,'wood');
let draft;
for(const p of map.tiles){
 const from={x:p.x,z:p.z},to={x:p.x+4,z:p.z},current={...state,position:from};
 if(m.previewIslandBridge(current,from,to).code==='preview'){draft={current,from,to};break;}
}
assert(draft,'fixture must have a buildable bridge');
const built=m.placeIslandBridge(draft.current,draft.from,draft.to);assert.equal(built.code,'placed');
const builtSave=resume(built.state),ledger=m.readBridgeLedger(builtSave);
assert.equal(ledger.spans.length,1);
assert.equal(ledger.spans[0].deckTiles,3);
assert.equal(ledger.spans[0].nearest,0);
assert.equal(ledger.spans[0].open,true);
assert.equal(m.readBridgeLedger(resume(m.removeIslandBridge(builtSave,ledger.spans[0].id).state)).spans.length,0);

assert.deepEqual(m.readEnergyBeads({energy:0}),{energy:0,actions:0,perAction:1,perAnswer:3,nextGain:3});
assert.equal(m.readEnergyBeads({energy:Number.MAX_SAFE_INTEGER-1}).nextGain,1);
assert.equal(m.readEnergyBeads(m.refillIslandEnergy({energy:7})).energy,10);
const ingredients={...state,inventory:{...state.inventory,tomato:5,sweetCorn:3}};
const plan=m.readPortionScale(ingredients,'tomatoCornSalad',3);
assert.deepEqual(plan.rows,[{ingredient:'tomato',needed:3,held:5,missing:0},{ingredient:'sweetCorn',needed:3,held:3,missing:0}]);
assert.equal(m.readPortionScale(ingredients,'tomatoCornSalad',5).rows.at(-1).missing,2);
assert.equal(m.readPortionScale(ingredients,'not-a-dish',2).servings,1);
const cooked=m.cookIslandDish(ingredients,'tomatoCornSalad',3);assert.equal(cooked.code,'cooked');
assert.equal(m.readPortionScale(resume(cooked.state),'tomatoCornSalad',3).made,true);
assert.equal(m.readPortionScale({...ingredients,inventory:{...ingredients.inventory,tomatoCornSalad:997}},'tomatoCornSalad',3).room,2);
const residents=m.getResidents(state),near={...state,position:{x:residents[0].x,z:residents[0].z}};
const click=m.readResidentClicker(near);
assert.equal(click.total,residents.length);assert(click.nearby.some(r=>r.id===residents[0].id&&r.steps===0));
assert(click.nearby.every((r,i)=>r.steps<=5&&(!i||r.steps>=click.nearby[i-1].steps)));
const done=m.completeIslandMission(state,'harvest',{mode:'ADDITION',correct:true});assert(done);
const reading=m.readMissionStamps(resume(done));
assert.equal(reading.find(r=>r.subject==='math').completed,1);
assert.equal(reading.reduce((n,r)=>n+r.total,0),m.ISLAND_MISSION_IDS.length);
assert.equal(m.readMissionStamps({learningMissions:{version:1,completed:[...m.ISLAND_MISSION_IDS]}}).every(r=>!r.next),true);
for(const [i,s] of [state,builtSave,state,cooked.state,near,done].entries()){
 const snapshot=m.writeIslandSave(s),strings=new Set();
 for(const lang of [0,1,2]){
  const view=render(m.IslandFieldReadingsWaveFive,{state:s,id:ids[i],lang,itemName});
  assert(view.length>100,ids[i]); strings.add(view);
 }
 assert.equal(strings.size,3,ids[i]);assert.equal(m.writeIslandSave(s),snapshot,'readout must not write');
}
console.log('PASS 23→29 real tool recipes, inventory save and models; surface/bridge/energy/portion/resident/mission changes + three read-only localized readings.');
