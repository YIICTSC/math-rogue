import assert from 'node:assert/strict';
import {build} from 'esbuild';
const entry=`
 export {createIsland,newIslandCottageSaveGeneration,writeIslandSave,getIslandForState,movePlayer} from './src/mini-games/gakuro-island/engine';
 export {fossilSites} from './src/mini-games/gakuro-island/fossils';
 export * from './src/mini-games/gakuro-island/islandCottageExterior';
 export {createIslandCottageModels} from './src/mini-games/gakuro-island/islandCottageModels';
 export {Scene} from 'three';
`;
const {outputFiles}=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,platform:'node',format:'esm',write:false});
const m=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const generation=m.newIslandCottageSaveGeneration();
assert.match(generation,/^[a-f0-9]{32}$/);
const state={...m.createIsland({mode:'real',seed:'ribbon-river',name:'Fixture island',playerName:'Fixture'},100),cottageSaveGeneration:generation};
const world=m.getIslandForState(state);
const records=world.tiles.filter(t=>t.terrain==='grass').map(({x,z})=>({x,z,style:'mint'}));
const marker=records.find(p=>m.safeIslandCottageExteriors(state,[p]).length===1);
assert(marker,'a canonical Island exposes a legal cottage tile');
const before=m.writeIslandSave(state);
assert.deepEqual(m.safeIslandCottageExteriors(state,[marker]),[marker]);
assert.deepEqual(m.safeIslandCottageExteriors({...state,cottageSaveGeneration:undefined},[marker]),[]);
assert(!m.islandCottageExteriorEditAllowed(state,{...state,customPaths:{[marker.x+','+marker.z]:'brick'}},[marker]));
assert(!m.islandCottageExteriorEditAllowed(state,{...state,outdoorFixtures:[{x:marker.x,z:marker.z,fixture:'low-fence',rotation:0}]},[marker]));
const weekday={...state,clockMinutes:state.clockMinutes+1440};
assert.deepEqual(m.safeIslandCottageExteriors(weekday,[marker]),[marker]);
for(const day of [state,weekday]){
 const dig=m.fossilSites(day)[0];
 if(dig)assert(!m.fossilSites(day,[dig]).some(p=>p.id===dig.id));
}
let walked=false;
for(const [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0]]){
 const near={...state,position:{x:marker.x-dx,z:marker.z-dz}};
 if(m.movePlayer(near,dx,dz)===near)continue;
 assert.equal(m.movePlayer(near,dx,dz,p=>m.exteriorCottageAt([marker],p)),near);walked=true;break;
}
assert(walked);
const root=new m.Scene(),host={dataset:{}};
const models=m.createIslandCottageModels(root,host);
models.update([marker],()=>.2);
assert.equal(host.dataset.islandPrivateCottageMeshes,'1');
const cabin=root.children[0].children[0];
assert.deepEqual(cabin.position.toArray(),[marker.x,.2,marker.z]);
assert(cabin.children.some(c=>c.geometry.type==='ExtrudeGeometry'));
assert(cabin.children.some(c=>c.material.color?.getHexString()==='337d65'));
models.dispose();
assert.equal(root.children.length,0);assert.equal(host.dataset.islandPrivateCottageMeshes,undefined);
assert.equal(m.writeIslandSave(state),before);
console.log('PASS own-generation cabin on real tile, walking collision, build/fixture guard, stable daily fossil exclusion, procedural roof geometry, unchanged normal save');
